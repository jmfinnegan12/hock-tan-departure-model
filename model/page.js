// The Model page for this event. The maths is in model.js; the shared look and controls come from eventneutral.com/kit/v1.
fetch('inputs.json', { cache: 'no-cache' }).then((r) => r.json()).then((cfg) => {
  const M = window.TanModel.fromConfig(cfg);
  const pct1 = (v) => `${(v * 100).toFixed(1)}%`;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  let prm = clone(M.DEFAULTS);
  const base = M.run(M.DEFAULTS);
  const el = (tag, cls, parent, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; if (parent) parent.appendChild(n); return n; };
  const LABEL = { '2029-01-01': 'Before 2029', '2031-01-01': 'Before 2031', '2033-01-01': 'Before 2033' };

  // ---------- inputs ----------
  const root = document.getElementById('inputs');
  const fields = {};
  const ROWS = [
    { cat: 'Personal', k: 'retirement', label: 'Retirement or planned handover', max: { before: 10, after: 30 } },
    { k: 'other_personal', label: 'Family, another job, unexplained', max: { before: 5, after: 5 } },
    { cat: 'Company', k: 'severe_underperformance', label: 'Severe underperformance', max: { before: 50, after: 50 } },
    { k: 'out_given_underperformance', label: 'He is out, given severe underperformance', max: { before: 50, after: 50 } },
    { k: 'structure', label: 'Structure change: acquired, merged or split', max: { before: 5, after: 5 } },
    { cat: 'Scandal', k: 'scandal', label: 'Leaves given a scandal, personal or company', max: { before: 5, after: 5 } },
    { cat: 'Health', k: 'incapacity_per_year', label: 'Incapacity, per year', max: { before: 6, after: 6 } },
  ];
  const GROUPS = [
    { key: 'before', name: 'Before the award vests', note: 'Chance over the whole period to Nov 2, 2030, except incapacity.' },
    { key: 'after', name: 'After it vests', note: 'Chance per year.' },
  ];
  GROUPS.forEach((g) => {
    const sec = el('section', 'group', root);
    el('h3', '', sec, g.name);
    el('p', 'note', sec, g.note);
    ROWS.forEach((s) => {
      if (s.cat) el('h4', 'cat', sec, s.cat);
      const row = el('div', 'field', sec);
      el('div', 'name', row, s.label);
      const f = EN.sliderField({ value: prm[g.key][s.k] * 100, min: 0, max: 100, step: 0.1, unit: '%', sliderMax: s.max[g.key],
        label: `${g.name}: ${s.label}`, onChange: (v) => { prm[g.key][s.k] = v / 100; changed(); } });
      row.appendChild(f.range); row.appendChild(f.box.el);
      fields[`${g.key}.${s.k}`] = f;
    });
  });
  const resetBtn = document.getElementById('reset');
  resetBtn.textContent = `Reset to ${M.AS_OF} values`;
  resetBtn.addEventListener('click', () => { prm = clone(M.DEFAULTS); changed(); });

  // ---------- chance he has left, by date ----------
  const cc = EN.chart.frame(document.getElementById('curve'), (w) => (w < 560 ? 300 : 340), ({ svg, width, height }) => {
    svg.selectAll('*').remove();
    const R = M.run(prm);
    const m = { l: 44, r: 14, t: 34, b: 30 };
    const x = d3.scaleTime([new Date(M.START), new Date(M.END)], [m.l, width - m.r]);
    const ymax = Math.max(0.5, d3.max(R.curve, (d) => d.p) * 1.15);
    const y = d3.scaleLinear([0, ymax], [height - m.b, m.t]);
    svg.append('g').attr('transform', `translate(0,${height - m.b})`)
      .call(d3.axisBottom(x).tickValues(d3.range(2027, 2034).map((yr) => new Date(Date.UTC(yr, 0, 1)))).tickFormat(d3.timeFormat('%Y')).tickSizeOuter(0))
      .call((g) => g.selectAll('text').attr('font-size', 14).attr('fill', 'var(--ink-faint)'))
      .call((g) => g.selectAll('line,path').attr('stroke', 'var(--line)'));
    svg.append('g').attr('transform', `translate(${m.l},0)`)
      .call(d3.axisLeft(y).ticks(5).tickFormat(d3.format('.0%')).tickSize(-(width - m.l - m.r)))
      .call((g) => g.select('.domain').remove())
      .call((g) => g.selectAll('text').attr('font-size', 14).attr('fill', 'var(--ink-faint)'))
      .call((g) => g.selectAll('line').attr('stroke', 'var(--band)'));
    const xv = x(new Date(M.VEST));
    svg.append('line').attr('x1', xv).attr('x2', xv).attr('y1', m.t - 10).attr('y2', height - m.b).attr('stroke', 'var(--ink-faint)').attr('stroke-dasharray', '2 3');
    svg.append('text').attr('x', xv - 6).attr('y', m.t - 14).attr('text-anchor', 'end').attr('font-size', 14).attr('fill', 'var(--ink-soft)').text('Award vests');
    const line = d3.line().x((d) => x(new Date(d.t))).y((d) => y(d.p));
    const same = isDefault();
    if (!same) svg.append('path').datum(base.curve).attr('d', line).attr('fill', 'none').attr('stroke', 'var(--ink-faint)').attr('stroke-dasharray', '4 3').attr('stroke-width', 1.5);
    svg.append('path').datum(R.curve).attr('d', line).attr('fill', 'none').attr('stroke', 'var(--accent)').attr('stroke-width', 2.5);
    M.DATES.forEach((d) => {
      const xd = x(new Date(d)), p = R.at[d].p;
      svg.append('circle').attr('cx', xd).attr('cy', y(p)).attr('r', 4.5).attr('fill', 'var(--accent)');
      svg.append('text').attr('x', xd - 8).attr('y', y(p) - 10).attr('text-anchor', 'end').attr('font-size', 16).attr('font-weight', 650).attr('fill', 'var(--ink)').text(pct1(p));
    });
  });

  // ---------- where it comes from ----------
  const pick = document.getElementById('pick');
  let sel = M.DATES[0];
  M.DATES.forEach((d) => {
    const lab = el('label', '', pick);
    const inp = el('input', '', lab); inp.type = 'radio'; inp.name = 'pick'; inp.value = d; inp.checked = d === sel;
    lab.appendChild(document.createTextNode(LABEL[d]));
    inp.addEventListener('change', () => { sel = d; bc.redraw(); });
  });
  const bc = EN.chart.frame(document.getElementById('causes'), () => M.CAUSES.length * 40 + 8, ({ svg, width }) => {
    svg.selectAll('*').remove();
    const R = M.run(prm), B = base.at[sel].causes, C = R.at[sel].causes;
    const lw = width < 520 ? 150 : 250, vw = 62, bw = width - lw - vw;
    const xmax = Math.max(0.05, d3.max(M.CAUSES, (c) => Math.max(C[c.key], B[c.key])) * 1.1);
    const x = d3.scaleLinear([0, xmax], [0, bw]);
    M.CAUSES.forEach((c, i) => {
      const yy = i * 40 + 8;
      svg.append('text').attr('x', 0).attr('y', yy + 17).attr('fill', 'var(--ink)').attr('font-size', width < 520 ? 14 : 16).text(c.name);
      svg.append('rect').attr('x', lw).attr('y', yy + 2).attr('width', bw).attr('height', 22).attr('fill', 'var(--band)');
      svg.append('rect').attr('x', lw).attr('y', yy + 2).attr('width', Math.max(1, x(C[c.key]))).attr('height', 22).attr('fill', 'var(--accent)');
      if (Math.abs(C[c.key] - B[c.key]) > 1e-9) svg.append('line').attr('x1', lw + x(B[c.key])).attr('x2', lw + x(B[c.key]))
        .attr('y1', yy - 1).attr('y2', yy + 27).attr('stroke', 'var(--ink)').attr('stroke-dasharray', '3 2');
      svg.append('text').attr('x', width).attr('y', yy + 18).attr('text-anchor', 'end').attr('fill', 'var(--ink)')
        .attr('font-size', 16).attr('font-weight', 650).text(pct1(C[c.key]));
    });
  });

  function isDefault() {
    return ['before', 'after'].every((g) => Object.keys(M.DEFAULTS[g]).every((k) => Math.abs(prm[g][k] - M.DEFAULTS[g][k]) < 1e-12));
  }
  function changed() {
    GROUPS.forEach((g) => ROWS.forEach((s) => fields[`${g.key}.${s.k}`].set(prm[g.key][s.k] * 100)));
    const same = isDefault();
    resetBtn.disabled = same;
    document.getElementById('legend').hidden = same;
    document.getElementById('legend2').hidden = same;
    cc.redraw(); bc.redraw();
  }
  changed();
});
