// Provider-neutral HTTP handling (Web standard Request/Response): stateless MCP Streamable HTTP on one path,
// Origin validation, size limits and an optional rate-limit hook. Used by the Node.js and Worker adapters.
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import type { Curriculum } from './bundle.js';
import { createServer, SERVER_NAME } from './tools.js';

export const MCP_PATH = '/mcp';
export const MAX_REQUEST_BYTES = 64 * 1024;
/** Upper bound for the complete HTTP response body (JSON-RPC envelope, content and structuredContent). */
export const MAX_RESPONSE_BYTES = 256 * 1024;

export interface HttpOptions {
  /** Exact Origin values (scheme://host[:port]) that browsers may call from. Requests without Origin are allowed. */
  allowedOrigins?: readonly string[];
  /** Optional rate limit decided by the platform (edge rule, ingress, Worker binding). Return false to reject. */
  rateLimit?: (req: Request) => Promise<boolean>;
  /** Response body limit in bytes; defaults to MAX_RESPONSE_BYTES (lower values are for tests). */
  maxResponseBytes?: number;
}

const BASE_HEADERS = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };

/** JSON-RPC error response without an id (transport-level rejection), as in the MCP Streamable HTTP spec. */
function rpcError(status: number, code: number, message: string, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify({ jsonrpc: '2.0', error: { code, message }, id: null }), {
    status, headers: { ...BASE_HEADERS, 'content-type': 'application/json', ...extra }
  });
}

/** Replaces an oversized response with a JSON-RPC error for the same request id (batches: id null). */
function tooLarge(request: unknown, limit: number): Response {
  const id = request && typeof request === 'object' && !Array.isArray(request) && 'id' in request ? (request as { id: unknown }).id : null;
  return new Response(JSON.stringify({ jsonrpc: '2.0', id: id ?? null, error: { code: -32000, message: `Response larger than ${limit} bytes; narrow the request` } }), {
    status: 200, headers: { ...BASE_HEADERS, 'content-type': 'application/json' }
  });
}

/** Reads the body up to the limit; returns null when it is larger. */
async function readLimited(req: Request, limit: number): Promise<string | null> {
  const declared = Number(req.headers.get('content-length') ?? '0');
  if (declared > limit) return null;
  if (!req.body) return '';
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) { all.set(c, at); at += c.byteLength; }
  return new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(all);
}

export function createHandler(curriculum: Curriculum, opts: HttpOptions = {}) {
  const origins = new Set(opts.allowedOrigins ?? []);
  const maxResponse = opts.maxResponseBytes ?? MAX_RESPONSE_BYTES;
  return async function handle(req: Request): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === '/healthz' && req.method === 'GET') {
      return new Response(JSON.stringify({ status: 'ok', server: SERVER_NAME, curriculum: curriculum.version }), {
        headers: { ...BASE_HEADERS, 'content-type': 'application/json' }
      });
    }
    if (url.pathname !== MCP_PATH) return new Response('Not Found', { status: 404, headers: BASE_HEADERS });

    // DNS-rebinding protection: a browser Origin must be on the allow list.
    const origin = req.headers.get('origin');
    if (origin !== null && !origins.has(origin)) return rpcError(403, -32000, 'Forbidden: origin not allowed');

    // Stateless server: no SSE stream (GET) and no session to delete (DELETE).
    if (req.method !== 'POST') return rpcError(405, -32000, 'Method not allowed: this stateless server accepts POST only', { allow: 'POST' });

    if (opts.rateLimit && !(await opts.rateLimit(req))) return rpcError(429, -32000, 'Too many requests', { 'retry-after': '60' });

    let body: string | null;
    try { body = await readLimited(req, MAX_REQUEST_BYTES); } catch { return rpcError(400, -32700, 'Parse error: body is not valid UTF-8'); }
    if (body === null) return rpcError(413, -32000, `Request body larger than ${MAX_REQUEST_BYTES} bytes`);
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { return rpcError(400, -32700, 'Parse error: invalid JSON'); }

    // A fresh server and transport per request: nothing survives between requests.
    const server = createServer(curriculum);
    const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    try {
      await server.connect(transport);
      const res = await transport.handleRequest(req, { parsedBody: parsed });
      const headers = new Headers(res.headers);
      for (const [k, v] of Object.entries(BASE_HEADERS)) headers.set(k, v);
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (bytes.byteLength > maxResponse) return tooLarge(parsed, maxResponse);
      return new Response(bytes, { status: res.status, statusText: res.statusText, headers });
    } catch {
      return rpcError(500, -32603, 'Internal error');
    } finally {
      await transport.close().catch(() => undefined);
      await server.close().catch(() => undefined);
    }
  };
}
