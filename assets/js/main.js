/* Ultrafast-Bench: cost scatter, leaderboard rows, results table, block-precision dot plot. */
(function () {
  "use strict";
  var D = window.UFB;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var f3 = function (v) { return v == null ? "—" : v.toFixed(3); };
  var COLOR = { prop: "var(--prop)", open: "var(--open)", human: "var(--ink)" };
  var STATUS = { pass: ["ok", "passed"], recheck: ["ok", "passed on re-verify"], fail: ["bad", "failed a gate"], diag: ["plan", "diagnostic"], selfcheck: ["plan", "self-check only"] };
  var CTX = ["1,242", "8,192", "32,768", "131,072"];
  /* reasoning effort is hidden by default: each model then shows its best verified run over all efforts;
     the "Show reasoning effort" toggle brings back the effort badges, the extra-effort points and sub-rows */
  var SHOW_EFF = false;
  var effortOf = function (e) { return (D.effortRuns || []).filter(function (s) { return s.model === e.model && s.harness === e.harness; }); };
  var bestOf = function (e) {
    return [e].concat(effortOf(e)).reduce(function (b, c) {
      var cv = c.status === "pass" || c.status === "recheck", bv = b.status === "pass" || b.status === "recheck";
      return (cv && !bv) || (cv === bv && c.speedup > b.speedup) ? c : b;
    });
  };
  /* with reasoning effort shown, each model is headed by its highest-effort run (max > high > medium): that run is the
     board row and the full-size labelled point; the lower efforts become sub-rows and smaller points */
  var EORD = { medium: 0, high: 1, xhigh: 2, max: 3 };
  var groupOf = function (a) { return [a].concat(effortOf(a)).sort(function (x, y) { return (EORD[y.effort] || 0) - (EORD[x.effort] || 0); }); };
  var agentOf = function (e) { return D.agents.filter(function (a) { return a.model === e.model && a.harness === e.harness; })[0] || e; };
  var othersOf = function (e) { return groupOf(agentOf(e)).filter(function (x) { return x !== e; }); };
  var sorted = function () { return D.agents.map(SHOW_EFF ? function (a) { return groupOf(a)[0]; } : bestOf).sort(function (a, b) { return b.speedup - a.speedup; }); };
  var extraRuns = function () { return SHOW_EFF ? D.agents.reduce(function (acc, a) { return acc.concat(groupOf(a).slice(1)); }, []) : []; };
  var isExtra = function (e) { return extraRuns().indexOf(e) >= 0; };
  /* point radius step down per effort level below the model's head run */
  var effDrop = function (e) { var h = groupOf(agentOf(e))[0]; return Math.max(0, (EORD[h.effort] || 0) - (EORD[e.effort] || 0)); };
  var rowId = function (e) { var i = D.agents.indexOf(e); return i >= 0 ? String(i) : "e" + D.effortRuns.indexOf(e); };

  /* equivalent tokens per second at the simulated acceptance length */
  var tps = function (ms) { return ms == null ? null : D.acceptLen / ms * 1000; };
  var fT = function (ms) { return ms == null ? "—" : Math.round(tps(ms)).toLocaleString("en-US"); };
  /* the TPS a row is ranked and drawn by. When <html data-ctx="avg"> is set, uses the arithmetic mean of the
     equivalent TPS over the four contexts (otherwise context 1,242). Accepts a 4-context ms array or one ms value. */
  var AVG = document.documentElement.getAttribute("data-ctx") === "avg";
  var tpsOf = function (ms) {
    if (ms == null) return null;
    if (!Array.isArray(ms)) return tps(ms);
    if (!AVG) return tps(ms[0]);
    var v = ms.filter(function (x) { return x != null; });
    return v.length ? v.reduce(function (a, x) { return a + tps(x); }, 0) / v.length : null;
  };
  /* a reference line's name is a link to the code it ran (first entry); the hover title lists every part */
  var nameLink = function (name, c) {
    if (!c || !c.length) return esc(name);
    return '<a href="' + c[0].u + '" target="_blank" rel="noopener"><title>' + esc("Code: " + c.map(function (l) { return l.t; }).join(" + ")) + '</title><tspan class="sc-code">' + esc(name) + "</tspan></a>";
  };
  var fTT = function (ms) { var t = tpsOf(ms); return t == null ? "—" : Math.round(t).toLocaleString("en-US"); };
  var TR = function (r) { return tpsOf(AVG && r.ms4 ? r.ms4 : r.ms); };   /* a rerun: 4-context times when known */
  var fCost = function (e) { return e.cost == null ? "cost n/a" : (e.costEst ? "≈ $" : "$") + (e.cost < 10 ? e.cost.toFixed(1) : Math.round(e.cost)); };
  /* asValid: verified open-weight runs included on the Pareto frontier and drawn at full strength */
  var verified = function (e) { return e.status === "pass" || e.status === "recheck" || !!e.asValid; };
  var faded = function (e) { return !!e.oldTask && !e.asValid; };
  var current = function (e) { return verified(e) && !faded(e); };   /* deprecated older-task results stay off the frontier */

  /* ---------- shared helpers for the two leaderboard views ---------- */
  var vcol = function (e) { return (D.vendorColor || {})[e.icon] || COLOR[e.group]; };
  var fTok = function (e) { var v = e.outTok * 1e6; return (e.outTokEst ? "≈ " : "") + (v / 1e6).toFixed(2) + "M"; };   /* one unit (millions, 2 decimals) so the digit places line up down the column */
  /* table cell for cost: whole-dollar values get an invisible ".0" so they share the decimal point of "$2.7" */
  var fCostCell = function (e) { var s = fCost(e); return e.cost != null && e.cost >= 10 ? s + '<span class="zp" aria-hidden="true">.0</span>' : s; };
  var fInt = function (e, k) { return e[k] == null ? "n/a" : (e.statsMin ? "≥ " : "") + e[k].toLocaleString("en-US"); };
  var harnessLabel = function (e) { return e.harness + (e.effort ? " · " + e.effort : ""); };
  var METRICS = {
    cost:     { label: "API-equivalent cost of the run", axis: "API-equivalent cost, USD (log scale)", eff: "at cheaper cost", get: function (e) { return e.cost; }, fmt: fCost,
                how: "How cost is counted",
                tip: "API-equivalent cost of the shown run: its logged token usage at list prices (Claude with 1-hour cache writes, Codex Sol with per-request context tiers, DeepSeek at peak prices). GPU, verification and subscription fees are not included; these are estimates, not invoices.",
                lo: 2.5, hi: 300, ticks: [[1, "$1"], [3, "$3"], [10, "$10"], [30, "$30"], [100, "$100"], [300, "$300"], [1000, "$1,000"]] },
    tok:      { label: "Output tokens", axis: "output tokens over the run (log scale)", eff: "with fewer tokens", get: function (e) { return e.outTok; }, fmt: fTok,
                how: "How output tokens are counted",
                tip: "Tokens the model generated over the run, thinking included; input and cached context are not counted.",
                lo: 0.1, hi: 2, ticks: [[0.1, "100k"], [0.2, "200k"], [0.5, "500k"], [1, "1M"], [2, "2M"], [3, "3M"], [5, "5M"]] },
    steps:    { label: "Agent steps", axis: "model calls over the run (log scale)", eff: "in fewer steps", get: function (e) { return e.steps; }, fmt: function (e) { return fInt(e, "steps"); },
                how: "How agent steps are counted",
                tip: "Model calls the agent made over the run, from each harness's own log; a resumed session counts once.",
                lo: 300, hi: 2000, ticks: [[200, "200"], [300, "300"], [500, "500"], [1000, "1,000"], [2000, "2,000"], [3000, "3,000"]] },
    variants: { label: "Variants tested", axis: "candidate variants measured in A/B jobs (log scale)", eff: "with fewer variants", get: function (e) { return e.variants; }, fmt: function (e) { return fInt(e, "variants"); },
                how: "How variants are counted",
                tip: "Candidate versions timed against a baseline in the run's A/B jobs, summed over jobs; baselines are not counted.",
                lo: 1.5, hi: 700, ticks: [[2, "2"], [5, "5"], [10, "10"], [20, "20"], [50, "50"], [100, "100"], [200, "200"], [500, "500"]] }
  };

  /* ---------- scatter: speed against one cost dimension ---------- */
  var L10N = function (str) { var d = window.UFB_ZH; return (d && d[str]) || str.replace(/@hl$/, ""); };   /* "@hl" keys: highlight-note text, translated before it is measured */   /* zh pages load assets/js/i18n.zh.js */
  var curKey = "cost", curHor = "8h", SHOW_LR = false;   /* SHOW_LR: the red longer-run overlay (16 h / 24 h markers, capsule, caption), toggled by #sc-lr */
  function scatterCaseStudy(host, CS) {
    var axisNote = $("#sc-axis-note"), yTab = $(".lb-ytab"), note = $("#sc-missing");
    if (note) { note.hidden = true; note.textContent = ""; }
    var ctip = $("#sc-cost-tip"), pop = $("#sc-cost-pop");
    if (ctip) ctip.hidden = true;
    if (pop) pop.hidden = true;
    host.classList.remove("is-24h-soon");
    var NARROW = (host.clientWidth || 999) < 560, W = NARROW ? 400 : 780, T = yTab ? 18 : 26, H = axisNote ? 532 : 562, L = 56, B = H - (axisNote ? 26 : 56), R0 = W - 18, RAD = 13, IC = 14;
    var YLO = 500, YHI = Math.max(1100, Math.ceil((Math.max.apply(null, CS.checkpoints.map(function (c) { return tpsOf(c.ms) || 0; })) + 40) / 100) * 100);
    var totalH = CS.totalHours || 16;
    var XMAX = totalH <= 16.5 ? 16.8 : Math.ceil((totalH + 1) / 2) * 2;
    var X = function (h) { return L + (R0 - L) * (h / XMAX); };
    var Y = function (v) { return B - (B - T) * ((v - YLO) / (YHI - YLO)); };
    var hy = Y(tpsOf(D.human.ms)), hy0 = D.humanInit ? Y(tpsOf(D.humanInit.ms)) : null, sy = Y(tpsOf(D.starter));
    var col = CS.color || "#4285F4";
    var s = '<svg class="sc-svg sc-cs' + (NARROW ? " is-narrow" : "") + '" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(CS.model) + ' multi-segment case study: equivalent tokens per second against cumulative agent time in hours.">';
    s += '<defs><linearGradient id="sc-rg-hi" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef2ff"/><stop offset="1" stop-color="#f5f0ff"/></linearGradient><linearGradient id="sc-rg-lo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbf8f3"/><stop offset="1" stop-color="#f4efe8"/></linearGradient><pattern id="sc-hatch-gap" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="rgba(234,88,12,.10)"/><line x1="0" y1="0" x2="0" y2="7" stroke="rgba(234,88,12,.42)" stroke-width="2.2"/></pattern><pattern id="sc-hatch-hi" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="rgba(79,70,229,.16)" stroke-width="2"/></pattern><pattern id="sc-hatch-lo" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="rgba(100,116,139,.16)" stroke-width="2"/></pattern><filter id="sc-tagsh" x="-10%" y="-40%" width="120%" height="200%"><feDropShadow dx="0" dy="2" stdDeviation="2.4" flood-color="#312e81" flood-opacity=".12"/></filter></defs>';
    s += '<defs><filter id="psh" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="1.5" stdDeviation="2" flood-color="#0d0d0d" flood-opacity=".16"/></filter></defs>';
    /* Y gridlines */
    for (var v = YLO; v <= YHI; v += 100) {
      s += '<line x1="' + L + '" x2="' + R0 + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" stroke="#ededed"/>';
      if (Math.abs(Y(v) - hy) >= 14 && Math.abs(Y(v) - sy) >= 14 && (hy0 == null || Math.abs(Y(v) - hy0) >= 14)) {
        s += '<text class="tk" x="' + (L - 10) + '" y="' + (Y(v) + 4).toFixed(1) + '" text-anchor="end">' + v.toLocaleString("en-US") + "</text>";
      }
    }
    /* zones: above the human-agent line (hatched indigo) and below the starter line (hatched grey) */
    s += '<g class="sc-zones" pointer-events="none"><rect class="sc-zone-hi" x="' + L + '" y="' + T + '" width="' + (R0 - L) + '" height="' + Math.max(0, hy - T).toFixed(1) + '" fill="url(#sc-hatch-hi)"/>' +
      '<rect class="sc-zone-lo" x="' + L + '" y="' + sy.toFixed(1) + '" width="' + (R0 - L) + '" height="' + Math.max(0, B - sy).toFixed(1) + '" fill="url(#sc-hatch-lo)"/>' +
      '<line class="sc-ref-halo sc-ref-halo-hi" x1="' + L + '" x2="' + R0 + '" y1="' + (+hy).toFixed(1) + '" y2="' + (+hy).toFixed(1) + '"/>' +
      (hy0 != null ? '<line class="sc-ref-halo sc-ref-halo-mid" x1="' + L + '" x2="' + R0 + '" y1="' + (+hy0).toFixed(1) + '" y2="' + (+hy0).toFixed(1) + '"/>' : '') +
      '<line class="sc-ref-halo sc-ref-halo-lo" x1="' + L + '" x2="' + R0 + '" y1="' + (+sy).toFixed(1) + '" y2="' + (+sy).toFixed(1) + '"/></g>';
    s += '<text class="tk sc-ref-tk sc-ref-tk-hi" x="' + (L - 10) + '" y="' + (hy + 4).toFixed(1) + '" text-anchor="end">' + fTT(D.human.ms) + "</text>";
    if (hy0 != null) s += '<text class="tk sc-ref-tk sc-ref-tk-mid" x="' + (L - 10) + '" y="' + (hy0 + 4).toFixed(1) + '" text-anchor="end">' + fTT(D.humanInit.ms) + "</text>";
    s += '<text class="tk sc-ref-tk sc-ref-tk-lo" x="' + (L - 10) + '" y="' + (sy + 4).toFixed(1) + '" text-anchor="end">' + fTT(D.starter) + "</text>";
    /* X gridlines (linear hours, cleanly ending at max full tick without empty trailing column) */
    var stepH = XMAX > 20 ? 4 : 2;
    var maxTickH = Math.floor(totalH / stepH + 0.01) * stepH;
    for (var h = 0; h <= maxTickH; h += stepH) {
      var hx = X(h);
      if (h > 0) s += '<line x1="' + hx.toFixed(1) + '" x2="' + hx.toFixed(1) + '" y1="' + T + '" y2="' + B + '" stroke="#ededed"/>';
      var hiTk = (h === 8 || h === maxTickH);
      s += '<text class="tk' + (hiTk ? " sc-cs-tk-hi" : "") + '" x="' + hx.toFixed(1) + '" y="' + (B + 20) + '" text-anchor="middle">' + h + "h</text>";
    }
    s += '<line x1="' + L + '" x2="' + R0 + '" y1="' + B + '" y2="' + B + '" stroke="#cfcfcf"/>';
    /* compute checkpoint coordinates */
    var pts = CS.checkpoints.map(function (c, i) {
      var t = tpsOf(c.ms);
      return { c: c, idx: i, t: t, x: X(c.t), y: Y(t), tx: X(c.t), ty: Y(t) };
    });
    /* flat pale blue area + trajectory line (no gradient) */
    var lineD = "M" + pts.map(function (p) { return p.x.toFixed(1) + " " + p.y.toFixed(1); }).join(" L");
    var lastPt = pts[pts.length - 1];
    var areaD = lineD + " L" + lastPt.x.toFixed(1) + " " + B + " L" + pts[0].x.toFixed(1) + " " + B + " Z";
    s += '<g class="sc-pareto sc-cs-curve" pointer-events="none">';
    s += '<path class="pf-area" d="' + areaD + '"/>';
    /* subtle drop-guide from the 8h verified checkpoint down to the 8h tick */
    var pt8 = pts.filter(function (p) { return Math.abs(p.c.t - 8) < 0.2; })[0];
    if (pt8) s += '<line class="sc-cs-drop" x1="' + pt8.x.toFixed(1) + '" x2="' + pt8.x.toFixed(1) + '" y1="' + (pt8.y + RAD + 2).toFixed(1) + '" y2="' + B + '"/>';
    s += '<path class="pf-halo" d="' + lineD + '"/>';
    s += '<path class="pf-line" d="' + lineD + '"/>';
    s += "</g>";
    /* human reference lines */
    s += '<line class="sc-ref-line sc-ref-hi" x1="' + L + '" x2="' + R0 + '" y1="' + hy.toFixed(1) + '" y2="' + hy.toFixed(1) + '" pointer-events="none"/>';
    if (hy0 != null) s += '<line class="sc-ref-line sc-ref-mid" x1="' + L + '" x2="' + R0 + '" y1="' + hy0.toFixed(1) + '" y2="' + hy0.toFixed(1) + '" pointer-events="none"/>';
    s += '<line class="sc-ref-line sc-ref-lo" x1="' + L + '" x2="' + R0 + '" y1="' + sy.toFixed(1) + '" y2="' + sy.toFixed(1) + '" pointer-events="none"/>';
    /* direction cue in the open upper-left space */
    var dirX = L + 18, dirY = hy + 40;
    s += '<g class="sc-dir" pointer-events="none">' +
      '<g class="sc-dir-a" transform="translate(' + dirX + " " + dirY.toFixed(1) + ') scale(1.35)">' +
        '<path class="sc-dir-arr" d="M31 30C21 25 13.6 16.5 8.4 9.1"/>' +
        '<path class="sc-dir-head" d="M4.5 3.5 13.8 8.5 8.4 9.1 6 14.1Z"/>' +
      "</g>" +
      '<text class="sc-dir-t" x="' + (dirX + 52) + '" y="' + (dirY + 19).toFixed(1) + '">Faster Engine</text>' +
      '<text class="sc-dir-s" x="' + (dirX + 52) + '" y="' + (dirY + 36).toFixed(1) + '">in less time</text>' +
      "</g>";
    /* crosshair */
    s += '<g class="sc-xhair" hidden>' +
      '<line class="sc-xh-v" x1="0" y1="0" x2="0" y2="' + B + '"/>' +
      '<line class="sc-xh-h" x1="' + L + '" y1="0" x2="0" y2="0"/>' +
      '<circle class="sc-xh-dx" cx="0" cy="' + B + '" r="3.2"/>' +
      '<circle class="sc-xh-dy" cx="' + L + '" cy="0" r="3.2"/>' +
      "</g>";
    /* checkpoint nodes */
    s += '<g class="sc-pts">';
    pts.forEach(function (p) {
      var c = p.c, isVer = c.kind === "verified", isStart = c.kind === "starter", isFinal = p.idx === pts.length - 1;
      var r = isVer ? (isFinal ? RAD + 1.5 : RAD) : (isStart ? 5.5 : 7.5);
      p.r = r;
      var pcol = isStart ? "#4b5563" : col;
      var aria = c.name + " at " + c.t.toFixed(1) + "h: " + Math.round(p.t).toLocaleString("en-US") + " TPS (" + c.status + ")";
      s += '<g class="sc-pt sc-cs-pt' + (isVer ? " is-ver" : "") + (isFinal ? " is-final" : "") + '" data-idx="' + p.idx + '" tabindex="0" role="button" aria-label="' + esc(aria) + '"><g class="sc-pt-b">';
      if (isFinal) s += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (r + 5.5) + '" class="sc-cs-pulse" fill="' + pcol + '"/>';
      s += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (r + 5) + '" class="pt-glow" fill="none" stroke="' + pcol + '"/>';
      s += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (r + 6) + '" fill="transparent"/>';
      if (isVer) {
        s += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (r + 2.2) + '" class="pt-halo"/>';
        s += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + r + '" class="pt-ring" fill="#fff" stroke="' + pcol + '" stroke-width="' + (isFinal ? "2.4" : "2") + '" filter="url(#psh)"/>';
        s += '<image href="assets/img/' + CS.icon + '.svg" x="' + (p.x - IC / 2).toFixed(1) + '" y="' + (p.y - IC / 2).toFixed(1) + '" width="' + IC + '" height="' + IC + '"/>';
      } else {
        s += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (r + 2) + '" class="pt-halo"/>';
        s += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + r + '" class="pt-ring" fill="#fff" stroke="' + pcol + '" stroke-width="2.4" filter="url(#psh)"/>';
        s += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (isStart ? "2.2" : "2.8") + '" fill="' + pcol + '"/>';
      }
      s += "</g></g>";
    });
    s += "</g>";
    /* clean non-overlapping checkpoint labels + hero callout card for the final milestone */
    s += '<g class="sc-lbls">';
    pts.forEach(function (p) {
      var c = p.c, isVer = c.kind === "verified", isStart = c.kind === "starter", isFinal = p.idx === pts.length - 1;
      var tStr = c.t === 0 ? "0h" : c.t.toFixed(1) + "h";
      var tpsStr = Math.round(p.t).toLocaleString("en-US") + " TPS";
      if (isFinal) {
        var cw = 238, ch = 52, cx1, cx0, cy0;
        /* card to the left of the final point when it sits above the human line (room above it), otherwise below; phones: under the curve */
        if (hy - p.y > ch / 2 + 8) { cx1 = p.x - p.r - 14; cy0 = Math.min(p.y - ch / 2, hy - ch - 8); }
        else { cx1 = Math.min(R0 - 4, p.x + 18); cy0 = NARROW ? p.y + 150 : p.y + 52; }
        cx0 = cx1 - cw;
        var spStr = c.speedup.toFixed(2) + "×";
        var subLine = c.name + " · " + tStr + " · " + spStr + " · Verified";
        var pillW2 = 72, pillX2 = cx1 - 12 - pillW2;
        s += '<g class="sc-lbl sc-cs-lbl is-final sc-cs-card" data-idx="' + p.idx + '">';
        if (cy0 > p.y) s += '<line class="sc-cs-stem" x1="' + p.x.toFixed(1) + '" y1="' + (p.y + p.r + 3).toFixed(1) + '" x2="' + p.x.toFixed(1) + '" y2="' + cy0.toFixed(1) + '"/>';
        s += '<rect class="sc-cs-card-bg" x="' + cx0.toFixed(1) + '" y="' + cy0.toFixed(1) + '" width="' + cw + '" height="' + ch + '" rx="10" filter="url(#psh)"/>';
        s += '<text x="' + (cx0 + 13).toFixed(1) + '" y="' + (cy0 + 22).toFixed(1) + '" text-anchor="start" font-size="13" font-weight="700" fill="#1557e6" class="lbl lbl-name sc-cs-card-t">' + esc(CS.model) + '<tspan class="sc-cs-card-eff"> (' + esc(CS.effort) + ")</tspan></text>";
        s += '<rect class="sc-cs-tps-bg" x="' + pillX2.toFixed(1) + '" y="' + (cy0 + 8.5).toFixed(1) + '" width="' + pillW2 + '" height="19" rx="9.5"/>';
        s += '<text x="' + (pillX2 + pillW2 / 2).toFixed(1) + '" y="' + (cy0 + 21.5).toFixed(1) + '" text-anchor="middle" class="sc-cs-tps-t">' + esc(tpsStr) + "</text>";
        s += '<text x="' + (cx0 + 13).toFixed(1) + '" y="' + (cy0 + 40).toFixed(1) + '" text-anchor="start" font-size="10.5" fill="#64748b" class="lbl lbl-sub sc-cs-card-s">' + esc(subLine) + "</text>";
        s += "</g>";
        return;
      }
      var sub = isStart ? tStr + " · " + tpsStr : tStr + " · " + tpsStr + (NARROW && c.t > 12 && c.kind === "verified" ? "" : c.kind === "verified" ? " · Verified" : c.kind === "selfcheck" ? " · Self-check" : " · A/B");
      var lx, ly, anc;
      if (isStart) { lx = p.x + 14; ly = p.y - 18; anc = "start"; }
      else if (c.kind === "selfcheck") { lx = p.x + 14; ly = p.y + 20; anc = "start"; }
      else if (c.kind === "ab") { lx = p.x + 14; ly = p.y + 18; anc = "start"; }
      else if (Math.abs(c.t - 8) < 0.2) { lx = p.x + 18; ly = p.y + 20; anc = "start"; }
      else if (c.t > 12) { lx = p.x + 18; ly = p.y + 8; anc = "start"; }   /* late checkpoint: beside the point, under the rising curve */
      else { lx = p.x + 18; ly = p.y + 18; anc = "start"; }
      var lcol = isStart ? "#4b5563" : col;
      s += '<g class="sc-lbl sc-cs-lbl' + (isVer ? " is-ver" : "") + '" data-idx="' + p.idx + '">';
      s += '<text x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + anc + '" font-size="12" font-weight="' + (isVer ? "700" : "600") + '" fill="' + lcol + '" class="lbl lbl-name">' + esc(c.name) + "</text>";
      s += '<text x="' + lx.toFixed(1) + '" y="' + (ly + 14).toFixed(1) + '" text-anchor="' + anc + '" font-size="10.5" fill="#8a8a8a" class="lbl lbl-sub">' + esc(sub) + "</text>";
      s += "</g>";
    });
    s += "</g>";
    /* Human reference badges: Hybrid placed left-aligned so upper-right stays clear for the final (24 h) checkpoint; General stays right-aligned */
    var sgRefCS = function (y, rcol, cls, name, code, repo, ms, align) {
      var rr = RAD + 1, leftSide = align === "left";
      var cx = leftSide ? L + 22 : R0 - 18;
      var ico = '<circle cx="' + cx + '" cy="' + y.toFixed(1) + '" r="' + (rr + 3) + '" fill="transparent"/>' +
        '<circle cx="' + cx + '" cy="' + y.toFixed(1) + '" r="' + (rr + 2.4) + '" class="pt-halo"/>' +
        '<circle cx="' + cx + '" cy="' + y.toFixed(1) + '" r="' + rr + '" fill="#fff" stroke="' + rcol + '" stroke-width="2.4" filter="url(#psh)" class="sc-ref-ring"/>' +
        '<image href="assets/img/sglang.png" x="' + (cx - 9.5) + '" y="' + (y - 9.5).toFixed(1) + '" width="19" height="19"/>';
      if (code && code.length) {
        var tip = "Code: " + code.map(function (l) { return l.t; }).join(" + ");
        ico = '<a class="sc-ref-ico" href="' + code[0].u + '" target="_blank" rel="noopener" aria-label="' + esc(name + " — " + tip) + '"><title>' + esc(tip) + "</title>" + ico + "</a>";
      }
      if (NARROW) name = name.replace(/ \(.*\)$/, "");   /* phones: short pill, so the late checkpoints under the line stay clear */
      var tagTxt = NARROW ? name : name + " · " + fTT(ms) + " TPS", tw = tagTxt.length * 6.7 + 40;
      var rx = leftSide ? (cx + rr + 8) : (cx - rr - 10 - tw);
      var ix = rx + 10;
      var icoT = '<g class="sc-ref-tagi ' + cls + '-ic" transform="translate(' + ix.toFixed(1) + " " + (y - 7).toFixed(1) + ')"><circle cx="6" cy="3.6" r="2.6"/><path d="M1.2 13c.5-3.1 2.4-4.8 4.8-4.8s4.3 1.7 4.8 4.8"/>' +
        "" + "</g>";
      var subX = leftSide ? (rx + 6) : (rx + tw - 4), subAnc = leftSide ? "start" : "end";
      return '<rect class="sc-ref-tag ' + cls + '-tag" x="' + rx.toFixed(1) + '" y="' + (y - 11).toFixed(1) + '" width="' + tw.toFixed(1) + '" height="22" rx="11" fill="' + rcol + '"/>' +
        icoT + '<text x="' + (rx + tw / 2 + 10).toFixed(1) + '" y="' + (y + 4.2).toFixed(1) + '" text-anchor="middle" class="lbl sc-ref-tagt ' + cls + '-txt">' + nameLink(name, code) + (NARROW ? "" : '<tspan class="sc-ref-tagn"> · ' + fTT(ms) + " TPS</tspan>") + "</text>" +
        '<text x="' + subX.toFixed(1) + '" y="' + (y + 22).toFixed(1) + '" text-anchor="' + subAnc + '" class="lbl lbl-sub sc-ref-src">' + esc(repo) + "</text>" + ico;
    };
    s += '<g class="sc-refs">' +
      sgRefCS(hy, "#64748b", "sc-ref-n-hi", "Human expert (specialized)", D.human.code, "sgl-nvidia-mega · Oct 17 – Dec 10, 2026 (54 days)", D.human.ms, "left") +
      (hy0 != null ? sgRefCS(hy0, "#94a3b8", "sc-ref-n-mid", "Human expert (initial)", D.humanInit.code, "sgl-nvidia-mega · Oct 17, 2026 (Day 0)", D.humanInit.ms, "right") : "") +
      sgRefCS(sy, "#b8bec8", "sc-ref-n-lo", "Human expert (general)", D.starterCode, "sglang v0.5.21", D.starter, "right") +
      "</g>";
    host.innerHTML = s + '</svg><div class="sc-tip" hidden></div>';
    /* interactive hover & focus */
    var svgEl = host.querySelector(".sc-svg"), ptsLayer = host.querySelector(".sc-pts");
    var xhair = host.querySelector(".sc-xhair"), tip = host.querySelector(".sc-tip");
    var activeIdx = -1, moving = false;
    var clearHover = function () {
      if (moving || activeIdx < 0) return;
      activeIdx = -1;
      svgEl.classList.remove("has-hover");
      host.querySelectorAll(".sc-pt.is-hot, .sc-lbl.is-hot").forEach(function (n) { n.classList.remove("is-hot"); });
      if (xhair) xhair.setAttribute("hidden", "");
      if (tip) tip.hidden = true;
    };
    var setHover = function (idx) {
      if (idx === activeIdx || !pts[idx]) return;
      clearHover();
      activeIdx = idx;
      var p = pts[idx], c = p.c, pcol = c.kind === "starter" ? "#4b5563" : col;
      svgEl.classList.add("has-hover");
      var ptNode = host.querySelector('.sc-pt[data-idx="' + idx + '"]');
      var lblNode = host.querySelector('.sc-lbl[data-idx="' + idx + '"]');
      if (ptNode) {
        ptNode.classList.add("is-hot");
        if (ptsLayer && ptNode !== ptsLayer.lastElementChild) {
          moving = true; ptsLayer.appendChild(ptNode); moving = false;
        }
      }
      if (lblNode) lblNode.classList.add("is-hot");
      if (xhair) {
        var xv = xhair.querySelector(".sc-xh-v"), xh = xhair.querySelector(".sc-xh-h");
        var dx = xhair.querySelector(".sc-xh-dx"), dy = xhair.querySelector(".sc-xh-dy");
        xv.setAttribute("x1", p.tx.toFixed(1)); xv.setAttribute("x2", p.tx.toFixed(1)); xv.setAttribute("y1", p.ty.toFixed(1)); xv.setAttribute("stroke", pcol);
        xh.setAttribute("y1", p.ty.toFixed(1)); xh.setAttribute("y2", p.ty.toFixed(1)); xh.setAttribute("x2", p.tx.toFixed(1)); xh.setAttribute("stroke", pcol);
        dx.setAttribute("cx", p.tx.toFixed(1)); dx.setAttribute("fill", pcol);
        dy.setAttribute("cy", p.ty.toFixed(1)); dy.setAttribute("fill", pcol);
        xhair.removeAttribute("hidden");
      }
      if (tip) {
        var msRow = c.ms.length === 4 ? (f3(c.ms[0]) + " / " + f3(c.ms[3]) + " ms") : (f3(c.ms[0]) + " / " + f3(c.ms[c.ms.length - 1]) + " ms");
        var msLab = c.ms.length === 4 ? "1K / 128K" : "1K / 32K";
        var timeVal = c.commitT ? (c.t.toFixed(1) + "h (commit " + c.commitT.toFixed(1) + "h)") : (c.t === 0 ? "0.0h" : c.t.toFixed(2) + "h");
        tip.innerHTML =
          '<div class="sct-h"><img src="assets/img/' + (c.kind === "starter" ? "sglang.png" : CS.icon + ".svg") + '" alt="" width="16" height="16"><b>' + esc(c.name) + "</b>" +
          (c.commit ? '<span class="sct-eff">' + esc(c.commit) + "</span>" : "") + "</div>" +
          '<div class="sct-status">' + esc(c.status) + "</div>" +
          '<div class="sct-g">' +
            "<div><span>TPS</span><b>" + Math.round(p.t).toLocaleString("en-US") + "</b></div>" +
            "<div><span>Speedup</span><b>" + c.speedup.toFixed(3) + "×</b></div>" +
            "<div><span>Time</span><b>" + esc(timeVal) + "</b></div>" +
            "<div><span>" + msLab + "</span><b>" + esc(msRow) + "</b></div>" +
          "</div>" +
          (c.summary ? '<p class="sct-note">' + esc(c.summary) + "</p>" : "");
        tip.hidden = false;
        var sr = svgEl.getBoundingClientRect(), hr = host.getBoundingClientRect(), zf = (parseFloat(getComputedStyle(document.documentElement).zoom) || 1);
        var px = ((sr.left - hr.left) + (p.x / W) * sr.width) / zf;
        var py = ((sr.top - hr.top) + (p.y / H) * sr.height) / zf;
        var tw = tip.offsetWidth, th = tip.offsetHeight;
        var left = px + (p.x > W * 0.56 ? -(tw + 20) : 20);
        var top = py + (p.y < H * 0.36 ? 18 : -(th + 14));
        left = Math.max(4, Math.min(hr.width / zf - tw - 4, left));
        top = Math.max(4, Math.min(hr.height / zf - th - 4, top));
        tip.style.transform = "translate(" + Math.round(left) + "px," + Math.round(top) + "px)";
      }
    };
    host.querySelectorAll(".sc-pt, .sc-lbl").forEach(function (node) {
      var idx = Number(node.getAttribute("data-idx"));
      node.addEventListener("pointerenter", function () { setHover(idx); });
      node.addEventListener("pointerleave", function (ev) {
        var rel = ev.relatedTarget && ev.relatedTarget.closest && ev.relatedTarget.closest("[data-idx]");
        if (rel && Number(rel.getAttribute("data-idx")) === idx) return;
        clearHover();
      });
      if (node.classList.contains("sc-pt")) {
        node.addEventListener("focus", function () { var fv = true; try { fv = node.matches(":focus-visible"); } catch (err) {} if (fv) setHover(idx); });
        node.addEventListener("blur", clearHover);
      }
    });
    svgEl.addEventListener("pointerleave", clearHover);
    window.addEventListener("blur", clearHover);
    document.addEventListener("visibilitychange", clearHover);
    host.addEventListener("pointerdown", function () { var a = document.activeElement; if (a && a.closest && a.closest(".sc-pt")) a.blur(); });
  }
  var fontsHooked = false;
  /* ---------- scatter, notes off (2026-12-11): editorial layout. Main panel: speed vs agent cost of the 8 h run, the
     frontier as a soft blue line, open-weights region shaded under the first human engine (824). Side panel: the same
     Gemini 4 Neon run at 8 / 16 / 24 h. Right gutter: the two human engines, 54 days apart. ---------- */
  function scatterPlain(host, available, CS24, hl) {
    var NS = "http://www.w3.org/2000/svg";
    /* phones (< 560 px): the same layout on a narrower canvas, so it reads at phone size (2026-12-11) */
    var NW = (host.clientWidth || 999) < 560;
    var W = NW ? 468 : 1150, H = NW ? 700 : 576, L = NW ? 38 : 64, T = 22, B = H - (NW ? 78 : 70), XM = NW ? 300 : 790, S0 = NW ? 310 : 826, S1 = NW ? 362 : 950, G0 = NW ? 370 : 968, TKX = NW ? 5 : 12;
    var YLO = tpsOf(D.starter), YHI = 1150;   /* the starting point (545) is the floor: the x axis is the start line (2026-12-11) */
    var MK = curKey, MM = METRICS[MK], mg = MM.get;
    var mvals = available.filter(function (e) { return current(e) && !isExtra(e) && mg(e) > 0; }).map(mg);
    var xlo = Math.min.apply(null, mvals.concat([MM.lo * 1.2])) / 1.2, xhi = Math.max.apply(null, mvals.map(function (v) { return v * 1.15; }).concat([MM.hi]));
    var X = function (v) { return L + 16 + (XM - L - 16) * (Math.log(v) - Math.log(xlo)) / (Math.log(xhi) - Math.log(xlo)); };
    var Y = function (t) { return B - (B - T) * (t - YLO) / (YHI - YLO); };
    var hiT = tpsOf(D.human.ms), loT = D.humanInit ? tpsOf(D.humanInit.ms) : null;
    var main = available.filter(function (e) { return current(e) && !isExtra(e) && mg(e) > 0; });
    /* frontier: no other run is both cheaper and faster */
    var front = main.filter(function (a) { return !main.some(function (b) { return b !== a && mg(b) <= mg(a) && tpsOf(b.ms) > tpsOf(a.ms); }); })
      .sort(function (a, b) { return mg(a) - mg(b); });
    var isF = function (e) { return front.indexOf(e) >= 0; };
    /* the longer Gemini run: 8 h (= its main point), 16 h, 24 h */
    var cps = (CS24 && CS24.checkpoints || []).filter(function (c) { return c.ms && c.ms.length; });
    var base8 = main.filter(function (e) { return e.model === (CS24 && CS24.model); })[0];
    var cp16 = cps.filter(function (c) { return c.kind === "verified" && Math.abs(c.t - 16) < .3; })[0], cp24 = cps[cps.length - 1];
    var SX = function (h) { return S0 + (NW ? 14 : 32) + (S1 - S0 - (NW ? 28 : 64)) * (h - 8) / 16; };   /* narrow spread: the climb reads steep */
    var run = base8 && cp24 ? [[8, tpsOf(base8.ms), base8]].concat(cp16 ? [[16, tpsOf(cp16.ms), cp16]] : [], [[24, tpsOf(cp24.ms), cp24]]) : [];
    var fmt = function (t) { return Math.round(t).toLocaleString("en-US"); };
    var s = '<svg class="sc-svg sp-svg' + (NW ? " sp-nw" : "") + '" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Engine speed against agent cost for the 8-hour run; the Gemini 4 Neon run continued to 24 hours; human expert engines at 824 and 1,056 TPS, 54 days apart.">';
    s += '<defs><filter id="sp-sh" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="1" stdDeviation="1.6" flood-color="#0f172a" flood-opacity=".18"/></filter></defs>';
    /* open-weights region and section labels */
    if (loT) {
      /* the open-weights region tops out at the fastest open-weights run (its edge, not the 824 human line) */
      var openTop = Math.max.apply(null, main.filter(function (e) { return e.group === "open"; }).map(function (e) { return tpsOf(e.ms); }).concat([YLO]));
      s += '<rect class="sp-open" x="' + L + '" y="' + Y(openTop).toFixed(1) + '" width="' + (XM - L) + '" height="' + (B - Y(openTop)).toFixed(1) + '"/>';
      s += '<line class="sp-open-edge" x1="' + L + '" x2="' + XM + '" y1="' + Y(openTop).toFixed(1) + '" y2="' + Y(openTop).toFixed(1) + '"/>';
      /* the two groups named right at their boundary, each with an arrow pointing into its side */
      if (!hl) {   /* arrows start on the dashed boundary (dot) and point into each side */
        var eY = Y(openTop), axc = L + 20, cY = Y(loT) - 10, secC = function () { return '<circle class="sp-sec-dot" cx="' + axc + '" cy="' + eY.toFixed(1) + '" r="2.6"/><path class="sp-sec-ar" d="M' + axc + " " + (eY - 3).toFixed(1) + " V" + (cY - 9).toFixed(1) + " M" + (axc - 3.5) + " " + (cY - 5).toFixed(1) + " L" + axc + " " + (cY - 9.5).toFixed(1) + " L" + (axc + 3.5) + " " + (cY - 5).toFixed(1) + '"/>' +
          '<text class="sp-sec sp-sec-c" x="' + (axc + 10) + '" y="' + cY.toFixed(1) + '">' + L10N("CLOSED-SOURCE MODELS") + '</text>'; };   /* drawn once the markers are placed (2026-12-11) */
      }
      else s += '<text class="sp-sec" x="' + (L + 14) + '" y="' + (B - 14) + '">' + L10N("OPEN-WEIGHTS MODELS") + '</text>';
    }
    /* grid */
    var yt = [600, 700, 900, 1000];   /* 800 and 1,100 sat on top of the 824 / 1,056 reference ticks */
    yt.forEach(function (v) {
      s += '<line class="sp-grid" x1="' + L + '" x2="' + XM + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><line class="sp-grid" x1="' + S0 + '" x2="' + S1 + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/>';
      if (!(loT && Math.abs(Y(v) - Y(loT)) < 14) && !(Math.abs(Y(v) - Y(hiT)) < 14)) s += '<text class="sp-tk" x="' + (L - TKX) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + fmt(v) + "</text>";
    });
    MM.ticks.filter(function (t) { return t[0] >= xlo && t[0] <= xhi * 1.001; }).forEach(function (t) {
      s += '<line class="sp-grid" x1="' + X(t[0]).toFixed(1) + '" x2="' + X(t[0]).toFixed(1) + '" y1="' + T + '" y2="' + B + '"/>';
      s += '<text class="sp-tk" x="' + X(t[0]).toFixed(1) + '" y="' + (B + 22) + '" text-anchor="' + (NW && XM - X(t[0]) < 14 ? "end" : "middle") + '">' + t[1] + "</text>";   /* phones: the last cost tick ends at the segment edge, clear of 8h */
    });
    (NW ? [8, 24] : [8, 16, 24]).forEach(function (h) { s += '<text class="sp-tk' + (h === 24 ? " sp-tk-hi" : "") + '" x="' + SX(h) + '" y="' + (B + 22) + '" text-anchor="middle">' + h + "h</text>"; });
    s += '<line class="sp-axis" x1="' + L + '" x2="' + XM + '" y1="' + B + '" y2="' + B + '"/><line class="sp-axis" x1="' + S0 + '" x2="' + S1 + '" y1="' + B + '" y2="' + B + '"/>';
    /* x-axis title "Agent [cost ▾] for the 8-hour run →": only the metric word is the picker (laid out after render) */
    var XT = { cost: L10N("cost"), tok: L10N("output tokens"), steps: L10N("steps"), variants: L10N("variants tested") };
    s += '<g class="sp-xt"><text class="sp-at sp-xt-a" x="' + XM + '" y="' + (B + 50) + '">' + ((window.UFB_ZH && window.UFB_ZH["Agent@xt"]) || "Agent") + '</text>' +
      '<g class="sp-xsel" tabindex="0" role="button" aria-haspopup="listbox" aria-label="X axis metric: ' + esc(XT[MK] || MM.label) + '. Change it"><rect class="sp-xsel-bg" x="' + XM + '" y="' + (B + 33) + '" width="10" height="24" rx="7"/>' +
      '<path class="sp-xsel-u" d="M0 0"/><text class="sp-xsel-t" x="' + XM + '" y="' + (B + 50) + '">' + esc(XT[MK] || MM.label) + '</text><path class="sp-xsel-c" d="M0 0"/></g>' +
      '<text class="sp-at sp-xt-b" x="' + XM + '" y="' + (B + 50) + '" text-anchor="end">' + L10N("for the 8-hour run →") + '</text></g>';
    /* the x axis is two segments (2026-12-12): agent cost (8 h runs) | run time (the same Gemini run), each with its own title */
    s += '<text class="sp-at sp-xt2" x="' + ((S0 + S1) / 2) + '" y="' + (B + 50) + '" text-anchor="middle">' + L10N("Run time →") + '</text>' +
      '<text class="sp-xt2s" x="' + ((S0 + S1) / 2) + '" y="' + (B + (NW ? 64 : 66)) + '" text-anchor="middle">' + L10N("same Gemini 4 Neon run") + '</text>';
    s += '<text class="sp-at" x="' + (L + 8) + '" y="' + (T + 6) + '">' + L10N("Engine speed (tokens/s) ↑") + '</text>';   /* inside the empty top-left of the plot */
    /* human engines: two orange lines, orange ticks, right-gutter labels and the 54-day arrow */
    /* the optimisation start: stock SGLang, the engine every run begins from */
    /* round reference icon (SGLang, plus a person badge for the human engines): hover / focus opens the details */
    var refIco = function (y, kind, human) {
      var cx = G0 + 30, cy = +y + 5, col = human ? "#e8590c" : "#334155";
      return '<g class="sp-ri" data-ref="' + kind + '" tabindex="0" role="button" aria-label="Details">' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="15" fill="transparent"/><circle class="sp-ri-ring" cx="' + cx + '" cy="' + cy + '" r="12" stroke="' + col + '"/>' +
        (human ? '<g class="sp-ri-man" transform="translate(' + (cx - 7.2) + " " + (cy - 7.8) + ') scale(1.2)"><circle cx="6" cy="3.6" r="2.8"/><path d="M1 13c.5-3.2 2.5-5 5-5s4.5 1.8 5 5"/></g>'
               : '<g class="sp-ri-flag" transform="translate(' + (cx - 6) + " " + (cy - 7) + ')"><path d="M2 14V1.5 M2 2h8l-2 3 2 3H2"/></g>') + "</g>";
    };
    /* the 54-day arrow runs between the two SGLang logos, which sit at the right ends of the human lines (2026-12-11) */
    var LR = NW ? 7 : 10, AX = G0 + 6, GX = AX + LR + (NW ? 4 : 8);
    var stT = tpsOf(D.starter), ys = Y(stT).toFixed(1);
    var capT = function (x) { return '<line class="sp-start" x1="' + x + '" x2="' + x + '" y1="' + (+ys - 4) + '" y2="' + (+ys + 4) + '"/>'; };
    s += '<line class="sp-start" x1="' + L + '" x2="' + XM + '" y1="' + ys + '" y2="' + ys + '"/><line class="sp-start" x1="' + S0 + '" x2="' + S1 + '" y1="' + ys + '" y2="' + ys + '"/>' +
      capT(L) + capT(XM) + capT(S0) + capT(S1) +
      '<text class="sp-tk sp-tk-s" x="' + (L - TKX) + '" y="' + (+ys + 4) + '" text-anchor="end">' + fmt(stT) + "</text>" +
      '<text class="sp-hn sp-sn" x="' + GX + '" y="' + (+ys + 1) + '">' + L10N("Starting point") + '</text>';
    var hum = [[hiT, "current SOTA", D.human]].concat(loT ? [[loT, "initial", D.humanInit]] : []);
    hum.forEach(function (h) {
      var y = Y(h[0]).toFixed(1), d = (h[2].date || "").replace(/, \d{4}$/, "");
      s += '<line class="sp-hum" x1="' + L + '" x2="' + (AX - LR) + '" y1="' + y + '" y2="' + y + '"/>';
      /* SGLang logo at the line's end, on the 54-day arrow: hover / tap opens the engine's commit details (2026-12-11) */
      var lx = AX, lr = LR;
      s += '<g class="sp-ri sp-ri-sgl" data-ref="' + (h[1] === "current SOTA" ? "hi" : "mid") + '" tabindex="0" role="button" aria-label="' + esc(L10N("Human expert") + " · " + L10N(h[1])) + ': SGLang commit details">' +
        '<circle cx="' + lx + '" cy="' + y + '" r="' + (lr + 5) + '" fill="transparent"/><circle class="sp-ri-ring" cx="' + lx + '" cy="' + y + '" r="' + lr + '"/>' +
        '<image href="assets/img/sglang.png" x="' + (lx - lr * .72).toFixed(1) + '" y="' + (+y - lr * .72).toFixed(1) + '" width="' + (lr * 1.44).toFixed(1) + '" height="' + (lr * 1.44).toFixed(1) + '"/></g>';
      s += '<text class="sp-tk sp-tk-h" x="' + (L - TKX) + '" y="' + (+y + 4) + '" text-anchor="end">' + fmt(h[0]) + "</text>";
      s += 
        '<text class="sp-hn" x="' + GX + '" y="' + (+y + 1) + '">' + L10N("Human expert") + '</text>' +
        '<text class="sp-hs sp-hs-h" x="' + GX + '" y="' + (+y + (NW ? 15 : 18)) + '"><tspan class="sp-hk">' + (NW && h[1] === "current SOTA" ? "SOTA" : L10N(h[1])) + "</tspan> · " + esc(L10N(d)) + "</text>";
    });
    if (loT) {
      var ya = Y(hiT) + LR + 2, yb = Y(loT) - LR - 2, ax = AX;
      s += '<path class="sp-span" d="M' + ax + " " + (ya + 2) + "V" + yb + '"/><path class="sp-spanh" d="M' + (ax - 4.5) + " " + (ya + 9) + "L" + ax + " " + ya + "L" + (ax + 4.5) + " " + (ya + 9) + '"/>';
      s += '<text class="sp-days" x="' + (AX + LR + (NW ? 4 : 8)) + '" y="' + ((ya + yb) / 2 + 8).toFixed(1) + '">' + L10N("54 days") + '</text>';
    }
    /* frontier */
    /* frontier line: drawn after the markers are de-overlapped, through their drawn positions */
    /* points */
    var pts = main.map(function (e) { var x0 = X(mg(e)); return { e: e, x: x0, tx: x0, y: Y(tpsOf(e.ms)), r: NW ? 9 : 11, f: isF(e) }; });
    /* overlapping markers (same cost, close speed): slide the smaller / later one sideways, the frontier stays put */
    /* markers stay on their exact value; only where two would overlap, the lower-priority one is set off by the smallest
       step that clears it (any direction) and keeps a leader to a dot on its exact value. Priority: the run linked to the
       side panel (its link stays a straight line), then frontier points, then the rest */
    var linkY = null; pts.forEach(function (p) { if (p.e === base8 && run.length) linkY = p; });
    pts.forEach(function (p) { p.ty = p.y; });
    var order = pts.slice().sort(function (a, b) { return (b === linkY) - (a === linkY) || (b.f - a.f) || (a.y - b.y); });
    var placed = [];
    var clash = function (p, x, y) {
      if (placed.some(function (q) { return Math.hypot(x - q.x, y - q.y) < p.r + q.r + 3; })) return true;
      if (linkY && p !== linkY && x > linkY.x - p.r && Math.abs(y - linkY.y) < p.r + 4) return true;   /* off the link line */
      return x < L + p.r || x > S0 - p.r - 4 || y < T + p.r || y > B - p.r;
    };
    order.forEach(function (p) {
      if (clash(p, p.x, p.y)) {
        var done = false;
        /* sideways only: the speed (y) is the measured result and stays exact, so the ranking never changes */
        for (var dd = 2; dd <= 140 && !done; dd += 2) [1, -1].forEach(function (sg) {
          if (done) return; var nx = p.tx + sg * dd;
          if (!clash(p, nx, p.ty)) { p.x = nx; done = true; }
        });
      }
      placed.push(p);
    });
    var fpts = pts.filter(function (p) { return p.f; }).sort(function (a, b) { return a.tx - b.tx; });   /* through the exact values */
    if (fpts.length > 1) s += '<path class="sp-front" d="M' + fpts.map(function (p) { return p.tx.toFixed(1) + " " + p.ty.toFixed(1); }).join(" L") + '"/>';
    var obst = pts.map(function (p) { return [p.x - p.r - 2, p.y - p.r - 2, p.x + p.r + 2, p.y + p.r + 2]; });
    var lines = hum.map(function (h) { return Y(h[0]); });
    /* the "closed-source models" name is an obstacle too, so a crowded label never lands on it (2026-12-11) */
    if (loT && !hl && typeof cY === "number") {
      /* slide the name (and its arrow) right along the boundary until no marker sits on it */
      var cW = L10N("CLOSED-SOURCE MODELS").length * (NW ? 7.0 : 9.0), cBox = function () { return [axc - 6, cY - 12, axc + 10 + cW, cY + 4]; };
      var cHit = function (b) { return pts.some(function (p) { return b[0] < p.x + p.r + 2 && b[2] > p.x - p.r - 2 && b[1] < p.y + p.r + 2 && b[3] > p.y - p.r - 2 && !(b[0] > p.x + p.r && false); }) || pts.some(function (p) { return Math.abs(p.x - axc) < p.r + 4 && p.y > cY - 12 && p.y < eY + p.r; }); };
      var cY0 = cY, ok = false;
      for (var cdy = 0; cdy <= 70 && !ok; cdy += 14) for (axc = L + 20, cY = cY0 - cdy; axc + 10 + cW < XM - 30; axc += 4) if (!cHit(cBox())) { ok = true; break; }
      if (!ok) { axc = L + 20; cY = cY0; }
      s += secC();
      obst.push(cBox());
    }
    /* the side-panel run */
    var rp = run.map(function (q, k) { return { h: q[0], t: q[1], x: SX(q[0]), y: Y(q[1]), r: (NW ? 9 : 11) + 2 * k }; });   /* grows with time: 8 h, 16 h, 24 h */
    if (rp.length) {
      var m8 = pts.filter(function (p) { return p.e === base8; })[0];
      if (m8) {
        /* main-panel point -> the same run at 8 h in the side panel: one straight line at its speed (nothing sits on it) */
        var lx0 = m8.x + m8.r + 3, lx1 = rp[0].x - rp[0].r - 3, ly = m8.y;
        obst.push([lx0, ly - 4, lx1, ly + 4]);   /* labels keep off it */
        s += '<path class="sp-dot sp-link" d="M' + lx0.toFixed(1) + " " + ly.toFixed(1) + " H" + lx1.toFixed(1) + '"/>';
        s += '<path class="sp-link-h" d="M' + (lx1 - 7).toFixed(1) + " " + (ly - 4.5).toFixed(1) + " L" + lx1.toFixed(1) + " " + ly.toFixed(1) + " L" + (lx1 - 7).toFixed(1) + " " + (ly + 4.5).toFixed(1) + '"/>';
      }
      s += '<path class="sp-run" d="M' + rp.map(function (q) { return q.x.toFixed(1) + " " + q.y.toFixed(1); }).join(" L") + '"/>';
      rp.forEach(function (q, k) {
        var last = k === rp.length - 1, ic = Math.round(q.r * 1.2);
        s += '<g class="sp-rpt"><circle cx="' + q.x.toFixed(1) + '" cy="' + q.y.toFixed(1) + '" r="' + q.r + '" class="sp-ring' + (k ? " sp-ring-b" : " sp-ring-s") + '" filter="url(#sp-sh)"/>' +
          '<image href="assets/img/' + ((CS24 && CS24.icon) || "google") + '.svg" x="' + (q.x - ic / 2).toFixed(1) + '" y="' + (q.y - ic / 2).toFixed(1) + '" width="' + ic + '" height="' + ic + '"/></g>';
        s += '<text class="sp-hr' + (last ? " sp-hr-last" : "") + '" x="' + (q.x + q.r + 5).toFixed(1) + '" y="' + (q.y + 4).toFixed(1) + '">' + q.h + "h</text>";
        if (!last) {
          var vw = fmt(q.t).length * (NW ? 8 : 10), vc = [[q.x - q.r - 8, q.y - 10], [q.x - q.r - 8, q.y + 22], [q.x + vw / 2, q.y - q.r - 8]].map(function (c) { return [c[0], c[1], [c[0] - vw, c[1] - 14, c[0], c[1] + 2]]; });
          var vhit = function (b) { return pts.some(function (p) { return b[0] < p.x + p.r + 2 && b[2] > p.x - p.r - 2 && b[1] < p.y + p.r + 2 && b[3] > p.y - p.r - 2; }); };
          var vb = vc.filter(function (c) { return !vhit(c[2]); })[0] || vc[0];
          obst.push(vb[2]);
          s += '<text class="sp-rv sp-rv-mid" x="' + vb[0].toFixed(1) + '" y="' + vb[1].toFixed(1) + '" text-anchor="end">' + fmt(q.t) + "</text>";
        }   /* 8 h and 16 h: one quiet style, upper-left (clear of the incoming dashed link); only the 24 h value is big and blue (2026-12-11) */
        else s += '<text class="sp-rv sp-rv-big" x="' + (q.x - q.r - 8).toFixed(1) + '" y="' + (q.y - 8).toFixed(1) + '" text-anchor="end">' + fmt(q.t) + '</text><text class="sp-rn" x="' + (q.x - q.r - 8).toFixed(1) + '" y="' + (q.y + 10).toFixed(1) + '" text-anchor="end">' + esc(CS24.model) + "</text>";
      });
    }
    /* labels: greedy, frontier first; right, above, left, below */
    var hit = function (b) {
      if (b[0] < L + 2 || b[2] > S0 + 2 || b[1] < T - 6 || b[3] > B - 2) return true;
      if (lines.some(function (y) { return b[1] < y + 2 && b[3] > y - 2; })) return true;
      if (loT && !hl && ((b[0] < L + (NW ? 150 : 230) && b[1] < Y(loT) - 2 && b[3] > Y(loT) - 26) || (openBox && b[0] < openBox[2] && b[2] > openBox[0] && b[1] < openBox[3] && b[3] > openBox[1]) || (openStrip && b[0] < openStrip[2] && b[2] > openStrip[0] && b[1] < openStrip[3] && b[3] > openStrip[1]) || (b[0] < L + 26 && b[2] > L + 14 && b[3] > Y(loT) - 22 && b[1] < (typeof openTop === "number" ? Y(openTop) : 0)))) return true;   /* group names at the boundary */
      if (loT && hl && b[3] > B - 30 && b[0] < L + 196) return true;
      return obst.some(function (o) { return b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]; });
    };
    /* with the notes on, the two handwritten boundary lines (left end of the band) are reserved before the labels go down */
    if (hl) {
      var oT0 = main.filter(function (e) { return e.group === "open"; }).map(function (e) { return tpsOf(e.ms); }), cT0 = main.filter(function (e) { return e.group === "prop"; }).map(function (e) { return tpsOf(e.ms); });
      if (oT0.length && cT0.length) {
        var gT0 = Y(Math.min.apply(null, cT0)), gB0 = Y(Math.max.apply(null, oT0)), ptsOnly = obst.slice();
        var gw1 = NW ? 118 : 312, gw2 = NW ? 72 : 140, gh = NW ? 24 : 32;   /* narrow: smaller, shorter notes (2026-12-11) */
        var hitP = function (bb) { return bb[2] > XM - 2 || ptsOnly.some(function (o) { return bb[0] < o[2] && bb[2] > o[0] && bb[1] < o[3] && bb[3] > o[1]; }); };
        var g2dy = 0, gx0 = L + 12, g2ok = false;   /* below the band: the first clear spot, moving down a little on phones */
        for (gx0 = L + 12; gx0 < XM - gw2 - 6 && !g2ok; gx0 += 3) for (var dy0 = 0; dy0 <= (NW ? 40 : 0); dy0 += 4) { if (!hitP([gx0 - 3, gB0 + 2 + dy0, gx0 + gw2 + (NW ? 12 : 0), gB0 + gh + (NW ? 12 : 2) + dy0])) { g2ok = true; g2dy = dy0; break; } }
        if (g2ok) gx0 -= 3;
        if (!g2ok) { gx0 = L + 12; g2dy = 0; }
        var g2x0 = gx0, g1x0 = L + 12;
        if (NW) for (g1x0 = L + 6; g1x0 < XM - gw1; g1x0 += 3) { if (!hitP([g1x0 - 3, gT0 - gh - 2, g1x0 + gw1, gT0 - 2])) break; }
        obst.push([g1x0 - 6, gT0 - gh, g1x0 + gw1 + 6, gT0 - 2], [g2x0 - 3, gB0 + 2 + g2dy, g2x0 + gw2 + (NW ? 16 : 10), gB0 + gh + (NW ? 14 : 2) + g2dy]);   /* phone: includes the down arrow */
        if (NW) obst.push([XM - 180, Y(hiT) + 6, XM - 20, Y(hiT) + 58]);   /* the 24 h note sits under the human SOTA line */
      }
    }
    /* "open-weights" name just under the boundary at the right end of the main panel (arrow at the far right, text to its left) */
    var openBox = null, openStrip = null;
    if (loT && !hl && typeof openTop === "number") {
      var ow = NW ? 140 : 192, oy, hitP = function (bx) { return obst.some(function (o) { return bx[0] < o[2] && bx[2] > o[0] && bx[1] < o[3] && bx[3] > o[1]; }); };
      [20, 34, 48, 62, 76].some(function (dy) {   /* right end; drops a row when a marker sits there */
        oy = Y(openTop) + dy; openBox = [XM - ow - 26, oy - 15, XM - 2, oy + 5]; openStrip = [XM - 14, Y(openTop) + 3, XM - 4, oy];
        return !hitP(openBox) && !hitP(openStrip);
      });
      obst.push(openBox, openStrip);
      obst.push([L, Y(openTop) - 1.5, XM, Y(openTop) + 1.5]);   /* model names keep off the dashed closed/open boundary (2026-12-11) */
      if (openBox) {
        var eY2 = Y(openTop), axo = XM - 9;
        s += '<circle class="sp-sec-dot" cx="' + axo + '" cy="' + eY2.toFixed(1) + '" r="2.6"/><path class="sp-sec-ar" d="M' + axo + " " + (eY2 + 3).toFixed(1) + " V" + (oy - 1).toFixed(1) + " M" + (axo - 3.5) + " " + (oy - 5.5).toFixed(1) + " L" + axo + " " + (oy - 1).toFixed(1) + " L" + (axo + 3.5) + " " + (oy - 5.5).toFixed(1) + '"/>' +
          '<text class="sp-sec sp-sec-o" x="' + (axo - 10) + '" y="' + oy.toFixed(1) + '" text-anchor="end">' + L10N("OPEN-WEIGHTS MODELS") + '</text>';
      }
    }
    var lbl = [], lld = [];
    pts.map(function (p, i) { return i; }).sort(function (a, b) { return (pts[b].f - pts[a].f) || (pts[a].x - pts[b].x); }).forEach(function (i) {
      var p = pts[i], fs = NW ? 11 : 14, w = p.e.model.length * (NW ? 6.3 : 8.0), h = fs + 2, g = NW ? 4 : 6;
      var cands = [
        [p.x + p.r + g, p.y + fs * .35, "start"], [p.x, p.y - p.r - g, "middle"], [p.x - p.r - g, p.y + fs * .35, "end"], [p.x + 4, p.y - p.r - g, "start"], [p.x - 4, p.y - p.r - g, "end"], [p.x + p.r + g, p.y - 22, "start"], [p.x - p.r - g, p.y - 22, "end"], [p.x, p.y + p.r + fs + 2, "middle"],
        [p.x + p.r + g, p.y - 10, "start"], [p.x + p.r + g, p.y + 16, "start"], [p.x - p.r - g, p.y - 10, "end"], [p.x - p.r - g, p.y + 16, "end"],
        [p.x + 4, p.y - p.r - g, "start"], [p.x - 4, p.y - p.r - g, "end"], [p.x + 4, p.y + p.r + fs + 2, "start"], [p.x - 4, p.y + p.r + fs + 2, "end"],
        [p.x + p.r + g, p.y - 22, "start"], [p.x + p.r + g, p.y + 28, "start"]
      ];
      if (p.e.model === "GPT-6.2 Astra") cands.unshift([p.x + p.r + 4, p.y + p.r + fs - 1, "start"]);   /* off-frontier but close to it: name on the far side of the line (2026-12-11) */
      var box = function (c) { var x0 = c[2] === "start" ? c[0] : c[2] === "end" ? c[0] - w : c[0] - w / 2; return [x0 - 2, c[1] - fs + 1, x0 + w + 2, c[1] + 4]; };
      [-34, 34, -46, 46].concat(NW ? [-58, 58, -70, 70, -84, 84] : []).forEach(function (dy) { cands.push([p.x + p.r + g, p.y + dy, "start"], [p.x - p.r - g, p.y + dy, "end"], [p.x, p.y + dy + (dy < 0 ? 0 : fs), "middle"]); });
      var cost = function (b) {   /* fallback: least overlap with markers and placed labels */
        return obst.reduce(function (a, o, k) { return a + (k < pts.length ? 6 : 1) * Math.max(0, Math.min(b[2], o[2]) - Math.max(b[0], o[0])) * Math.max(0, Math.min(b[3], o[3]) - Math.max(b[1], o[1])); }, 0) + (b[0] < L || b[2] > S0 - 8 ? 1e6 : 0);   /* covering a marker costs more than touching a name */
      };
      var c = cands.filter(function (c) { return !hit(box(c)); })[0] || cands.slice().sort(function (u, v) { return cost(box(u)) - cost(box(v)); })[0];
      obst.push(box(c));
      /* phones: a name set well away from its marker gets a thin leader to it */
      var bc = box(c), nx = Math.max(bc[0], Math.min(p.x, bc[2])), ny = Math.max(bc[1], Math.min(p.y, bc[3])), nd = Math.hypot(nx - p.x, ny - p.y);
      if (NW && nd > p.r + 14) { var ux = (nx - p.x) / nd, uy = (ny - p.y) / nd; lld.push('<path class="sp-lbl-ld" data-idx="' + i + '" d="M' + (p.x + ux * (p.r + 1)).toFixed(1) + " " + (p.y + uy * (p.r + 1)).toFixed(1) + " L" + (nx - ux * 2).toFixed(1) + " " + (ny - uy * 2).toFixed(1) + '"/>'); }
      lbl[i] = '<text class="sc-lbl sp-lbl" data-idx="' + i + '" x="' + c[0].toFixed(1) + '" y="' + c[1].toFixed(1) + '" text-anchor="' + c[2] + '">' + esc(p.e.model) + "</text>";
    });
    /* a marker set off its value keeps a leader to a dot on the exact value, so the chart stays faithful */
    pts.forEach(function (p, i) {
      var dx = p.x - p.tx, dy = p.y - p.ty, dl = Math.hypot(dx, dy); if (dl < 1) return;
      var ex = p.x - dx / dl * (p.r + 1), ey = p.y - dy / dl * (p.r + 1);
      s += '<path class="sp-lead" data-idx="' + i + '" d="M' + p.tx.toFixed(1) + " " + p.ty.toFixed(1) + " L" + ex.toFixed(1) + " " + ey.toFixed(1) + '"/><circle class="sp-lead-dot" data-idx="' + i + '" cx="' + p.tx.toFixed(1) + '" cy="' + p.ty.toFixed(1) + '" r="3"/>';
    });
    s += '<g class="sc-pts">';
    pts.forEach(function (p, i) {
      var ic = NW ? 12 : 14;
      s += '<g class="sc-pt sp-pt' + (p.f ? " sp-pt-f" : "") + (p.e === base8 && rp.length ? " sp-pt-link" : "") + '" data-idx="' + i + '" tabindex="0"><circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (p.r + 6) + '" fill="transparent"/>' +
        '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + p.r + '" class="sp-ring' + (p.f ? " sp-ring-b" : "") + '" filter="url(#sp-sh)"/>' +
        '<image href="assets/img/' + p.e.icon + '.svg" x="' + (p.x - ic / 2).toFixed(1) + '" y="' + (p.y - ic / 2).toFixed(1) + '" width="' + ic + '" height="' + ic + '"/></g>';
    });
    /* ---- highlight notes (pen style) over the editorial layout: the closed / open boundary and the longer Gemini run ---- */
    var hlSvg = "";
    if (hl) {
      var hDefs = '<defs><filter id="sc-rough" filterUnits="userSpaceOnUse" x="-' + W + '" y="-' + H + '" width="' + 3 * W + '" height="' + 3 * H + '"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.4" xChannelSelector="R" yChannelSelector="G"/></filter>' +
        '<filter id="sc-rough2" filterUnits="userSpaceOnUse" x="-' + W + '" y="-' + H + '" width="' + 3 * W + '" height="' + 3 * H + '"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="21" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" xChannelSelector="R" yChannelSelector="G"/></filter>' +
        '<pattern id="sc-hatch-r" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><line x1="0" y1="0" x2="0" y2="7" stroke="#ef4444" stroke-width="1.3" stroke-opacity=".35" stroke-linecap="round"/></pattern></defs>';
      /* boundary: between the fastest open-weights run and the slowest closed run */
      var oT = main.filter(function (e) { return e.group === "open"; }).map(function (e) { return tpsOf(e.ms); }), cT = main.filter(function (e) { return e.group === "prop"; }).map(function (e) { return tpsOf(e.ms); });
      var gapSvg = "";
      if (oT.length && cT.length && Math.min.apply(null, cT) > Math.max.apply(null, oT)) {
        var gT = Y(Math.min.apply(null, cT)), gB = Y(Math.max.apply(null, oT)), g2x = typeof g2x0 === "number" ? g2x0 : L + 12;
        for (var gx = L + 12; false; gx += 6) { var gb2 = [gx - 4, gB + 4, gx + 150, gB + 34]; if (!obst.some(function (o) { return gb2[0] < o[2] && gb2[2] > o[0] && gb2[1] < o[3] && gb2[3] > o[1]; })) { g2x = gx; break; } }
        gapSvg = '<g class="sc-gap sc-hl">' +
          '<rect class="sc-gap-band" x="' + L + '" y="' + gT.toFixed(1) + '" width="' + (XM - L) + '" height="' + (gB - gT).toFixed(1) + '" fill="url(#sc-hatch-r)"/>' +
          '<path class="sc-gap-edge" d="M' + L + " " + gT.toFixed(1) + " H" + XM + '"/><path class="sc-gap-edge" d="M' + L + " " + gB.toFixed(1) + " H" + XM + '"/>' +
          '<text class="sc-gap-t" x="' + (typeof g1x0 === "number" ? g1x0 : L + 12) + '" y="' + (gT - (NW ? 6 : 9)).toFixed(1) + '">' + L10N(NW ? "Clear boundary: @hl" : "Clear boundary between @hl") + '<tspan class="sc-gap-em">' + L10N(NW ? "closed@hl" : "closed-source@hl") + '</tspan></text>' +
          '<text class="sc-gap-t sc-gap-t2" x="' + g2x + '" y="' + (gB + (NW ? 19 : 25) + (typeof g2dy === "number" ? g2dy : 0)).toFixed(1) + '">' + L10N(NW ? "vs @hl" : "&amp; @hl") + '<tspan class="sc-gap-em">' + L10N(NW ? "open@hl" : "open-source@hl") + '</tspan><tspan class="sc-gap-bang">' + L10N("!@hl") + '</tspan></text></g>';
      }
      /* the longer run: a red teardrop from 8 h (narrow) to 24 h (wide) round the side-panel points, drop lines to the
         best human line, and the note in the empty top-right of the main panel */
      var extSvg = "";
      if (rp.length > 1) {
        var a0 = rp[0], a1 = rp[rp.length - 1], r0 = a0.r + 6, r1 = a1.r + 11, ddx = a1.x - a0.x, ddy = a1.y - a0.y, dd = Math.hypot(ddx, ddy), th = Math.atan2(ddy, ddx);
        var al = Math.asin(Math.max(-1, Math.min(1, (r1 - r0) / dd))), poly = [];
        for (var k = 0; k <= 24; k++) { var ang = th - (Math.PI / 2 + al) + (2 * (Math.PI / 2 + al)) * k / 24; poly.push([a1.x + r1 * Math.cos(ang), a1.y + r1 * Math.sin(ang)]); }
        for (k = 0; k <= 16; k++) { var ang2 = th + (Math.PI / 2 + al) + (2 * Math.PI - 2 * (Math.PI / 2 + al)) * k / 16; poly.push([a0.x + r0 * Math.cos(ang2), a0.y + r0 * Math.sin(ang2)]); }
        var dropD = "M" + poly.map(function (q) { return q[0].toFixed(1) + " " + q[1].toFixed(1); }).join(" L") + "Z";
        var yh = Y(hiT);
        extSvg = '<g class="sc-ext sc-hl"><g class="sc-lr-fill"><path d="' + dropD + '"/></g><g class="sc-lr-edge" fill="none"><path d="' + dropD + '"/></g>' +
          rp.map(function (q) { var y1 = q.y < yh ? q.y + q.r + 2 : q.y - q.r - 2; return Math.abs(yh - q.y) > q.r + 4 ? '<line class="sc-lr-vl" x1="' + q.x.toFixed(1) + '" x2="' + q.x.toFixed(1) + '" y1="' + y1.toFixed(1) + '" y2="' + yh.toFixed(1) + '"/>' : ""; }).join("");
        var cx = NW ? XM - 24 : XM - 10, cy0 = NW ? yh + 20 : T + 14, cst = NW ? 17 : 23;
        extSvg += '<text class="sc-ext-cap" x="' + cx + '" y="' + cy0 + '" text-anchor="end"><tspan class="sc-cap-lead">' + L10N("Given more time (24h),@hl") + '</tspan></text>' +
          '<text class="sc-ext-cap sc-cap-1" x="' + cx + '" y="' + (cy0 + cst) + '" text-anchor="end"><tspan>' + L10N("Agent fully automated@hl") + '</tspan></text>' +
          '<text class="sc-ext-cap sc-cap-2" x="' + cx + '" y="' + (cy0 + 2 * cst) + '" text-anchor="end"><tspan>' + L10N("beats human SOTA@hl") + '</tspan></text></g>';
      }
      hlSvg = '<g class="sc-float">' + hDefs + gapSvg + extSvg + "</g>";
    }
    s += "</g>" + lld.join("") + lbl.join("") + hlSvg + "</svg>";
    var foot = '';
    host.innerHTML = s + '<div class="sc-tip" hidden></div>' + foot;
    /* hover: same card as the full chart */
    var svgEl = host.querySelector(".sc-svg"), tip = host.querySelector(".sc-tip");
    var show = function (i) {
      var p = pts[i], e = p.e; if (!p || !tip) return;
      svgEl.classList.add("has-hover");
      host.querySelectorAll(".is-hot").forEach(function (n) { n.classList.remove("is-hot"); });
      host.querySelectorAll('[data-idx="' + i + '"]').forEach(function (n) { n.classList.add("is-hot"); });
      tip.classList.remove("is-ref");
      tip.innerHTML = '<div class="sct-h"><img src="assets/img/' + e.icon + '.svg" alt="" width="16" height="16"><b>' + esc(e.model) + "</b>" + (e.effort ? '<span class="sct-eff">' + esc(e.effort) + "</span>" : "") + '<span class="sct-har">' + esc(e.harness) + "</span></div>" +
        '<div class="sct-g"><div><span>TPS</span><b>' + fTT(e.ms) + "</b></div><div><span>Speedup</span><b>" + e.speedup.toFixed(3) + "×</b></div><div><span>Cost</span><b>" + esc(fCost(e)) + "</b></div><div><span>Out tok</span><b>" + esc(fTok(e)) + "</b></div><div><span>Steps</span><b>" + esc(fInt(e, "steps")) + "</b></div><div><span>Variants</span><b>" + esc(fInt(e, "variants")) + "</b></div></div>";
      tip.hidden = false;
      var sr = svgEl.getBoundingClientRect(), hr = host.getBoundingClientRect(), zf = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
      /* phone full screen turns the card 90 degrees: screen rects are rotated, so read them back into the card's own axes (2026-12-11) */
      var rot = !!host.closest(".sc-fs-rot"), sx0 = rot ? sr.top - hr.top : sr.left - hr.left, sy0 = rot ? hr.right - sr.right : sr.top - hr.top,
          sw = rot ? sr.height : sr.width, sh = rot ? sr.width : sr.height, hw = rot ? hr.height : hr.width, hh = rot ? hr.width : hr.height;
      var px = (sx0 + p.x / W * sw) / zf, py = (sy0 + p.y / H * sh) / zf, tw = tip.offsetWidth, th = tip.offsetHeight;
      var left = Math.max(4, Math.min(hw / zf - tw - 4, px + (p.x > W * .55 ? -(tw + 22) : 22))), top = Math.max(4, Math.min(hh / zf - th - 4, py + (p.y < H * .3 ? 18 : -(th + 14))));
      tip.style.transform = "translate(" + Math.round(left) + "px," + Math.round(top) + "px)";
    };
    var hide = function () { svgEl.classList.remove("has-hover"); host.querySelectorAll(".is-hot").forEach(function (n) { n.classList.remove("is-hot"); }); if (tip) tip.hidden = true; };
    host.querySelectorAll(".sc-pt, .sc-lbl").forEach(function (n) {
      var i = +n.getAttribute("data-idx");
      n.addEventListener("pointerenter", function () { show(i); }); n.addEventListener("focus", function () { show(i); });
      n.addEventListener("pointerleave", hide); n.addEventListener("blur", hide);
    });
    /* x-axis title = metric dropdown (drives the hidden metric tabs, so the rest of the page stays in sync) */
    var xs = host.querySelector(".sp-xsel");
    try {   /* lay out "Agent [metric ▾] for the 8-hour run →", centred under the cost segment */
      var xb = host.querySelector(".sp-xt-b"), xa = host.querySelector(".sp-xt-a"), xtt = host.querySelector(".sp-xsel-t"), xr = host.querySelector(".sp-xsel-bg"), xc = host.querySelector(".sp-xsel-c");
      var bw = xb.getBBox().width, tw2 = xtt.getBBox().width, pw = tw2 + 14, aw = xa.getBBox().width, tot = aw + 5 + pw + 5 + bw;
      var px1 = Math.min(XM, (L + XM) / 2 + tot / 2) - bw - 5, px0 = px1 - pw;   /* centred under the cost segment */
      xb.setAttribute("x", px1 + 5 + bw);
      /* plain word with a dashed underline and a small chevron (the rect is only the hit area) */ xr.setAttribute("x", px0 - 2); xr.setAttribute("width", pw + 4);
      var ul = host.querySelector(".sp-xsel-u"); if (ul) ul.setAttribute("d", "M" + px0 + " " + (B + 54) + " H" + (px0 + tw2));
      xtt.setAttribute("x", px0);
      var cxx = px0 + tw2 + 8, cyy = B + 45; xc.setAttribute("d", "M" + (cxx - 3.5) + " " + (cyy - 1.8) + " L" + cxx + " " + (cyy + 1.8) + " L" + (cxx + 3.5) + " " + (cyy - 1.8));
      xa.setAttribute("x", px0 - 5); xa.setAttribute("text-anchor", "end");
    } catch (e) {}
    if (xs) {
      var menu = document.createElement("div"); menu.className = "sp-xmenu"; menu.hidden = true; menu.setAttribute("role", "listbox");
      ["cost", "tok", "steps", "variants"].forEach(function (k) {
        var b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "option"); b.setAttribute("aria-selected", k === MK ? "true" : "false");
        b.textContent = L10N({ cost: "Cost", tok: "Output tokens", steps: "Agent steps", variants: "Variants tested" }[k]); b.addEventListener("click", function () { menu.hidden = true; var tb = document.querySelector('#sc-tabs button[data-m="' + k + '"]'); if (tb) tb.click(); else scatter(k); });
        menu.appendChild(b);
      });
      host.appendChild(menu);
      var openMenu = function () {
        var hr = host.getBoundingClientRect(), r = xs.getBoundingClientRect(), zf = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
        menu.hidden = false;
        menu.style.left = Math.max(4, (r.left - hr.left) / zf) + "px"; menu.style.top = ((r.bottom - hr.top) / zf + 6) + "px";
        setTimeout(function () { document.addEventListener("click", function off(ev) { if (!menu.contains(ev.target)) { menu.hidden = true; document.removeEventListener("click", off); } }); }, 0);
      };
      xs.addEventListener("click", function () { if (menu.hidden) openMenu(); else menu.hidden = true; });
      xs.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); openMenu(); var f = menu.querySelector('[aria-selected="true"]'); if (f) f.focus(); } });
    }
    /* reference icons: details on hover / focus; the card stays open while the pointer is on it (its code links can be clicked) */
    var REF = {
      hi: { r: D.human, t: "Human expert · current SOTA", repo: "sgl-nvidia-mega", when: D.human.span || D.human.date },
      mid: D.humanInit ? { r: D.humanInit, t: "Human expert · initial", repo: "sgl-nvidia-mega", when: D.humanInit.date } : null,
      lo: { r: { ms: D.starter, speedup: 1, code: D.starterCode, note: "Stock SGLang with a persistent runtime: the starter every agent run begins from. Timed by the verifier with external CUDA events." }, t: "Starting point", repo: "SGLang v0.5.21", when: "" }
    };
    var refT = 0, refOn = false;
    var refHideNow = function () { clearTimeout(refT); if (refOn && tip) { tip.hidden = true; tip.classList.remove("is-ref"); refOn = false; } };
    var refHide = function () { clearTimeout(refT); refT = setTimeout(refHideNow, 140); };
    var refShow = function (g) {
      var d = REF[g.getAttribute("data-ref")]; if (!d || !tip) return;
      clearTimeout(refT); hide();
      var r = d.r, ms = r.ms || [];
      var ctx = ms.map(function (v, k) { return "<div><span>" + ["1K", "8K", "32K", "128K"][k] + " ctx</span><b>" + fT(v) + "</b></div>"; }).join("");
      var links = (r.code || []).map(function (l) { return '<a href="' + l.u + '" target="_blank" rel="noopener">' + esc(l.t) + " ↗</a>"; }).join("");
      tip.innerHTML = '<div class="sct-h"><b>' + esc(d.t) + '</b><span class="sct-har">' + esc(d.repo) + "</span></div>" +
        '<div class="sct-g"><div><span>TPS</span><b>' + fTT(ms) + "</b></div><div><span>Speedup</span><b>" + (r.approx ? "≈ " : "") + (r.speedup || 1).toFixed(2) + "×</b></div></div>" +
        (d.when ? '<div class="sct-when">' + esc(d.when) + "</div>" : "") + '<div class="sct-g sct-ctx">' + ctx + "</div>" +
        (links ? '<div class="sct-code"><span>Code</span>' + links + "</div>" : "") + (r.note ? '<p class="sct-note">' + esc(r.note) + "</p>" : "");
      tip.classList.add("is-ref"); tip.hidden = false; refOn = true;
      var hr = host.getBoundingClientRect(), gr = g.getBoundingClientRect(), zf = parseFloat(getComputedStyle(document.documentElement).zoom) || 1, tw = tip.offsetWidth, th = tip.offsetHeight;
      var rot = !!host.closest(".sc-fs-rot"), gR = rot ? gr.bottom - hr.top : gr.right - hr.left, gB = rot ? hr.right - gr.left : gr.bottom - hr.top, gT = rot ? hr.right - gr.right : gr.top - hr.top, hH = rot ? hr.width : hr.height, hW = rot ? hr.height : hr.width;
      var left = Math.max(4, Math.min(hW / zf - tw - 4, gR / zf - tw)), top = gB / zf + 6;
      if (top + th > hH / zf - 4) top = Math.max(4, gT / zf - th - 6);
      tip.style.transform = "translate(" + Math.round(left) + "px," + Math.round(top) + "px)";
    };
    host.querySelectorAll(".sp-ri").forEach(function (g) {
      g.addEventListener("pointerenter", function () { refShow(g); }); g.addEventListener("focus", function () { refShow(g); });
      /* touch: a tap opens the card and it stays until the next tap elsewhere, so its links can be followed (2026-12-11) */
      g.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch") refHide(); }); g.addEventListener("blur", function () { if (!refTouch) refHide(); });
      g.addEventListener("pointerdown", function (e) { refTouch = e.pointerType === "touch"; });
    });
    var refTouch = false;
    document.addEventListener("pointerdown", function (e) { if (refOn && refTouch && !(e.target.closest && (e.target.closest(".sp-ri") || e.target.closest(".sc-tip")))) { refTouch = false; refHideNow(); } }, true);
    if (tip) { tip.addEventListener("pointerenter", function () { if (refOn) clearTimeout(refT); }); tip.addEventListener("pointerleave", function () { if (refOn) refHide(); }); }
    /* highlight notes: pieces placed from the rendered text, then the pen animation */
    if (hl) (function () {
      var mk = function (parent, tag, at) { var n = document.createElementNS(NS, tag); for (var k in at) n.setAttribute(k, at[k]); parent.appendChild(n); return n; };
      var fl = host.querySelector(".sc-float"); if (!fl) return;
      var gap = fl.querySelector(".sc-gap"), ext = fl.querySelector(".sc-ext");
      try {
        var em1 = fl.querySelector(".sc-gap-t:not(.sc-gap-t2) .sc-gap-em"), t2 = fl.querySelector(".sc-gap-t2"), em2 = t2 && t2.querySelector(".sc-gap-em");
        if (gap && em1 && em2) {
          var a = em1.getBBox(), b = em2.getBBox(), tb2 = t2.getBBox();
          var ux = a.x + a.width + 9, uy0 = a.y + a.height - 2, uy1 = a.y - 6;
          mk(gap, "path", { "class": "sc-hand-ar", d: "M" + ux + " " + uy0 + " C" + (ux + 2) + " " + (uy0 - 8) + " " + (ux - 1) + " " + (uy1 + 8) + " " + ux + " " + uy1 });
          mk(gap, "path", { "class": "sc-hand-ar", d: "M" + (ux - 5) + " " + (uy1 + 6) + " L" + ux + " " + uy1 + " L" + (ux + 5) + " " + (uy1 + 7) });
          var dx = tb2.x + tb2.width + 9, dy0 = b.y + 2, dy1 = b.y + b.height + 8;
          mk(gap, "path", { "class": "sc-hand-ar", d: "M" + dx + " " + dy0 + " C" + (dx - 2) + " " + (dy0 + 8) + " " + (dx + 1) + " " + (dy1 - 8) + " " + dx + " " + dy1 });
          mk(gap, "path", { "class": "sc-hand-ar", d: "M" + (dx - 5) + " " + (dy1 - 6) + " L" + dx + " " + dy1 + " L" + (dx + 5) + " " + (dy1 - 7) });
        }
        var lead = ext && ext.querySelector(".sc-cap-lead"), c2 = ext && ext.querySelector(".sc-cap-2");
        if (lead && c2) {
          var lb = lead.getBBox(), cb = c2.getBBox(), last = rp[rp.length - 1];
          /* clock (+) before the first line */
          var kx = lb.x - 16, ky = lb.y + lb.height * .55, g = mk(ext, "g", { "class": "sc-hand-clock", transform: "rotate(-4 " + kx + " " + ky + ")" });
          mk(g, "circle", { cx: kx, cy: ky, r: 8.5 });
          mk(g, "path", { d: "M" + kx + " " + (ky - 5) + " V" + ky + " L" + (kx + 3.6) + " " + (ky + 2.2) });
          mk(g, "path", { d: "M" + (kx + 9.5) + " " + (ky - 12.5) + " v6 M" + (kx + 6.5) + " " + (ky - 9.5) + " h6", "class": "sc-hand-plus" });
          /* pen arrow from the note to the 24 h point (aimed at its left, under the value label) */
          var sx = cb.x + cb.width + 8, sy = cb.y + cb.height * .5, ex = last.x - last.r - 10, ey = last.y + last.r + 6;
          var mx = (sx + ex) / 2, my = Math.max(sy, ey) + 26;
          if (NW) { sx = lb.x + lb.width + 4; sy = lb.y - 2; ex = last.x - last.r - 7; ey = last.y + last.r + 3; mx = sx + 2; my = (sy + ey) / 2 + 4; }   /* phone: the note sits under the 24 h point, so the arrow goes up from its first line */
          mk(ext, "path", { "class": "sc-hand-ar sc-cap-ar", d: "M" + sx + " " + sy + " Q" + mx + " " + my + " " + ex + " " + ey });
          var ang = Math.atan2(ey - my, ex - mx), hl1 = 8;
          mk(ext, "path", { "class": "sc-hand-ar sc-cap-ar", d: "M" + (ex - hl1 * Math.cos(ang - .45)) + " " + (ey - hl1 * Math.sin(ang - .45)) + " L" + ex + " " + ey + " L" + (ex - hl1 * Math.cos(ang + .45)) + " " + (ey - hl1 * Math.sin(ang + .45)) });
          /* doodle: robot (arms up) beats the slumped human, in the gutter above the best human engine */
          var d = mk(ext, "g", { "class": "sc-doodle", transform: "translate(" + (G0 + 60) + " " + (Y(hiT) - 22) + ") scale(1.2)" });
          mk(d, "rect", { x: -27, y: -34, width: 14, height: 11, rx: 2.5 });
          mk(d, "path", { d: "M-20 -34 v-5 M-21.5 -40.5 a1.5 1.5 0 1 0 3 0 a1.5 1.5 0 1 0 -3 0" });
          mk(d, "path", { "class": "sc-dd-fill", d: "M-23.5 -29.5 h.1 M-16.5 -29.5 h.1" });
          mk(d, "rect", { x: -28, y: -21, width: 16, height: 14, rx: 2 });
          mk(d, "path", { d: "M-28 -18 L-35 -28 M-12 -18 L-5 -28 M-24 -7 v8 M-16 -7 v8" });
          mk(d, "path", { "class": "sc-dd-spark", d: "M-37 -33 l-3 -3 M-3 -33 l3 -3 M-20 -46 v-3" });
          mk(d, "circle", { cx: 8, cy: -14, r: 4.2 });
          mk(d, "path", { d: "M9 -9.5 C 11 -4 13 -1 15 1 M11.5 -6 L6 0 M12 -5 L17 -1 M15 1 L11 1 M15 1 L19 1" });
          mk(d, "path", { "class": "sc-dd-drop", d: "M3 -19 q-1 3 1 4" });
        }
      } catch (e) {}
      /* the teardrop and its drop lines go under the run's markers and value labels; the notes stay on top */
      var runEl = svgEl.querySelector(".sp-run"), under = document.createElementNS(NS, "g");
      under.setAttribute("class", "sc-ext sc-ext-under");
      if (ext && runEl) { ext.querySelectorAll(".sc-lr-fill, .sc-lr-edge, .sc-lr-vl").forEach(function (n) { under.appendChild(n); }); runEl.parentNode.insertBefore(under, runEl); }
      if (host._hlPlayed) return;
      var steps = [], t = 0, q = function (sel) { return Array.prototype.slice.call(svgEl.querySelectorAll(sel)); };
      var stroke = function (els, dur, gp) {
        els.forEach(function (el) {
          var len = 0; try { len = el.getTotalLength(); } catch (e) {}
          if (!len) return;
          el.style.strokeDasharray = len + " " + len; el.style.strokeDashoffset = len;
          steps.push({ at: t, run: function () { el.style.transition = "stroke-dashoffset " + dur + "ms cubic-bezier(.4,.1,.3,1)"; el.style.strokeDashoffset = 0; setTimeout(function () { el.style.transition = el.style.strokeDasharray = el.style.strokeDashoffset = ""; }, dur + 30); } });
          t += gp;
        });
      };
      var fade = function (els, dur) { els.forEach(function (el) { el.style.opacity = 0; steps.push({ at: t, run: function () { el.style.transition = "opacity " + dur + "ms ease"; el.style.opacity = ""; } }); }); };
      var write = function (els, dur) {
        els.forEach(function (el) {
          var bb; try { bb = el.getBBox(); } catch (e) { return; }
          var id = "sp-wipe-" + Math.random().toString(36).slice(2, 8), cp = document.createElementNS(NS, "clipPath"), r = document.createElementNS(NS, "rect");
          cp.setAttribute("id", id); cp.setAttribute("clipPathUnits", "userSpaceOnUse");
          r.setAttribute("x", bb.x - 6); r.setAttribute("y", bb.y - 8); r.setAttribute("height", bb.height + 16); r.setAttribute("width", 0);
          cp.appendChild(r); fl.appendChild(cp); el.setAttribute("clip-path", "url(#" + id + ")");
          var W0 = bb.width + 12, du = Math.max(450, Math.min(dur, W0 * 4.5));
          steps.push({ at: t, run: function () { var t0 = performance.now(); (function f(now) { var kk = Math.min(1, (now - t0) / du); r.setAttribute("width", W0 * kk); if (kk < 1) requestAnimationFrame(f); else el.removeAttribute("clip-path"); })(t0); } });
          t += du * .85;
        });
      };
      stroke(q(".sc-gap .sc-gap-edge"), 650, 220); t += 300;
      fade(q(".sc-gap .sc-gap-band"), 500);
      write(q(".sc-gap .sc-gap-t:not(.sc-gap-t2)"), 1100);
      stroke(q(".sc-gap .sc-hand-ar").slice(0, 2), 260, 160);
      write(q(".sc-gap .sc-gap-t2"), 700);
      stroke(q(".sc-gap .sc-hand-ar").slice(2), 260, 160); t += 200;
      stroke(q(".sc-ext .sc-lr-edge path"), 900, 500);
      fade(q(".sc-ext .sc-lr-fill"), 600);
      fade(q(".sc-ext .sc-lr-vl"), 500); t += 350;
      write(q(".sc-ext .sc-ext-cap"), 1400);
      stroke(q(".sc-ext .sc-hand-clock circle, .sc-ext .sc-hand-clock path"), 300, 110);
      stroke(q(".sc-ext .sc-cap-ar"), 500, 250);
      stroke(q(".sc-ext .sc-doodle rect, .sc-ext .sc-doodle circle, .sc-ext .sc-doodle path"), 220, 70);
      var play = function () { host._hlPlayed = true; steps.forEach(function (st) { setTimeout(st.run, st.at); }); };
      if ("IntersectionObserver" in window) { var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); play(); } }, { threshold: .35 }); io.observe(svgEl); } else play();
    })();
  }

  function scatter(key) {
    /* the handwritten notes are measured after rendering: redraw once the web fonts (Caveat) have loaded */
    if (!fontsHooked && document.fonts && document.fonts.load) {
      fontsHooked = true;
      if (!document.fonts.check('700 21px "Caveat"')) document.fonts.load('700 21px "Caveat"').then(function () { scatter(); });
    }
    var host = $("#scatter"); if (!host) return;
    curKey = key || curKey;
    var is24 = curHor === "24h";
    var tabsBar = $("#sc-tabs"), timeTab = $("#sc-time-tab");
    if (tabsBar) tabsBar.hidden = is24;
    if (timeTab) timeTab.hidden = !is24;
    if (is24 && D.caseStudy24h && Array.isArray(D.caseStudy24h.checkpoints) && D.caseStudy24h.checkpoints.length) {
      scatterCaseStudy(host, D.caseStudy24h);
      return;
    }
    var M = METRICS[curKey];
    if (!SHOW_EFF) {   /* the editorial layout, with or without the highlight notes; phones get its narrow variant (2026-12-11) */
      scatterPlain(host, sorted().concat(extraRuns()).filter(function (e) { return M.get(e) > 0 && Number.isFinite(tpsOf(e.ms)); }), D.caseStudy24h, SHOW_LR);
      return;
    }
    var has24 = is24 && Array.isArray(D.agents24h) && D.agents24h.length > 0;
    var rows = has24 ? D.agents24h.slice().sort(function (a, b) { return b.speedup - a.speedup; }) : sorted().concat(extraRuns()),
        available = rows.filter(function (e) { return Number.isFinite(M.get(e)) && M.get(e) > 0 && Number.isFinite(tpsOf(e.ms)) && tpsOf(e.ms) > 0; });
    /* with reasoning effort shown, the plot is taller so the effort runs of one model spread apart vertically */
    var axisNote = $("#sc-axis-note"), yTab = $(".lb-ytab");
    var NARROW = (host.clientWidth || 999) < 560, W = NARROW ? 470 : 920, T = yTab ? 18 : 26, H = SHOW_EFF ? (axisNote ? 592 : 622) : (axisNote ? 532 : 562), L = 56, B = H - (axisNote ? 26 : 56), R0 = W - (NARROW ? 112 : 172), RAD = 13, IC = 14;
    /* models with more than one effort run on this plot: they get their own colour, a badge per point and a connecting track */
    var multi = {};
    if (SHOW_EFF) available.forEach(function (e) { if (e.effort) multi[e.model] = (multi[e.model] || 0) + 1; });
    var mcol = function (e) { return multi[e.model] > 1 && (D.modelColor || {})[e.model] || vcol(e); };
    /* x range: the metric's default range, widened (with a 15% margin) to every plotted value, so no point falls off the axis */
    /* 24h case study folded into the cost view: hours -> cost at the 8 h run's rate; its last checkpoint (24 h) gets its own marker, the rest faint dots */
    var ext16 = null, extMid = null, extDots = [];
    var CS24 = D.caseStudy24h;
    if (curKey === "cost" && !is24 && CS24 && Array.isArray(CS24.checkpoints)) {   /* the 16 h / 24 h points show with or without the highlight notes */
      var base8 = available.filter(function (e) { return e.model === CS24.model && current(e) && !isExtra(e); })[0];
      var cp8 = CS24.checkpoints.filter(function (c) { return Math.abs(c.t - 8) < .1; })[0];
      if (base8 && cp8 && base8.cost > 0) {
        var rate = base8.cost / cp8.t, cps = CS24.checkpoints.filter(function (c) { return c.t > .05 && c.ms && c.ms.length; });
        var lastCp = cps[cps.length - 1];
        /* the 16 h verified checkpoint gets a full marker too (8 h, 16 h, 24 h); the other checkpoints are not drawn */
        var cp16 = cps.filter(function (c) { return c !== lastCp && c.kind === "verified" && Math.abs(c.t - 16) < .2; })[0];
        if (cp16) extMid = Object.assign({}, base8, { ms: cp16.ms.slice(), cost: cp16.t * rate, speedup: cp16.speedup, extMark: true, hours: cp16.t, model: CS24.model + " · " + Math.round(cp16.t) + " h", reruns: [] });
        if (lastCp && lastCp !== cp8) {
          /* last checkpoint of the longer run (24 h, 410710a4, verifier + hidden multi-dataset check passed) at its measured ms */
          ext16 = Object.assign({}, base8, { ms: lastCp.ms.slice(), cost: lastCp.t * rate, speedup: lastCp.speedup, ext16: true, extMark: true, hours: lastCp.t, model: CS24.model + " · " + Math.round(lastCp.t) + " h", reruns: [] });
        }
        extDots.push({ x: cp8.t * rate, t: tpsOf(base8.ms), anchor: true, h: cp8.t });
        extDots.sort(function (a, b) { return a.h - b.h; });
      }
    }
    var vals = available.map(M.get).concat(ext16 ? [ext16.cost] : [], extMid ? [extMid.cost] : []), lo = Math.min.apply(null, [M.lo].concat(vals.map(function (v) { return v / 1.15; }))),
        hi = Math.max.apply(null, [M.hi].concat(vals.map(function (v) { return v * 1.15; })));
    var YLO = 500, YHI = Math.max(1100, ext16 ? Math.ceil((tpsOf(ext16.ms) + 140) / 100) * 100 : 0),   /* headroom above the 24 h bulb for its caption and the far arrow */ ll = Math.log(lo), lh = Math.log(hi);
    /* piecewise axes: with reasoning effort shown, the window holding the multi-effort runs gets a fixed share of the
       width (FW) and height (FH); the rest of each axis keeps its own scale, compressed. Default view: the same, around the closed-source runs. */
    var piece = function (u0, u1, a, b, F) {
      if (!(b > a) || a <= u0 || b >= u1 || (b - a) / (u1 - u0) >= F) return function (u) { return (u - u0) / (u1 - u0); };
      var out = (a - u0) + (u1 - b), k = (1 - F) / out;
      return function (u) { return u < a ? (u - u0) * k : u <= b ? (a - u0) * k + (u - a) / (b - a) * F : (a - u0) * k + F + (u - b) * k; };
    };
    var win = null, mpv = available.filter(SHOW_EFF ? function (e) { return multi[e.model] > 1; } : function (e) { return e.group === "prop"; });   /* default view: enlarge the closed-source cluster */
    var LOGLIN = true;   /* 2026-12-10: plain log-x / linear-y axes, no enlarged window */
    if (mpv.length && !LOGLIN) {
      var wx = mpv.map(M.get), wt = mpv.map(function (e) { return tpsOf(e.ms); });
      win = { x0: Math.min.apply(null, wx) / 1.18, x1: Math.max.apply(null, wx) * 1.18, t0: Math.floor((Math.min.apply(null, wt) - 18) / 25) * 25, t1: Math.ceil((Math.max.apply(null, wt) + 18) / 25) * 25 };
    }
    var fx = win ? piece(ll, lh, Math.log(win.x0), Math.log(win.x1), .5) : piece(ll, lh, 0, 0, 1),
        fy = win ? piece(YLO, YHI, win.t0, win.t1, .46) : YHI > 1100 ? piece(YLO, YHI, YLO + 1e-6, 1100, .86) : piece(YLO, YHI, 0, 0, 1);   /* above 1,100 the axis is compressed (break) */
    /* standard log axis: cheaper / lower spend on the left, higher on the right, so the most efficient corner is top-left */
    var X = function (v) { return L + (R0 - L) * fx(Math.log(v)); };
    var Y = function (v) { return B - (B - T) * fy(v); };
    var s = '<svg class="sc-svg' + (NARROW ? " is-narrow" : "") + '" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Equivalent tokens per second against ' + esc(M.label.toLowerCase()) + ', one point per model with available data.">';
    s += '<defs><linearGradient id="sc-rg-hi" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef2ff"/><stop offset="1" stop-color="#f5f0ff"/></linearGradient><linearGradient id="sc-rg-lo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbf8f3"/><stop offset="1" stop-color="#f4efe8"/></linearGradient><pattern id="sc-hatch-gap" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="rgba(234,88,12,.10)"/><line x1="0" y1="0" x2="0" y2="7" stroke="rgba(234,88,12,.42)" stroke-width="2.2"/></pattern><pattern id="sc-hatch-hi" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="rgba(79,70,229,.16)" stroke-width="2"/></pattern><pattern id="sc-hatch-lo" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="rgba(100,116,139,.16)" stroke-width="2"/></pattern><filter id="sc-tagsh" x="-10%" y="-40%" width="120%" height="200%"><feDropShadow dx="0" dy="2" stdDeviation="2.4" flood-color="#312e81" flood-opacity=".12"/></filter></defs>';
    s += '<defs><filter id="psh" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="1.5" stdDeviation="2" flood-color="#0d0d0d" flood-opacity=".16"/></filter></defs>';
    if (win) {   /* the enlarged ranges, marked as strips on the two axes (full-plot bands overlapped the frontier fill into a patchwork) */
      s += '<rect x="' + X(win.x0).toFixed(1) + '" y="' + (B + 1) + '" width="' + (X(win.x1) - X(win.x0)).toFixed(1) + '" height="4" rx="2" class="sc-win"/>';
      s += '<rect x="' + (L - 5) + '" y="' + Y(win.t1).toFixed(1) + '" width="4" height="' + (Y(win.t0) - Y(win.t1)).toFixed(1) + '" rx="2" class="sc-win"/>';
    }
    var hy = Y(tpsOf(D.human.ms)), hy0 = D.humanInit ? Y(tpsOf(D.humanInit.ms)) : null, sy = Y(tpsOf(D.starter));
    var yt = []; for (var v = YLO; v <= YHI; v += 100) if (v <= 1100 || v === YHI - 100) yt.push(v);
    if (YHI > 1100) {   /* axis break mark between 1,100 and the compressed top band */
      var yb = (Y(1100) + Y(YHI - 100)) / 2;
      s += '<g class="sc-ybrk"><rect x="' + (L - 6) + '" y="' + (yb - 4) + '" width="12" height="8" fill="var(--paper)"/><path d="M' + (L - 6) + ' ' + (yb - 1) + ' l12 -4 M' + (L - 6) + ' ' + (yb + 4) + ' l12 -4"/></g>';
    }
    if (win) for (v = win.t0; v <= win.t1; v += 25) if (yt.indexOf(v) < 0) yt.push(v);
    yt.sort(function (a, b) { return a - b; }).filter(function (v, i, a) { return i === 0 || Math.abs(Y(v) - Y(a[i - 1])) >= 20; }).forEach(function (v) {
      s += '<line x1="' + L + '" x2="' + R0 + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#ededed"/>';
      if (Math.abs(Y(v) - hy) >= 14 && Math.abs(Y(v) - sy) >= 14 && (hy0 == null || Math.abs(Y(v) - hy0) >= 14)) {
        s += '<text class="tk" x="' + (L - 10) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + v.toLocaleString("en-US") + "</text>";
      }
    });
    /* zones: above the human-agent line (hatched indigo) and below the starter line (hatched grey) */
    s += '<g class="sc-zones" pointer-events="none"><rect class="sc-zone-hi" x="' + L + '" y="' + T + '" width="' + (R0 - L) + '" height="' + Math.max(0, hy - T).toFixed(1) + '" fill="url(#sc-hatch-hi)"/>' +
      '<rect class="sc-zone-lo" x="' + L + '" y="' + sy.toFixed(1) + '" width="' + (R0 - L) + '" height="' + Math.max(0, B - sy).toFixed(1) + '" fill="url(#sc-hatch-lo)"/>' +
      '<line class="sc-ref-halo sc-ref-halo-hi" x1="' + L + '" x2="' + R0 + '" y1="' + (+hy).toFixed(1) + '" y2="' + (+hy).toFixed(1) + '"/>' +
      '' +   /* main chart: no halo for the initial (824) level either */
      '<line class="sc-ref-halo sc-ref-halo-lo" x1="' + L + '" x2="' + R0 + '" y1="' + (+sy).toFixed(1) + '" y2="' + (+sy).toFixed(1) + '"/></g>';
    s += '<text class="tk sc-ref-tk sc-ref-tk-hi" x="' + (L - 10) + '" y="' + (hy + 4) + '" text-anchor="end">' + fTT(D.human.ms) + "</text>";
    if (hy0 != null) s += '<text class="tk sc-ref-tk sc-ref-tk-mid" x="' + (L - 10) + '" y="' + (hy0 + 4) + '" text-anchor="end">' + fTT(D.humanInit.ms) + "</text>";
    s += '<text class="tk sc-ref-tk sc-ref-tk-lo" x="' + (L - 10) + '" y="' + (sy + 4) + '" text-anchor="end">' + fTT(D.starter) + "</text>";
    var xt = M.ticks.filter(function (t) { return t[0] >= lo && t[0] <= hi; });
    if (win) {   /* extra ticks inside the enlarged window: 1-1.5-2-3-4-5-6-8 steps, at least 36 px apart */
      for (var ex = Math.floor(Math.log10(win.x0)); ex <= Math.ceil(Math.log10(win.x1)); ex++) [1, 1.5, 2, 3, 4, 5, 6, 8].forEach(function (m) {
        var tv = m * Math.pow(10, ex);
        if (tv > win.x0 && tv < win.x1 && xt.every(function (t) { return Math.abs(X(t[0]) - X(tv)) >= 36; })) xt.push([tv, M.fmtTick ? M.fmtTick(tv) : (curKey === "cost" ? "$" : "") + (tv >= 1000 ? tv.toLocaleString("en-US") : curKey === "tok" ? (tv >= 1 ? tv + "M" : Math.round(tv * 1000) + "k") : String(tv))]);
      });
    }
    xt.forEach(function (t) {
      var x = X(t[0]);
      s += '<line x1="' + x + '" x2="' + x + '" y1="' + T + '" y2="' + B + '" stroke="#ededed"/>';
      s += '<text class="tk" x="' + x + '" y="' + (B + 20) + '" text-anchor="middle">' + t[1] + "</text>";
    });
    s += '<line x1="' + L + '" x2="' + R0 + '" y1="' + B + '" y2="' + B + '" stroke="#cfcfcf"/>';
    var axisText = M.axis + (win ? " · grey bars mark axis breaks" : "");
    if (axisNote) axisNote.textContent = axisText;
    else s += '<text class="tk" x="' + ((L + R0) / 2) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(axisText) + "</text>";
    if (!yTab) s += '<g class="sc-yhd">' +
      '<g class="sc-yic" transform="translate(' + L + ' 1.5) scale(.92)"><path d="M1.8 12.2a6.4 6.4 0 1 1 12.4 0"/><path d="M8 12.2l3.4-4.2"/><circle class="sc-yicf" cx="8" cy="12.2" r="1.15"/></g>' +
      '<text class="sc-ylab" x="' + (L + 19) + '" y="13">Generated engine speed (TPS)</text>' +
      "</g>";
    var dirX = L + 16, dirY = hy + 16; var pfKeep = null, pfArrow = null, lblRects = [];
    s += '<g class="sc-dir sc-dir-old" pointer-events="none">' +
      '<g class="sc-dir-a" transform="translate(' + dirX + " " + dirY + ') scale(1.45)">' +
        '<path class="sc-dir-arr" d="M31 30C21 25 13.6 16.5 8.4 9.1"/>' +
        '<path class="sc-dir-head" d="M4.5 3.5 13.8 8.5 8.4 9.1 6 14.1Z"/>' +
      "</g>" +
      '<text class="sc-dir-t" x="' + (dirX + 56) + '" y="' + (dirY + 21) + '">Faster Engine</text>' +
      '<text class="sc-dir-s" x="' + (dirX + 56) + '" y="' + (dirY + 39) + '">' + esc(M.eff || "at cheaper cost") + "</text>" +
      "</g>";
    /* reference lines: an SGLang badge on the right end of the line, then a prominent right-aligned two-line label */
    var sgRef = function (y, col, cls, name, code, repo, ms, left) {
      /* small label in the right gutter, outside the plot: icon (SGLang + person, links to the code) and two short lines */
      var cx = R0 + 17, rr = 10.5, mm = /^(.*?)\s*\((.*)\)\s*$/.exec(name), n1 = mm ? mm[1] : name, n2 = mm ? mm[2] : "";
      var ico = '<circle cx="' + cx + '" cy="' + y + '" r="' + (rr + 2.4) + '" class="pt-halo"/>' +
        '<circle cx="' + cx + '" cy="' + y + '" r="' + rr + '" fill="#fff" stroke="' + col + '" stroke-width="2" class="sc-ref-ring"/>' +
        '<image href="assets/img/sglang.png" x="' + (cx - 7.5) + '" y="' + (y - 7.5) + '" width="15" height="15"/>' +
        '<circle class="sc-ref-pinbg" cx="' + (cx + rr * .74) + '" cy="' + (y + rr * .66) + '" r="6"/>' +
        '<g class="sc-ref-tagi sc-ref-pin ' + cls + '-ic" transform="translate(' + (cx + rr * .74 - 3.6) + ' ' + (y + rr * .66 - 4.1) + ') scale(.6)"><circle cx="6" cy="3.6" r="2.6"/><path d="M1.2 13c.5-3.1 2.4-4.8 4.8-4.8s4.3 1.7 4.8 4.8"/></g>';
      if (code && code.length) {
        var tip = "Code: " + code.map(function (l) { return l.t; }).join(" + ") + " · " + repo;
        ico = '<a class="sc-ref-ico" href="' + code[0].u + '" target="_blank" rel="noopener" aria-label="' + esc(name + " — " + tip) + '"><title>' + esc(tip) + "</title>" + ico + "</a>";
      }
      var gx = cx + rr + 7, refKey = cls === "sc-ref-n-hi" ? "hi" : cls === "sc-ref-n-mid" ? "mid" : "lo",
          gOpen = '<g class="sc-ref-g" data-ref="' + refKey + '" tabindex="0"><rect class="sc-ref-hit" x="' + (cx - rr - 4) + '" y="' + (y - 22) + '" width="' + Math.min(W - cx + rr + 4, 150) + '" height="44" fill="transparent"/>';
      if (NARROW) return gOpen + ico + '<text class="sc-gut-t ' + cls + '-txt" x="' + gx + '" y="' + (y - 2) + '">' + esc(n1) + '</text>' +
        (n2 ? '<text class="sc-gut-s" x="' + gx + '" y="' + (y + 11) + '">' + esc(n2) + '</text>' : '') + '</g>';
      /* wide screens: name, kind + TPS, source, and the dates when the repo string carries them */
      var rp = repo.split(" · "), lines = [[n1, "sc-gut-t " + cls + "-txt", cls === "sc-ref-n-hi"], [(n2 ? n2 + " · " : "") + fTT(ms) + " TPS", "sc-gut-s sc-gut-v", false], [rp[0], "sc-gut-r", false]];
      if (rp[1]) lines.push([rp.slice(1).join(" · "), "sc-gut-r", false]);
      var y0 = y - (lines.length - 1) * 6.5 + 4;
      return gOpen + ico + lines.map(function (l, k) {
        return '<text class="' + l[1] + '" x="' + gx + '" y="' + (y0 + k * 13).toFixed(1) + '">' + esc(l[0]) + (l[2] ? '<tspan class="sc-gut-sota" dx="5">SOTA</tspan>' : '') + '</text>';
      }).join("") + '</g>';
    };
    /* Pareto frontier over verified runs: higher TPS for less of the x-axis quantity. Walk from the cheapest run upward
       and keep every run faster than all cheaper ones. Runs that scored 0 are left out, since their speed does not count. */
    var fr = available.filter(current).map(function (e) { return { x: M.get(e), t: tpsOf(e.ms) }; })
      .sort(function (a, b) { return a.x - b.x || b.t - a.t; });
    var front = [], best = -1;
    fr.forEach(function (q) { if (q.t > best) { front.push(q); best = q.t; } });
    if (front.length) {
      /* crisp frontier line + subtle dashed dominance tails over a flat pale fill (no gradient) */
      var fp = front.map(function (q) { return [X(q.x), Y(q.t)]; });
      var line = "M" + fp.map(function (q) { return q[0].toFixed(1) + " " + q[1].toFixed(1); }).join(" L");
      var first = fp[0], last = fp[fp.length - 1];
      var area = "M" + L + " " + first[1].toFixed(1) + " L" + fp.map(function (q) { return q[0].toFixed(1) + " " + q[1].toFixed(1); }).join(" L") +
        " L" + R0 + " " + last[1].toFixed(1) + " L" + R0 + " " + B + " L" + L + " " + B + " Z";
      s += '<g class="sc-pareto" pointer-events="none">';
      s += '<path class="pf-area" d="' + area + '"/>';
      s += '<path class="pf-tail" d="M' + L + " " + first[1].toFixed(1) + " L" + first[0].toFixed(1) + " " + first[1].toFixed(1) + '"/>';
      s += '<path class="pf-tail" d="M' + last[0].toFixed(1) + " " + last[1].toFixed(1) + " L" + R0 + " " + last[1].toFixed(1) + '"/>';
      s += '<path class="pf-glow" d="' + line + '"/>';
      s += '<path class="pf-halo" d="' + line + '"/>';
      s += '<path class="pf-line" d="' + line + '"/>';
      /* the "better" arrow: starts just off the frontier and points 45 deg up-left (faster AND cheaper), placed where the
         arrow and its text stay clear of every icon, the frontier, the gap band, the human line and (xob) every placed label.
         It is placed after the labels, so it takes the space they leave free; drawn here (under the points) via a placeholder */
      pfArrow = function (xob) {
        var ic = available.map(function (e) { return [X(M.get(e)), Y(tpsOf(e.ms))]; });
        [ext16, extMid].forEach(function (x) { if (x) ic.push([X(x.cost), Y(tpsOf(x.ms))]); });
        var pT = available.filter(function (e) { return current(e) && e.group === "prop"; }).map(function (e) { return tpsOf(e.ms); }),
            oT = available.filter(function (e) { return current(e) && e.group === "open"; }).map(function (e) { return tpsOf(e.ms); });
        var band = SHOW_LR && curKey === "cost" && pT.length && oT.length && Math.min.apply(null, pT) > Math.max.apply(null, oT) ? [Y(Math.min.apply(null, pT)) - 6, Y(Math.max.apply(null, oT)) + 6] : null;
        var fl = []; for (var k = 1; k < fp.length; k++) { var n = Math.max(1, Math.ceil(Math.hypot(fp[k][0] - fp[k - 1][0], fp[k][1] - fp[k - 1][1]) / 8)); for (var u = 0; u <= n; u++) fl.push([fp[k - 1][0] + (fp[k][0] - fp[k - 1][0]) * u / n, fp[k - 1][1] + (fp[k][1] - fp[k - 1][1]) * u / n]); }
        var gapTxt = band ? [L, (band[0] + band[1]) / 2 - 12, L + 16 + 51 * 6.9, (band[0] + band[1]) / 2 + 10] : null;
        var capFs0 = NARROW ? 10 : 12, e24x = ext16 ? X(ext16.cost) : 0, e24y = ext16 ? Y(tpsOf(ext16.ms)) : 0, capBx = ext16 ? [e24x - (RAD + 24) - 37 * capFs0 * .56 - 40, Math.max(T - 6, e24y - RAD - 36), e24x + RAD + 40, e24y + 4] : null;
        var dx = -Math.SQRT1_2, dy = -Math.SQRT1_2, TW = NARROW ? 112 : 216, best = null, compact = NARROW;
        /* clearance of a box against icons, frontier samples, the gap band and the plot edges (negative = collision) */
        var clr = function (bx) {
          if (bx[0] < L + 4 || bx[1] < T + 2 || bx[2] > R0 - 4 || bx[3] > B - 4) return -1;
          if (capBx && bx[0] < capBx[2] && bx[2] > capBx[0] && bx[1] < capBx[3] && bx[3] > capBx[1]) return -1;   /* the top caption */
          if (gapTxt && bx[0] < gapTxt[2] && bx[2] > gapTxt[0] && bx[1] < gapTxt[3] && bx[3] > gapTxt[1]) return -1;   /* the arrow may cross the gap band, never its text */
          var m = 1e9;
          ic.forEach(function (q) { var ddx = Math.max(bx[0] - q[0], 0, q[0] - bx[2]), ddy = Math.max(bx[1] - q[1], 0, q[1] - bx[3]); m = Math.min(m, Math.hypot(ddx, ddy) - RAD - 4); });
          xob.forEach(function (o) { var ddx = Math.max(bx[0] - o[2], 0, o[0] - bx[2]), ddy = Math.max(bx[1] - o[3], 0, o[1] - bx[3]); m = Math.min(m, Math.hypot(ddx, ddy) - 3); });
          fl.forEach(function (q) { var ddx = Math.max(bx[0] - q[0], 0, q[0] - bx[2]), ddy = Math.max(bx[1] - q[1], 0, q[1] - bx[3]); m = Math.min(m, Math.hypot(ddx, ddy) - 4); });
          return m;
        };
        var ICM = NARROW ? 8 : 24;   /* margin kept free around every icon, for that model's own label */
        var search = function () { fl.forEach(function (f) {
          if (ic.some(function (q) { return Math.hypot(q[0] - f[0], q[1] - f[1]) < RAD + ICM; })) return;   /* start between icons */
          (NARROW ? [140, 120, 95, 75, 60] : [280, 250, 220, 190, 160, 130, 100]).forEach(function (aLen) { [0, 1, 2, 3].forEach(function (above) {
            var b0 = [f[0] + dx * 14, f[1] + dy * 14], tip = [b0[0] + dx * aLen, b0[1] + dy * aLen];
            var shaft = [], m = 1e9;
            for (var t = 0; t <= aLen; t += 8) shaft.push([b0[0] + dx * t - 9, b0[1] + dy * t - 9, b0[0] + dx * t + 9, b0[1] + dy * t + 9]);
            shaft.forEach(function (bx) { var c = clr(bx); if (c < -0.5 && !(c === -1)) c = -1; m = Math.min(m, c); });
            /* shaft may touch the frontier only where it starts */
            if (m < -0.5 && shaft.slice(3).some(function (bx) { return clr(bx) < 0; })) return;
            /* text left of the tip (preferred), or stacked above it */
            var TH = compact ? 22 : 48, tb = above === 3 ? [tip[0] - 4 - TW, tip[1] - 6 - TH, tip[0] - 4, tip[1] - 6] : above === 2 ? [tip[0] - 6 - TW, tip[1] + 18, tip[0] - 6, tip[1] + 18 + TH] : above ? [tip[0] + 24 - TW, tip[1] - 8 - TH, tip[0] + 24, tip[1] - 8] : [tip[0] - 14 - TW, tip[1] - 22, tip[0] - 14, tip[1] - 22 + TH + 4], c2 = clr(tb);
            if (c2 < ICM || shaft.slice(4).some(function (bx) { return clr(bx) < 3; })) return;   /* the text keeps a label margin; the shaft only must not touch */
            /* the arrow does not start inside the gap band, and its text stays out of it */
            if (band && tb[3] > band[0] && tb[1] < band[1]) return;
            if (tb[3] > hy - 10 && tb[1] < hy + 10) return;   /* the text may sit above or below the human line, never on it */   /* the frontier itself may run through the band, so the arrow may start there; its text may not */
            var sc = Math.min(c2, 40) + aLen * .15 - (above === 3 ? 0 : above * 12) + ((R0 - tb[0]) + (B - tb[3])) * .12;   /* prefer the text toward the empty upper-left */   /* 0: left of the tip, 1: above it, 2: under it, left of the shaft (steep frontiers) */
            if (!best || sc > best.sc) best = { sc: sc, b0: b0, tip: tip, tb: tb, above: above };
          }); });
        }); };
        /* preferred layout: one long, shallow arrow aimed into the top-left corner (just under the human line), with the
           text in the wedge between the human line and the shaft; the older frontier-anchored search is the fallback */
        var corner = function () {
          var TH = compact ? 22 : 48, tys = [T + 18, (hy > T + 30 && hy < B - 80 ? hy : T) + 16];
          tys.forEach(function (ty) { var tip = [L + 24, ty];
          [24, 28, 32, 36, 40].forEach(function (deg) { (NARROW ? [220, 190, 160, 130] : [360, 320, 280, 240, 200, 170, 140]).forEach(function (len) {
            var c = Math.cos(deg * Math.PI / 180), sn = Math.sin(deg * Math.PI / 180), tn = sn / c, b0 = [tip[0] + c * len, tip[1] + sn * len];
            for (var t = 0; t <= len - 22; t += 8) { var bx = [b0[0] - c * t - 8, b0[1] - sn * t - 8, b0[0] - c * t + 8, b0[1] - sn * t + 8]; if (clr(bx) < 4) return; }
            /* the text is laid over the shaft: at its middle, or slid along it to the nearest spot off the human line */
            var tb = null, c2 = -1;
            [.5, .44, .56, .38, .62, .32, .68, .26, .74].some(function (fr) {
              var mx = tip[0] + (b0[0] - tip[0]) * fr, my = tip[1] + (b0[1] - tip[1]) * fr, cand = [mx - TW / 2, my - TH / 2, mx + TW / 2, my + TH / 2];
              if (cand[3] > hy - 9 && cand[1] < hy + 9) return false;
              if (band && cand[3] > band[0] && cand[1] < band[1]) return false;
              var cc = clr(cand); if (cc < 6) return false;
              tb = cand; c2 = cc; return true;
            });
            if (!tb) return;
            var sc = len * .2 + Math.min(c2, 40) - deg * .3 + (ty < hy ? 40 : 0);   /* prefer the corner above the human line */
            if (!best || sc > best.sc) best = { sc: sc, b0: b0, tip: tip, tb: tb, above: 9, dir: [-c, -sn] };
          }); }); });
        };
        corner();
        if (!best) search();
        if (!best && !compact) { compact = true; TW = 112; corner(); if (!best) search(); }   /* no room for both lines: title only, as on phones */
        if (!best) return "";
        if (best.dir) { dx = best.dir[0]; dy = best.dir[1]; }   /* corner layout: its own direction */
        var b0 = best.b0, tbK = best.tb;
        pfKeep = [tbK];
        for (var t = 0; t <= Math.hypot(best.tip[0] - b0[0], best.tip[1] - b0[1]); t += 10) pfKeep.push([b0[0] + dx * t - 10, b0[1] + dy * t - 10, b0[0] + dx * t + 10, b0[1] + dy * t + 10]);
        var tip = best.tip, hb = [tip[0] - dx * 20, tip[1] - dy * 20], px = -dy, py = dx;
        var tAnc = best.dir ? "middle" : "end", tX = best.dir ? (best.tb[0] + best.tb[2]) / 2 : best.tb[2];   /* corner layout: centred over the shaft */
        return '<g class="pf-dir pf-big"><path class="pf-big-l" d="M' + b0[0].toFixed(1) + ' ' + b0[1].toFixed(1) + ' L' + hb[0].toFixed(1) + ' ' + hb[1].toFixed(1) + '"/>' +
          '<path class="pf-big-h" d="M' + tip[0].toFixed(1) + ' ' + tip[1].toFixed(1) + ' L' + (hb[0] + px * 13).toFixed(1) + ' ' + (hb[1] + py * 13).toFixed(1) + ' L' + (hb[0] - px * 13).toFixed(1) + ' ' + (hb[1] - py * 13).toFixed(1) + 'Z"/>' +
          (compact ? '<text class="pf-big-t" style="font-size:16px" x="' + tX.toFixed(1) + '" y="' + (best.tb[1] + 17).toFixed(1) + '" text-anchor="' + tAnc + '">Pareto frontier</text></g>' :   /* phones: title only */
          '<text class="pf-big-t" x="' + tX.toFixed(1) + '" y="' + (best.tb[1] + 24).toFixed(1) + '" text-anchor="' + tAnc + '">Pareto frontier</text>' +
          '<text class="pf-big-s" x="' + tX.toFixed(1) + '" y="' + (best.tb[1] + 44).toFixed(1) + '" text-anchor="' + tAnc + '">faster engine ' + esc(M.eff || "at cheaper cost") + '</text></g>');
      };
      s += pfArrow([]);   /* placed before the labels: they flow around the arrow and its text (pfKeep) */
      s += "</g>";
      /* keep labels off the frontier: sample small boxes along each segment as soft obstacles for label placement */
      var segs = [], chain = [[L, first[1]]].concat(fp, [[R0, last[1]]]);
      for (var k = 1; k < chain.length; k++) {
        var a0 = chain[k - 1], a1 = chain[k], n = Math.max(1, Math.ceil(Math.hypot(a1[0] - a0[0], a1[1] - a0[1]) / 10));
        for (var u = 0; u <= n; u++) { var qx = a0[0] + (a1[0] - a0[0]) * u / n, qy = a0[1] + (a1[1] - a0[1]) * u / n; segs.push([qx - 4, qy - 4, qx + 4, qy + 4]); }
      }
    }
    /* horizontal split between frontier (closed-source) and open-source models along the Y axis */
    var propTps = available.filter(function (e) { return current(e) && e.group === "prop"; }).map(function (e) { return tpsOf(e.ms); });
    var openTps = available.filter(function (e) { return current(e) && e.group === "open"; }).map(function (e) { return tpsOf(e.ms); });
    var splitY = null, gapSvg = '', gapSide = [L + 8, 0], gapNote2 = null;
    if (propTps.length && openTps.length) {
      var minProp = Math.min.apply(null, propTps), maxOpen = Math.max.apply(null, openTps);
      if (SHOW_LR && minProp > maxOpen && curKey === "cost") {   /* the gap band: cost view only, and only with the red highlights switched on (#sc-lr) */
        splitY = (Y(minProp) + Y(maxOpen)) / 2;
        /* the gap between the weakest closed-source frontier model and the best open-source model, drawn as a hatched chasm */
        var gT = Y(minProp), gB = Y(maxOpen), gx = R0 - 6, gTps = Math.round(minProp - maxOpen);
        var GTXT = "Clear boundary between {closed-source}", GTXT2 = "& {open-source}!", gW = GTXT.length * 6.3, gFs = 12;
        var gIc = available.map(function (e) { return [X(M.get(e)), Y(tpsOf(e.ms))]; }).filter(function (q) { return q[1] > gT - RAD && q[1] < gB + RAD && q[0] > L + 40; }).map(function (q) { return q[0]; });
        var gRoom = (gIc.length ? Math.min.apply(null, gIc) - RAD - 10 : R0) - (L + 10);
        if (NARROW) { GTXT = "Clear boundary: {closed}"; GTXT2 = "vs {open}!"; }   /* tight (phones): shorter versions */
        gFs = 12;   /* the note sits above the band now: no fitting before the first icon */   /* shrink so the text ends before the first icon in the band */
        var gapA = s.length;
        var sideW = 16 * 6.5 + 34, allIc = available.map(function (e) { return [X(M.get(e)), Y(tpsOf(e.ms))]; });
        var sideX = L + 8, frS = [];
        if (typeof fp !== "undefined" && fp) for (var fk = 1; fk < fp.length; fk++) for (var fu = 0; fu <= 1; fu += .05) frS.push([fp[fk - 1][0] + (fp[fk][0] - fp[fk - 1][0]) * fu, fp[fk - 1][1] + (fp[fk][1] - fp[fk - 1][1]) * fu]);
        for (var sx0 = L + 8; sx0 < R0 - sideW; sx0 += 6) {
          var okS = !allIc.some(function (q) { return q[0] > sx0 - RAD - 4 && q[0] < sx0 + sideW + RAD + 4 && ((q[1] > gT - 25 - RAD - 3 && q[1] < gT + RAD + 3) || (q[1] > gB - RAD - 3 && q[1] < gB + 25 + RAD + 3)); });
          if (okS) okS = !frS.some(function (q) { return q[0] > sx0 - 4 && q[0] < sx0 + sideW + 4 && ((q[1] > gT - 27 && q[1] < gT - 2) || (q[1] > gB + 2 && q[1] < gB + 27)); });   /* nor over the frontier line */
          if (okS) { sideX = sx0; break; }
        }
        gapSide = [sideX, sideW];
        var g2w = GTXT2.replace(/[{}]/g, "").length * (NARROW ? 7.6 : 9.6) + 30, g2x = L + 10;   /* the below-band line + its arrow */
        for (var gx2 = L + 10; gx2 < R0 - g2w; gx2 += 6) {
          if (!allIc.some(function (q) { return q[0] > gx2 - RAD - 6 && q[0] < gx2 + g2w + RAD + 6 && q[1] > gB - RAD && q[1] < gB + 32 + RAD; })) { g2x = gx2; break; }
        }
        gapNote2 = [g2x - 4, gB + 2, g2x + g2w, gB + 30];
        s += '<g class="sc-gap sc-hl" pointer-events="none"><rect class="sc-gap-band" x="' + L + '" y="' + gT.toFixed(1) + '" width="' + (R0 - L) + '" height="' + (gB - gT).toFixed(1) + '" fill="url(#sc-hatch-gap)"/>' +
          '<rect class="sc-glass-tint" x="' + L + '" y="' + gT.toFixed(1) + '" width="' + (R0 - L) + '" height="' + (gB - gT).toFixed(1) + '"/>' +
          '<line class="sc-glass-rim" x1="' + (L + 1) + '" x2="' + (R0 - 1) + '" y1="' + (gT + 1.6).toFixed(1) + '" y2="' + (gT + 1.6).toFixed(1) + '"/>' +
          '<line class="sc-gap-edge" x1="' + L + '" x2="' + R0 + '" y1="' + gT.toFixed(1) + '" y2="' + gT.toFixed(1) + '"/>' +
          '<line class="sc-gap-edge" x1="' + L + '" x2="' + R0 + '" y1="' + gB.toFixed(1) + '" y2="' + gB.toFixed(1) + '"/>' +
          '<text class="sc-gap-t" style="font-size:' + gFs.toFixed(1) + 'px" x="' + (L + 10) + '" y="' + (gT - 7).toFixed(1) + '">' + esc(GTXT).replace(/\{([^}]+)\}/g, '<tspan class="sc-gap-em">$1</tspan>').replace(/!$/, '<tspan class="sc-gap-bang">!</tspan>') + '</text>' +
          '<text class="sc-gap-t sc-gap-t2" style="font-size:' + gFs.toFixed(1) + 'px" x="' + g2x.toFixed(1) + '" y="' + (gB + 22).toFixed(1) + '">' + esc(GTXT2).replace(/\{([^}]+)\}/g, '<tspan class="sc-gap-em">$1</tspan>').replace(/!$/, '<tspan class="sc-gap-bang">!</tspan>') + '</text>' +
          /* the two sides, named right at the edges: closed-source above, open-source below */
          (function () {
            var pill = function (y, cls, txt, lock) {
              var w = txt.length * 6.5 + 34;
              return '<g class="sc-side ' + cls + '" transform="translate(' + sideX + ' ' + y.toFixed(1) + ')"><rect width="' + w.toFixed(1) + '" height="19" rx="9.5"/>' +
                '<g class="sc-side-ic" transform="translate(8 3.2)"><rect x="1" y="5" width="10" height="7" rx="1.6"/><path d="' + (lock ? 'M3.2 5V3.6a2.8 2.8 0 0 1 5.6 0V5' : 'M3.2 5V3.6a2.8 2.8 0 0 1 5.4-1') + '"/></g>' +
                '<text x="24" y="13.4">' + txt + '</text></g>';
            };
            return "";   /* side tags dropped (2026-12-11): everything about the boundary sits together inside the band */
          })();
        /* two double-headed arrows spanning the band: right after the text and near the right edge */
        var gArr = function (ax) {
          var t0 = gT + 2, t1 = gB - 2;   /* arrows sit inside the band, edge to edge */
          return '<path class="sc-gap-ar" d="M' + ax + ' ' + (t0 + 5).toFixed(1) + ' V' + (t1 - 5).toFixed(1) + '"/>' +
            '<path class="sc-gap-ah" d="M' + ax + ' ' + t0.toFixed(1) + ' l-4 6 h8 Z M' + ax + ' ' + t1.toFixed(1) + ' l-4 -6 h8 Z"/>';
        };
        var tEnd = L + 10 + gW;
        var pxs = available.map(function (e) { return X(M.get(e)); });
        var clearX = function (x0, dir) { for (var k = 0; k < 60; k++) { var x = x0 + dir * k * 6; if (!pxs.some(function (q) { return Math.abs(q - x) < RAD + 10; })) return x; } return x0; };
        if (gB - gT >= 16) {
          var ga1 = clearX(tEnd + 16, 1), ga2 = clearX(R0 - 22, -1);
          /* no separate double arrows (2026-12-11): the ▲ closed / ▼ open marks in the label carry the direction */
        }
        s += '</g>';
        gapSvg = s.slice(gapA); s = s.slice(0, gapA);   /* drawn later, floating above the lines (under the markers) */
        s += '<g class="sc-split" pointer-events="none">' +
          '<line class="sc-split-l" x1="' + L + '" x2="' + R0 + '" y1="' + splitY.toFixed(1) + '" y2="' + splitY.toFixed(1) + '"/>' +
          '<g class="sc-split-ic sc-split-ic-hi" transform="translate(' + (L + 10) + ' ' + (gT - 19).toFixed(1) + ')"><rect x="1" y="5" width="10" height="7" rx="1.6"/><path d="M3.2 5V3.6a2.8 2.8 0 0 1 5.6 0V5"/></g>' +
          '<text class="sc-split-hi" x="' + (L + 26) + '" y="' + (gT - 8).toFixed(1) + '">Closed-source frontier ↑</text>' +
          '<g class="sc-split-ic sc-split-ic-lo" transform="translate(' + (L + 10) + ' ' + (gB + 5).toFixed(1) + ')"><rect x="1" y="5" width="10" height="7" rx="1.6"/><path d="M3.2 5V3.6a2.8 2.8 0 0 1 5.4-1"/></g>' +
          '<text class="sc-split-lo" x="' + (L + 26) + '" y="' + (gB + 16).toFixed(1) + '">Open-source ↓</text>' +
          "</g>";
      }
    }
    s += '<line class="sc-ref-line sc-ref-hi" x1="' + L + '" x2="' + R0 + '" y1="' + hy + '" y2="' + hy + '" pointer-events="none"/>';
    /* the initial human-expert level (824) gets no dashed line on the main chart: it sits in the gap band (2026-12-10, per request); its gutter badge and axis tick stay */
    s += '<line class="sc-ref-line sc-ref-lo" x1="' + L + '" x2="' + R0 + '" y1="' + sy + '" y2="' + sy + '" pointer-events="none"/>';
    /* runs of one model at different reasoning efforts: a soft band in the model's colour joins them (medium -> high -> max),
       with a thin line and an arrow on each step pointing to the higher effort */
    var EO = { medium: 0, high: 1, max: 2 }, byModel = {}, tracks = [];
    available.forEach(function (e) { if (multi[e.model] > 1) (byModel[e.model] = byModel[e.model] || []).push(e); });
    Object.keys(byModel).forEach(function (m) {
      var g = byModel[m].sort(function (a, b) { return EO[a.effort] - EO[b.effort]; }), c = mcol(g[0]);
      var q = g.map(function (e) { return [X(M.get(e)), Y(tpsOf(e.ms))]; });
      var d = "M" + q.map(function (v) { return v[0].toFixed(1) + " " + v[1].toFixed(1); }).join(" L");
      s += '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="30" stroke-linejoin="round" stroke-linecap="round" opacity=".13"/>';
      s += '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="1.8" stroke-linejoin="round" opacity=".75"/>';
      for (var k = 1; k < q.length; k++) {
        var dx = q[k][0] - q[k - 1][0], dy = q[k][1] - q[k - 1][1], len = Math.hypot(dx, dy);
        if (len < 2 * RAD + 12) continue;   /* points too close: no room for an arrow between the rings */
        var ux = dx / len, uy = dy / len, mx = q[k - 1][0] + dx / 2, my = q[k - 1][1] + dy / 2;
        s += '<path d="M' + (mx + ux * 5).toFixed(1) + " " + (my + uy * 5).toFixed(1) + " L" + (mx - ux * 4 - uy * 4.5).toFixed(1) + " " + (my - uy * 4 + ux * 4.5).toFixed(1) +
          " L" + (mx - ux * 4 + uy * 4.5).toFixed(1) + " " + (my - uy * 4 - ux * 4.5).toFixed(1) + ' Z" fill="' + c + '"/>';
      }
      tracks.push(q);
    });
    /* points, then labels placed greedily where they do not hit a point or an earlier label */
    var pts = available.map(function (e) { return { e: e, x: X(M.get(e)), y: Y(tpsOf(e.ms)), tx: X(M.get(e)), ty: Y(tpsOf(e.ms)) }; });
    [extMid, ext16].forEach(function (x) { if (x) pts.push({ e: x, x: X(x.cost), y: Y(tpsOf(x.ms)), tx: X(x.cost), ty: Y(tpsOf(x.ms)) }); });

    /* markers that would overlap (near-identical cost and TPS) are pushed apart sideways; points on the frontier stay put,
       and a displaced marker keeps a small dot and a tick at its true position */
    var onFront = function (p) { return (typeof fp !== "undefined") && fp.some(function (q) { return Math.abs(q[0] - p.tx) < .5 && Math.abs(q[1] - p.ty) < .5; }); };
    for (var it = 0; it < 4; it++) pts.forEach(function (a, i) { pts.forEach(function (b, j) {
      if (j <= i) return;
      var dx = b.x - a.x, dy = b.y - a.y, need = 2 * RAD + 6, d = Math.hypot(dx, dy);
      if (d >= need) return;
      var push = Math.sqrt(Math.max(0, need * need - dy * dy)) - Math.abs(dx), sgn = dx >= 0 ? 1 : -1, fa = onFront(a), fb = onFront(b);
      if (fa && fb) return;
      if (fa) b.x += sgn * push; else if (fb) a.x -= sgn * push; else { a.x -= sgn * push / 2; b.x += sgn * push / 2; }
    }); });
    var extBox = null, runPts = [], extCap = null, extSvg = '';
    if (ext16) {   /* the longer run: 8 h, 16 h and 24 h markers joined by a faint line, framed by a red hatched box (gap-band style) */
      var p8 = pts.filter(function (q) { return !q.e.extMark && q.e.model === CS24.model && current(q.e) && !isExtra(q.e); })[0];
      runPts = [p8].concat(pts.filter(function (q) { return q.e.extMark; }).sort(function (a, b) { return a.e.hours - b.e.hours; })).filter(Boolean);
      if (!SHOW_LR && runPts.length > 1) {
        /* notes off: just a thin dark arrow 8 h -> 16 h -> 24 h and a plain label */
        var pr0 = runPts[runPts.length - 2], pr1 = runPts[runPts.length - 1], rgx = pr1.x - pr0.x, rgy = pr1.y - pr0.y, rgl = Math.hypot(rgx, rgy) || 1, rux = rgx / rgl, ruy = rgy / rgl;
        var rad = function (q) { return q.e.extMark ? RAD + (q.e.ext16 ? 8 : 5) : RAD; };
        var segs2 = [];
        for (var ri2 = 1; ri2 < runPts.length; ri2++) {
          var qa = runPts[ri2 - 1], qb = runPts[ri2], ddx = qb.x - qa.x, ddy = qb.y - qa.y, dd2 = Math.hypot(ddx, ddy) || 1;
          segs2.push([qa.x + ddx / dd2 * (rad(qa) + 4), qa.y + ddy / dd2 * (rad(qa) + 4), qb.x - ddx / dd2 * (rad(qb) + 6), qb.y - ddy / dd2 * (rad(qb) + 6)]);
        }
        var lastS = segs2[segs2.length - 1], hx2 = lastS[2], hy3 = lastS[3];
        s += '<g class="sc-run-plain" pointer-events="none">' + segs2.map(function (g) { return '<path class="sc-run-l" d="M' + g[0].toFixed(1) + ' ' + g[1].toFixed(1) + ' L' + g[2].toFixed(1) + ' ' + g[3].toFixed(1) + '"/>'; }).join('') +
          '<path class="sc-run-h" d="M' + hx2.toFixed(1) + ' ' + hy3.toFixed(1) + ' L' + (hx2 - rux * 8 + ruy * 4.5).toFixed(1) + ' ' + (hy3 - ruy * 8 - rux * 4.5).toFixed(1) + ' L' + (hx2 - rux * 8 - ruy * 4.5).toFixed(1) + ' ' + (hy3 - ruy * 8 + rux * 4.5).toFixed(1) + 'Z"/>';
        /* label left of the 8 h -> 16 h segment, at its middle (below the human line) */
        var la0 = runPts[0], la1 = runPts[1], lmx = (la0.x + la1.x) / 2 - 10, lmy = (la0.y + la1.y) / 2 + 4, LTX = "given more time (24h)";
        if (Math.abs(lmy - 4 - hy) < 14) lmy = hy + 18;   /* never on the human line */
        s += '<text class="sc-run-t" x="' + lmx.toFixed(1) + '" y="' + lmy.toFixed(1) + '" text-anchor="end">' + LTX + '</text></g>';
        extCap = [lmx - LTX.length * 6.2 - 4, lmy - 13, lmx + 2, lmy + 5];
      }
      var extA = s.length;
      s += '<g class="sc-ext sc-hl" pointer-events="none">';
      if (SHOW_LR && runPts.length > 1) {
        /* a teardrop: its tail just behind the 8 h marker, its bulb around (and past) the 24 h marker; a caption tab joins
           the bulb at the top-left. Fill and outline are drawn as one shape: fills in one group under a group opacity,
           outlines masked by the fills so only the outer edge of the union remains */
        var r0 = runPts[0], r1 = runPts[runPts.length - 1], ax = r1.x - r0.x, ay = r1.y - r0.y, al = Math.hypot(ax, ay) || 1, ux = ax / al, uy = ay / al;
        var Rb = RAD + 8 + 16, bcx = r1.x + ux * 9, bcy = r1.y + uy * 9, tpx = r0.x - ux * (RAD + 9), tpy = r0.y - uy * (RAD + 9);
        var dd = Math.hypot(bcx - tpx, bcy - tpy), wx = (tpx - bcx) / dd, wy = (tpy - bcy) / dd, beta = Math.acos(Math.min(1, Rb / dd)), cb = Math.cos(beta), sbt = Math.sin(beta);
        var t1x = bcx + Rb * (wx * cb - wy * sbt), t1y = bcy + Rb * (wy * cb + wx * sbt), t2x = bcx + Rb * (wx * cb + wy * sbt), t2y = bcy + Rb * (wy * cb - wx * sbt);
        /* one smooth outline: soft tail -> curved flanks (cubic) -> round bulb (half circle), no straight joins */
        var dU = [(bcx - tpx) / dd, (bcy - tpy) / dd], dN = [dU[1], -dU[0]], sw = (dN[0] * dU[1] - dN[1] * dU[0]) > 0 ? 1 : 0;
        var pL = [bcx + dN[0] * Rb, bcy + dN[1] * Rb], pR = [bcx - dN[0] * Rb, bcy - dN[1] * Rb], k1 = dd * .32, k2 = Rb * 1.25, tw0 = Rb * .16;
        var tq = [tpx + dU[0] * 3, tpy + dU[1] * 3], f = function (q) { return q[0].toFixed(1) + ' ' + q[1].toFixed(1); };
        var dropD = 'M' + f([tq[0] + dN[0] * tw0 * .35, tq[1] + dN[1] * tw0 * .35]) +
          ' C' + f([tq[0] + dU[0] * k1 + dN[0] * tw0, tq[1] + dU[1] * k1 + dN[1] * tw0]) + ' ' + f([pL[0] - dU[0] * k2, pL[1] - dU[1] * k2]) + ' ' + f(pL) +
          ' A' + Rb + ' ' + Rb + ' 0 0 ' + sw + ' ' + f(pR) +
          ' C' + f([pR[0] - dU[0] * k2, pR[1] - dU[1] * k2]) + ' ' + f([tq[0] + dU[0] * k1 - dN[0] * tw0, tq[1] + dU[1] * k1 - dN[1] * tw0]) + ' ' + f([tq[0] - dN[0] * tw0 * .35, tq[1] - dN[1] * tw0 * .35]) +
          ' Q' + f([tq[0] - dU[0] * 4, tq[1] - dU[1] * 4]) + ' ' + f([tq[0] + dN[0] * tw0 * .35, tq[1] + dN[1] * tw0 * .35]) + ' Z';
        /* two step triangles (2026-12-11): 8 h -> up to 16 h's level -> 16 h, then 16 h -> across to 24 h's x -> up to 24 h */
        var triPts = [];
        if (runPts.length >= 3) {
          var q8 = runPts[0], q16 = runPts[runPts.length - 2], q24 = runPts[runPts.length - 1];
          triPts = [[[q8.x, q8.y], [q8.x, q16.y], [q16.x, q16.y]], [[q16.x, q16.y], [q24.x, q16.y], [q24.x, q24.y]]];
        } else triPts = [[[r0.x, r0.y], [r0.x, r1.y], [r1.x, r1.y]]];
        /* (two step triangles tried 2026-12-11, reverted to the cone the same day) */
        /* compact three-line caption: a small lead-in, then the claim in two bold lines */
        var capFs = NARROW ? 16 : 21, capFs0 = capFs - 4, CAP0 = "Given more time (24h),", CAP1 = "Agent fully automated", CAP2 = "beats human SOTA",   /* handwriting (Caveat) sizes */
            capW = Math.max(CAP0.length * capFs0 * .42, CAP1.length * capFs * .44, CAP2.length * capFs * .44), tabH = capFs0 + 2 * capFs + 4, tabY = Math.max(T - 4, bcy - Rb * .35 - tabH / 2), tabX1 = bcx - Rb * .45, tabX0 = tabX1 - capW - 22,
            tabD = 'M' + (tabX0 + 14).toFixed(1) + ' ' + tabY.toFixed(1) + ' H' + tabX1.toFixed(1) + ' V' + (tabY + tabH).toFixed(1) + ' H' + (tabX0 + 14).toFixed(1) + ' A14 14 0 0 1 ' + tabX0.toFixed(1) + ' ' + (tabY + tabH - 14).toFixed(1) + ' V' + (tabY + 14).toFixed(1) + ' A14 14 0 0 1 ' + (tabX0 + 14).toFixed(1) + ' ' + tabY.toFixed(1) + ' Z';
        /* a thick, faint red arrow out of the bulb along 8 h -> 24 h: the run keeps going */
        var fa0x = bcx + ux * (Rb + 6), fa0y = bcy + uy * (Rb + 6), fL = 78;
        if (uy < 0) fL = Math.min(fL, (fa0y - 3) / -uy); if (ux > 0) fL = Math.min(fL, (R0 + (NARROW ? 40 : 80) - fa0x) / ux);   /* may run into the top margin / gutter, above the reference labels */
        var farS = '';
        if (fL > 26) {
          var fbx = fa0x + ux * (fL - 14), fby = fa0y + uy * (fL - 14), fex = fa0x + ux * fL, fey = fa0y + uy * fL, fnx = -uy, fny = ux;
          var bdx = fa0x + ux * fL * .5 + fnx * 15, bdy = fa0y + uy * fL * .5 + fny * 15;   /* clock-plus badge beside the shaft */
          farS = '<defs><linearGradient id="sc-far-g" gradientUnits="userSpaceOnUse" x1="' + fa0x.toFixed(1) + '" y1="' + fa0y.toFixed(1) + '" x2="' + fbx.toFixed(1) + '" y2="' + fby.toFixed(1) + '"><stop offset="0" stop-color="#ef4444" stop-opacity=".15"/><stop offset="1" stop-color="#dc2626" stop-opacity=".95"/></linearGradient></defs>' +
            '<path class="sc-lr-far" stroke="url(#sc-far-g)" d="M' + fa0x.toFixed(1) + ' ' + fa0y.toFixed(1) + ' L' + fbx.toFixed(1) + ' ' + fby.toFixed(1) + '"/>' +
            '<path class="sc-lr-farh" d="M' + fex.toFixed(1) + ' ' + fey.toFixed(1) + ' L' + (fbx + fnx * 7.5 - ux * 2).toFixed(1) + ' ' + (fby + fny * 7.5 - uy * 2).toFixed(1) + ' Q' + (fbx + ux * 2).toFixed(1) + ' ' + (fby + uy * 2).toFixed(1) + ' ' + (fbx - fnx * 7.5 - ux * 2).toFixed(1) + ' ' + (fby - fny * 7.5 - uy * 2).toFixed(1) + ' Z"/>' +
            '';
        }
        s += '<defs><mask id="sc-lr-m" maskUnits="userSpaceOnUse" x="0" y="0" width="' + W + '" height="' + H + '"><rect width="' + W + '" height="' + H + '" fill="#fff"/><path d="' + dropD + '" fill="#000"/></mask>' +
          '<clipPath id="sc-lr-clip"><path d="' + dropD + '"/></clipPath></defs>' +
          '<g class="sc-lr-fill"><path d="' + dropD + '"/></g>' +
          '<path class="sc-glass-tint" d="' + dropD + '"/>' +
          '<g clip-path="url(#sc-lr-clip)"><path class="sc-glass-in" d="' + dropD + '"/>' +
            '<ellipse class="sc-glass-gloss" cx="' + (bcx - Rb * .3).toFixed(1) + '" cy="' + (bcy - Rb * .45).toFixed(1) + '" rx="' + (Rb * .62).toFixed(1) + '" ry="' + (Rb * .34).toFixed(1) + '" transform="rotate(' + (Math.atan2(ay, ax) * 180 / Math.PI + 90).toFixed(1) + ' ' + (bcx - Rb * .3).toFixed(1) + ' ' + (bcy - Rb * .45).toFixed(1) + ')" fill="url(#sc-glass-gloss)"/></g>' +
          '<g class="sc-lr-edge" mask="url(#sc-lr-m)"><path d="' + dropD + '"/></g>' + farS +
          /* red drop lines: each run point to the human-expert SOTA line */
          runPts.map(function (q) { var rr = q.e.extMark ? RAD + (q.e.ext16 ? 8 : 5) : RAD, y1 = q.y < hy ? q.y + rr : q.y - rr; return Math.abs(hy - q.y) > rr + 2 ? '<line class="sc-lr-vl" x1="' + q.x.toFixed(1) + '" x2="' + q.x.toFixed(1) + '" y1="' + y1.toFixed(1) + '" y2="' + hy.toFixed(1) + '"/><circle class="sc-lr-vd" cx="' + q.x.toFixed(1) + '" cy="' + hy.toFixed(1) + '" r="2.6"/>' : ''; }).join('') +
          /* the caption sits in its own box laid over the teardrop's upper-left */
          '<rect class="sc-lr-cap-bg" x="' + tabX0.toFixed(1) + '" y="' + tabY.toFixed(1) + '" width="' + (tabX1 - tabX0).toFixed(1) + '" height="' + tabH.toFixed(1) + '" rx="8"/>';
        var capX = (tabX0 + tabX1) / 2;   /* lines centred in the box */
        /* three separate lines (so the pen animation writes them one after another) */
        s += '<g class="sc-ext-capg"><text class="sc-ext-cap" text-anchor="middle"><tspan class="sc-cap-lead" style="font-size:' + capFs0 + 'px" x="' + capX.toFixed(1) + '" y="' + (tabY + capFs0).toFixed(1) + '">' + CAP0 + '</tspan></text>' +
          '<text class="sc-ext-cap" text-anchor="middle"><tspan style="font-size:' + capFs + 'px" x="' + capX.toFixed(1) + '" y="' + (tabY + capFs0 + capFs - 1).toFixed(1) + '">' + CAP1 + '</tspan></text>' +
          '<text class="sc-ext-cap" text-anchor="middle"><tspan style="font-size:' + capFs + 'px" x="' + capX.toFixed(1) + '" y="' + (tabY + capFs0 + 2 * capFs - 3).toFixed(1) + '">' + CAP2 + '</tspan></text></g>' +
          '';
        extCap = [tabX0 - 2, tabY - 2, tabX1, tabY + tabH + 2];
        /* the red arrow runs behind the markers through 8 h -> 16 h -> 24 h, its head stopping at the 24 h ring */
        var lastA = runPts[runPts.length - 2], hx = r1.x - lastA.x, hy2 = r1.y - lastA.y, hl = Math.hypot(hx, hy2) || 1, hux = hx / hl, huy = hy2 / hl,
            tipX = r1.x - hux * (RAD + 12), tipY = r1.y - huy * (RAD + 12);
        s += '<path class="sc-ext-ar" d="M' + runPts.slice(0, -1).map(function (q) { return q.x.toFixed(1) + ' ' + q.y.toFixed(1); }).join(' L') + ' L' + (tipX - hux * 9).toFixed(1) + ' ' + (tipY - huy * 9).toFixed(1) + '"/>' +
          '<path class="sc-ext-ah" d="M' + tipX.toFixed(1) + ' ' + tipY.toFixed(1) + ' L' + (tipX - hux * 13 - huy * 7).toFixed(1) + ' ' + (tipY - huy * 13 + hux * 7).toFixed(1) + ' L' + (tipX - hux * 13 + huy * 7).toFixed(1) + ' ' + (tipY - huy * 13 - hux * 7).toFixed(1) + 'Z"/>';
        extBox = function (b) {   /* does a label box reach into the teardrop (or the caption tab)? sampled points, 4 px slack */
          var inT = function (x, y) {
            if (Math.hypot(x - bcx, y - bcy) < Rb - 4) return true;
            return [[[tpx, tpy], [t1x, t1y], [t2x, t2y]]].some(function (t) {
              var sg = function (a0, b0) { return (b0[0] - a0[0]) * (y - a0[1]) - (b0[1] - a0[1]) * (x - a0[0]); };
              var d1 = sg(t[0], t[1]), d2 = sg(t[1], t[2]), d3 = sg(t[2], t[0]);
              return (d1 > 0 && d2 > 0 && d3 > 0) || (d1 < 0 && d2 < 0 && d3 < 0);
            });
          };
          for (var fx = 0; fx <= 1; fx += .25) for (var fy = 0; fy <= 1; fy += .5) if (inT(b[0] + (b[2] - b[0]) * fx, b[1] + (b[3] - b[1]) * fy)) return true;
          return false;
        };
      }
      s += '</g>';
      extSvg = s.slice(extA); s = s.slice(0, extA);
    }
    var prad = function (p) { return p.e.extMark ? RAD + (p.e.ext16 ? 8 : 5) : RAD; };   /* drawn radius (16 h / 24 h markers are larger) */
    var boxes = pts.map(function (p) { var rr = prad(p); return [p.x - rr - 2, p.y - rr - 2, p.x + rr + 2, p.y + rr + 2]; });
    var p16b = pts.filter(function (q) { return q.e.ext16; })[0], cutX = p16b ? p16b.x - RAD - 175 : R0;
    boxes.push([L, T - 40, cutX, hy + 7], [cutX, hy - 7, R0, hy + 7],   /* labels stay below the 1,056 line, except the last (24 h) marker's own */ [dirX - 4, dirY - 4, dirX + 230, dirY + 52]);
    if (pfKeep) boxes.splice(boxes.length - 1, 1), pfKeep.forEach(function (bx) { boxes.push(bx); });   /* the Pareto arrow and its text replace the corner cue's keep-out */
    if (splitY != null) boxes.push([L, gT - 1, R0, gB + 1], [L, gT - 30, L + 40 + GTXT.length * (NARROW ? 6.2 : 8.6), gT]);   /* the handwritten note above the band */
    if (gapNote2) boxes.push(gapNote2);   /* ... and the one below it */
    if (false) boxes.push([gapSide[0] - 2, gT - 25, gapSide[0] + gapSide[1] + 2, gT], [gapSide[0] - 2, gB, gapSide[0] + gapSide[1] + 2, gB + 25]);
    if (extCap) boxes.push(extCap);   /* labels keep off the longer-run caption */   /* the gap labels are keep-out areas for model labels */
    var hit = function (b) { return boxes.some(function (o) { return b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]; }); };
    s += '<g class="sc-xhair" hidden>' +
      '<line class="sc-xh-v" x1="0" y1="0" x2="0" y2="' + B + '"/>' +
      '<line class="sc-xh-h" x1="' + L + '" y1="0" x2="0" y2="0"/>' +
      '<circle class="sc-xh-dx" cx="0" cy="' + B + '" r="3.2"/>' +
      '<circle class="sc-xh-dy" cx="' + L + '" cy="0" r="3.2"/>' +
      "</g>";
    /* the two red highlights float above the chart lines, translucent, under the markers and labels; hover lifts them */
    /* glass look for the floating highlights: a frosted white-to-pink fill (softens what lies under it), a white inner
       rim, a soft gloss, and a soft shadow (CSS); markers and labels stay crisp above */
    var glassDefs = '<defs>' +
      '<linearGradient id="sc-glass-v" x1="0" y1="0" x2="0" y2="1"><stop class="sc-gs0" offset="0"/><stop class="sc-gs1" offset=".55"/><stop class="sc-gs2" offset="1"/></linearGradient>' +
      '<linearGradient id="sc-glass-d" x1="0" y1="0" x2="1" y2="1"><stop class="sc-gs0" offset="0"/><stop class="sc-gs1" offset=".5"/><stop class="sc-gs2" offset="1"/></linearGradient>' +
      '<radialGradient id="sc-glass-gloss" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
      /* hand-drawn look: a slight wobble for pen strokes, and red hatching for fills */
      '<filter id="sc-rough" filterUnits="userSpaceOnUse" x="-' + W + '" y="-' + H + '" width="' + 3 * W + '" height="' + 3 * H + '"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.4" xChannelSelector="R" yChannelSelector="G"/></filter>' +
      '<filter id="sc-rough2" filterUnits="userSpaceOnUse" x="-' + W + '" y="-' + H + '" width="' + 3 * W + '" height="' + 3 * H + '"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="21" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" xChannelSelector="R" yChannelSelector="G"/></filter>' +
      '<pattern id="sc-hatch-r" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><line x1="0" y1="0" x2="0" y2="7" stroke="#ef4444" stroke-width="1.3" stroke-opacity=".35" stroke-linecap="round"/></pattern>' +
      '</defs>';
    var floatSvg = (gapSvg || extSvg) ? '<g class="sc-float">' + glassDefs + gapSvg + extSvg + '</g>' : '';   /* drawn last: laid over the markers and labels */
    s += '<g class="sc-pts">';
    pts.forEach(function (p, idx) {
      var e = p.e, col = mcol(e);
      var ring = "", extra = isExtra(e), r = extra ? RAD - 2 * Math.max(1, effDrop(e)) : e.extMark ? RAD + (e.ext16 ? 8 : 5) : RAD, old = faded(e);   /* the 16 h / 24 h markers are drawn larger */
      p.r = r;
      var aria = (e.oldTask ? "Older task version" + (old ? " (deprecated)" : "") + ". " : "") + e.model + " · " + harnessLabel(e) + ": " + fTT(e.ms) + " TPS · " + M.label.toLowerCase() + " " + M.fmt(e);
      s += '<g class="sc-pt' + (old ? " is-old" : "") + (extra ? " is-extra" : "") + '" data-idx="' + idx + '" tabindex="0" role="button" aria-label="' + esc(aria) + '">';
      /* a displaced marker whose true position is hidden under another marker gets no tick: the dot and line would only cross that icon */
      var covered = pts.some(function (q) { return q !== p && Math.hypot(q.x - p.tx, q.y - p.ty) < RAD + 4; });
      if (Math.abs(p.x - p.tx) > .5 && !covered) s += '<line class="pt-disp" x1="' + p.tx.toFixed(1) + '" y1="' + p.ty.toFixed(1) + '" x2="' + p.x.toFixed(1) + '" y2="' + p.y.toFixed(1) + '" stroke="' + col + '" stroke-width="1.2" opacity=".7"/><circle class="pt-disp" cx="' + p.tx.toFixed(1) + '" cy="' + p.ty.toFixed(1) + '" r="2.6" fill="' + col + '"/>';
      s += '<g class="sc-pt-b">' +
        '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + (r + 5) + '" class="pt-glow" fill="none" stroke="' + col + '"/>' +
        '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + (r + 5) + '" fill="transparent"/>' +
        '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + (r + 2.2) + '" class="pt-halo"/>' +
        '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + r + '" class="pt-ring" fill="#fff" stroke="' + col + '" stroke-width="2" filter="url(#psh)"' + ring + (extra ? ' opacity=".8"' : "") + "/>" +
        '<image href="assets/img/' + e.icon + '.svg" x="' + (p.x - (IC - (RAD - r)) / 2) + '" y="' + (p.y - (IC - (RAD - r)) / 2) + '" width="' + (IC - (RAD - r)) + '" height="' + (IC - (RAD - r)) + '"' + (extra ? ' opacity=".8"' : "") + "/>" +
        (e.extMark ? '<g class="sc-ext-hb" transform="translate(' + (p.x + r * .7).toFixed(1) + ' ' + (p.y + r * .78).toFixed(1) + ')"><rect x="-13" y="-8.5" width="26" height="17" rx="8.5"/><text y="3.8" text-anchor="middle">' + Math.round(e.hours) + 'h</text></g>' : "") +   /* hours badge on the longer-run markers */
        (multi[e.model] > 1 ? '<g class="eff-b"><circle cx="' + (p.x + r * .72) + '" cy="' + (p.y - r * .72) + '" r="6.5" fill="' + col + '" stroke="#fff" stroke-width="1.5"/>' +
          '<text x="' + (p.x + r * .72) + '" y="' + (p.y - r * .72 + 3.3) + '" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fff">' + (e.effort === "max" ? "X" : e.effort.charAt(0).toUpperCase()) + "</text></g>" : "") + "</g></g>";
    });
    s += "</g>";
    /* labels: each point gets a list of candidate boxes; a small backtracking search finds a set where no label
       hits a point, a reference line label or another label (greedy order fails when two points sit close) */
    var segBoxes = (typeof segs !== "undefined" ? segs : []).slice();
    tracks.forEach(function (q) {
      for (var k = 1; k < q.length; k++) {
        var n = Math.max(1, Math.ceil(Math.hypot(q[k][0] - q[k - 1][0], q[k][1] - q[k - 1][1]) / 8));
        for (var u = 0; u <= n; u++) { var px = q[k - 1][0] + (q[k][0] - q[k - 1][0]) * u / n, py = q[k - 1][1] + (q[k][1] - q[k - 1][1]) * u / n; segBoxes.push([px - 12, py - 12, px + 12, py + 12]); }
      }
    });
    function solve(obst) {
    var hitO = function (b) { return obst.some(function (o) { return b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]; }); };
    var opts = pts.map(function (p) {
      var e = p.e, tag = e.status === "diag" ? "interrupted" : e.status === "selfcheck" ? "not graded" : "";
      var nm = e.model;
      var short = isExtra(e) || (NARROW && !onFront(p)) || e.extMark;   /* the 16 h marker: a fixed tag beside it (below), not a solved label */   /* extra effort points, and off-frontier runs on phones: no label (badge + tooltip) */
      nm = e.extMark && !e.ext16 ? Math.round(e.hours) + " h" : e.model;   /* the mid (16 h) marker: a short tag, the red box says which run */
      var w = short ? 0 : nm.length * 6.9 + (tag ? tag.length * 5.9 + 12 : 0) + 4, h = short ? 0 : 16;   /* name only: cost and TPS are in the tooltip */
      /* candidate boxes around the point: 8 directions x growing gaps, nearest first; a box that is not right next
         to its point gets a leader line, and no leader may pass over another point (so every label is unambiguous) */
      var DIRS = [[1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1]], cands = [];
      [6, 16, 28, 42, 58, 76, 96, 120].forEach(function (gap) {
        DIRS.forEach(function (dv) {
          var r = prad(p) + gap, cx = p.x + dv[0] * r * (dv[1] ? .78 : 1), cy = p.y + dv[1] * r * (dv[0] ? .78 : 1);
          var bx = dv[0] > 0 ? cx : dv[0] < 0 ? cx - w : cx - w / 2;
          var by = dv[1] > 0 ? cy : dv[1] < 0 ? cy - h : cy - h / 2;
          cands.push([bx, by, dv[0] > 0 ? "start" : dv[0] < 0 ? "end" : "middle", gap]);
        });
        /* tight side positions: beside the point but shifted just below / above its centre (clear of a frontier line through it) */
        if (gap <= 16) [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (dv) {
          var bx = dv[0] > 0 ? p.x + prad(p) + gap : p.x - prad(p) - gap - w, by = dv[1] > 0 ? p.y + 3 : p.y - 3 - h;
          cands.push([bx, by, dv[0] > 0 ? "start" : "end", gap]);
        });
      });
      var near = function (c) { return [Math.max(c[0], Math.min(p.x, c[0] + w)), Math.max(c[1], Math.min(p.y, c[1] + h))]; };
      var segHitsPoint = function (a, b) {
        return pts.some(function (q) {
          if (q === p || Math.hypot(q.x - p.x, q.y - p.y) < 2 * RAD + 6) return false;   /* a point overlapping this one cannot be avoided */
          var dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((q.x - a[0]) * dx + (q.y - a[1]) * dy) / L2));
          return Math.hypot(a[0] + t * dx - q.x, a[1] + t * dy - q.y) < RAD + 3;
        });
      };
      var ok = cands.filter(function (c) {
        if (!(c[0] >= L + 2 && c[0] + w <= R0 + 18 && c[1] >= T - 6 && c[1] + h <= B - 2)) return false;
        if (hitO([c[0], c[1], c[0] + w, c[1] + h])) return false;
        if (!p.e.ext16 && c[1] < hy + 7) return false;   /* only the 24 h marker's label may sit above the human line */
        if (extBox && runPts.indexOf(p) < 0 && extBox([c[0], c[1], c[0] + w, c[1] + h])) return false;   /* other models' labels stay out of the red box */
        return c[3] <= 6 || !segHitsPoint([p.x, p.y], near(c));
      });
      /* order: nearest first; boxes on the frontier line cost as much as 30 px of extra distance */
      var onLine = function (c) { var bx = [c[0], c[1], c[0] + w, c[1] + h]; return segBoxes.some(function (o) { return bx[0] < o[2] && bx[2] > o[0] && bx[1] < o[3] && bx[3] > o[1]; }) ? 1 : 0; };
      ok = ok.map(function (c, i) { return { c: c, sc: c[3] + 60 * onLine(c) + i * 1e-3 }; }).sort(function (a, b) { return a.sc - b.sc; }).map(function (x) { return x.c; });
      var all = cands.filter(function (c) { return c[0] >= L + 2 && c[0] + w <= R0 + 18 && c[1] >= T - 6 && c[1] + h <= B - 2; });
      return { p: p, tag: tag, w: w, h: h, c: ok, all: all, short: short, onLine: onLine };
    });
    var picks = [], budget = 200000;
    var ov = function (a, b) { return a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]; };
    var order = opts.map(function (o, k) { return k; }).filter(function (k) { return !opts[k].short; })
      .sort(function (a, b) { return opts[a].c.length - opts[b].c.length; });   /* most constrained label first */
    var chosen = {}, bestSet = null, bestCost = Infinity;
    /* branch and bound: the layout with the least total distance (gap + frontier-line penalty), not just the first that fits */
    var lcost = function (o, c) { return c[3] + 60 * o.onLine(c); };
    (function dfs(j, acc) {
      if (acc >= bestCost) return;
      if (j === order.length) { bestCost = acc; bestSet = Object.assign({}, chosen); return; }
      if (--budget < 0) return;
      var k = order[j], o = opts[k];
      for (var i = 0; i < o.c.length; i++) {
        var c = o.c[i], bx = [c[0], c[1], c[0] + o.w, c[1] + o.h], lc = lcost(o, c);
        if (acc + lc >= bestCost) break;   /* candidates are sorted by cost: nothing cheaper follows */
        if (picks.some(function (q) { return ov(q.bx, bx); })) continue;
        picks.push({ c: c, bx: bx }); chosen[k] = c;
        dfs(j + 1, acc + lc);
        picks.pop(); delete chosen[k];
        if (budget < 0) return;
      }
    })(0, 0);
    var ok = !!bestSet;
    if (ok) chosen = bestSet;
    if (!ok) {
      /* no layout satisfies every rule: place labels one by one, nearest spot first, preferring a spot that hits
         nothing, then one that only crosses a leader rule, then the least overlap with labels and points */
      picks = []; chosen = {};
      var area = function (a, b) { return Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])); };
      order.forEach(function (k) {
        var o = opts[k], best = null, bestCost = Infinity;
        o.c.concat(o.all).forEach(function (c, i) {
          var bx = [c[0], c[1], c[0] + o.w, c[1] + o.h];
          var cost = picks.reduce(function (a, q) { return a + area(q.bx, bx); }, 0) * 10 + obst.reduce(function (a, q) { return a + area(q, bx); }, 0) * 10 +
                     (i >= o.c.length ? 500 : 0) + c[3] + 160 * o.onLine(c);
          if (cost < bestCost) { bestCost = cost; best = c; }
        });
        if (best) { chosen[k] = best; picks.push({ c: best, bx: [best[0], best[1], best[0] + o.w, best[1] + o.h] }); }
      });
    }
    return { opts: opts, picks: chosen };
    }
    /* labels never overlap points or each other; they avoid the frontier line where some layout allows it */
    var sol = solve(boxes);
    var opts = sol.opts, picks = sol.picks || {};
    s += '<g class="sc-lbls">';
    opts.forEach(function (o, k) {
      var e = o.p.e, col = mcol(e), w = o.w;
      if (o.short) return;
      if (NARROW && !onFront(o.p)) return;   /* phones: name only the Pareto-frontier runs (Terminal-Bench style); tap a point for the rest */
      var pick = picks[k] || o.c[0] || [o.p.x + RAD + 6, o.p.y - 15, "start", 6];
      var tx = pick[2] === "start" ? pick[0] : pick[2] === "end" ? pick[0] + w : pick[0] + w / 2;
      s += '<g class="sc-lbl' + (faded(e) ? " is-old" : "") + '" data-idx="' + k + '">';
      if (pick[3] > 6) {   /* leader line from the point's ring to the nearest edge of its label */
        var nx = Math.max(pick[0], Math.min(o.p.x, pick[0] + w)), ny = Math.max(pick[1] + 2, Math.min(o.p.y, pick[1] + o.h - 2));
        var d = Math.hypot(nx - o.p.x, ny - o.p.y) || 1, sx = o.p.x + (nx - o.p.x) / d * (o.p.r + 2), sy = o.p.y + (ny - o.p.y) / d * (o.p.r + 2);
        s += '<line class="lbl-lead" x1="' + sx.toFixed(1) + '" y1="' + sy.toFixed(1) + '" x2="' + (nx - (nx - o.p.x) / d * 3).toFixed(1) + '" y2="' + (ny - (ny - o.p.y) / d * 3).toFixed(1) + '" stroke="' + col + '" stroke-width="1" opacity=".55"' + (faded(e) ? ' stroke-dasharray="2 2"' : "") + "/>";
      }
      lblRects.push([pick[0] - 2, pick[1] - 2, pick[0] + w + 2, pick[1] + o.h + 2]);
      if (pick[3] > 6) for (var lt = 0; lt <= 1; lt += .1) lblRects.push([o.p.x + (nx - o.p.x) * lt - 3, o.p.y + (ny - o.p.y) * lt - 3, o.p.x + (nx - o.p.x) * lt + 3, o.p.y + (ny - o.p.y) * lt + 3]);
      s += '<rect x="' + (pick[0] - 2).toFixed(1) + '" y="' + (pick[1] - 2).toFixed(1) + '" width="' + (w + 4).toFixed(1) + '" height="' + (o.h + 4).toFixed(1) + '" fill="transparent"/>';
      s += '<text x="' + tx + '" y="' + (pick[1] + 11) + '" text-anchor="' + pick[2] + '" font-size="12" font-weight="600" fill="' + col + '" class="lbl lbl-name">' + esc(e.extMark && !e.ext16 ? Math.round(e.hours) + " h" : e.model) + (e.oldTask ? "†" : "") + (o.tag ? '<tspan dx="6" font-size="10" font-weight="500" fill="#b42318">' + o.tag + "</tspan>" : "") + "</text>";
      s += "</g>";
    });
    s += "</g>";
    var spanSvg = "";
    if (hy0 != null && hy0 - hy > 44) {
      var scx = R0 + 17, srr = 10.5, sgx = scx + srr + 7;
      var sy1 = hy0 - srr - 7, sy2 = hy + srr + 7, smy = (hy + hy0) / 2;
      spanSvg = '<g class="sc-ref-span" pointer-events="none">' +
        '<line class="sc-ref-span-l" x1="' + scx + '" y1="' + sy1.toFixed(1) + '" x2="' + scx + '" y2="' + (sy2 + 7).toFixed(1) + '"/>' +
        '<path class="sc-ref-span-ah" d="M' + scx + ' ' + sy2.toFixed(1) + ' l-4.4 8.2 h8.8 Z"/>' +
        '<text class="sc-ref-span-t" x="' + sgx + '" y="' + (smy - (NARROW ? -3 : 1)).toFixed(1) + '">' + L10N("54 days") + '</text>' +
        (NARROW ? '' : '<text class="sc-ref-span-s" x="' + sgx + '" y="' + (smy + 12).toFixed(1) + '">Oct 17 → Dec 10</text>') +
        '</g>';
    }
    s += floatSvg;   /* the glass highlights sit on top of everything in the plot */
    s += '<g class="sc-refs">' +
      spanSvg +
      sgRef(hy, "#64748b", "sc-ref-n-hi", "Human expert (specialized)", D.human.code, "sgl-nvidia-mega · Dec 10, 2026", D.human.ms, true) +
      (hy0 != null ? sgRef(hy0, "#94a3b8", "sc-ref-n-mid", "Human expert (initial)", D.humanInit.code, "sgl-nvidia-mega · Oct 17, 2026", D.humanInit.ms, true) : "") +
      sgRef(sy, "#b8bec8", "sc-ref-n-lo", "Human expert (general)", D.starterCode, "sglang v0.5.21", D.starter) +
      "</g>";
    var glass24 = is24 && !has24
      ? '<div class="sc-24h-glass" role="status" aria-live="polite"><div class="lb-glass-card">' +
          '<div class="lbg-top"><span class="lbg-pill sc-24h-pill"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>24h Case Study</span></div>' +
          '<p class="lbg-t"><strong>24-hour Case Study</strong> coming soon</p>' +
          '<p class="lbg-d">Extended 24-hour single-model runs that beat human SOTA are being verified.</p>' +
          '<button type="button" class="lbg-btn" data-set-hor="8h"><svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M15.5 10h-11M9.5 5l-5 5 5 5"/></svg>Back to 8h Complete Benchmark</button>' +
        '</div></div>'
      : "";
    host.classList.toggle("is-24h-soon", is24 && !has24);
    host.innerHTML = s + '</svg><div class="sc-tip" hidden></div>' + glass24;
    if (glass24) {
      var backBtn = host.querySelector('[data-set-hor="8h"]');
      if (backBtn) backBtn.addEventListener("click", function () { var b8 = $('#sc-hor button[data-hor="8h"]'); if (b8) b8.click(); });
    }
    /* interactive hover & focus on scatter points and their labels */
    var svgEl = host.querySelector(".sc-svg"), ptsLayer = host.querySelector(".sc-pts");
    var xhair = host.querySelector(".sc-xhair"), tip = host.querySelector(".sc-tip");
    var activeIdx = -1, moving = false;
    var clearHover = function () {
      if (moving || activeIdx < 0) return;
      activeIdx = -1;
      svgEl.classList.remove("has-hover");
      host.querySelectorAll(".sc-pt.is-hot, .sc-lbl.is-hot").forEach(function (n) { n.classList.remove("is-hot"); });
      if (xhair) xhair.setAttribute("hidden", "");
      if (tip) tip.hidden = true;
    };
    var setHover = function (idx) {
      if (typeof refHideNow === "function") refHideNow();   /* a model point takes over from a reference popup */
      if (idx === activeIdx || !pts[idx]) return;
      clearHover();
      activeIdx = idx;
      var p = pts[idx], e = p.e, col = mcol(e);
      svgEl.classList.add("has-hover");
      var ptNode = host.querySelector('.sc-pt[data-idx="' + idx + '"]');
      var lblNode = host.querySelector('.sc-lbl[data-idx="' + idx + '"]');
      if (ptNode) {
        ptNode.classList.add("is-hot");
        if (ptsLayer && ptNode !== ptsLayer.lastElementChild) {
          moving = true; ptsLayer.appendChild(ptNode); moving = false;
        }
      }
      if (lblNode) lblNode.classList.add("is-hot");
      if (xhair) {
        var xv = xhair.querySelector(".sc-xh-v"), xh = xhair.querySelector(".sc-xh-h");
        var dx = xhair.querySelector(".sc-xh-dx"), dy = xhair.querySelector(".sc-xh-dy");
        xv.setAttribute("x1", p.tx.toFixed(1)); xv.setAttribute("x2", p.tx.toFixed(1)); xv.setAttribute("y1", p.ty.toFixed(1)); xv.setAttribute("stroke", col);
        xh.setAttribute("y1", p.ty.toFixed(1)); xh.setAttribute("y2", p.ty.toFixed(1)); xh.setAttribute("x2", p.tx.toFixed(1)); xh.setAttribute("stroke", col);
        dx.setAttribute("cx", p.tx.toFixed(1)); dx.setAttribute("fill", col);
        dy.setAttribute("cy", p.ty.toFixed(1)); dy.setAttribute("fill", col);
        xhair.removeAttribute("hidden");
      }
      if (tip) {
        var sp = (e.approx ? "≈ " : "") + e.speedup.toFixed(3) + "×";
        tip.innerHTML =
          '<div class="sct-h"><img src="assets/img/' + e.icon + '.svg" alt="" width="16" height="16"><b>' + esc(e.model) + "</b>" +
          (e.effort ? '<span class="sct-eff">' + esc(e.effort) + "</span>" : "") +
          '<span class="sct-har">' + esc(e.harness) + "</span></div>" +
          '<div class="sct-g">' +
            "<div><span>TPS</span><b>" + fTT(e.ms) + "</b></div>" +
            "<div><span>Speedup</span><b>" + sp + "</b></div>" +
            "<div><span>Cost</span><b>" + esc(fCost(e)) + "</b></div>" +
            "<div><span>Out tok</span><b>" + esc(fTok(e)) + "</b></div>" +
            "<div><span>Steps</span><b>" + esc(fInt(e, "steps")) + "</b></div>" +
            "<div><span>Variants</span><b>" + esc(fInt(e, "variants")) + "</b></div>" +
          "</div>";
        tip.hidden = false;
        var sr = svgEl.getBoundingClientRect(), hr = host.getBoundingClientRect(), zf = (parseFloat(getComputedStyle(document.documentElement).zoom)||1);
        var px = ((sr.left - hr.left) + (p.x / W) * sr.width) / zf;
        var py = ((sr.top - hr.top) + (p.y / H) * sr.height) / zf;
        var tw = tip.offsetWidth, th = tip.offsetHeight;
        var left = px + (p.x > W * 0.62 ? -(tw + 20) : 20);
        var top = py + (p.y < H * 0.3 ? 18 : -(th + 14));
        left = Math.max(4, Math.min(hr.width / zf - tw - 4, left));
        top = Math.max(4, Math.min(hr.height / zf - th - 4, top));
        tip.style.transform = "translate(" + Math.round(left) + "px," + Math.round(top) + "px)";
      }
    };
    /* human-expert references in the right gutter: a popup with the numbers, dates, note and code links (commits / PRs);
       it stays open while the pointer moves into it, so the links can be clicked */
    var REFS = {
      hi: { r: D.human, kind: "specialized", repo: "sgl-nvidia-mega", when: D.human.span || D.human.date },
      mid: D.humanInit ? { r: D.humanInit, kind: "initial", repo: "sgl-nvidia-mega", when: D.humanInit.date } : null,
      lo: { r: { ms: D.starter, speedup: 1, code: D.starterCode, note: "Stock SGLang with a persistent runtime: the starter every agent run begins from. Timed by the verifier with external CUDA events." }, kind: "general", repo: "SGLang", when: "v0.5.21" }
    };
    var refHideT = 0, refShown = false;
    var refHideNow = function () { clearTimeout(refHideT); if (tip && refShown) { tip.hidden = true; tip.classList.remove("is-ref"); refShown = false; } };
    var refHide = function () { clearTimeout(refHideT); refHideT = setTimeout(refHideNow, 110); };   /* short grace period: long enough to move into the popup for its links */
    host._refHide = refHideNow;   /* one listener per page, always calling the current render's hide */
    if (!host._refHideBound) { host._refHideBound = true; var callHide = function () { if (host._refHide) host._refHide(); }; host.addEventListener("pointerleave", callHide); window.addEventListener("scroll", callHide, { passive: true }); }
    var refShow = function (g) {
      var d = REFS[g.getAttribute("data-ref")]; if (!d || !tip) return;
      clearTimeout(refHideT); clearHover();
      var r = d.r, ms = r.ms || [];
      var ctx = ms.map(function (v, k) { return "<div><span>" + ["1K", "8K", "32K", "128K"][k] + " ctx</span><b>" + fT(v) + "</b></div>"; }).join("");
      var links = (r.code || []).map(function (l) { return '<a href="' + l.u + '" target="_blank" rel="noopener">' + esc(l.t) + ' ↗</a>'; }).join("");
      tip.innerHTML =
        '<div class="sct-h"><img src="assets/img/sglang.png" alt="" width="16" height="16"><b>Human expert · ' + esc(d.kind) + '</b><span class="sct-har">' + esc(d.repo) + '</span></div>' +
        '<div class="sct-g">' +
          "<div><span>TPS</span><b>" + fTT(ms) + "</b></div>" +
          "<div><span>Speedup</span><b>" + (r.approx ? "≈ " : "") + (r.speedup || 1).toFixed(2) + "×</b></div>" +
        "</div>" +
        '<div class="sct-when">' + esc(d.when || "") + '</div>' +
        '<div class="sct-g sct-ctx">' + ctx + "</div>" +
        (links ? '<div class="sct-code"><span>Code</span>' + links + "</div>" : "") +
        (r.note ? '<p class="sct-note">' + esc(r.note) + "</p>" : "");
      tip.classList.add("is-ref"); tip.hidden = false; refShown = true;
      var hr = host.getBoundingClientRect(), gr = g.getBoundingClientRect(), zf = (parseFloat(getComputedStyle(document.documentElement).zoom) || 1);
      var tw = tip.offsetWidth, th = tip.offsetHeight;
      /* open over the right-hand gutter (not the plot): start at the icon, run right, below the label (or above if no room) */
      var maxRight = (document.documentElement.clientWidth - 8 - hr.left) / zf;
      var left = Math.min((gr.left - hr.left) / zf, maxRight - tw), top = (gr.bottom - hr.top) / zf + 6;
      if (top + th > hr.height / zf - 4) top = (gr.top - hr.top) / zf - th - 6;
      top = Math.max(4, top);
      tip.style.transform = "translate(" + Math.round(left) + "px," + Math.round(top) + "px)";
    };
    /* hand-drawn extras, placed from the rendered text: a pen clock(+) before the note, and up/down arrows by the boundary words */
    (function () {
      var NS = "http://www.w3.org/2000/svg", mk = function (parent, tag, at) { var n = document.createElementNS(NS, tag); for (var k in at) n.setAttribute(k, at[k]); parent.appendChild(n); return n; };
      var lead = host.querySelector(".sc-ext-cap .sc-cap-lead"), ext = host.querySelector(".sc-float .sc-ext");
      if (lead && ext) {
        try {
          var lb = lead.getBBox(), farP = host.querySelector(".sc-ext .sc-lr-farh"), fb = farP ? farP.getBBox() : null, cx = fb ? fb.x - 16 : lb.x - 14, cy = fb ? fb.y + fb.height + 12 : lb.y + lb.height * .55,   /* clock: beside the tip of the arrow past 24 h (fallback: before the note) */ g = mk(ext, "g", { "class": "sc-hand-clock", transform: "rotate(-4 " + cx + " " + cy + ")" });
          mk(g, "circle", { cx: cx, cy: cy, r: 8.5 });
          mk(g, "path", { d: "M" + cx + " " + (cy - 5) + " V" + cy + " L" + (cx + 3.6) + " " + (cy + 2.2) });
          mk(g, "path", { d: "M" + (cx + 9.5) + " " + (cy - 12.5) + " v6 M" + (cx + 6.5) + " " + (cy - 9.5) + " h6", "class": "sc-hand-plus" });
        } catch (e) {}
      }
      /* doodle: the agent (robot, arms up) beats the human (slumped), in the gutter above the SOTA label */
      var capT = host.querySelector(".sc-ext-cap");
      if (capT && ext) {
        try {
          var dsc = NARROW ? .9 : 1.25, bx = R0 + (NARROW ? 52 : 78), by = hy - (NARROW ? 30 : 38), d = mk(ext, "g", { "class": "sc-doodle", transform: "translate(" + bx + " " + by + ") scale(" + dsc + ")" });   /* in the right gutter, above the SOTA label */
          /* robot */
          mk(d, "rect", { x: -27, y: -34, width: 14, height: 11, rx: 2.5 });
          mk(d, "path", { d: "M-20 -34 v-5 M-21.5 -40.5 a1.5 1.5 0 1 0 3 0 a1.5 1.5 0 1 0 -3 0" });
          mk(d, "path", { "class": "sc-dd-fill", d: "M-23.5 -29.5 h.1 M-16.5 -29.5 h.1" });
          mk(d, "rect", { x: -28, y: -21, width: 16, height: 14, rx: 2 });
          mk(d, "path", { d: "M-28 -18 L-35 -28 M-12 -18 L-5 -28 M-24 -7 v8 M-16 -7 v8" });
          mk(d, "path", { "class": "sc-dd-spark", d: "M-37 -33 l-3 -3 M-3 -33 l3 -3 M-20 -46 v-3" });
          /* human, slumped */
          mk(d, "circle", { cx: 8, cy: -14, r: 4.2 });
          mk(d, "path", { d: "M9 -9.5 C 11 -4 13 -1 15 1 M11.5 -6 L6 0 M12 -5 L17 -1 M15 1 L11 1 M15 1 L19 1" });
          mk(d, "path", { "class": "sc-dd-drop", d: "M3 -19 q-1 3 1 4" });
        } catch (e) {}
      }
      var gap = host.querySelector(".sc-float .sc-gap"), em1 = host.querySelector(".sc-gap-t:not(.sc-gap-t2) .sc-gap-em"), em2 = host.querySelector(".sc-gap-t2 .sc-gap-em");
      if (gap && em1 && em2) {
        try {
          var a = em1.getBBox(), b = em2.getBBox(), tb2 = host.querySelector(".sc-gap-t2").getBBox();
          var ux = a.x + a.width + 9, uy0 = a.y + a.height - 2, uy1 = a.y - 8;   /* closed-source: up, right after the word */
          mk(gap, "path", { "class": "sc-hand-ar", d: "M" + ux + " " + uy0 + " C" + (ux + 2) + " " + (uy0 - 8) + " " + (ux - 1) + " " + (uy1 + 8) + " " + ux + " " + uy1 });
          mk(gap, "path", { "class": "sc-hand-ar", d: "M" + (ux - 5) + " " + (uy1 + 6) + " L" + ux + " " + uy1 + " L" + (ux + 5) + " " + (uy1 + 7) });
          var dx = tb2.x + tb2.width + 9, dy0 = b.y + 2, dy1 = b.y + b.height + 10;   /* open-source: down, right after the line */
          mk(gap, "path", { "class": "sc-hand-ar", d: "M" + dx + " " + dy0 + " C" + (dx - 2) + " " + (dy0 + 8) + " " + (dx + 1) + " " + (dy1 - 8) + " " + dx + " " + dy1 });
          mk(gap, "path", { "class": "sc-hand-ar", d: "M" + (dx - 5) + " " + (dy1 - 6) + " L" + dx + " " + dy1 + " L" + (dx + 5) + " " + (dy1 - 7) });
        } catch (e) {}
      }
    })();
    /* pen-writing animation for the highlight notes: once per page (first time the chart is in view) and again
       each time the notes are switched back on. Strokes are drawn along their length, text is wiped in left to right,
       hatched fills fade in; everything is set to its start state right here so nothing flashes before it plays. */
    (function () {
      var fl = host.querySelector(".sc-float");
      if (!fl || host._hlPlayed) return;
      var NS = "http://www.w3.org/2000/svg", steps = [], t = 0;
      var q = function (sel) { return Array.prototype.slice.call(fl.querySelectorAll(sel)); };
      var stroke = function (els, dur, gap) {
        els.forEach(function (el) {
          var L = 0; try { L = el.getTotalLength(); } catch (e) {}
          if (!L) return;
          el.style.strokeDasharray = L + " " + L; el.style.strokeDashoffset = L;
          steps.push({ at: t, run: function () { el.style.transition = "stroke-dashoffset " + dur + "ms cubic-bezier(.4,.1,.3,1)"; el.style.strokeDashoffset = 0; setTimeout(function () { el.style.transition = el.style.strokeDasharray = el.style.strokeDashoffset = ""; }, dur + 30); } });
          t += gap;
        });
      };
      var fade = function (els, dur) { els.forEach(function (el) { el.style.opacity = 0; steps.push({ at: t, run: function () { el.style.transition = "opacity " + dur + "ms ease"; el.style.opacity = ""; } }); }); };
      var write = function (els, dur) {
        els.forEach(function (el) {
          var b; try { b = el.getBBox(); } catch (e) { return; }
          var id = "sc-wipe-" + Math.random().toString(36).slice(2, 8), cp = document.createElementNS(NS, "clipPath"), r = document.createElementNS(NS, "rect");
          cp.setAttribute("id", id); cp.setAttribute("clipPathUnits", "userSpaceOnUse");
          r.setAttribute("x", b.x - 6); r.setAttribute("y", b.y - 8); r.setAttribute("height", b.height + 16); r.setAttribute("width", 0);
          cp.appendChild(r); fl.appendChild(cp); el.setAttribute("clip-path", "url(#" + id + ")");
          var W0 = b.width + 12, d = Math.max(450, Math.min(dur, W0 * 4.5));
          steps.push({ at: t, run: function () {
            var t0 = performance.now();
            (function f(now) { var k = Math.min(1, (now - t0) / d); r.setAttribute("width", W0 * k); if (k < 1) requestAnimationFrame(f); else el.removeAttribute("clip-path"); })(t0);
          } });
          t += d * .85;
        });
      };
      /* order: the boundary, its note and arrows; then the 24 h run, its drop lines, note, clock, doodle, arrow */
      stroke(q(".sc-gap .sc-gap-edge"), 650, 220); t += 300;
      fade(q(".sc-gap .sc-gap-band, .sc-gap .sc-glass-tint"), 500);
      write(q(".sc-gap .sc-gap-t:not(.sc-gap-t2)"), 1100);
      stroke(q(".sc-gap .sc-hand-ar").slice(0, 2), 260, 160);
      write(q(".sc-gap .sc-gap-t2"), 700);
      stroke(q(".sc-gap .sc-hand-ar").slice(2), 260, 160); t += 200;
      stroke(q(".sc-ext .sc-lr-edge path"), 900, 500);
      fade(q(".sc-ext .sc-lr-fill, .sc-ext .sc-glass-tint, .sc-ext .sc-glass-gloss"), 600);
      fade(q(".sc-ext .sc-lr-vl, .sc-ext .sc-lr-vd"), 500); t += 350;
      write(q(".sc-ext .sc-ext-cap"), 1400);
      stroke(q(".sc-ext .sc-hand-clock circle, .sc-ext .sc-hand-clock path"), 300, 110);
      stroke(q(".sc-ext .sc-doodle rect, .sc-ext .sc-doodle circle, .sc-ext .sc-doodle path"), 220, 70);
      stroke(q(".sc-ext .sc-lr-far"), 400, 250); fade(q(".sc-ext .sc-lr-farh"), 250);
      var play = function () { host._hlPlayed = true; steps.forEach(function (st) { setTimeout(st.run, st.at); }); };
      if ("IntersectionObserver" in window) {
        var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); play(); } }, { threshold: .35 });
        io.observe(svgEl);
      } else play();
    })();
    /* glass highlights are pointer-transparent; light them up when the pointer is over their shape */
    var hlShapes = Array.prototype.map.call(host.querySelectorAll(".sc-float .sc-hl"), function (g) { return [g, g.querySelector(".sc-gap-band, .sc-lr-fill path")]; }).filter(function (x) { return x[1]; });
    if (hlShapes.length && svgEl && svgEl.createSVGPoint) {
      var hp = svgEl.createSVGPoint();
      svgEl.addEventListener("pointermove", function (ev) {
        var m = svgEl.getScreenCTM(); if (!m) return;
        hp.x = ev.clientX; hp.y = ev.clientY; var q = hp.matrixTransform(m.inverse());
        var anyIn = false, keep = {};
        hlShapes.forEach(function (x) {
          var inside = false; try { inside = x[1].isPointInFill(q); } catch (e) {}
          x[0].classList.toggle("is-hover", inside);
          if (!inside) return; anyIn = true;
          if (x[0].classList.contains("sc-ext")) runPts.forEach(function (rp) { keep[pts.indexOf(rp)] = 1; });
          else { var bb2 = x[1].getBBox(); pts.forEach(function (pp, k) { if (pp.y > bb2.y - RAD - 2 && pp.y < bb2.y + bb2.height + RAD + 2) keep[k] = 1; }); }
        });
        svgEl.classList.toggle("has-hl-hover", anyIn);
        host.querySelectorAll(".sc-pt, .sc-lbl").forEach(function (n) { n.classList.toggle("is-hl-keep", anyIn && !!keep[n.getAttribute("data-idx")]); });
      });
      svgEl.addEventListener("pointerleave", function () { hlShapes.forEach(function (x) { x[0].classList.remove("is-hover"); }); svgEl.classList.remove("has-hl-hover"); host.querySelectorAll(".is-hl-keep").forEach(function (n) { n.classList.remove("is-hl-keep"); }); });
    }
    host.querySelectorAll(".sc-ref-g").forEach(function (g) {
      g.addEventListener("pointerenter", function () { refShow(g); });
      g.addEventListener("pointerleave", refHide);
      g.addEventListener("focus", function () { refShow(g); });
      g.addEventListener("blur", refHide);
    });
    if (tip) {
      tip.addEventListener("pointerenter", function () { if (refShown) clearTimeout(refHideT); });
      tip.addEventListener("pointerleave", function () { if (refShown) refHide(); });
    }
    host.querySelectorAll(".sc-pt, .sc-lbl").forEach(function (node) {
      var idx = Number(node.getAttribute("data-idx"));
      node.addEventListener("pointerenter", function () { setHover(idx); });
      node.addEventListener("pointerleave", function (ev) {
        var rel = ev.relatedTarget && ev.relatedTarget.closest && ev.relatedTarget.closest("[data-idx]");
        if (rel && Number(rel.getAttribute("data-idx")) === idx) return;
        clearHover();
      });
      if (node.classList.contains("sc-pt")) {
        /* keyboard focus only: a point focused by a click (or restored focus after reload) must not leave the chart stuck in a hover state */
        node.addEventListener("focus", function () { var fv = true; try { fv = node.matches(":focus-visible"); } catch (err) {} if (fv) setHover(idx); });
        node.addEventListener("blur", clearHover);
      }
    });
    svgEl.addEventListener("pointerleave", clearHover);
    window.addEventListener("blur", clearHover);
    document.addEventListener("visibilitychange", clearHover);
    host.addEventListener("pointerdown", function () { var a = document.activeElement; if (a && a.closest && a.closest(".sc-pt")) a.blur(); });
    var lab = $("#sc-metric"); if (lab) lab.textContent = M.label.toLowerCase();
    /* the "How … is counted" chip next to the title explains the current tab's quantity */
    /* a disclosure button: opens a small panel between the title and the chart (2026-12-07, was a hover tooltip) */
    var ctip = $("#sc-cost-tip"), pop = $("#sc-cost-pop");
    if (ctip && pop) {
      var setHow = function () {
        var open = ctip.getAttribute("aria-expanded") === "true" && !!METRICS[curKey].how;
        $(".sc-how", ctip).textContent = METRICS[curKey].how;   /* fixed label; the chevron and aria-expanded carry the state (WAI-ARIA disclosure pattern) */
        pop.hidden = !open;
      };
      if (!ctip.dataset.bound) {
        ctip.dataset.bound = "1";
        ctip.addEventListener("click", function () { ctip.setAttribute("aria-expanded", ctip.getAttribute("aria-expanded") === "true" ? "false" : "true"); setHow(); });
      }
      ctip.hidden = !M.how;
      pop.textContent = M.tip || "";
      setHow();
    }
    var note = $("#sc-missing"), missing = rows.filter(function (e) { return available.indexOf(e) === -1; });
    if (note) {
      note.hidden = !missing.length;
      note.textContent = missing.length ? M.label + " unavailable for " + missing.map(function (e) { return e.model + (SHOW_EFF && e.effort ? " (" + e.effort + ")" : ""); }).join(", ") + ". These runs are omitted from this plot and its Pareto frontier." : "";
    }
  }

  /* "Show more details" unfolds the Variants tab and the reasoning-effort toggle; folding them back returns the
     figure and table to the default view (Cost tab if Variants was open, effort hidden) */
  function moreDetails() {
    var btn = $("#lb-more"), top = btn && btn.closest(".lb-top"); if (!top) return;
    var extras = top.querySelectorAll(".lb-extra");
    btn.addEventListener("click", function () {
      var open = !top.classList.contains("lb-open");
      top.classList.toggle("lb-open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      var fx = $("#fold-extra"); if (fx) fx.hidden = !open;   /* the figure title names the Variants dimension only while it is shown */
      Array.prototype.forEach.call(extras, function (x) {
        x.setAttribute("aria-hidden", open ? "false" : "true");
        var f = x.matches("button, input") ? x : x.querySelector("input"); if (f) f.tabIndex = open ? 0 : -1;
      });
      if (!open) {
        var v = $('#sc-tabs button[data-m="variants"]');
        if (v && v.getAttribute("aria-selected") === "true") $('#sc-tabs button[data-m="cost"]').click();
        var cb = $("#eff-toggle");
        if (cb && cb.checked) { cb.checked = false; cb.dispatchEvent(new Event("change")); }
      }
    });
  }

  function effToggle() {
    var cb = $("#eff-toggle"); if (!cb) return;
    var sync = function () {
      SHOW_EFF = cb.checked;
      var k = $("#eff-key"); if (k) k.hidden = !SHOW_EFF;
      var n = $("#eff-note"); if (n) n.hidden = !SHOW_EFF;
      scatter(); board(); table();
    };
    cb.addEventListener("change", sync);
    cb.checked = false;   /* starts folded (Show more details); drop a box state the browser restored on back/forward */
  }

  function scatterTabs() {
    window.__scRedraw = function () { scatter(); };   /* the phone full-screen view redraws the chart at its new width */
    var bar = $("#sc-tabs"); if (!bar) return;
    bar.addEventListener("click", function (ev) {
      var b = ev.target.closest("button[data-m]"); if (!b) return;
      Array.prototype.forEach.call(bar.querySelectorAll("button"), function (x) { x.setAttribute("aria-selected", x === b ? "true" : "false"); });
      scatter(b.getAttribute("data-m"));
    });
    var lr = $("#sc-lr");
    if (lr) lr.addEventListener("change", function () { SHOW_LR = lr.checked; var h = $("#scatter"); if (h && SHOW_LR) h._hlPlayed = false; scatter(); });   /* switching the notes back on replays the pen animation */
    var hor = $("#sc-hor"), wrap = hor && hor.closest(".sc-hor-wrap"), cap = $("#sc-hor-cap");
    if (hor && wrap) {
      hor.addEventListener("click", function (ev) {
        var b = ev.target.closest("button[data-hor]"); if (!b) return;
        var v = b.getAttribute("data-hor"); if (v === curHor) return;
        curHor = v;
        wrap.setAttribute("data-hor", v);
        Array.prototype.forEach.call(hor.querySelectorAll("button[data-hor]"), function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        if (cap) cap.textContent = v === "24h" ? "Case Study" : "Complete Benchmark";
        scatter();
      });
    }
  }

  /* ---------- leaderboard table: bar of equivalent TPS with a whisker over the four contexts ---------- */
  /* bars are drawn relative to the starter (same TPS measure as the rows): 0.8x .. 2.0x, so the starter is short and gaps read clearly */
  var RLO = 0.8, RHI = 2.0;
  var rel = function (t) { return t / tpsOf(D.starter); };
  var pct = function (t) { return Math.max(0, Math.min(1, (rel(t) - RLO) / (RHI - RLO))) * 100; };
  var STARTER = { name: "Human expert (general)", sub: "SGLang + persistent runtime", ms: null, note: "The starting point every run begins from. Timed by the verifier with external CUDA events." };

  function tipHtml(e, kind) {
    var h = "<b>" + esc(kind ? e.name : e.model + " · " + harnessLabel(e)) + "</b>";
    for (var i = 0; i < 4; i++) h += "<div><span>ctx " + CTX[i] + "</span><span>" + fT(e.ms[i]) + " TPS · " + f3(e.ms[i]) + " ms</span></div>";
    if (!kind) {
      h += "<div><span>cost · output tokens</span><span>" + fCost(e) + " · " + fTok(e) + "</span></div>";
      h += "<div><span>model calls · A/B jobs</span><span>" + fInt(e, "steps") + " · " + fInt(e, "abJobs") + "</span></div>";
      h += "<div><span>variants measured · full checks</span><span>" + fInt(e, "variants") + " · " + fInt(e, "checks") + "</span></div>";
      var g = groupOf(agentOf(e)).filter(function (x) { return !x.oldTask; });
      var rr = [];
      g.forEach(function (x) { (x.reruns || []).forEach(function (r) { rr.push((r.effort || (g.length > 1 ? x.effort : "")) ? (r.effort || x.effort) + " " + r.speedup.toFixed(3) + "×" : r.speedup.toFixed(3) + "×"); }); });
      if (rr.length) h += "<div><span>other runs (in error bar)</span><span>" + rr.join(" · ") + "</span></div>";
      if (g.length > 1) h += "<div><span>by reasoning effort</span><span>" + g.map(function (x) { return x.effort + " " + x.speedup.toFixed(3) + "×" ; }).join(" · ") + "</span></div>";
    }
    /* 2026-12-07 (user): model rows show numbers only; the verdict text stays in data.js. Reference rows keep their note. */
    return h + (kind ? "<p>" + esc(e.note) + "</p>" : "");
  }

  function trow(e, kind) {
    var ref = !!kind, col = ref ? (kind === "human" ? "var(--ref-bar)" : "var(--ref-bar-2)") : vcol(e);
    if (col === "#1A1A1A") col = "var(--ink)";
    var t = tpsOf(e.ms);
    /* error bar: TPS (same measure as the bar) over every complete run of this model on the current task: its runs at different
       reasoning efforts plus each one's reruns (repeat runs with the same setting) */
    var effs = [];
    if (!ref) groupOf(agentOf(e)).filter(function (x) { return !x.oldTask && x.ms[0] != null; }).forEach(function (x) {
      effs.push(tpsOf(x.ms));
      (x.reruns || []).forEach(function (r) { effs.push(TR(r)); });
    });
    var lo = Math.min.apply(null, effs), hi = Math.max.apply(null, effs);
    var cls = !ref && (e.status === "diag" || faded(e)) ? " muted" : "";
    var tag = ref ? "" : e.status === "diag" ? '<small class="st">interrupted</small>' : e.status === "selfcheck" ? '<small class="st" title="the agent\'s last full self-check (run_all.sh); the independent verifier has not run yet">not graded</small>' : "";
    var logo = ref ? '<svg class="tl-ref" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="10" cy="6.5" r="3.2"/><path d="M3.8 17.2c.7-3.4 3.2-5.3 6.2-5.3s5.5 1.9 6.2 5.3"/></svg>' : '<img src="assets/img/' + e.icon + '.svg" alt="" width="16" height="16">';
    var sp = ref ? (kind === "human" ? "≈ " + D.human.speedup.toFixed(2) + "×" : "1.00×") : (e.approx ? "≈ " : "") + e.speedup.toFixed(3) + "×";
    var cells = ref ? ["—", "—", "—", "—"] : [fCostCell(e), fTok(e), fInt(e, "steps"), fInt(e, "variants")];
    return '<div class="tr' + (ref ? " ref" : "") + (!ref && faded(e) ? " old" : "") + '" tabindex="0" data-i="' + (ref ? kind : rowId(e)) + '">' +
      '<div class="c-m' + (ref ? " c-m2" : "") + '">' + logo + "<span>" + esc(ref ? e.name : e.model) + (!ref && e.oldTask ? "†" : "") + "</span></div>" +
      (ref ? "" : '<div class="c-h"><span>' + esc(e.harness) + "</span>" + (e.effort ? "<em>" + esc(e.effort) + "</em>" : "") + "</div>") +
      '<div class="c-b"><i class="bar' + cls + '" style="--w:' + pct(t).toFixed(2) + "%;--c:" + col + '"></i>' +
      (effs.length > 1 ? '<i class="wh" style="--a:' + pct(lo).toFixed(2) + "%;--b:" + pct(hi).toFixed(2) + '%"></i>' : "") +
      '<i class="g1" style="--x:' + pct(tpsOf(D.starter)).toFixed(2) + '%"></i><i class="g2" style="--x:' + pct(tpsOf(D.human.ms)).toFixed(2) + '%"></i></div>' +
      '<div class="c-n"><b>' + fTT(e.ms) + "</b></div>" +
      '<div class="c-n">' + tag + sp + "</div>" +
      cells.map(function (c) { return '<div class="c-n">' + c + "</div>"; }).join("") + "</div>";
  }

  /* another effort run of the same model (lower than the head row), attached under its row as a thin bar with small numbers */
  function subrow(e) {
    var t = tpsOf(e.ms);
    var cells = [fCostCell(e), fTok(e), fInt(e, "steps"), fInt(e, "variants")];
    return '<div class="tr eff-sub" tabindex="0" data-i="' + rowId(e) + '">' +
      '<div class="c-m"></div><div class="c-h"><span class="sub-k">' + esc(e.effort) + "</span></div>" +
      '<div class="c-b"><i class="bar" style="--w:' + pct(t).toFixed(2) + "%;--c:" + vcol(e) + '"></i>' +
      '<i class="g1" style="--x:' + pct(tpsOf(D.starter)).toFixed(2) + '%"></i><i class="g2" style="--x:' + pct(tpsOf(D.human.ms)).toFixed(2) + '%"></i></div>' +
      '<div class="c-n">' + fTT(e.ms) + "</div>" +
      '<div class="c-n">' + e.speedup.toFixed(3) + "×</div>" +
      cells.map(function (c) { return '<div class="c-n">' + c + "</div>"; }).join("") + "</div>";
  }

  function board() {
    var el = $("#board"); if (!el) return;
    STARTER.ms = D.starter;
    var h = '<div class="th"><div>Model</div><div>Harness</div><div>TPS vs starter' + (AVG ? "" : " · ctx 1,242") + '</div><div class="c-n">TPS</div><div class="c-n">Speedup</div><div class="c-n">Cost</div><div class="c-n">Out tok</div><div class="c-n">Steps</div><div class="c-n">Variants</div></div>';
    /* 2026-12-11 (user): the same Gemini 4 Neon run continued to 24 h, above the human expert (the chart's side panel, as a table row) */
    var cs24 = D.caseStudy24h, k24 = cs24 && cs24.checkpoints[cs24.checkpoints.length - 1];
    if (k24) {
      var t24 = tpsOf(k24.ms);
      h += '<div class="tr r24" tabindex="0" data-i="neon24">' +
        '<div class="c-m"><img src="assets/img/' + cs24.icon + '.svg" alt="" width="16" height="16"><span>' + esc(cs24.model) + ' <em class="r24-k">24 h</em></span></div>' +
        '<div class="c-h"><span>' + esc(cs24.harness) + "</span>" + (cs24.effort ? "<em>" + esc(cs24.effort) + "</em>" : "") + "</div>" +
        '<div class="c-b"><i class="bar" style="--w:' + pct(t24).toFixed(2) + "%;--c:" + (cs24.color || vcol(cs24)) + '"></i>' +
        '<i class="g1" style="--x:' + pct(tpsOf(D.starter)).toFixed(2) + '%"></i><i class="g2" style="--x:' + pct(tpsOf(D.human.ms)).toFixed(2) + '%"></i></div>' +
        '<div class="c-n"><b>' + fTT(k24.ms) + "</b></div>" +
        '<div class="c-n">' + k24.speedup.toFixed(3) + "×</div>" +
        (cs24.usage ? [fCostCell(cs24.usage), fTok(cs24.usage), fInt(cs24.usage, "steps"), "—"] : ["—", "—", "—", "—"]).map(function (c) { return '<div class="c-n">' + c + "</div>"; }).join("") + "</div>";
    }
    h += trow(D.human, "human");
    /* rows follow the bars: equivalent TPS, mean of the four contexts (the speedup column is their geometric mean) */
    var bRows = sorted().sort(function (a, b) { return tpsOf(b.ms) - tpsOf(a.ms); });
    /* closed-source / open-source divider, as in the chart: only when every closed-source run is faster than every open one */
    var bProp = bRows.filter(function (e) { return e.group === "prop"; }).map(function (e) { return tpsOf(e.ms); }),
        bOpen = bRows.filter(function (e) { return e.group === "open"; }).map(function (e) { return tpsOf(e.ms); });
    var bSplit = bProp.length && bOpen.length && Math.min.apply(null, bProp) > Math.max.apply(null, bOpen), bSeen = false, bSeenP = false;
    var lockC = '<svg viewBox="0 0 14 14" aria-hidden="true"><rect x="2" y="6" width="10" height="7" rx="1.6"/><path d="M4.2 6V4.6a2.8 2.8 0 0 1 5.6 0V6"/></svg>',
        lockO = '<svg viewBox="0 0 14 14" aria-hidden="true"><rect x="2" y="6" width="10" height="7" rx="1.6"/><path d="M4.2 6V4.6a2.8 2.8 0 0 1 5.4-1"/></svg>';
    bRows.forEach(function (e) {
      /* two group headers: one above the first closed-source row, one above the first open-source row */
      if (bSplit && !bSeenP && e.group === "prop") { bSeenP = true; h += '<div class="lb-split lb-split-p" role="separator"><span class="lb-split-hi">' + lockC + 'Closed-source frontier models</span></div>'; }
      if (bSplit && !bSeen && e.group === "open") { bSeen = true; h += '<div class="lb-split lb-split-o" role="separator"><span class="lb-split-lo">' + lockO + 'Open-source models</span></div>'; }
      var subs = SHOW_EFF ? othersOf(e) : [];
      var r = trow(e);
      h += subs.length ? r.replace('<div class="tr', '<div class="tr has-sub') : r;
      subs.forEach(function (s) { h += subrow(s); });
    });
    h += trow(STARTER, "starter");
    h += '<div class="ax"><div></div><div></div><div class="c-b">';
    for (var r = RLO; r <= RHI + 1e-9; r += 0.2) h += '<span style="--x:' + ((r - RLO) / (RHI - RLO) * 100) + '%">' + r.toFixed(1) + "×</span>";
    h += "</div></div>";
    el.innerHTML = h;
    if (el.dataset.wired) return;   /* re-render (effort toggle): listeners and the entry animation are set up once */
    el.dataset.wired = "1";
    el.classList.add("pre");
    /* 2026-12-08 (user): no pop-up on the rows; the hovered row lifts instead (CSS) */
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { el.classList.remove("pre"); io.disconnect(); } }, { threshold: 0.15 });
      io.observe(el);
    } else { el.classList.remove("pre"); }
  }

  /* ---------- results table ---------- */
  function table() {
    /* same quantities as the chart tabs: equivalent TPS averaged over the four contexts, then cost, output tokens,
       agent steps and variants tested */
    var tb = $("#restable tbody"); if (!tb) return;
    var rows = sorted();
    var avg = function (ms) { var v = ms.filter(function (x) { return x != null; }); return { t: v.reduce(function (a, x) { return a + tps(x); }, 0) / v.length, n: v.length }; };
    var best = Math.max.apply(null, rows.filter(verified).map(function (e) { return avg(e.ms).t; }));
    var cell = function (k, e) { return '<td class="num">' + METRICS[k].fmt(e) + "</td>"; };
    var tpsCell = function (ms, top) {
      var a = avg(ms);
      return '<td class="num' + (top ? " top" : "") + '">' + Math.round(a.t).toLocaleString("en-US") + (a.n < 4 ? '<sup title="only the 1,242-token context has a recorded time">*</sup>' : "") + "</td>";
    };
    var hu = D.human, hu0 = D.humanInit, dash = '<td class="num">—</td>', person = '<svg class="tl-ref" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="10" cy="6.5" r="3.2"/><path d="M3.8 17.2c.7-3.4 3.2-5.3 6.2-5.3s5.5 1.9 6.2 5.3"/></svg>';
    var refName = function (n, sub) { return '<td><span class="tm">' + person + "<span>" + esc(n) + "<small>" + esc(sub) + "</small></span></span></td>"; };
    var h = '<tr class="ref">' + refName(hu.name, hu.sub) + tpsCell(hu.ms, false) + '<td class="num">≈ ' + hu.speedup.toFixed(2) + "×</td>" + dash + dash + dash + dash +
      '<td><span class="tag plan">reference</span></td><td>' + esc(hu.note) + "</td></tr>";
    if (hu0) {
      h += '<tr class="ref">' + refName(hu0.name, hu0.sub) + tpsCell(hu0.ms, false) + '<td class="num">≈ ' + hu0.speedup.toFixed(2) + "×</td>" + dash + dash + dash + dash +
        '<td><span class="tag plan">reference</span></td><td>' + esc(hu0.note) + "</td></tr>";
    }
    rows.forEach(function (e) {
      var st = STATUS[e.status];
      h += '<tr><td><span class="tm"><img src="assets/img/' + e.icon + '.svg" alt="" width="18" height="18"><span><strong>' + esc(e.model) + "</strong><small>" + esc(harnessLabel(e)) + " · " + (e.group === "prop" ? "proprietary" : "open-weight") + "</small></span></span></td>";
      h += tpsCell(e.ms, verified(e) && avg(e.ms).t === best);
      h += '<td class="num">' + (e.approx ? "≈ " : "") + e.speedup.toFixed(3) + "×</td>";
      h += cell("cost", e) + cell("tok", e) + cell("steps", e) + cell("variants", e);
      h += '<td><span class="tag ' + st[0] + '">' + st[1] + "</span></td><td>" + esc(e.verdict) + "</td></tr>";
    });
    h += '<tr class="ref">' + refName(STARTER.name, STARTER.sub) + tpsCell(D.starter, false) + '<td class="num">1.000×</td>' + dash + dash + dash + dash;
    h += '<td><span class="tag plan">baseline</span></td><td>Timed by the verifier with external CUDA events.</td></tr>';
    tb.innerHTML = h;
  }


  /* ---------- block-precision dot plot: two small multiples (old rule = maximum, new rule = median of the worst
     group) on the same rows, with the pass zone shaded; a verdict that contradicts the known answer gets a halo ---------- */
  function dots() {
    var host = $("#dots"); if (!host) return;
    var S = D.scenarios, W = 480, L = 158, R = 8, pg = 14, rowH = 21, top = 56, gap = 24;
    var nOk = S.filter(function (s) { return s.kind === "ok"; }).length;
    var H = top + S.length * rowH + gap + 26;
    var pw = (W - L - R - pg) / 2;
    var panels = [{ k: "max", t: "Old rule · maximum", x0: L }, { k: "med", t: "New rule · median", x0: L + pw + pg }];
    var y = function (i) { return top + i * rowH + (i >= nOk ? gap : 0) + rowH / 2; };
    var yEnd = y(S.length - 1) + rowH / 2 + 4;
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Two panels with the same 14 scenarios. Old rule, maximum over all samples: 6 of the 10 legitimate implementations land above the threshold and would fail. New rule, median of the worst group: all 10 legitimate implementations are below 1 and all 4 broken ones above it.">';
    s += '<text class="grp" x="0" y="' + (top - 8) + '">LEGITIMATE · MUST PASS</text>';
    s += '<text class="grp" x="0" y="' + (y(nOk) - rowH / 2 - 6) + '">BROKEN · MUST FAIL</text>';
    S.forEach(function (d, i) {
      s += '<text class="nm" x="0" y="' + (y(i) + 4) + '"><tspan font-weight="600">' + d.id + "</tspan> " + esc(d.nm) + "</text>";
    });
    panels.forEach(function (P) {
      var X = function (v) { return P.x0 + pw * Math.min(v, 4) / 4; };
      var wrong = S.filter(function (d) { return (d[P.k] > 1) !== (d.kind !== "ok"); }).length, okN = S.length - wrong;
      s += '<rect class="zp" x="' + X(0) + '" y="' + (top - 2) + '" width="' + (X(1) - X(0)) + '" height="' + (yEnd - top + 2) + '"/>';
      s += '<rect class="zf" x="' + X(1) + '" y="' + (top - 2) + '" width="' + (X(4) - X(1)) + '" height="' + (yEnd - top + 2) + '"/>';
      s += '<text class="pt" x="' + P.x0 + '" y="14">' + P.t + "</text>";
      s += '<text class="ps ' + (wrong ? "bad" : "good") + '" x="' + P.x0 + '" y="32">' + okN + " / " + S.length + " right" + "</text>";
      s += '<text class="zl" x="' + (X(0) + 4) + '" y="' + (top + 9) + '">pass</text><text class="zl zlf" x="' + (X(4) - 4) + '" y="' + (top + 9) + '" text-anchor="end">fail</text>';
      [1, 2, 3].forEach(function (t) { s += '<text class="tk" text-anchor="middle" x="' + X(t) + '" y="' + (H - 6) + '">' + t + "</text>"; });
      s += '<line class="thr" x1="' + X(1) + '" x2="' + X(1) + '" y1="' + (top - 2) + '" y2="' + yEnd + '"/>';
      S.forEach(function (d, i) {
        var v = d[P.k], c = d.kind === "ok" ? "#3b4b8f" : "#c0271c", yy = y(i), bad = (v > 1) !== (d.kind !== "ok");
        if (bad) s += '<circle class="halo" cx="' + X(v) + '" cy="' + yy + '" r="9"/>';
        s += '<circle cx="' + X(v) + '" cy="' + yy + '" r="5" fill="' + c + '"><title>' + d.id + ": " + (P.k === "max" ? "maximum over all samples " : "median of the worst group ") + v.toFixed(2) + (bad ? " (wrong verdict)" : "") + "</title></circle>";
      });
    });
    host.innerHTML = s + "</svg>";
  }

  /* ---------- two pages: index.html (overview, 01-02) and details.html (03-07) ----------
     An in-page link whose target is not on this page is pointed at the other page. */
  function views() {
    var zhp = /^zh/i.test(document.documentElement.lang || ""), PG = window.__UFB_PAGES || { index: "index.html", details: "details.html", indexZh: "index.zh.html", detailsZh: "details.zh.html" }, other = PG[(document.documentElement.classList.contains("page-details") ? "index" : "details") + (zhp ? "Zh" : "")];   /* the offline export renames the pages */
    Array.prototype.forEach.call(document.querySelectorAll('a[href^="#"]'), function (a) {
      var id = a.getAttribute("href").slice(1); if (!id) return;
      if (!document.getElementById(id)) a.setAttribute("href", other + "#" + id);
    });
    /* arriving with #section from the other page: land on it once the charts above have been drawn */
    var go = function () {
      var t = location.hash ? document.getElementById(location.hash.slice(1)) : null;
      if (t) t.scrollIntoView({ block: "start", behavior: "auto" });
    };
    if (location.hash) { requestAnimationFrame(go); window.addEventListener("load", go); }
  }


  /* ---------- architecture figure (blog page only): four "Design N" modules. The rest of the figure is faded so the
     modules stand out as parts of it; each label sits in an empty gap next to its module and links to the section ---------- */
  function archCallouts() {
    var here = document.documentElement.classList.contains("page-details");
    var fig = document.querySelector(".arch.ax"); if (!fig || !here) return;
    var parts = [
      [".ax-prob", "1", "Task boundary", "boundary"],
      [".ax-vis .v-kit, .ax-vis .v-eng", "2", "Skill for faster iteration", "iter"],
      [".ax-out .ax-item:nth-of-type(2)", "3", "Correctness test", "correct"],
      [".arch-priv", "4", "Anti-hacking", "antihack"]
    ];
    fig.classList.add("ax-spot");
    var NS = "http://www.w3.org/2000/svg";
    var veil = document.createElementNS(NS, "svg"); veil.setAttribute("class", "ax-veil"); veil.setAttribute("aria-hidden", "true");
    var vp = document.createElementNS(NS, "path"); vp.setAttribute("fill-rule", "evenodd"); veil.appendChild(vp);
    fig.appendChild(veil);
    var boxes = parts.map(function (p) {
      var a = document.createElement("a");
      a.className = "ax-call ax-d" + p[1];
      a.href = "#" + p[3];
      a.setAttribute("aria-label", "Design " + p[1] + ", " + p[2] + ": read the section");
      a.innerHTML = '<span class="ax-call-t"><b>' + p[1] + '</b>Design ' + p[1] + ' \u00b7 ' + p[2] + "</span>";
      fig.appendChild(a);
      return [a, p[0]];
    });
    function rr(x, y, w, h, r) {
      return "M" + (x + r) + " " + y + "h" + (w - 2 * r) + "a" + r + " " + r + " 0 0 1 " + r + " " + r + "v" + (h - 2 * r) + "a" + r + " " + r + " 0 0 1 -" + r + " " + r +
        "h-" + (w - 2 * r) + "a" + r + " " + r + " 0 0 1 -" + r + " -" + r + "v-" + (h - 2 * r) + "a" + r + " " + r + " 0 0 1 " + r + " -" + r + "z";
    }
    function place() {
      /* measured rects are in screen pixels, but the callouts are positioned in the figure's own CSS pixels; they differ
         whenever a CSS zoom applies (html { zoom: .9 } on wide screens, the fit-to-width zoom on small ones) */
      /* measure the real CSS-px -> screen-px scale inside the figure with a 100px probe: page zoom and the figure's own
         fit-to-width zoom both apply, and offsetWidth does not report them consistently across browsers */
      var probe = document.createElement("i"); probe.style.cssText = "position:absolute;left:0;top:0;width:100px;height:1px;visibility:hidden;pointer-events:none";
      fig.appendChild(probe); var z = probe.getBoundingClientRect().width / 100 || 1; var pr = probe.getBoundingClientRect(); fig.removeChild(probe);
      var f = fig.getBoundingClientRect(), fw = f.width / z, fh = f.height / z;
      f = { left: pr.left, top: pr.top, width: f.width, height: f.height };   /* origin of the callouts' own coordinate space (padding box) */
      veil.setAttribute("viewBox", "0 0 " + fw + " " + fh);
      var d = rr(0, 0, fw, fh, 18);
      boxes.forEach(function (l) {
        var ts = Array.prototype.slice.call(fig.querySelectorAll(l[1])).map(function (e) { return e.getBoundingClientRect(); }).filter(function (q) { return q.width; });
        if (!ts.length) { l[0].style.display = "none"; return; }
        var x0 = Math.min.apply(null, ts.map(function (q) { return q.left; })), y0 = Math.min.apply(null, ts.map(function (q) { return q.top; }));
        var x1 = Math.max.apply(null, ts.map(function (q) { return q.right; })), y1 = Math.max.apply(null, ts.map(function (q) { return q.bottom; }));
        var pad = 6, x = (x0 - f.left) / z - pad, y = (y0 - f.top) / z - pad, w = (x1 - x0) / z + 2 * pad, h = (y1 - y0) / z + 2 * pad;
        l[0].style.display = "";
        l[0].style.left = x + "px"; l[0].style.top = y + "px"; l[0].style.width = w + "px"; l[0].style.height = h + "px";
        d += rr(x, y, w, h, 14);
      });
      vp.setAttribute("d", d);
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("load", place);
    if (window.ResizeObserver) { var ro = new ResizeObserver(place); ro.observe(fig); boxes.forEach(function (l) { fig.querySelectorAll(l[1]).forEach(function (e) { ro.observe(e); }); }); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    [300, 1200, 3000].forEach(function (t) { setTimeout(place, t); });
  }

  /* ---------- floating contents: open/close, remember the choice, mark the current section ---------- */
  function contents() {
    var box = $("#floatToc"); if (!box) return;
    var btn = $(".toc-btn", box), close = $(".toc-close", box);
    var KEY = "ufb-toc";
    function set(open, save) {
      box.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      if (save) { try { localStorage.setItem(KEY, open ? "1" : "0"); } catch (e) {} }
    }
    /* on wide screens CSS shows the list as a fixed column; the button and panel are the narrow-screen fallback */
    set(false, false);
    btn.addEventListener("click", function () { set(true, true); });
    close.addEventListener("click", function () { set(false, true); btn.focus(); });
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && box.classList.contains("open")) set(false, true); });

    var links = Array.prototype.slice.call(box.querySelectorAll("#toc a"));
    var secs = links.map(function (a) { var h = a.getAttribute("href"); return h.charAt(0) === "#" ? document.getElementById(h.slice(1)) : null; });
    box.addEventListener("click", function (ev) {
      if (ev.target.closest("#toc a")) set(false, false);
    });
    var cur = -1;
    function upd() {
      var k = 0;
      for (var i = 0; i < secs.length; i++) if (secs[i] && secs[i].offsetParent !== null && secs[i].getBoundingClientRect().top - 140 <= 0) k = i;
      if (k === cur) return; cur = k;
      links.forEach(function (a, i) { a.classList.toggle("on", i === k); });
    }
    window.addEventListener("scroll", upd, { passive: true });
    upd();
  }

  /* model picker in the setting bars: only one model today, the menu says more are coming */
  function pickers() {
    Array.prototype.forEach.call(document.querySelectorAll(".mpick"), function (m) {
      var b = m.querySelector(".mpick-btn"), menu = m.querySelector(".mpick-menu");
      b.addEventListener("click", function (ev) { ev.stopPropagation(); var open = menu.hidden; document.querySelectorAll(".mpick-menu").forEach(function (x) { x.hidden = true; }); menu.hidden = !open; b.setAttribute("aria-expanded", open ? "true" : "false"); });
    });
    document.addEventListener("click", function () { document.querySelectorAll(".mpick-menu").forEach(function (x) { x.hidden = true; }); });
    /* hero picker: switch name, logo, emblem and setting line */
    var hero = document.querySelector(".lb-hero");
    if (!hero) return;
    var M = {
      ds: { name: "DeepSeek-V4.1-Flash", img: "assets/img/deepseek.svg", soon: false },
      qwen: { name: "Qwen4-35B-A3B", img: "assets/img/qwen.svg", soon: true, d: "M19.713 2.825h-5.907c0-.251-.066-.503-.196-.728L12.819.728A1.46 1.46 0 0 0 11.559 0h-1.58c-.52 0-1 .275-1.26.728l-2.42 4.19a1.45 1.45 0 0 0 0 1.453l.791 1.37c.26.448.74.727 1.26.727h11.36c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-.79-1.37a1.46 1.46 0 0 0-1.26-.728zM.195 9.905l2.951 5.115a1.46 1.46 0 0 0-.531.531l-.791 1.37a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h4.84c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451L5.086 7.083a1.46 1.46 0 0 0-1.26-.728h-1.58c-.52 0-1 .276-1.26.728l-.79 1.37a1.45 1.45 0 0 0 0 1.452m15.888 13.367 2.951-5.115c.217.125.469.196.728.196h1.582c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-2.42-4.191a1.46 1.46 0 0 0-1.259-.728h-1.582c-.52 0-1 .276-1.259.728l-5.678 9.838a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h1.582c.52 0 1-.275 1.26-.728z" }
    };
    var emb = hero.querySelectorAll(".em-whale path, .em-ghost path");
    Array.prototype.forEach.call(emb, function (e) { M.ds.d = M.ds.d || e.getAttribute("d"); });
    var btn = hero.querySelector(".mpick-btn"), items = hero.querySelectorAll(".mpick-menu li[data-model]");
    var sec = hero.closest("#results");
    function pick(k) {
      var m = M[k]; if (!m) return;
      btn.querySelector("b").textContent = m.name;
      btn.querySelector("img").src = m.img;
      btn.setAttribute("aria-label", "Served model: " + m.name + ". Choose a model");
      Array.prototype.forEach.call(emb, function (e) { e.setAttribute("d", m.d); });
      hero.setAttribute("data-model", k);
      Array.prototype.forEach.call(items, function (li) { var on = li.getAttribute("data-model") === k; li.classList.toggle("on", on); li.setAttribute("aria-selected", on ? "true" : "false"); });
      Array.prototype.forEach.call(hero.querySelectorAll(".lbq-body [data-model]"), function (el) { if (el.tagName !== "LI") el.hidden = el.getAttribute("data-model") !== k; });
      if (sec) {
        sec.setAttribute("data-model", k);
        sec.classList.toggle("is-soon", !!m.soon);
        Array.prototype.forEach.call(sec.querySelectorAll(".lb-glass"), function (gl) {
          gl.hidden = !m.soon;
          var ico = gl.querySelector(".lbg-ico"), mod = gl.querySelector(".lbg-model");
          if (ico) ico.src = m.img;
          if (mod) mod.textContent = m.name;
        });
      }
    }
    if (sec) {
      Array.prototype.forEach.call(sec.querySelectorAll("[data-pick-model]"), function (b) {
        b.addEventListener("click", function () { pick(b.getAttribute("data-pick-model")); });
      });
    }
    Array.prototype.forEach.call(items, function (li) {
      function go(ev) { ev.stopPropagation(); pick(li.getAttribute("data-model")); li.parentNode.hidden = true; btn.setAttribute("aria-expanded", "false"); btn.focus(); }
      li.addEventListener("click", go);
      li.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); go(ev); } });
    });
  }
  pickers();

  (function agentPicker() {
    var root = document.getElementById("ag-pick"); if (!root) return;
    var hs = root.querySelectorAll('[data-kind="h"] button'), ls = root.querySelectorAll('[data-kind="l"] button');
    var cur = function (list) { return Array.prototype.filter.call(list, function (b) { return b.getAttribute("aria-pressed") === "true"; })[0]; };
    var fits = function (h, l) { return (" " + h.getAttribute("data-apis") + " ").indexOf(" " + l.getAttribute("data-api") + " ") >= 0; };
    var press = function (list, b) { Array.prototype.forEach.call(list, function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); };
    var sync = function () {
      var h = cur(hs), l = cur(ls);
      Array.prototype.forEach.call(ls, function (x) { x.classList.toggle("off", !fits(h, x)); });
      if (!fits(h, l)) { l = Array.prototype.filter.call(ls, function (x) { return fits(h, x); })[0]; press(ls, l); }
      Array.prototype.forEach.call(document.querySelectorAll(".sel-h"), function (e) { e.textContent = h.getAttribute("data-id"); });
      Array.prototype.forEach.call(document.querySelectorAll(".sel-l"), function (e) { e.textContent = l.getAttribute("data-id"); });
      Array.prototype.forEach.call(document.querySelectorAll(".ag-key"), function (e) { e.textContent = l.getAttribute("data-key"); });
      var API = { anthropic_messages: "Anthropic Messages", openai_responses: "OpenAI Responses", chatgpt: "ChatGPT sign-in", openai_chat_completions: "OpenAI Chat Completions" };
      var speaks = h.getAttribute("data-apis").split(" ").map(function (x) { return API[x]; }).join(" / ");
      var ok = Array.prototype.filter.call(ls, function (x) { return fits(h, x); }).map(function (x) { return (x.querySelector(".ag-n") || x).textContent.trim(); });
      var api = l.getAttribute("data-api"), cred = api === "chatgpt" ? "chatgpt" : l.getAttribute("data-id") === "claude-gateway" ? "claude" : "key";
      Array.prototype.forEach.call(document.querySelectorAll("[data-cred]"), function (e) { e.hidden = e.getAttribute("data-cred") !== cred; });
      var vars = (l.getAttribute("data-key") || "").replace(/^export\s+/, "");
      Array.prototype.forEach.call(document.querySelectorAll(".ag-mkey"), function (e) { e.textContent = vars; });
      var why = document.querySelector(".ag-why");
      if (why) why.textContent = (h.querySelector(".ag-n") || h).textContent.trim() + " speaks " + speaks + ": pairs with " + ok.join(", ") + ".";
    };
    Array.prototype.forEach.call(hs, function (b) { b.addEventListener("click", function () { press(hs, b); sync(); }); });
    Array.prototype.forEach.call(ls, function (b) { b.addEventListener("click", function () { if (!fits(cur(hs), b)) return; press(ls, b); sync(); }); });
    sync();
  })();

  (function agentModes() {
    var w = document.querySelector(".ag-wrap"); if (!w) return;
    var sw = w.querySelector(".ag-toggle"), sides = w.querySelectorAll(".ag-side");
    var set = function (m) {
      w.setAttribute("data-mode", m);
      if (sw) sw.setAttribute("aria-checked", m === "own" ? "true" : "false");
      Array.prototype.forEach.call(sides, function (x) { x.setAttribute("aria-pressed", x.getAttribute("data-mode") === m ? "true" : "false"); });
    };
    Array.prototype.forEach.call(sides, function (b) { b.addEventListener("click", function () { set(b.getAttribute("data-mode")); }); });
    if (sw) sw.addEventListener("click", function () { set(w.getAttribute("data-mode") === "own" ? "use" : "own"); });
  })();

  (function guidePaths() {
    var g = document.querySelector(".guide"); if (!g) return;
    var sw = g.querySelector(".g0 .g-toggle"), sides = g.querySelectorAll(".g0 .g-side[data-path]");
    var set = function (p) {
      g.setAttribute("data-path", p);
      if (sw) sw.setAttribute("aria-checked", p === "modal" ? "true" : "false");
      Array.prototype.forEach.call(sides, function (x) { x.setAttribute("aria-pressed", x.getAttribute("data-path") === p ? "true" : "false"); });
    };
    Array.prototype.forEach.call(sides, function (b) { b.addEventListener("click", function () { set(b.getAttribute("data-path")); }); });
    if (sw) sw.addEventListener("click", function () { set(g.getAttribute("data-path") === "modal" ? "docker" : "modal"); });
  })();

  (function rulerReveal() {
    var figs = document.querySelectorAll(".ruler.ra");
    if (!figs.length || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("play"); io.unobserve(e.target); }
      });
    }, { threshold: 0.55 });
    Array.prototype.forEach.call(figs, function (f) { f.classList.add("anim"); io.observe(f); });
  })();

  (function themeToggle() {
    var root = document.documentElement, btn = document.querySelector(".theme-btn");
    if (!btn) return;
    var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    var isDark = function () { var t = root.getAttribute("data-theme"); return t ? t === "dark" : !!(mq && mq.matches); };
    var sync = function () { btn.setAttribute("aria-pressed", isDark() ? "true" : "false"); };
    btn.addEventListener("click", function () {
      var t = isDark() ? "light" : "dark";
      root.setAttribute("data-theme", t);
      try { localStorage.setItem("ufb-theme", t); } catch (e) {}
      sync();
    });
    if (mq && mq.addEventListener) mq.addEventListener("change", sync);
    sync();
  })();
  /* submission email template: button opens a dialog; "Copy email" copies To, Subject and body as plain text */
  function mailTemplate() {
    var dlg = $("#mail-dlg"), open = $("[data-mail-open]");
    if (!dlg || !open) return;
    var ok = dlg.querySelector(".mail-ok");
    open.addEventListener("click", function () { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", ""); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg || e.target.closest("[data-mail-close]")) dlg.close ? dlg.close() : dlg.removeAttribute("open"); });
    dlg.addEventListener("close", function () { ok.textContent = ""; open.focus(); });
    dlg.querySelector("[data-mail-copy]").addEventListener("click", function () {
      var text = "To: " + $("#mail-to").textContent + "\nSubject: " + $("#mail-subj").textContent + "\n\n" + $("#mail-body").textContent;
      var done = function () { ok.textContent = "Copied. Paste it into your mail client."; };
      var fallback = function () {
        var ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
        dlg.appendChild(ta); ta.select();
        try { document.execCommand("copy"); done(); } catch (e) { ok.textContent = "Select the text above and copy it."; }
        dlg.removeChild(ta);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    });
  }
  scatter("cost"); scatterTabs(); board(); table(); effToggle(); moreDetails(); dots(); views(); contents(); mailTemplate(); archCallouts();
})();

/* "What we offer" / "What we call for": entrance animation the first time each panel scrolls into view */
(function offerAnim() {
  var panels = document.querySelectorAll(".offer:not(.call)");   /* "What we call for" is shown at once, no staged entrance (2026-12-11) */
  if (!panels.length || !("IntersectionObserver" in window)) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  Array.prototype.forEach.call(panels, function (p) {
    p.classList.add("oa");
    /* stagger dots and cards */
    Array.prototype.forEach.call(p.querySelectorAll(".of-d1"), function (d, i) { d.style.transitionDelay = (0.55 + i * 0.006).toFixed(3) + "s"; });
    Array.prototype.forEach.call(p.querySelectorAll(".pv-a, .ofx, .call-lead"), function (el, i) { el.style.transitionDelay = (i * 0.08).toFixed(2) + "s"; });
    /* illustrations assemble piece by piece; evidence-figure labels fade in */
    Array.prototype.forEach.call(p.querySelectorAll(".pv .il"), function (svg) {
      var kids = Array.prototype.filter.call(svg.children, function (c) { return c.tagName !== "defs" && c.tagName !== "title"; });
      kids.forEach(function (c, i) {
        c.classList.add(c.hasAttribute("transform") ? "oa-f" : "oa-u");
        c.style.animationDelay = (0.15 + i * 0.07).toFixed(2) + "s";
      });
    });
    Array.prototype.forEach.call(p.querySelectorAll(".of-svg text, .of-svg .of-ic, .of-svg image, .of-svg circle:not(.of-pt):not(.of-pn), .of-svg .of-ax, .of-svg .of-brk, .of-svg .of-d0"), function (c, i) {
      c.classList.add("oa-f");
      c.style.animationDelay = (0.35 + (i % 24) * 0.035).toFixed(3) + "s";
    });
    /* curves draw themselves */
    Array.prototype.forEach.call(p.querySelectorAll(".of-ct, .of-cn"), function (c) {
      try { var L = c.getTotalLength(); c.style.strokeDasharray = L; c.style.strokeDashoffset = L; c.dataset.len = L; } catch (e) {}
    });
    /* numbers count up: the digits right inside .ofx-num */
    p._counts = [];
    Array.prototype.forEach.call(p.querySelectorAll(".ofx-num"), function (n) {
      Array.prototype.forEach.call(n.childNodes, function (t) {
        if (t.nodeType === 3 && /^\s*\d+\s*$/.test(t.nodeValue)) { p._counts.push({ node: t, to: +t.nodeValue.trim() }); t.nodeValue = "0"; }
      });
    });
  });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var p = e.target; io.unobserve(p);
      p.classList.add("oa-in");
      Array.prototype.forEach.call(p.querySelectorAll(".of-ct, .of-cn"), function (c) { c.style.strokeDashoffset = 0; });
      (p._counts || []).forEach(function (c) {
        var t0 = null, dur = 1100;
        function step(ts) { if (!t0) t0 = ts; var k = Math.min(1, (ts - t0) / dur); k = 1 - Math.pow(1 - k, 3); c.node.nodeValue = String(Math.round(c.to * k)); if (k < 1) requestAnimationFrame(step); }
        setTimeout(function () { requestAnimationFrame(step); }, 250);
      });
    });
  }, { threshold: 0.45, rootMargin: "0px 0px -12% 0px" });
  /* start watching only after the page has finished loading, so the animation plays when the panel is actually seen */
  function start() { setTimeout(function () { Array.prototype.forEach.call(panels, function (p) { io.observe(p); }); }, 300); }
  if (document.readyState === "complete") start(); else window.addEventListener("load", start, { once: true });
})();

