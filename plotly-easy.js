/*!
 * plotly-easy.js  -  Plotly.js charts written as plain HTML tags.
 *
 * SETUP (one line - Plotly itself is loaded for you):
 *
 *     <script src="plotly-easy.js"></script>
 *
 *   Want to use your own copy of Plotly instead of the CDN?
 *     <script src="plotly-easy.js" data-plotly="/js/plotly.min.js"></script>
 *
 * CHART TAGS
 *   <plotly-bar>      vertical bars          children: <bar name="" value="">
 *   <plotly-hbar>     horizontal bars        children: <bar name="" value="">
 *   <plotly-pie>      pie                    children: <slice name="" value="">
 *   <plotly-donut>    donut                  children: <slice name="" value="">
 *   <plotly-line>     one or more lines      children: <line name="" x="" y="">
 *   <plotly-scatter>  scatter plot           children: <dots name="" x="" y="">
 *   <plotly-bubble>   bubble plot            children: <bubble name="" x="" y="" size="">
 *
 *   Bar / slice / item are interchangeable, so you can switch a chart from
 *   <plotly-bar> to <plotly-pie> without touching the children.
 *
 * EXAMPLES
 *   <plotly-bar title="Score">
 *     <bar name="italy" value=90>
 *     <bar name="america" value=100>
 *     <bar name="new zealand" value=90>
 *   </plotly-bar>
 *
 *   <plotly-line title="Sales" smooth markers>
 *     <line name="2025" x="Jan,Feb,Mar" y="10,20,15">
 *     <line name="2026" data="Jan:12, Feb:25, Mar:30">     (same thing, pairs)
 *   </plotly-line>
 *
 *   <plotly-bubble title="Countries" max-size=70>
 *     <bubble name="Italy" x=10 y=20 size=50>
 *     <bubble name="Peru"  x=30 y=15 size=90>
 *   </plotly-bubble>
 *
 * OPTIONS ON THE CHART TAG (all optional)
 *   title="..."            chart title
 *   height=400             pixels, or any CSS size such as "50vh"   (default 400)
 *   x-title / y-title      axis titles (x = horizontal axis, y = vertical axis)
 *   x-range="0,100"        y-range="0,100"       fixed axis ranges
 *   x-type / y-type        category | date | log | linear
 *   colors="red|#00f|teal" colour list, separated by | or ,
 *   legend="off|top|bottom"
 *   theme="auto|light|dark" auto follows Bootstrap's data-bs-theme / the OS
 *   toolbar="off"          hide the hover toolbar (camera, zoom, ...)
 *   layout='{"...": ...}'  raw Plotly layout (JSON), merged in last
 *   config='{"...": ...}'  raw Plotly config (JSON)
 *
 *   bar / hbar:   show-values  stacked  sort="asc|desc"  one-color  horizontal
 *                 on <bar>: color="" group=""   (same group = one series, so
 *                 several groups give grouped bars, or stacked with "stacked")
 *   pie / donut:  show-values  show-labels  hole=0.5  center="Total"
 *   line:         smooth  markers  fill  stacked
 *                 on <line>: color="" dash="dot|dash|dashdot" width=3 markers smooth fill
 *   scatter:      size=10  symbol="circle|square|diamond|x"  opacity=.8
 *                 on <dots>: labels="a,b,c" (text next to each point)
 *   bubble:       max-size=60  labels  opacity=.75
 *
 * VALUES
 *   Lists are comma separated: x="1,2,3". If an item contains a comma, separate
 *   the whole list with | instead: x="Rome, IT|Lima, PE".
 *   Colours accept names, hex, Bootstrap names (primary, success, danger, ...)
 *   and CSS variables: color="var(--bs-teal)".
 *
 * NOTE: HTML does not allow self-closing custom tags, so the browser nests
 * <bar> inside <bar>. That is harmless here - the script reads them all.
 *
 * Charts redraw by themselves when their tags change (htmx swaps, JS edits)
 * and when the Bootstrap theme flips. To force a redraw: el.redraw().
 */
