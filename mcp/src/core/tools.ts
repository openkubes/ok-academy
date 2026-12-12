// The nine read-only Academy tools. Every result is taken verbatim from the verified curriculum bundle;
// nothing is generated, translated or mapped here.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { Bundle, Curriculum } from './bundle.js';

export const SERVER_NAME = 'openkubes-academy';
export const SERVER_VERSION = '0.1.0';
/** Upper bound for one serialized tool result (the largest real result is far below this). */
export const MAX_RESULT_BYTES = 256 * 1024;

export const TOOL_NAMES = [
  'get_curriculum_info', 'list_chapters', 'get_lesson', 'get_flashcards', 'get_quiz',
  'get_scenario', 'get_action_contract', 'get_maturity', 'get_references'
] as const;

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;

const INSTRUCTIONS = `OpenKubes Academy: read-only access to the versioned OpenKubes operator curriculum (English and German).
Teach only from tool results. The curriculum follows actual product maturity: a capability is only as mature as
its maturity label says, practical labs are bound to qualified releases, and commands exist only where an action
contract lists a verified mapping. Never invent commands, flags or CLI mappings. Quiz and scenario results contain
the answer: ask the learner first, reveal it afterwards. Learner progress is not stored by this server.`;

type Json = Record<string, unknown>;
type Result = { content: { type: 'text'; text: string }[]; structuredContent?: Json; isError?: boolean };

const enc = new TextEncoder();
function ok(data: Json): Result {
  const text = JSON.stringify(data);
  if (enc.encode(text).length > MAX_RESULT_BYTES) return fail('Result exceeds the response size limit; narrow the request.');
  return { content: [{ type: 'text', text }], structuredContent: data };
}
function fail(message: string): Result {
  return { content: [{ type: 'text', text: message }], isError: true };
}
const known = (ids: (string | number)[]) => ids.join(', ');

