// Cloudflare Worker adapter (phase 1). No Durable Objects, no KV, no D1: the curriculum is embedded at build
// time and verified on the first request of each isolate. Not deployed in WP1 (no wrangler config yet).
import { embeddedCurriculum, createHandler, parseOrigins } from '../core/index.js';

export interface Env {
  /** Comma-separated browser origins allowed to call /mcp (e.g. https://chatgpt.com). */
  ALLOWED_ORIGINS?: string;
  /** Optional Cloudflare Rate Limiting binding; the key is the client IP, never logged by this code. */
  RATE_LIMITER?: { limit(options: { key: string }): Promise<{ success: boolean }> };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    let curriculum;
    try {
      curriculum = await embeddedCurriculum();
    } catch {
      // Integrity failure: serve nothing rather than unverified content.
      return new Response(JSON.stringify({ jsonrpc: '2.0', error: { code: -32603, message: 'Curriculum integrity check failed' }, id: null }), {
        status: 503, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }
      });
    }
    const limiter = env.RATE_LIMITER;
    const handle = createHandler(curriculum, {
      allowedOrigins: parseOrigins(env.ALLOWED_ORIGINS),
      rateLimit: limiter
        ? async req => (await limiter.limit({ key: req.headers.get('cf-connecting-ip') ?? 'unknown' })).success
        : undefined
    });
    return handle(request);
  }
};