(function () {
  'use strict';
  if (window.PlotlyEasy) return;

  const SCRIPT = document.currentScript;
  const PLOTLY_SRC =
    (SCRIPT && SCRIPT.getAttribute('data-plotly')) ||
    'https://cdn.plot.ly/plotly-2.35.2.min.js';

  const XHTML = 'http://www.w3.org/1999/xhtml';
  const PALETTE = ['#4e79a7', '#f28e2b', '#e15759', '#76b7b2', '#59a14f',
                   '#edc948', '#b07aa1', '#ff9da7', '#9c755f', '#bab0ac'];
  const BOOTSTRAP = {
    primary: '#0d6efd', secondary: '#6c757d', success: '#198754',
    danger: '#dc3545', warning: '#ffc107', info: '#0dcaf0',
    light: '#f8f9fa', dark: '#212529'
  };

  /* ------------------------------------------------------------------ */
  /* tiny helpers                                                        */
  /* ------------------------------------------------------------------ */
  const has = (el, n) => el.hasAttribute(n);
  const get = (el, n, d) => (el.hasAttribute(n) ? el.getAttribute(n) : d);
  const flag = (el, n) =>
    el.hasAttribute(n) && !/^(false|0|no|off)$/i.test(el.getAttribute(n).trim());
  // a flag on the child tag wins over the same flag on the chart tag
  const opt = (el, host, n) => (el.hasAttribute(n) ? flag(el, n) : flag(host, n));
  const toNum = (v) => {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : null;
  };
  const nameOf = (el) =>
    el.getAttribute('name') ?? el.getAttribute('label') ?? el.getAttribute('title') ?? '';

  function list(str) {
    if (str == null) return [];
    str = String(str);
    const parts = str.split(str.includes('|') ? '|' : ',').map((s) => s.trim());
    if (parts.length && parts[parts.length - 1] === '') parts.pop();
    return parts;
  }
  const nums = (str) => list(str).map(toNum);
  const allNumeric = (parts) =>
    parts.length > 0 && parts.every((p) => p !== '' && Number.isFinite(Number(p)));
  const autoList = (str) => {
    const parts = list(str);
    return allNumeric(parts) ? parts.map(Number) : parts;
  };

  function merge(a, b) {
    for (const k in b) {
      if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) &&
          a[k] && typeof a[k] === 'object') merge(a[k], b[k]);
      else a[k] = b[k];
    }
    return a;
  }

  function jsonAttr(el, name) {
    const s = el.getAttribute(name);
    if (!s) return {};
    try { return JSON.parse(s); }
    catch (e) { throw new Error('the "' + name + '" attribute is not valid JSON (' + e.message + ')'); }
  }

  const cssSize = (v, d) => {
    v = String(v ?? d).trim();
    return /^\d+(\.\d+)?$/.test(v) ? v + 'px' : v;
  };

  function resolveColor(c, host) {
    if (!c) return undefined;
    c = String(c).trim();
    if (BOOTSTRAP[c.toLowerCase()]) return BOOTSTRAP[c.toLowerCase()];
    const m = c.match(/^var\(\s*(--[\w-]+)\s*\)$/);
    if (m) return getComputedStyle(host).getPropertyValue(m[1]).trim() || undefined;
    return c;
  }

  function palette(host) {
    const l = list(get(host, 'colors'));
    return l.length ? l.map((c) => resolveColor(c, host)) : PALETTE;
  }

  function isDark(host) {
    const t = (get(host, 'theme', 'auto') || 'auto').toLowerCase();
    if (t === 'dark') return true;
    if (t === 'light') return false;
    const holder = host.closest ? host.closest('[data-bs-theme]') : null;
    const bs = holder && holder.getAttribute('data-bs-theme');
    if (bs === 'dark') return true;
    if (bs === 'light') return false;
    return !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  }

  // Only elements the user wrote - never the SVG <line>s Plotly draws.
  const findAll = (host, sel) =>
    [...host.querySelectorAll(sel)].filter(
      (el) => !(host._box && host._box.contains(el)) && el.namespaceURI === XHTML
    );

  // x / y (and size) of one <line>, <dots> or <bubble>
  function readXY(el) {
    if (has(el, 'data')) {
      const rows = String(el.getAttribute('data')).split(',')
        .map((s) => s.trim()).filter(Boolean).map((s) => s.split(':').map((p) => p.trim()));
      const xs = rows.map((r) => r[0]);
      return {
        x: allNumeric(xs) ? xs.map(Number) : xs,
        y: rows.map((r) => toNum(r[1])),
        size: rows.map((r) => toNum(r[2]))
      };
    }
    let y = has(el, 'y') ? nums(el.getAttribute('y'))
          : has(el, 'values') ? nums(el.getAttribute('values')) : [];
    let x = has(el, 'x') ? autoList(el.getAttribute('x')) : y.map((_, i) => i + 1);
    return { x, y, size: [] };
  }

  /* ------------------------------------------------------------------ */
  /* shared layout                                                       */
  /* ------------------------------------------------------------------ */
  function baseLayout(host, pal) {
    const dark = isDark(host);
    const fg = dark ? '#dee2e6' : '#212529';
    const grid = dark ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.09)';
    const title = get(host, 'title');

    const axis = (letter) => {
      const a = { automargin: true, gridcolor: grid, zerolinecolor: grid, linecolor: grid };
      const t = get(host, letter + '-title');
      if (t) a.title = { text: t };
      const ty = get(host, letter + '-type');
      if (ty) a.type = ty;
      const r = nums(get(host, letter + '-range'));
      if (r.length === 2 && r.every((v) => v !== null)) a.range = r;
      return a;
    };

    const L = {
      autosize: true,
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: 'rgba(0,0,0,0)',
      font: {
        color: fg, size: 13,
        family: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
      },
      colorway: pal,
      margin: { l: 50, r: 20, t: title ? 55 : 20, b: 45 },
      xaxis: axis('x'),
      yaxis: axis('y')
    };
    if (title) L.title = { text: title, font: { size: 17 } };
    return { L, dark };
  }

  function applyLegend(L, host) {
    const v = String(get(host, 'legend', '')).trim().toLowerCase();
    if (!v) return;
    if (['off', 'false', 'none', 'no', 'hide'].includes(v)) { L.showlegend = false; return; }
    L.showlegend = true;
    if (v === 'bottom') {
      L.legend = { orientation: 'h', x: 0.5, xanchor: 'center', y: -0.25, yanchor: 'top' };
    } else if (v === 'top') {
      L.legend = { orientation: 'h', x: 0.5, xanchor: 'center', y: 1.02, yanchor: 'bottom' };
      L.margin.t += 35;
    }
  }

  /* ------------------------------------------------------------------ */
  /* chart builders: (host) -> { data, layout }                          */
  /* ------------------------------------------------------------------ */
  function readSlices(host) {
    return findAll(host, 'bar, slice, item')
      .map((el) => ({
        name: nameOf(el),
        value: toNum(el.getAttribute('value')),
        color: resolveColor(el.getAttribute('color'), host),
        group: el.getAttribute('group') || '',
        el
      }))
      .filter((i) => {
        if (i.value === null) console.warn('plotly-easy: skipped a tag without a numeric value', i.el);
        return i.value !== null;
      });
  }

  function buildBar(host, kind) {
    const pal = palette(host);
    const { L } = baseLayout(host, pal);
    const horizontal = kind === 'hbar' || flag(host, 'horizontal');
    const stacked = flag(host, 'stacked');
    const showValues = flag(host, 'show-values');

    const items = readSlices(host);
    const sort = get(host, 'sort');
    if (sort === 'asc') items.sort((a, b) => a.value - b.value);
    else if (sort === 'desc') items.sort((a, b) => b.value - a.value);

    const groups = new Map();
    for (const it of items) {
      if (!groups.has(it.group)) groups.set(it.group, []);
      groups.get(it.group).push(it);
    }
    const grouped = !(groups.size === 1 && groups.has(''));

    const data = [...groups].map(([g, rows]) => {
      const names = rows.map((r) => r.name);
      const vals = rows.map((r) => r.value);
      const nameKey = horizontal ? 'y' : 'x';
      const valKey = horizontal ? 'x' : 'y';
      const t = {
        type: 'bar',
        name: g,
        orientation: horizontal ? 'h' : 'v',
        [nameKey]: names,
        [valKey]: vals,
        showlegend: grouped,
        hovertemplate: '<b>%{' + nameKey + '}</b><br>%{' + valKey + '}<extra>' +
                       String(g).replace(/[<>]/g, '') + '</extra>'
      };
      if (!grouped) {
        const first = rows.find((r) => r.color);
        t.marker = {
          color: flag(host, 'one-color')
            ? (first ? first.color : pal[0])
            : rows.map((r, i) => r.color || pal[i % pal.length])
        };
      } else {
        const c = rows.find((r) => r.color);
        if (c) t.marker = { color: c.color };
      }
      if (showValues) {
        t.text = vals.map((v) => v.toLocaleString());
        t.textposition = stacked ? 'auto' : 'outside';
        t.cliponaxis = false;
      }
      return t;
    });

    L.barmode = stacked ? 'stack' : 'group';
    L.bargap = 0.25;
    L.showlegend = grouped;
    const nameAxis = horizontal ? L.yaxis : L.xaxis;
    nameAxis.type = nameAxis.type || 'category';
    if (horizontal) L.yaxis.autorange = 'reversed';   // first bar on top
    applyLegend(L, host);
    return { data, layout: L };
  }

  function buildPie(host, kind) {
    const pal = palette(host);
    const { L, dark } = baseLayout(host, pal);
    const items = readSlices(host).filter((i) => i.value >= 0);

    const holeAttr = toNum(get(host, 'hole'));
    const hole = Math.min(0.9, Math.max(0, holeAttr ?? (kind === 'donut' ? 0.5 : 0)));

    const info = [];
    if (flag(host, 'show-labels')) info.push('label');
    info.push(flag(host, 'show-values') ? 'value' : 'percent');

    const t = {
      type: 'pie',
      labels: items.map((i) => i.name),
      values: items.map((i) => i.value),
      hole,
      sort: false,
      direction: 'clockwise',
      automargin: true,
      textinfo: info.join('+'),
      marker: {
        colors: items.map((it, i) => it.color || pal[i % pal.length]),
        line: { color: dark ? '#212529' : '#ffffff', width: 2 }
      },
      hovertemplate: '<b>%{label}</b><br>%{value} (%{percent})<extra></extra>'
    };

    const center = get(host, 'center');
    if (center) {
      L.annotations = [{
        text: center, showarrow: false, x: 0.5, y: 0.5,
        xref: 'paper', yref: 'paper', font: { size: 22 }
      }];
    }
    L.margin = { l: 20, r: 20, t: get(host, 'title') ? 55 : 20, b: 20 };
    applyLegend(L, host);
    return { data: items.length ? [t] : [], layout: L };
  }

  function buildLine(host) {
    const pal = palette(host);
    const { L } = baseLayout(host, pal);
    const stacked = flag(host, 'stacked');

    const data = findAll(host, 'line, series').map((el, i) => {
      const { x, y } = readXY(el);
      const color = resolveColor(el.getAttribute('color'), host);
      const t = {
        type: 'scatter',
        mode: opt(el, host, 'markers') ? 'lines+markers' : 'lines',
        name: nameOf(el) || 'Series ' + (i + 1),
        x, y,
        connectgaps: true,
        line: {
          width: toNum(get(el, 'width')) ?? 2.5,
          dash: get(el, 'dash', 'solid'),
          shape: opt(el, host, 'smooth') ? 'spline' : 'linear'
        }
      };
      if (color) { t.line.color = color; t.marker = { color }; }
      if (stacked) t.stackgroup = 'one';
      else if (opt(el, host, 'fill')) t.fill = 'tozeroy';
      return t;
    }).filter((t) => t.y.length);

    L.hovermode = data.length > 1 ? 'x unified' : 'closest';
    applyLegend(L, host);
    return { data, layout: L };
  }

  function buildScatter(host) {
    const pal = palette(host);
    const { L } = baseLayout(host, pal);

    const data = findAll(host, 'dots, series').map((el, i) => {
      const { x, y } = readXY(el);
      const color = resolveColor(el.getAttribute('color'), host);
      const labels = has(el, 'labels') ? list(el.getAttribute('labels')) : null;
      const t = {
        type: 'scatter',
        mode: labels ? 'markers+text' : 'markers',
        name: nameOf(el) || 'Series ' + (i + 1),
        x, y,
        marker: {
          size: toNum(get(el, 'size', get(host, 'size'))) ?? 10,
          symbol: get(el, 'symbol', get(host, 'symbol', 'circle')),
          opacity: toNum(get(el, 'opacity', get(host, 'opacity'))) ?? 0.85
        }
      };
      if (labels) { t.text = labels; t.textposition = 'top center'; }
      if (color) t.marker.color = color;
      return t;
    }).filter((t) => t.y.length);

    applyLegend(L, host);
    return { data, layout: L };
  }

  function buildBubble(host) {
    const pal = palette(host);
    const { L, dark } = baseLayout(host, pal);

    const rows = findAll(host, 'bubble, series').map((el, i) => {
      const xy = readXY(el);
      let size = has(el, 'size') ? nums(el.getAttribute('size'))
               : has(el, 'value') ? nums(el.getAttribute('value'))
               : xy.size.some((s) => s !== null) ? xy.size : [];
      const n = xy.y.length;
      if (size.length === 1 && n > 1) size = Array(n).fill(size[0]);
      if (size.length !== n) size = Array(n).fill(20);
      size = size.map((s) => (s === null ? 0 : s));
      return { el, i, x: xy.x, y: xy.y, size };
    }).filter((r) => r.y.length);

    const maxSize = Math.max(1, ...rows.flatMap((r) => r.size));
    const maxPx = toNum(get(host, 'max-size')) ?? 60;
    const sizeref = (2 * maxSize) / (maxPx * maxPx);

    const data = rows.map((r) => {
      const { el } = r;
      const color = resolveColor(el.getAttribute('color'), host);
      const name = nameOf(el) || 'Bubble ' + (r.i + 1);
      let text = null;
      if (has(el, 'labels')) text = list(el.getAttribute('labels'));
      else if (flag(host, 'labels') && r.y.length === 1) text = [name];
      const t = {
        type: 'scatter',
        mode: text ? 'markers+text' : 'markers',
        name,
        x: r.x, y: r.y,
        marker: {
          size: r.size,
          sizemode: 'area',
          sizeref,
          sizemin: 4,
          opacity: toNum(get(el, 'opacity', get(host, 'opacity'))) ?? 0.75,
          line: { width: 1, color: dark ? '#212529' : '#ffffff' }
        },
        hovertemplate: '<b>%{fullData.name}</b><br>x: %{x}<br>y: %{y}<br>size: %{marker.size}<extra></extra>'
      };
      if (text) { t.text = text; t.textposition = 'top center'; }
      if (color) t.marker.color = color;
      return t;
    });

    applyLegend(L, host);
    return { data, layout: L };
  }

  const TAGS = {
    'plotly-bar': 'bar',
    'plotly-hbar': 'hbar',
    'plotly-pie': 'pie',
    'plotly-donut': 'donut',
    'plotly-doughnut': 'donut',
    'plotly-line': 'line',
    'plotly-lines': 'line',
    'plotly-scatter': 'scatter',
    'plotly-bubble': 'bubble'
  };
  const BUILD = {
    bar: buildBar, hbar: buildBar, pie: buildPie, donut: buildPie,
    line: buildLine, scatter: buildScatter, bubble: buildBubble
  };

  /* ------------------------------------------------------------------ */
  /* loading Plotly                                                      */
  /* ------------------------------------------------------------------ */
  let plotlyPromise = null;
  function loadPlotly() {
    if (window.Plotly) return Promise.resolve(window.Plotly);
    if (!plotlyPromise) {
      plotlyPromise = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = PLOTLY_SRC;
        s.onload = () => resolve(window.Plotly);
        s.onerror = () => {
          plotlyPromise = null;
          reject(new Error('could not load Plotly from ' + PLOTLY_SRC));
        };
        document.head.appendChild(s);
      });
    }
    return plotlyPromise;
  }

  /* ------------------------------------------------------------------ */
  /* the custom elements                                                 */
  /* ------------------------------------------------------------------ */
  const instances = new Set();
  const redrawAll = () => instances.forEach((el) => el.redraw());

  class PlotlyEasyElement extends HTMLElement {
    connectedCallback() {
      instances.add(this);
      if (!this._box) {
        this._box = document.createElement('div');
        this._box.className = 'pe-plot';
      }
      if (this._box.parentNode !== this) this.appendChild(this._box);

      // Re-draw when the user's tags change; ignore Plotly's own DOM edits.
      this._watch = new MutationObserver((muts) => {
        if (muts.some((m) => this._relevant(m))) this.redraw();
      });
      this._watch.observe(this, {
        childList: true, subtree: true, attributes: true, characterData: true
      });

      if (typeof ResizeObserver !== 'undefined') {
        this._resize = new ResizeObserver(() => {
          if (!this._drawn || !window.Plotly) return;
          try { window.Plotly.Plots.resize(this._box); } catch (e) { /* hidden */ }
        });
        this._resize.observe(this._box);
      }
      this.redraw();
    }

    disconnectedCallback() {
      instances.delete(this);
      if (this._watch) this._watch.disconnect();
      if (this._resize) this._resize.disconnect();
      if (this._drawn && window.Plotly) window.Plotly.purge(this._box);
      this._drawn = false;
    }

    _relevant(m) {
      const box = this._box;
      if (box.contains(m.target)) return false;
      if (m.type === 'childList' && m.target === this) {
        const nodes = [...m.addedNodes, ...m.removedNodes];
        if (nodes.length && nodes.every((n) => n === box)) return false;
      }
      return true;
    }

    redraw() {
      if (this._queued) return;
      if (document.readyState === 'loading') {
        if (!this._waiting) {
          this._waiting = true;
          document.addEventListener('DOMContentLoaded', () => {
            this._waiting = false;
            this.redraw();
          }, { once: true });
        }
        return;
      }
      this._queued = true;
      setTimeout(() => { this._queued = false; this._draw(); }, 10);
    }

    _message(text) {
      const box = this._box;
      if (this._drawn && window.Plotly) window.Plotly.purge(box);
      this._drawn = false;
      box.classList.add('pe-msg');
      box.textContent = text;
    }

    async _draw() {
      const box = this._box;
      try {
        const Plotly = await loadPlotly();
        if (!this.isConnected) return;

        const kind = this.constructor.kind;
        const spec = BUILD[kind](this, kind);
        if (!spec.data.length) {
          this._message('plotly-easy: no data yet. Add some tags inside <' +
                        this.localName + '>.');
          return;
        }

        if (box.classList.contains('pe-msg')) {
          box.classList.remove('pe-msg');
          box.textContent = '';
        }
        box.style.height = cssSize(get(this, 'height'), 400);
        merge(spec.layout, jsonAttr(this, 'layout'));

        const toolbar = String(get(this, 'toolbar', '')).toLowerCase();
        const config = {
          responsive: true,
          displaylogo: false,
          displayModeBar: toolbar === 'off' ? false : toolbar === 'on' ? true : 'hover',
          modeBarButtonsToRemove: ['lasso2d', 'select2d']
        };
        merge(config, jsonAttr(this, 'config'));

        await Plotly.react(box, spec.data, spec.layout, config);
        this._drawn = true;
      } catch (err) {
        console.error('plotly-easy:', err);
        this._message('plotly-easy: ' + err.message);
      }
    }
  }

  for (const [tag, kind] of Object.entries(TAGS)) {
    if (customElements.get(tag)) continue;
    customElements.define(tag, class extends PlotlyEasyElement {
      static get kind() { return kind; }
    });
  }

  /* ------------------------------------------------------------------ */
  /* styles + theme watching                                             */
  /* ------------------------------------------------------------------ */
  const names = Object.keys(TAGS);
  const style = document.createElement('style');
  style.textContent =
    names.join(',') + '{display:block;width:100%;position:relative}\n' +
    // the first data tag holds all the others (HTML nests them), so hiding
    // direct children hides every data tag; the chart box is left alone
    names.map((n) => n + '>:not(.pe-plot)').join(',') + '{display:none!important}\n' +
    '.pe-plot{width:100%}\n' +
    '.pe-msg{height:auto!important;padding:1rem;font:14px system-ui,sans-serif;' +
    'opacity:.65;border:1px dashed currentColor;border-radius:6px}';
  document.head.appendChild(style);

  new MutationObserver(redrawAll).observe(document.documentElement, {
    attributes: true, subtree: true, attributeFilter: ['data-bs-theme']
  });
  if (window.matchMedia) {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) mq.addEventListener('change', redrawAll);
    else if (mq.addListener) mq.addListener(redrawAll);
  }

  window.PlotlyEasy = { version: '1.0.0', redrawAll, _build: BUILD };
})();