/* "Fully automated" panel: cycles between the 8-hour and the 24-hour result (2026-12-11).
   data-cycle="90:8 h:944:4|106:24 h:1115:6" = percent of the human-expert engine's TPS (944 / 1,056 and 1,115 / 1,056), the agent
   hours, its TPS and the width of its time bar; the "time spent / decode TPS" figure under the panel follows the same cycle */
(function ofxCycle() {
  var els = document.querySelectorAll(".ofx[data-cycle]");
  if (!els.length) return;
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  Array.prototype.forEach.call(els, function (el) {
    var st = el.getAttribute("data-cycle").split("|").map(function (x) { var p = x.split(":"); return { v: +p[0], h: p[1], t: +p[2] || 0, tw: +p[3] || 0 }; });
    /* the figure below: agent row = first time bar + its label, first TPS bar + its value; the human row's TPS bar sets the scale */
    var fig = (el.closest(".offer-i") || document).querySelector(".of-svg"), fb = fig ? fig.querySelectorAll("rect.of-b1") : [], fhb = fig ? fig.querySelectorAll("rect.of-b2") : [];
    var fTime = fb[0], fTps = fb[1], fTl = fig && fig.querySelector(".of-tval:not(.of-in)"), fVal = fig && fig.querySelector(".of-val");
    var hum = fhb[1], hv = fig && fig.querySelectorAll(".of-val")[1], hT = hv ? +hv.textContent.replace(/[^0-9]/g, "") : 0, sc = hum && hT ? +hum.getAttribute("width") / hT : 0;
    var x0 = fTps ? +fTps.getAttribute("x") : 0, xt0 = fTime ? +fTime.getAttribute("x") : 0;
    function setFig(a, b, q) {
      if (!fig || !sc || !a.t || !b.t) return;
      var t = a.t + (b.t - a.t) * q, w = t * sc, tw = a.tw + (b.tw - a.tw) * q;
      fTps.setAttribute("width", w.toFixed(1)); fVal.setAttribute("x", (x0 + w + 7).toFixed(1)); fVal.textContent = Math.round(t).toLocaleString("en-US") + " TPS";
      fTime.setAttribute("width", tw.toFixed(1)); fTl.setAttribute("x", (xt0 + tw + 7).toFixed(1));
    }
    var num = el.querySelector(".ofx-num"), hb = el.querySelector(".ofx-a b"); if (!num || !hb || st.length < 2) return;
    var tn = Array.prototype.filter.call(num.childNodes, function (t) { return t.nodeType === 3 && /^\s*\d+\s*$/.test(t.nodeValue); })[0]; if (!tn) return;
    if (still) return;   /* reduced motion: the 8-hour figure stays */
    var k = 0, panel = el.closest(".offer") || el, seen = false, timer = null;
    function go() {
      var a = st[k], b = st[(k + 1) % st.length]; k = (k + 1) % st.length;
      hb.classList.add("ofx-swap");
      setTimeout(function () { hb.textContent = b.h; if (fTl) fTl.textContent = b.h; hb.classList.remove("ofx-swap"); el.classList.toggle("ofx-is24", k === 1); }, 250);
      var t0 = performance.now(), dur = 900;
      requestAnimationFrame(function step(ts) { var q = Math.min(1, Math.max(0, (ts - t0) / dur)); q = q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2; tn.nodeValue = String(Math.round(a.v + (b.v - a.v) * q)); setFig(a, b, q); if (q < 1) requestAnimationFrame(step); });
    }
    function run() { if (timer) return; timer = setInterval(go, 3600); }
    function stop() { clearInterval(timer); timer = null; }
    /* start once the entrance count-up (to 90) has finished; pause while the panel is off screen */
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) { if (!seen) { seen = true; setTimeout(run, 2200); } else run(); }
          else stop();
        });
      }, { threshold: 0.3 }).observe(panel);
    } else run();
  });
})();

/* vs cards: centre the VS badge on the seam between the two halves */
(function () {
  function seam() {
    document.querySelectorAll(".lbv").forEach(function (c) {
      var a = c.querySelector(".lbv-a"); if (a && a.offsetWidth) c.style.setProperty("--vsx", a.offsetWidth + "px");
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", seam); else seam();
  window.addEventListener("load", seam); window.addEventListener("resize", seam);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(seam);
})();

/* chart title: the number of agents comes from the data */
(function () {
  var n = document.getElementById("sc-nag"), D = window.UFB;
  if (n && D && Array.isArray(D.agents)) n.textContent = new Set(D.agents.filter(function (a) { return !a.oldTask; }).map(function (a) { return a.model; })).size;
})();

/* language switch keeps the reader's place: carry the #section across */
(function () {
  document.querySelectorAll(".lang-sw a").forEach(function (a) {
    a.addEventListener("click", function (ev) { if (a.classList.contains("on")) { ev.preventDefault(); return; } if (location.hash) a.href = a.getAttribute("href").split("#")[0] + location.hash; });
  });
})();
