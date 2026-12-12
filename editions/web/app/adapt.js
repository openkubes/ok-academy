/* Maps a versioned academy bundle (dist/academy.<lang>.json) plus edition UI texts and config onto the
   view model the trainer app renders. The app itself never reads authoring files. Also used by tests (Node). */
(function (root) {
  function adapt(bundle, ui, config) {
    const idx = (opts, id) => opts.findIndex(o => o.id === id);
    const lessonBlock = b => b.t === 'note' ? (b.kind === 'tip' ? { t: 'note', tip: true, x: b.x } : { t: 'note', m: b.kind, x: b.x }) : b;
    return {
      ui: Object.assign({}, ui, { fig: bundle.diagrams.arch.labels }),
      meta: {
        title: 'OpenKubes Operator Trainer',
        version: config.webEdition, curriculum: bundle.versions.curriculum, stand: bundle.asOf, audience: ui.audience,
        dailyGoal: config.dailyGoal, points: config.points,
        maturity: bundle.maturityLevels.map(m => ({ id: m.id, label: m.label, text: m.text })),
        labLevels: bundle.labLevels.map(l => ({ id: l.id, name: l.name, text: l.text, status: l.status })),
        releaseBinding: bundle.releaseBinding
      },
      chapters: bundle.chapters.map(c => {
        const o = { n: c.n, title: c.title, objectives: c.objectives.map(x => x.text), topics: c.topics.map(x => x.text) };
        if (c.lessons) o.lessons = c.lessons.map(l => ({ id: l.id, title: l.title, min: l.minutes, blocks: l.blocks.map(lessonBlock) }));
        return o;
      }),
      actions: {
        adapters: bundle.contracts.adapters.map(a => ({ id: a.id, name: a.name, version: a.version, status: a.maturity, note: a.note })),
        phases: bundle.contracts.phases.map(p => p.label),
        actions: bundle.contracts.actions.map(a => {
          const cmd = {}, verified = {};
          for (const k in a.commands) { cmd[k] = a.commands[k].display; verified[k] = a.commands[k].verified ? a.commands[k].command : null; }
          return {
            id: a.id, phase: bundle.contracts.phases.find(p => p.id === a.phase).label, title: a.title, role: a.roleLabel,
            maturity: a.maturity, cmd, verified, pre: a.prerequisites, out: a.outcome, inv: a.invariants, val: a.validation
          };
        })
      },
      capabilities: bundle.capabilities.map(c => ({ area: c.area, name: c.name, m: c.maturity, note: c.note })),
      cards: bundle.practice.cards.map(c => ({ id: c.id, ch: c.chapter, f: c.front, b: c.back })),
      quiz: bundle.practice.quiz.map(q => ({ id: q.id, ch: q.chapter, q: q.question, o: q.options.map(o => o.text), a: idx(q.options, q.answer), e: q.explanation })),
      scenarios: bundle.practice.scenarios.map(s => ({ id: s.id, ch: s.chapter, title: s.title, sit: s.situation, o: s.options.map(o => o.text), a: idx(s.options, s.answer), e: s.explanation })),
      flow: bundle.diagrams.flow.lanes
    };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { adapt };
  else root.academyAdapt = adapt;
})(this);
