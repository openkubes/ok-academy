// Entry point shared by all adapters: verify the embedded bundles once, then hand out a request handler.
import { BUNDLE_TEXTS, MANIFEST_TEXT } from '../generated/bundles.js';
import { loadCurriculum, type Curriculum } from './bundle.js';
import { createHandler, type HttpOptions } from './http.js';

export { IntegrityError, loadCurriculum } from './bundle.js';
export { createHandler, MAX_REQUEST_BYTES, MAX_RESPONSE_BYTES, MCP_PATH } from './http.js';
export { createServer, SERVER_NAME, SERVER_VERSION, TOOL_NAMES } from './tools.js';

let cached: Promise<Curriculum> | undefined;
/** The embedded curriculum, verified against the manifest on first use. A failed check is never cached as success. */
export function embeddedCurriculum(): Promise<Curriculum> {
  cached ??= loadCurriculum(MANIFEST_TEXT, BUNDLE_TEXTS).catch(e => { cached = undefined; throw e; });
  return cached;
}

export function parseOrigins(value: string | undefined): string[] {
  return (value ?? '').split(',').map(s => s.trim()).filter(Boolean);
}

export async function embeddedHandler(opts: HttpOptions = {}) {
  return createHandler(await embeddedCurriculum(), opts);
}
