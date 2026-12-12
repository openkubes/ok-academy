// Node.js adapter (local runs and, in phase 2, the OCI container). Converts node:http to Web Request/Response.
// Configuration: PORT (default 8787), HOST (default 127.0.0.1), ALLOWED_ORIGINS (comma separated).
// The process logs only start-up and fatal errors; it never logs requests, tool arguments or results.
import { createServer as createHttpServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { Readable } from 'node:stream';
import { embeddedCurriculum, createHandler, parseOrigins, MAX_REQUEST_BYTES } from '../core/index.js';

type Handler = (req: Request) => Promise<Response>;

export function toWebRequest(req: IncomingMessage, base: string): Request {
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (Array.isArray(v)) v.forEach(x => headers.append(k, x)); else if (v !== undefined) headers.set(k, v);
  }
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  return new Request(new URL(req.url ?? '/', base), {
    method: req.method, headers,
    body: hasBody ? (Readable.toWeb(req) as unknown as ReadableStream<Uint8Array>) : undefined,
    // @ts-expect-error duplex is required by Node's fetch for streamed bodies
    duplex: hasBody ? 'half' : undefined
  });
}

export async function writeWebResponse(res: Response, out: ServerResponse): Promise<void> {
  out.statusCode = res.status;
  res.headers.forEach((v, k) => out.setHeader(k, v));
  out.end(Buffer.from(await res.arrayBuffer()));
}

function plain(res: ServerResponse, req: IncomingMessage, status: number, extra: Record<string, string> = {}) {
  if (!res.headersSent) {
    res.statusCode = status;
    for (const [k, v] of Object.entries({ 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...extra })) res.setHeader(k, v);
  }
  res.end();
  req.resume();
}

export function nodeListener(handle: Handler, port: number) {
  return (req: IncomingMessage, res: ServerResponse) => {
    // Nothing in this listener may throw synchronously: the whole conversion is guarded, and every failure
    // becomes an HTTP status on this request only, so the process keeps serving.
    try {
      // Reject oversized declared bodies before streaming them.
      if (Number(req.headers['content-length'] ?? 0) > MAX_REQUEST_BYTES) return plain(res, req, 413);
      let webReq: Request;
      try {
        webReq = toWebRequest(req, `http://localhost:${port}`);
      } catch {
        // e.g. TRACE/TRACK (forbidden by the Fetch Request constructor) or an unparsable request target
        return KNOWN_METHODS.has(req.method ?? '') ? plain(res, req, 400) : plain(res, req, 405, { allow: 'POST' });
      }
      handle(webReq)
        .then(r => writeWebResponse(r, res))
        .catch(() => plain(res, req, 500));
    } catch {
      plain(res, req, 500);
    }
  };
}

/** Methods the Fetch Request constructor accepts; anything else is answered 405 before conversion. */
const KNOWN_METHODS = new Set(['GET', 'HEAD', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH']);

export async function start(port = Number(process.env.PORT ?? 8787), host = process.env.HOST ?? '127.0.0.1') {
  const curriculum = await embeddedCurriculum(); // fails closed on a manifest mismatch
  const handle = createHandler(curriculum, { allowedOrigins: parseOrigins(process.env.ALLOWED_ORIGINS) });
  const server = createHttpServer(nodeListener(handle, port));
  server.requestTimeout = 15_000;
  server.headersTimeout = 10_000;
  await new Promise<void>(r => server.listen(port, host, r));
  return { server, curriculum };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  start().then(({ server, curriculum }) => {
    const a = server.address();
    const where = typeof a === 'object' && a ? `${a.address}:${a.port}` : String(a);
    console.log(`openkubes-academy MCP: curriculum ${curriculum.version} (${curriculum.languages.join(', ')}), http://${where}/mcp`);
  }).catch(e => {
    console.error(`openkubes-academy MCP: refusing to start: ${e instanceof Error ? e.message : 'error'}`);
    process.exit(1);
  });
}
