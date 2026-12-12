/* Portable progress: converts between the browser's internal store (okot.v1, unchanged since v0.1) and the
   exchange format openkubes.academy/progress/v1 (schemas/progress.schema.json). Self-reported only; never evidence.
   Used by the app and by tools/migrate-progress.mjs (Node). */
(function (root) {
  const V1 = 'openkubes.academy/progress/v1';
  function toV1(S, curriculum, updated) {
    const o = { schema: V1, curriculum: String(curriculum), lessons: {}, cards: {}, quiz: {}, scenarios: {}, activity: {} };
    if (updated) o.updated = updated;
    if (S.goal) o.settings = { dailyGoal: S.goal };
    for (const id in S.read || {}) o.lessons[id] = { read: S.read[id] };
    for (const id in S.cards || {}) o.cards[id] = { box: S.cards[id].b || 0, due: S.cards[id].due };
    for (const id in S.quiz || {}) { const r = S.quiz[id]; o.quiz[id] = { attempts: r.n || 0, correct: r.ok || 0 }; if (typeof r.last === 'boolean') o.quiz[id].last = r.last; }
    for (const id in S.scen || {}) o.scenarios[id] = { solved: S.scen[id] || null };
    const days = new Set([...Object.keys(S.days || {}), ...Object.keys(S.act || {})]);
    for (const d of [...days].sort()) {
      const a = (S.act || {})[d] || {};
      o.activity[d] = { points: (S.days || {})[d] || 0, lessons: a.l || 0, cards: a.c || 0, quiz: a.q || 0, scenarios: a.s || 0 };
    }
    return o;
  }
  function fromV1(o) {
    if (!o || o.schema !== V1) throw new Error('not progress/v1');
    const S = { v: 1, read: {}, cards: {}, quiz: {}, scen: {}, days: {}, act: {}, goal: (o.settings && o.settings.dailyGoal) || null };
    for (const id in o.lessons || {}) S.read[id] = o.lessons[id].read;
    for (const id in o.cards || {}) S.cards[id] = { b: o.cards[id].box, due: o.cards[id].due };
    for (const id in o.quiz || {}) { const r = o.quiz[id]; S.quiz[id] = { n: r.attempts, ok: r.correct }; if (typeof r.last === 'boolean') S.quiz[id].last = r.last; }
    for (const id in o.scenarios || {}) S.scen[id] = o.scenarios[id].solved || 0;
    for (const d in o.activity || {}) {
      const a = o.activity[d];
      if (a.points) S.days[d] = a.points;
      S.act[d] = { l: a.lessons || 0, c: a.cards || 0, q: a.quiz || 0, s: a.scenarios || 0 };
    }
    return S;
  }
  /* Accepts either format and returns the internal store, or throws. */
  function importAny(o) {
    if (o && o.schema === V1) return fromV1(o);
    if (o && o.v === 1 && typeof o.read === 'object') return o;
    throw new Error('unknown progress format');
  }
  const api = { V1, toV1, fromV1, importAny };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.academyProgress = api;
})(this);
