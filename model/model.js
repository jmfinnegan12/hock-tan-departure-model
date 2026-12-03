// The maths for the Hock Tan departure model. Reads the config in inputs.json.
// Causes of departure, each a constant hazard within a period; death is a competing risk that ends the question without a Yes.
// Before the award vests the inputs are chances over the whole period (incapacity is per year); after it, per year.
(function () {
  const DAY = 86400000, YEAR = 365.25;
  const CAUSES = [
    { key: 'retirement', name: 'Retirement or handover', group: 'Personal' },
    { key: 'other_personal', name: 'Family, another job, unexplained', group: 'Personal' },
    { key: 'performance', name: 'Performance', group: 'Company' },
    { key: 'structure', name: 'Structure change', group: 'Company' },
    { key: 'scandal', name: 'Leaves given a scandal', group: 'Scandal' },
    { key: 'incapacity', name: 'Incapacity', group: 'Health' },
  ];
  // constant yearly hazard giving probability p over t years
  const rate = (p, t) => (p <= 0 ? 0 : -Math.log(1 - Math.min(p, 0.999999)) / t);

  function fromConfig(cfg) {
    const t0 = Date.parse(cfg.start), tv = Date.parse(cfg.vest), tEnd = Date.parse(cfg.end);
    const vestYears = (tv - t0) / DAY / YEAR;
    const DEFAULTS = JSON.parse(JSON.stringify({ before: cfg.before, after: cfg.after }));
    const deathAt = (t) => { for (const [d, q] of cfg.death.per_year) if (t < Date.parse(d)) return rate(q, 1); return rate(cfg.death.per_year[cfg.death.per_year.length - 1][1], 1); };

    function hazards(prm) {
      const b = prm.before, a = prm.after;
      const pre = {
        retirement: rate(b.retirement, vestYears),
        other_personal: rate(b.other_personal, vestYears),
        performance: rate(b.severe_underperformance * b.out_given_underperformance, vestYears),
        structure: rate(b.structure, vestYears),
        scandal: rate(b.scandal, vestYears),
        incapacity: rate(b.incapacity_per_year, 1),
      };
      const post = {
        retirement: rate(a.retirement, 1),
        other_personal: rate(a.other_personal, 1),
        performance: rate(a.severe_underperformance * a.out_given_underperformance, 1),
        structure: rate(a.structure, 1),
        scandal: rate(a.scandal, 1),
        incapacity: rate(a.incapacity_per_year, 1),
      };
      return { pre, post };
    }

    // daily steps; returns the curve and the share from each cause by each date
    function run(prm) {
      const H = hazards(prm);
      let S = 1, P = 0;
      const byCause = Object.fromEntries(CAUSES.map((c) => [c.key, 0]));
      const curve = [{ t: t0, p: 0 }];
      const at = {};
      const marks = cfg.dates.map((d) => Date.parse(d));
      const dt = 1 / YEAR;
      for (let t = t0; t < tEnd; t += DAY) {
        const h = t < tv ? H.pre : H.post;
        const hd = deathAt(t);
        let hs = 0;
        for (const c of CAUSES) { byCause[c.key] += S * h[c.key] * dt; hs += h[c.key]; }
        P += S * hs * dt;
        S *= Math.exp(-(hs + hd) * dt);
        const tn = t + DAY;
        if ((tn - t0) % (7 * DAY) === 0) curve.push({ t: tn, p: P });
        marks.forEach((m, i) => { if (tn >= m && !(cfg.dates[i] in at)) at[cfg.dates[i]] = { p: P, causes: Object.assign({}, byCause) }; });
      }
      curve.push({ t: tEnd, p: P });
      return { curve, at };
    }
    return { CAUSES, DEFAULTS, AS_OF: cfg.as_of, DATES: cfg.dates, START: t0, VEST: tv, END: tEnd, run };
  }
  window.TanModel = { fromConfig };
})();
