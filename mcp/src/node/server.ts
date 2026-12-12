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

export function nodeListener(handle: Handler, port: number) {
  return (req: IncomingMessage, res: ServerResponse) => {
    // Reject oversized declared bodies before streaming them.
    if (Number(req.headers['content-length'] ?? 0) > MAX_REQUEST_BYTES) { res.statusCode = 413; res.end(); req.resume(); return; }
    handle(toWebRequest(req, `http://localhost:${port}`))
      .then(r => writeWebResponse(r, res))
      .catch(() => { if (!res.headersSent) res.statusCode = 500; res.end(); });
  };
}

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