export function createServer(cur: Curriculum): McpServer {
  const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION }, { instructions: INSTRUCTIONS });
  const langs = cur.languages as [string, ...string[]];
  const id = z.string().min(1).max(64).regex(/^[A-Za-z0-9._-]+$/, 'only letters, digits, dot, underscore and hyphen');
  const base = {
    lang: z.enum(langs).default(langs.includes('en') ? 'en' : langs[0]).describe(`Content language: ${langs.join(' or ')}`),
    curriculumVersion: z.enum([cur.version]).optional().describe(`Pin the curriculum version; only ${cur.version} is served`)
  };
  const chapterNo = z.number().int().min(0).max(99).describe('Chapter number (0–9)');
  const B = (lang: string): Bundle => cur.bundles[lang];
  const meta = (b: Bundle) => ({ curriculum: cur.version, lang: b.lang, asOf: b.asOf });
  const chapterExists = (b: Bundle, n: number) => b.chapters.some(c => c.n === n);

  server.registerTool('get_curriculum_info', {
    title: 'Curriculum info',
    description: 'Version, language, licence, release binding, maturity levels and counts of the OpenKubes Academy curriculum, plus the manifest checksums of the served bundles.',
    inputSchema: z.object(base).strict(),
    annotations: READ_ONLY
  }, async ({ lang }) => {
    const b = B(lang);
    const lessons = b.chapters.flatMap(c => c.lessons ?? []);
    return ok({
      ...meta(b),
      versions: b.versions,
      languages: cur.languages,
      license: b.license,
      releaseBinding: b.releaseBinding,
      maturityLevels: b.maturityLevels,
      counts: {
        chapters: b.chapters.length, completeChapters: b.chapters.filter(c => c.status === 'complete').length,
        lessons: lessons.length, flashcards: b.practice.cards.length, quiz: b.practice.quiz.length,
        scenarios: b.practice.scenarios.length, actions: b.contracts.actions.length
      },
      integrity: {
        manifestFormat: cur.manifest.format,
        bundles: Object.fromEntries(cur.languages.map(l => [`academy.${l}.json`, cur.manifest.files[`academy.${l}.json`].sha256]))
      }
    });
  });

  server.registerTool('list_chapters', {
    title: 'List chapters',
    description: 'All chapters with status (complete or placeholder), objectives, topics and lesson ids. Placeholder chapters have objectives but no lessons yet.',
    inputSchema: z.object(base).strict(),
    annotations: READ_ONLY
  }, async ({ lang }) => {
    const b = B(lang);
    return ok({
      ...meta(b),
      chapters: b.chapters.map(c => ({
        n: c.n, id: c.id, status: c.status, title: c.title, objectives: c.objectives, topics: c.topics,
        lessons: (c.lessons ?? []).map(l => ({ id: l.id, title: l.title, minutes: l.minutes }))
      }))
    });
  });

  server.registerTool('get_lesson', {
    title: 'Get lesson',
    description: 'One lesson as Markdown with its chapter and source references. Callouts such as [!experimental] or [!planned] carry the maturity of a statement and must be kept when teaching.',
    inputSchema: z.object({ ...base, lessonId: id.describe('Lesson id, e.g. "0.1" (see list_chapters)') }).strict(),
    annotations: READ_ONLY
  }, async ({ lang, lessonId }) => {
    const b = B(lang);
    for (const c of b.chapters) {
      const l = (c.lessons ?? []).find(x => x.id === lessonId);
      if (l) {
        return ok({
          ...meta(b),
          chapter: { n: c.n, id: c.id, title: c.title },
          lesson: { id: l.id, title: l.title, minutes: l.minutes, markdown: l.markdown, sources: l.sources },
          references: l.sources.map(s => b.sources.find(x => x.id === s)).filter(Boolean)
        });
      }
    }
    return fail(`Unknown lessonId "${lessonId}". Known: ${known(b.chapters.flatMap(c => (c.lessons ?? []).map(l => l.id)))}.`);
  });

  server.registerTool('get_flashcards', {
    title: 'Get flashcards',
    description: 'Flashcards (front and back), optionally for one chapter.',
    inputSchema: z.object({ ...base, chapter: chapterNo.optional() }).strict(),
    annotations: READ_ONLY
  }, async ({ lang, chapter }) => {
    const b = B(lang);
    if (chapter !== undefined && !chapterExists(b, chapter)) return fail(`Unknown chapter ${chapter}. Known: ${known(b.chapters.map(c => c.n))}.`);
    return ok({ ...meta(b), chapter: chapter ?? null, cards: b.practice.cards.filter(c => chapter === undefined || c.chapter === chapter) });
  });

  server.registerTool('get_quiz', {
    title: 'Get quiz questions',
    description: 'Multiple-choice questions with options, the correct option id and the explanation, optionally for one chapter or one question. Ask the learner before revealing the answer.',
    inputSchema: z.object({ ...base, chapter: chapterNo.optional(), questionId: id.optional().describe('Question id, e.g. "q01"') }).strict(),
    annotations: READ_ONLY
  }, async ({ lang, chapter, questionId }) => {
    const b = B(lang);
    if (chapter !== undefined && !chapterExists(b, chapter)) return fail(`Unknown chapter ${chapter}. Known: ${known(b.chapters.map(c => c.n))}.`);
    if (questionId !== undefined && !b.practice.quiz.some(q => q.id === questionId)) return fail(`Unknown questionId "${questionId}". Known: ${known(b.practice.quiz.map(q => q.id))}.`);
    const questions = b.practice.quiz.filter(q => (chapter === undefined || q.chapter === chapter) && (questionId === undefined || q.id === questionId));
    return ok({ ...meta(b), questions });
  });

  server.registerTool('get_scenario', {
    title: 'Get scenario',
    description: 'Operator scenarios: without scenarioId a list (id, chapter, title); with scenarioId the situation, options, correct option id and explanation. Ask the learner before revealing the answer.',
    inputSchema: z.object({ ...base, scenarioId: id.optional().describe('Scenario id, e.g. "s01"') }).strict(),
    annotations: READ_ONLY
  }, async ({ lang, scenarioId }) => {
    const b = B(lang);
    const all = b.practice.scenarios;
    if (scenarioId === undefined) return ok({ ...meta(b), scenarios: all.map(s => ({ id: s.id, chapter: s.chapter, title: s.title })) });
    const s = all.find(x => x.id === scenarioId);
    return s ? ok({ ...meta(b), scenario: s }) : fail(`Unknown scenarioId "${scenarioId}". Known: ${known(all.map(x => x.id))}.`);
  });

  server.registerTool('get_action_contract', {
    title: 'Get action contract',
    description: 'Lifecycle actions as contracts (prerequisites, outcome, invariants, validation) with the adapters and their command mappings exactly as recorded. A command exists only where a mapping is verified; never derive or invent one. Without actionId a list of all actions.',
    inputSchema: z.object({ ...base, actionId: id.optional().describe('Action id, e.g. "mgmt-init"') }).strict(),
    annotations: READ_ONLY
  }, async ({ lang, actionId }) => {
    const b = B(lang);
    const { phases, adapters, actions } = b.contracts;
    if (actionId === undefined) {
      return ok({ ...meta(b), phases, adapters, actions: actions.map(a => ({ id: a.id, phase: a.phase, role: a.role, maturity: a.maturity, title: a.title })) });
    }
    const a = actions.find(x => x.id === actionId);
    if (!a) return fail(`Unknown actionId "${actionId}". Known: ${known(actions.map(x => x.id))}.`);
    return ok({ ...meta(b), phase: phases.find(p => p.id === a.phase) ?? null, adapters, action: a });
  });

  server.registerTool('get_maturity', {
    title: 'Get maturity register',
    description: 'What really exists: maturity levels, the capability register with maturity per capability, runtime releases (qualified or not), lab levels and the release binding for practical labs.',
    inputSchema: z.object(base).strict(),
    annotations: READ_ONLY
  }, async ({ lang }) => {
    const b = B(lang);
    return ok({ ...meta(b), releaseBinding: b.releaseBinding, maturityLevels: b.maturityLevels, capabilities: b.capabilities, releases: b.releases, labLevels: b.labLevels });
  });

  server.registerTool('get_references', {
    title: 'Get references',
    description: 'Source references (provenance) of the curriculum, all or selected by id.',
    inputSchema: z.object({ ...base, sourceIds: z.array(id).min(1).max(50).optional().describe('Source ids, e.g. ["ok-lab-a651bf3"]') }).strict(),
    annotations: READ_ONLY
  }, async ({ lang, sourceIds }) => {
    const b = B(lang);
    if (sourceIds === undefined) return ok({ ...meta(b), sources: b.sources });
    const unknown = sourceIds.filter(s => !b.sources.some(x => x.id === s));
    if (unknown.length) return fail(`Unknown sourceIds: ${unknown.join(', ')}. Known: ${known(b.sources.map(x => x.id))}.`);
    return ok({ ...meta(b), sources: sourceIds.map(s => b.sources.find(x => x.id === s)) });
  });

  return server;
}
