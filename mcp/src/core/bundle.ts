// Curriculum bundles: integrity check against the manifest, then typed, read-only access.
// Runtime-neutral (Web Crypto, TextEncoder): runs in Node.js and Cloudflare Workers.

export interface Manifest {
  format: string;
  versions: { curriculum: string; bundleFormat: string; [k: string]: string };
  files: Record<string, { sha256: string; bytes: number }>;
}

export interface Lesson { id: string; title: string; minutes: number; sources: string[]; markdown: string; blocks: unknown[] }
export interface Chapter {
  n: number; id: string; status: string; title: string;
  objectives: { id: string; text: string }[]; topics: { id: string; text: string }[]; lessons?: Lesson[];
}
export interface Option { id: string; text: string }
export interface Card { id: string; chapter: number; front: string; back: string }
export interface QuizItem { id: string; chapter: number; question: string; options: Option[]; answer: string; explanation: string }
export interface Scenario { id: string; chapter: number; title: string; situation: string; options: Option[]; answer: string; explanation: string }
export interface Action {
  id: string; phase: string; role: string; roleLabel: string; maturity: string; title: string;
  prerequisites: string[]; outcome: string[]; invariants: string[]; validation: string[]; sources: string[];
  commands: Record<string, unknown>;
}
export interface Source { id: string; kind: string; title: string; location: string; asOf: string }

export interface Bundle {
  format: string; lang: string;
  versions: { curriculum: string; bundleFormat: number; progressSchema: number; evidenceSchema: number };
  asOf: string; license: { content: string; code: string };
  maturityLevels: { id: string; label: string; text: string }[];
  labLevels: { id: string; name: string; text: string; status: string }[];
  releaseBinding: string;
  chapters: Chapter[];
  practice: { cards: Card[]; quiz: QuizItem[]; scenarios: Scenario[] };
  contracts: { phases: { id: string; label: string }[]; adapters: Record<string, unknown>[]; actions: Action[] };
  capabilities: Record<string, unknown>[];
  releases: Record<string, unknown>[];
  sources: Source[];
}

export interface Curriculum {
  version: string;
  manifest: Manifest;
  languages: string[];
  bundles: Readonly<Record<string, Bundle>>;
}

export const MANIFEST_FORMAT = 'openkubes.academy/manifest/v1';
export const BUNDLE_FORMAT = 'openkubes.academy/bundle/v1';

export class IntegrityError extends Error {
  constructor(message: string) { super(message); this.name = 'IntegrityError'; }
}

async function sha256Hex(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function deepFreeze<T>(o: T): T {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o as Record<string, unknown>)) deepFreeze(v);
  }
  return o;
}

/** Verifies every embedded bundle against the manifest (SHA-256 and size) and parses it. Fails closed. */
export async function loadCurriculum(manifestText: string, bundleTexts: Readonly<Record<string, string>>): Promise<Curriculum> {
  let manifest: Manifest;
  try { manifest = JSON.parse(manifestText); } catch { throw new IntegrityError('manifest is not valid JSON'); }
  if (manifest?.format !== MANIFEST_FORMAT) throw new IntegrityError(`unexpected manifest format ${String(manifest?.format)}`);
  const version = manifest.versions?.curriculum;
  if (typeof version !== 'string' || !/^\d+\.\d+\.\d+$/.test(version)) throw new IntegrityError('manifest has no curriculum version');

  const expected = Object.keys(manifest.files ?? {})
    .map(name => /^academy\.([a-z]{2})\.json$/.exec(name)?.[1])
    .filter((l): l is string => !!l)
    .sort();
  const embedded = Object.keys(bundleTexts).sort();
  if (!expected.length) throw new IntegrityError('manifest lists no JSON bundles');
  if (expected.join(',') !== embedded.join(',')) {
    throw new IntegrityError(`embedded bundles [${embedded.join(', ')}] do not match manifest [${expected.join(', ')}]`);
  }

  const bundles: Record<string, Bundle> = {};
  const enc = new TextEncoder();
  for (const lang of expected) {
    const meta = manifest.files[`academy.${lang}.json`];
    const bytes = new Uint8Array(enc.encode(bundleTexts[lang]));
    const sha = await sha256Hex(bytes);
    if (bytes.length !== meta.bytes || sha !== meta.sha256) {
      throw new IntegrityError(`academy.${lang}.json fails the manifest check (sha256 ${sha.slice(0, 12)}…, ${bytes.length} bytes)`);
    }
    const b = JSON.parse(bundleTexts[lang]) as Bundle;
    if (b.format !== BUNDLE_FORMAT || b.lang !== lang) throw new IntegrityError(`academy.${lang}.json has format ${b.format} / lang ${b.lang}`);
    if (b.versions?.curriculum !== version) throw new IntegrityError(`academy.${lang}.json is curriculum ${b.versions?.curriculum}, manifest ${version}`);
    if (String(b.versions.bundleFormat) !== String(manifest.versions.bundleFormat)) throw new IntegrityError(`academy.${lang}.json bundle format differs from manifest`);
    bundles[lang] = deepFreeze(b);
  }
  return deepFreeze({ version, manifest, languages: expected, bundles });
}
