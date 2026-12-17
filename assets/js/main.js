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
  /* Pareto frontier: speeds within 0.05% count as a tie, so a run within measurement noise of a cheaper one still extends the frontier (2026-12-13) */
  var TIE = 5e-4;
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
  var curKey = "cost", SHOW_LR = false;   /* SHOW_LR: the red longer-run overlay (16 h / 24 h markers, capsule, caption), toggled by #sc-lr */
  var fontsHooked = false;
  // Reuse the 8 h leaderboard rows and the verifier results for the continuations.
  function continuations() {
    return [D.caseStudy24h, D.astra24h, D.dpsk24h].map(function (series) {
      var base = D.agents.find(function (e) { return e.model === series.model && e.effort === series.effort; });
      var later = series.checkpoints.filter(function (c) { return (c.kind === "verified" || c.kind === "regrade") && [16, 24].includes(Math.round(c.t)); });
      var first = { t: 8, ms: base.ms, speedup: base.speedup, name: series.startName, note: series.startNote };
      return { base: base, series: series, points: [first].concat(later), last: later[later.length - 1] };
    });
  }
  /* Speed vs. 8 h agent cost, cumulative solve time and human reference engines. */
  var SC_TIP = null, SC_TIP_BOUND = false;   /* the live chart's hover controller; document listeners bound once */
  function scatterPlain(host, available, hl) {
    var NS = "http://www.w3.org/2000/svg";
    /* phones (< 560 px): the same layout on a narrower canvas, so it reads at phone size (2026-12-11) */
    var NW = (host.clientWidth || 999) < 560;
    var W = NW ? 468 : 1150, H = NW ? 700 : 612, L = NW ? 38 : 64, T = 22, B = H - (NW ? 78 : 70), XM = NW ? 276 : 729, S0 = NW ? 288 : 767, S1 = NW ? 362 : 950, G0 = NW ? 370 : 968, TKX = NW ? 5 : 12;
    var runs = continuations();
    var peak = Math.max.apply(null, runs.map(function (r) { return tpsOf(r.last.ms); }));
    var YLO = tpsOf(D.starter), YHI = Math.ceil((peak + 40) / 50) * 50;
    var MK = curKey, MM = METRICS[MK], mg = MM.get;
    var mvals = available.filter(function (e) { return current(e) && !isExtra(e) && mg(e) > 0; }).map(mg);
    var xlo = Math.min.apply(null, mvals.concat([MM.lo * 1.2])) / 1.2, xhi = Math.max.apply(null, mvals.map(function (v) { return v * 1.15; }).concat([MM.hi]));
    var X = function (v) { return L + 16 + (XM - L - 16) * (Math.log(v) - Math.log(xlo)) / (Math.log(xhi) - Math.log(xlo)); };
    var Y = function (t) { return B - (B - T) * (t - YLO) / (YHI - YLO); };
    var hiT = tpsOf(D.human.ms), loT = D.humanInit ? tpsOf(D.humanInit.ms) : null;
    var main = available.filter(function (e) { return current(e) && !isExtra(e) && mg(e) > 0; });
    /* frontier: no other run is both cheaper and faster */
    var front = main.filter(function (a) { return !main.some(function (b) { return b !== a && mg(b) <= mg(a) && tpsOf(b.ms) > tpsOf(a.ms) * (1 + TIE); }); })
      .sort(function (a, b) { return mg(a) - mg(b); });
    var isF = function (e) { return front.indexOf(e) >= 0; };
    var SX = function (h) {
      var pad = NW ? 10 : 22;
      return S0 + pad + (S1 - S0 - 2 * pad) * (h - 8) / 16;
    };
    var fmt = function (t) { return Math.round(t).toLocaleString("en-US"); };
    var s = '<svg class="sc-svg sp-svg' + (NW ? " sp-nw" : "") + '" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Engine speed against agent cost for the 8-hour run; GPT-6.3 Astra, Gemini 4 Neon and Dpsk 1214 at 8, 16 and 24 hours; human expert engines at 824 and 1,056 TPS, 54 days apart.">';
    s += '<defs><filter id="sp-sh" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="1" stdDeviation="1.6" flood-color="#0f172a" flood-opacity=".18"/></filter></defs>';
    /* open-weights region and section labels */
    if (loT) {
      /* the open-weights region tops out at the fastest open-weights run (its edge, not the 824 human line) */
      var openTop = Math.max.apply(null, main.filter(function (e) { return e.group === "open" && !e.overBoundary; }).map(function (e) { return tpsOf(e.ms); }).concat([YLO]));
      s += '<rect class="sp-open" x="' + L + '" y="' + Y(openTop).toFixed(1) + '" width="' + (XM - L) + '" height="' + (B - Y(openTop)).toFixed(1) + '"/>';
      s += '<line class="sp-open-edge" x1="' + L + '" x2="' + XM + '" y1="' + Y(openTop).toFixed(1) + '" y2="' + Y(openTop).toFixed(1) + '"/>';
      /* the two groups named right at their boundary, each with an arrow pointing into its side */
      if (!hl) {   /* arrows start on the dashed boundary (dot) and point into each side */
        var eY = Y(openTop), axc = L + 20, cY = Math.min(Y(loT), eY) - 10, secC = function () { return '<circle class="sp-sec-dot" cx="' + axc + '" cy="' + eY.toFixed(1) + '" r="2.6"/><path class="sp-sec-ar" d="M' + axc + " " + (eY - 3).toFixed(1) + " V" + (cY - 9).toFixed(1) + " M" + (axc - 3.5) + " " + (cY - 5).toFixed(1) + " L" + axc + " " + (cY - 9.5).toFixed(1) + " L" + (axc + 3.5) + " " + (cY - 5).toFixed(1) + '"/>' +
          '<text class="sp-sec sp-sec-c" x="' + (axc + 10) + '" y="' + cY.toFixed(1) + '">' + L10N("CLOSED-SOURCE MODELS") + '</text>'; };   /* drawn once the markers are placed (2026-12-11) */
      }
      else s += '<text class="sp-sec" x="' + (L + 14) + '" y="' + (B - 14) + '">' + L10N("OPEN-WEIGHTS MODELS") + '</text>';
    }
    /* grid */
    var yt = [600, 700, 900, 1000, 1200].filter(function (v) { return v < YHI; });   /* 800 and 1,100 sat on top of the 824 / 1,056 reference ticks */
    yt.forEach(function (v) {
      s += '<line class="sp-grid" x1="' + L + '" x2="' + XM + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><line class="sp-grid" x1="' + S0 + '" x2="' + S1 + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/>';
      if (!(loT && Math.abs(Y(v) - Y(loT)) < 14) && !(Math.abs(Y(v) - Y(hiT)) < 14)) s += '<text class="sp-tk" x="' + (L - TKX) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + fmt(v) + "</text>";
    });
    MM.ticks.filter(function (t) { return t[0] >= xlo && t[0] <= xhi * 1.001; }).forEach(function (t) {
      s += '<line class="sp-grid" x1="' + X(t[0]).toFixed(1) + '" x2="' + X(t[0]).toFixed(1) + '" y1="' + T + '" y2="' + B + '"/>';
      s += '<text class="sp-tk" x="' + X(t[0]).toFixed(1) + '" y="' + (B + 22) + '" text-anchor="' + (NW && XM - X(t[0]) < 14 ? "end" : "middle") + '">' + t[1] + "</text>";   /* phones: the last cost tick ends at the segment edge, clear of 8h */
    });
    [8, 16, 24].forEach(function (h) { s += '<text class="sp-tk' + (h === 24 ? " sp-tk-hi" : "") + '" x="' + SX(h) + '" y="' + (B + 22) + '" text-anchor="middle">' + h + "h</text>"; });
    s += '<line class="sp-axis" x1="' + L + '" x2="' + XM + '" y1="' + B + '" y2="' + B + '"/><line class="sp-axis" x1="' + S0 + '" x2="' + S1 + '" y1="' + B + '" y2="' + B + '"/>';
    /* x-axis title "Agent [cost ▾] for the 8-hour run →": only the metric word is the picker (laid out after render) */
    var XT = { cost: L10N("cost"), tok: L10N("output tokens"), steps: L10N("steps"), variants: L10N("variants tested") };
    s += '<g class="sp-xt"><text class="sp-at sp-xt-a" x="' + XM + '" y="' + (B + 50) + '">' + ((window.UFB_ZH && window.UFB_ZH["Agent@xt"]) || "Agent") + '</text>' +
      '<g class="sp-xsel" tabindex="0" role="button" aria-haspopup="listbox" aria-label="X axis metric: ' + esc(XT[MK] || MM.label) + '. Change it"><rect class="sp-xsel-bg" x="' + XM + '" y="' + (B + 33) + '" width="10" height="24" rx="7"/>' +
      '<path class="sp-xsel-u" d="M0 0"/><text class="sp-xsel-t" x="' + XM + '" y="' + (B + 50) + '">' + esc(XT[MK] || MM.label) + '</text><path class="sp-xsel-c" d="M0 0"/></g>' +
      '<text class="sp-at sp-xt-b" x="' + XM + '" y="' + (B + 50) + '" text-anchor="end">' + L10N("for the 8-hour run →") + '</text></g>';
    /* the x axis is two segments (2026-12-12): agent cost (8 h runs) | cumulative solve time, each with its own title */
    s += '<text class="sp-at sp-xt2" x="' + ((S0 + S1) / 2) + '" y="' + (B + 50) + '" text-anchor="middle">' + L10N("Run time →") + '</text>' +
      '<text class="sp-xt2s" x="' + ((S0 + S1) / 2) + '" y="' + (B + (NW ? 64 : 66)) + '" text-anchor="middle">' + L10N("Cumulative agent time") + '</text>';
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
      /* SGLang logo on the start line too: hover / tap opens the starter's details (2026-12-14) */
      '<g class="sp-ri sp-ri-sgl sp-ri-st" data-ref="lo" tabindex="0" role="button" aria-label="' + esc(L10N("Starting point")) + ': SGLang details">' +
      '<circle cx="' + AX + '" cy="' + ys + '" r="' + (LR + 5) + '" fill="transparent"/><circle class="sp-ri-ring" cx="' + AX + '" cy="' + ys + '" r="' + LR + '"/>' +
      '<image href="assets/img/sglang.png" x="' + (AX - LR * .72).toFixed(1) + '" y="' + (+ys - LR * .72).toFixed(1) + '" width="' + (LR * 1.44).toFixed(1) + '" height="' + (LR * 1.44).toFixed(1) + '"/></g>' +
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
    /* Keep the dotted links horizontal and move overlapping markers along the x axis. */
    var seriesByBase = new Map(runs.map(function (r) { return [r.base, r.series]; }));
    pts.forEach(function (p) { p.ty = p.y; });
    var order = pts.slice().sort(function (a, b) { return seriesByBase.has(b.e) - seriesByBase.has(a.e) || (b.f - a.f) || (a.y - b.y); });
    var placed = [];
    var clash = function (p, x, y) {
      if (placed.some(function (q) { return Math.hypot(x - q.x, y - q.y) < p.r + q.r + 3; })) return true;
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
    /* names keep off the Pareto line too (2026-12-15: an off-frontier name landed on it); short boxes sampled along each segment */
    for (var fi = 1; fi < fpts.length; fi++) { var fa = fpts[fi - 1], fb = fpts[fi], fn = Math.max(1, Math.ceil(Math.hypot(fb.tx - fa.tx, fb.ty - fa.ty) / 6));
      for (var fk = 1; fk < fn; fk++) { var fx = fa.tx + (fb.tx - fa.tx) * fk / fn, fy = fa.ty + (fb.ty - fa.ty) * fk / fn; obst.push([fx - 3, fy - 1.5, fx + 3, fy + 1.5]); } }
    var lines = hum.map(function (h) { return Y(h[0]); });
    /* the "closed-source models" name is an obstacle too, so a crowded label never lands on it (2026-12-11) */
    /* phones place it after the model names, in a gap they leave (2026-12-15); wide charts before them, as an obstacle */
    var placeClosed = function (extra) {
      /* slide the name (and its arrow) right along the boundary until no marker sits on it */
      var cW = L10N("CLOSED-SOURCE MODELS").length * (NW ? 7.0 : 9.0), cBox = function () { return [axc - 6, cY - 12, axc + 10 + cW, cY + 4]; };
      /* a marker keeps a name's height of room above it, so its own name can sit there (2026-12-15) */
      var cHit = function (b) { return pts.some(function (p) { return b[0] < p.x + p.r + 2 && b[2] > p.x - p.r - 2 && b[1] < p.y + p.r + 2 && b[3] > p.y - p.r - 2 - (NW ? 0 : 22); }) || pts.some(function (p) { return Math.abs(p.x - axc) < p.r + 4 && p.y > cY - 12 && p.y < eY + p.r; }) || (extra || []).some(function (o) { return b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]; }); };
      var cY0 = cY, ok = false;
      /* keep the name at the left end and lift it a row when a marker sits there; slide right only as a last resort (2026-12-15:
         sliding right along the boundary put it on the Pareto line once an open-weights run topped the 824 line) */
      for (var cdy = 0; cdy <= 70 && !ok; cdy += 14) { axc = L + 20; cY = cY0 - cdy; if (!cHit(cBox())) ok = true; }
      for (var cdy2 = 0; cdy2 <= 70 && !ok; cdy2 += 14) for (axc = L + 20, cY = cY0 - cdy2; axc + 10 + cW < XM - 30; axc += 4) if (!cHit(cBox())) { ok = true; break; }
      if (!ok) {   /* crowded (phones): the spot that covers the least marker area, preferring low and left (2026-12-15) */
        var cBest = null, cCost = Infinity;
        for (var cdy3 = 0; cdy3 <= (NW ? 210 : 70); cdy3 += 14) for (axc = L + 20, cY = cY0 - cdy3; axc + 10 + cW < XM - 30; axc += 4) {
          var bb = cBox(), cc = pts.reduce(function (a, p) { return a + Math.max(0, Math.min(bb[2], p.x + p.r + 2) - Math.max(bb[0], p.x - p.r - 2)) * Math.max(0, Math.min(bb[3], p.y + p.r + 2) - Math.max(bb[1], p.y - p.r - 2)); }, 0) + cdy3 * .5 + (axc - L) * .05;
          cc += 3 * (extra || []).reduce(function (a, o) { return a + Math.max(0, Math.min(bb[2], o[2]) - Math.max(bb[0], o[0])) * Math.max(0, Math.min(bb[3], o[3]) - Math.max(bb[1], o[1])); }, 0);   /* names count, heavier */
          if (cc < cCost) { cCost = cc; cBest = [axc, cY]; }
        }
        axc = cBest ? cBest[0] : L + 20; cY = cBest ? cBest[1] : cY0;
      }
      s += secC();
      obst.push(cBox());
    };
    if (loT && !hl && typeof cY === "number" && !NW) placeClosed(null);
    // Keep one time axis and place labels clear of the two human references.
    var checkpoints = {};
    runs.forEach(function (run) {
      var series = run.series, accent = series.accent;
      var points = run.points.map(function (cp) {
        var h = Math.round(cp.t), t = tpsOf(cp.ms);
        return { cp: cp, h: h, t: t, x: SX(h), y: Y(t) };
      });
      var p8 = pts.find(function (p) { return p.e === run.base; });
      var path = points.map(function (p) { return p.x + " " + p.y; }).join(" L");
      s += '<g class="sp-series sp-' + accent + '">';
      if (p8 && p8.x + p8.r + 10 < points[0].x) {
        var x0 = p8.x + p8.r + 2, x1 = points[0].x - 5;
        obst.push([x0, p8.y - 2, x1, p8.y + 2]);
        s += '<path class="sp-dot sp-link" d="M' + x0 + ' ' + p8.y + ' H' + x1 + '"/>';
      }
      s += '<path class="sp-run" d="M' + path + '"/>';
      points.forEach(function (p) {
        var last = p.h === 24, first = p.h === 8, id = accent + p.h;
        var radius = last ? (NW ? 10 : 13) : first ? 4 : 5.5;
        var title = series.model + " · " + p.h + " h";
        checkpoints[id] = { checkpoint: true, r: p.cp, t: title, repo: series.effort,
          when: p.cp.name + " · " + L10N(p.cp.note || series.checkpointNote || "Independent verifier passed") };
        s += '<g class="sp-rpt sp-ri" data-ref="' + id + '" role="button" tabindex="0" aria-label="' + esc(title) + ', ' + fmt(p.t) + ' TPS">' +
          '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + (first ? 5 : radius + 5) + '" fill="transparent"/>' +
          '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + radius + '" class="sp-node' + (last ? ' is-end' : '') + '"/>';
        if (last) {
          // Keep labels between the human reference lines above the endpoint, inside the time panel.
          var inset = loT != null && p.t < hiT && p.t > loT, ic = radius * 1.25;
          var labelX = inset ? p.x - 9 : p.x + radius + (NW ? 6 : 10);
          var labelY = inset ? p.y - (NW ? 34 : 40) : p.y;
          var anchor = inset ? "middle" : "start";
          s += '<image href="assets/img/' + series.icon + '.svg" x="' + (p.x - ic / 2) + '" y="' + (p.y - ic / 2) + '" width="' + ic + '" height="' + ic + '"/>' +
            '<text class="sp-rv sp-rv-big" text-anchor="' + anchor + '" x="' + labelX + '" y="' + (labelY + 1) + '">' + fmt(p.t) + '</text>' +
            '<text class="sp-rn" text-anchor="' + anchor + '" x="' + labelX + '" y="' + (labelY + (NW ? 14 : 18)) + '">' + esc(series.shortName || series.model) + '</text>';
        } else {
          var above = accent !== "neon", dx = above ? (first ? -20 : -18) : (first ? 6 : NW ? 15 : 4), dy = above ? -13 : 24;
          if (accent === "dpsk") { dx = first ? 1 : -6; dy = -12; }
          s += '<text class="sp-rv" text-anchor="middle" x="' + (p.x + dx) + '" y="' + (p.y + dy) + '">' + fmt(p.t) + '</text>';
        }
        s += '</g>';
      });
      s += '</g>';
    });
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
      var oT0 = main.filter(function (e) { return e.group === "open" && !e.overBoundary; }).map(function (e) { return tpsOf(e.ms); }), cT0 = main.filter(function (e) { return e.group === "prop"; }).map(function (e) { return tpsOf(e.ms); });
      if (oT0.length && cT0.length) {
        var gT0 = Y(Math.min.apply(null, cT0)), gB0 = Y(Math.max.apply(null, oT0)), ptsOnly = obst.slice(0, pts.length);   /* markers only: the notes may cross the Pareto line */
        var gw1 = NW ? 118 : 312, gw2 = NW ? 72 : 140, gh = NW ? 24 : 32;   /* narrow: smaller, shorter notes (2026-12-11) */
        var hitP = function (bb) { return bb[2] > XM - 2 || ptsOnly.some(function (o) { return bb[0] < o[2] && bb[2] > o[0] && bb[1] < o[3] && bb[3] > o[1]; }); };
        var g2dy = 0, gx0 = L + 12, g2ok = false;   /* below the band: the first clear spot, moving down a little on phones */
        for (gx0 = L + 12; gx0 < XM - gw2 - 6 && !g2ok; gx0 += 3) for (var dy0 = 0; dy0 <= (NW ? 40 : 0); dy0 += 4) { if (!hitP([gx0 - 3, gB0 + 2 + dy0, gx0 + gw2 + (NW ? 12 : 0), gB0 + gh + (NW ? 12 : 2) + dy0])) { g2ok = true; g2dy = dy0; break; } }
        if (g2ok) gx0 -= 3;
        if (!g2ok) { gx0 = L + 12; g2dy = 0; }
        var g2x0 = gx0, g1x0 = L + 12, g1dy = 0, g1ok = false;
        /* above the band: the first clear spot, lifting the line when a marker sits on the band's edge (2026-12-15: the fastest
           open-weights run now reaches the 824 line, right under the old fixed spot) */
        for (var dy1 = 0; dy1 <= 28 && !g1ok; dy1 += 4) for (g1x0 = L + (NW ? 6 : 12); g1x0 < XM - gw1; g1x0 += 3) { if (!hitP([g1x0 - 3, gT0 - gh - 2 - dy1, g1x0 + gw1, gT0 - 2 - dy1])) { g1ok = true; g1dy = dy1; break; } }
        if (!g1ok) { g1x0 = L + (NW ? 6 : 12); g1dy = 0; }
        obst.push([g1x0 - 6, gT0 - gh - g1dy, g1x0 + gw1 + 6, gT0 - 2 - g1dy], [g2x0 - 3, gB0 + 2 + g2dy, g2x0 + gw2 + (NW ? 16 : 10), gB0 + gh + (NW ? 14 : 2) + g2dy]);   /* phone: includes the down arrow */
        obst.push([L, gT0 - 2, XM, gB0 + 2]);
        obst.push([g1x0 + gw1 - 24, gT0 - gh - 16 - g1dy, g1x0 + gw1 + 16, gT0 - 2 - g1dy]);   /* the pen arrow after "closed-source" */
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
    pts.map(function (p, i) { return i; }).sort(function (a, b) { return (pts[b].f - pts[a].f) || ((seriesByBase.has(pts[b].e)) - (seriesByBase.has(pts[a].e))) || (pts[a].f ? pts[a].x - pts[b].x : pts[b].x - pts[a].x); }).forEach(function (i) {   /* the run linked to the side panel names itself before other off-frontier runs (2026-12-13) */
      var p = pts[i], fs = NW ? 11 : 14, w = p.e.model.length * (NW ? 6.3 : 8.0), h = fs + 2, g = NW ? 4 : 6;
      var cands = [
        [p.x + p.r + g, p.y + fs * .35, "start"], [p.x, p.y - p.r - g, "middle"], [p.x - p.r - g, p.y + fs * .35, "end"], [p.x + 4, p.y - p.r - g, "start"], [p.x - 4, p.y - p.r - g, "end"], [p.x + p.r + g, p.y - 22, "start"], [p.x - p.r - g, p.y - 22, "end"], [p.x, p.y + p.r + fs + 2, "middle"],
        [p.x + p.r + g, p.y - 10, "start"], [p.x + p.r + g, p.y + 16, "start"], [p.x - p.r - g, p.y - 10, "end"], [p.x - p.r - g, p.y + 16, "end"],
        [p.x + 4, p.y - p.r - g, "start"], [p.x - 4, p.y - p.r - g, "end"], [p.x + 4, p.y + p.r + fs + 2, "start"], [p.x - 4, p.y + p.r + fs + 2, "end"],
        [p.x + p.r + g, p.y - 22, "start"], [p.x + p.r + g, p.y + 28, "start"]
      ];
      if (!NW && p.e.model === "GPT-6.2 Astra") cands.unshift([p.x - p.r, p.y - 54, "end"]);
      if (seriesByBase.has(p.e) && !p.f) cands.unshift([p.x + p.r + 4, p.y + p.r + fs - 1, "start"]);   /* linked run below the frontier: name just under its right side, clear of the link line */
      if (p.e.model === "GPT-6.2 Astra") cands.unshift([p.x + p.r + 4, p.y + p.r + fs - 1, "start"]);   /* off-frontier but close to it: name on the far side of the line (2026-12-11) */
      var box = function (c) { var x0 = c[2] === "start" ? c[0] : c[2] === "end" ? c[0] - w : c[0] - w / 2; return [x0 - 2, c[1] - fs + 1, x0 + w + 2, c[1] + 4]; };
      [-34, 34, -46, 46].concat(NW ? [-58, 58, -70, 70, -84, 84, -98, 98, -112, 112, -126, 126, -140, 140] : []).forEach(function (dy) { cands.push([p.x + p.r + g, p.y + dy, "start"], [p.x - p.r - g, p.y + dy, "end"], [p.x, p.y + dy + (dy < 0 ? 0 : fs), "middle"]); });
      var cost = function (b) {   /* fallback: least overlap with markers and placed labels */
        return obst.reduce(function (a, o, k) { return a + (k < pts.length ? 6 : NW ? 4 : 1) * Math.max(0, Math.min(b[2], o[2]) - Math.max(b[0], o[0])) * Math.max(0, Math.min(b[3], o[3]) - Math.max(b[1], o[1])); }, 0) + (b[0] < L || b[2] > S0 - 8 ? 1e6 : 0);   /* covering a marker costs more than touching a name */
      };
      /* a name far enough away to get a leader: the leader may not cross another name or marker either (2026-12-15) */
      var ldCross = function (bb) {   /* samples of the leader that fall on another name or marker */
        var nx = Math.max(bb[0], Math.min(p.x, bb[2])), ny = Math.max(bb[1], Math.min(p.y, bb[3])), nd = Math.hypot(nx - p.x, ny - p.y), n = 0;
        if (NW || nd <= p.r + 14) return 0;   /* phones: leaders are the norm there, keep the old placement */
        for (var k = 1; k < 12; k++) { var qx = p.x + (nx - p.x) * k / 12, qy = p.y + (ny - p.y) * k / 12; if (Math.hypot(qx - p.x, qy - p.y) <= p.r + 2) continue;
          if (obst.some(function (o) { return qx > o[0] && qx < o[2] && qy > o[1] && qy < o[3] && (o[3] - o[1]) > 4; })) n++; }
        return n;
      };
      var free = cands.filter(function (c) { return !hit(box(c)); });
      var c = free.filter(function (c) { return !ldCross(box(c)); })[0] || free.slice().sort(function (u, v) { return ldCross(box(u)) - ldCross(box(v)); })[0] || cands.slice().sort(function (u, v) { return cost(box(u)) - cost(box(v)); })[0];
      obst.push(box(c));
      /* phones: a name set well away from its marker gets a thin leader to it */
      var bc = box(c), nx = Math.max(bc[0], Math.min(p.x, bc[2])), ny = Math.max(bc[1], Math.min(p.y, bc[3])), nd = Math.hypot(nx - p.x, ny - p.y);
      if (nd > p.r + 14) { var ux = (nx - p.x) / nd, uy = (ny - p.y) / nd; lld.push('<path class="sp-lbl-ld" data-idx="' + i + '" d="M' + (p.x + ux * (p.r + 1)).toFixed(1) + " " + (p.y + uy * (p.r + 1)).toFixed(1) + " L" + (nx - ux * 2).toFixed(1) + " " + (ny - uy * 2).toFixed(1) + '"/>'); }
      lbl[i] = '<text class="sc-lbl sp-lbl" data-idx="' + i + '" x="' + c[0].toFixed(1) + '" y="' + c[1].toFixed(1) + '" text-anchor="' + c[2] + '">' + esc(p.e.model) + "</text>";
    });
    if (loT && !hl && typeof cY === "number" && NW) placeClosed(obst.slice().concat(lines.map(function (ly) { return [L, ly - 3, XM, ly + 3]; })));   /* and off the human lines */
    /* a marker set off its value keeps a leader to a dot on the exact value, so the chart stays faithful */
    pts.forEach(function (p, i) {
      var dx = p.x - p.tx, dy = p.y - p.ty, dl = Math.hypot(dx, dy); if (dl < 1) return;
      var ex = p.x - dx / dl * (p.r + 1), ey = p.y - dy / dl * (p.r + 1);
      s += '<path class="sp-lead" data-idx="' + i + '" d="M' + p.tx.toFixed(1) + " " + p.ty.toFixed(1) + " L" + ex.toFixed(1) + " " + ey.toFixed(1) + '"/><circle class="sp-lead-dot" data-idx="' + i + '" cx="' + p.tx.toFixed(1) + '" cy="' + p.ty.toFixed(1) + '" r="3"/>';
    });
    s += '<g class="sc-pts">';
    pts.forEach(function (p, i) {
      var ic = NW ? 12 : 14;
      s += '<g class="sc-pt sp-pt' + (p.f ? " sp-pt-f" : "") + (seriesByBase.has(p.e) ? " sp-" + seriesByBase.get(p.e).accent : "") + '" data-idx="' + i + '" tabindex="0"><circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (p.r + 6) + '" fill="transparent"/>' +
        '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + p.r + '" class="sp-ring' + (p.f ? " sp-ring-b" : "") + '" filter="url(#sp-sh)"/>' +
        '<image href="assets/img/' + p.e.icon + '.svg" x="' + (p.x - ic / 2).toFixed(1) + '" y="' + (p.y - ic / 2).toFixed(1) + '" width="' + ic + '" height="' + ic + '"/></g>';
    });
    /* ---- highlight notes (pen style) over the editorial layout: the closed / open boundary and the longer runs ---- */
    var hlSvg = "";
    if (hl) {
      var hDefs = '<defs><filter id="sc-rough" filterUnits="userSpaceOnUse" x="-' + W + '" y="-' + H + '" width="' + 3 * W + '" height="' + 3 * H + '"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.4" xChannelSelector="R" yChannelSelector="G"/></filter>' +
        '<filter id="sc-rough2" filterUnits="userSpaceOnUse" x="-' + W + '" y="-' + H + '" width="' + 3 * W + '" height="' + 3 * H + '"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="21" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" xChannelSelector="R" yChannelSelector="G"/></filter>' +
        '<pattern id="sc-hatch-r" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><line x1="0" y1="0" x2="0" y2="7" stroke="#ef4444" stroke-width="1.3" stroke-opacity=".35" stroke-linecap="round"/></pattern></defs>';
      /* boundary: between the fastest open-weights run and the slowest closed run */
      var oT = main.filter(function (e) { return e.group === "open" && !e.overBoundary; }).map(function (e) { return tpsOf(e.ms); }), cT = main.filter(function (e) { return e.group === "prop"; }).map(function (e) { return tpsOf(e.ms); });
      var gapSvg = "";
      if (oT.length && cT.length && Math.min.apply(null, cT) > Math.max.apply(null, oT)) {
        var gT = Y(Math.min.apply(null, cT)), gB = Y(Math.max.apply(null, oT)), g2x = typeof g2x0 === "number" ? g2x0 : L + 12;
        for (var gx = L + 12; false; gx += 6) { var gb2 = [gx - 4, gB + 4, gx + 150, gB + 34]; if (!obst.some(function (o) { return gb2[0] < o[2] && gb2[2] > o[0] && gb2[1] < o[3] && gb2[3] > o[1]; })) { g2x = gx; break; } }
        gapSvg = '<g class="sc-gap sc-hl">' +
          '<rect class="sc-gap-band" x="' + L + '" y="' + gT.toFixed(1) + '" width="' + (XM - L) + '" height="' + (gB - gT).toFixed(1) + '" fill="url(#sc-hatch-r)"/>' +
          '<path class="sc-gap-edge" d="M' + L + " " + gT.toFixed(1) + " H" + XM + '"/><path class="sc-gap-edge" d="M' + L + " " + gB.toFixed(1) + " H" + XM + '"/>' +
          '<text class="sc-gap-t" x="' + (typeof g1x0 === "number" ? g1x0 : L + 12) + '" y="' + (gT - (NW ? 6 : 9) - (typeof g1dy === "number" ? g1dy : 0)).toFixed(1) + '">' + L10N(NW ? "Clear boundary: @hl" : "Clear boundary between @hl") + '<tspan class="sc-gap-em">' + L10N(NW ? "closed@hl" : "closed-source@hl") + '</tspan></text>' +
          '<text class="sc-gap-t sc-gap-t2" x="' + g2x + '" y="' + (gB + (NW ? 19 : 25) + (typeof g2dy === "number" ? g2dy : 0)).toFixed(1) + '">' + L10N(NW ? "vs @hl" : "&amp; @hl") + '<tspan class="sc-gap-em">' + L10N(NW ? "open@hl" : "open-source@hl") + '</tspan><tspan class="sc-gap-bang">' + L10N("!@hl") + '</tspan></text></g>';
      }
      // Highlight all runs, leaving labels and hover targets unobstructed.
      var extSvg = "";
      if (runs.length) {
        var yTop = Y(peak) - 25, yBottom = Y(Math.min.apply(null, runs.map(function (r) { return tpsOf(r.base.ms); }))) + 36;
        var frameLeft = SX(8) - (NW ? 25 : 36), frameRight = SX(24) + (NW ? 21 : 30);
        var frame = "M" + (frameLeft + 12) + " " + yTop + "H" + (frameRight - 12) + "q12 0 12 12V" + (yBottom - 12) +
          "q0 12 -12 12H" + (frameLeft + 12) + "q-12 0 -12 -12V" + (yTop + 12) + "q0 -12 12 -12Z";
        extSvg = '<g class="sc-ext sc-hl"><g class="sc-lr-fill"><path d="' + frame + '"/></g><g class="sc-lr-edge" fill="none"><path d="' + frame + '"/></g>';
        var cx = NW ? XM - 24 : XM - 10, cy0 = T + 24, cst = NW ? 17 : 23;
        extSvg += '<text class="sc-ext-cap" x="' + cx + '" y="' + cy0 + '" text-anchor="end"><tspan class="sc-cap-lead">' + L10N("After 24 hours@hl") + '</tspan></text>' +
          '<text class="sc-ext-cap sc-cap-1" x="' + cx + '" y="' + (cy0 + cst) + '" text-anchor="end"><tspan>' + L10N("Astra and Neon@hl") + '</tspan></text>' +
          '<text class="sc-ext-cap sc-cap-2" x="' + cx + '" y="' + (cy0 + 2 * cst) + '" text-anchor="end"><tspan>' + L10N("beat human SOTA@hl") + '</tspan></text></g>';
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
    Object.assign(REF, checkpoints);
    var refShow = function (g) {
      var d = REF[g.getAttribute("data-ref")]; if (!d || !tip) return;
      hide();
      var r = d.r, ms = r.ms || [];
      var ctx = ms.map(function (v, k) {
        var context = d.checkpoint ? CTX[k] : ["1K", "8K", "32K", "128K"][k] + " ctx";
        return "<div><span>" + context + "</span><b>" + (d.checkpoint ? f3(v) + " ms" : fT(v)) + "</b></div>";
      }).join("");
      var links = (r.code || []).map(function (l) { return '<a href="' + l.u + '" target="_blank" rel="noopener">' + esc(l.t) + " ↗</a>"; }).join("");
      tip.innerHTML = '<div class="sct-h"><b>' + esc(d.t) + '</b><span class="sct-har">' + esc(d.repo) + "</span></div>" +
        '<div class="sct-g"><div><span>TPS</span><b>' + fTT(ms) + "</b></div><div><span>Speedup</span><b>" + (r.approx ? "≈ " : "") + (r.speedup || 1).toFixed(2) + "×</b></div></div>" +
        (d.when ? '<div class="sct-when">' + esc(d.when) + "</div>" : "") + '<div class="sct-g sct-ctx">' + ctx + "</div>" +
        (links ? '<div class="sct-code"><span>Code</span>' + links + "</div>" : "") + (!d.checkpoint && r.note ? '<p class="sct-note">' + esc(r.note) + "</p>" : "");
      tip.classList.add("is-ref"); tip.hidden = false;
      var hr = host.getBoundingClientRect(), gr = g.getBoundingClientRect(), zf = parseFloat(getComputedStyle(document.documentElement).zoom) || 1, tw = tip.offsetWidth, th = tip.offsetHeight;
      var rot = !!host.closest(".sc-fs-rot"), gR = rot ? gr.bottom - hr.top : gr.right - hr.left, gB = rot ? hr.right - gr.left : gr.bottom - hr.top, gT = rot ? hr.right - gr.right : gr.top - hr.top, hH = rot ? hr.width : hr.height, hW = rot ? hr.height : hr.width;
      var left = Math.max(4, Math.min(hW / zf - tw - 4, gR / zf - tw)), top = gB / zf + 6;
      if (top + th > hH / zf - 4) top = Math.max(4, gT / zf - th - 6);
      tip.style.transform = "translate(" + Math.round(left) + "px," + Math.round(top) + "px)";
    };
    /* one hover controller for the whole chart (2026-12-15): the card follows whatever is under the pointer, so it cannot be
       left open by a missed pointerleave or closed by a stale timer. Reference cards (they hold links) close after a short
       delay so the pointer can move onto them; a touch tap pins a card until the next tap elsewhere; focus opens a card only
       for keyboard focus; leaving the chart, scrolling or switching windows closes it. */
    var cur = null, hideT = 0, pinned = false, kb = false;
    var hideAll = function () { clearTimeout(hideT); hide(); if (tip) tip.classList.remove("is-ref"); cur = null; pinned = false; kb = false; };
    var hitOf = function (el) { return el && el.closest ? el.closest(".sc-pt, .sc-lbl, .sp-ri") : null; };
    var open = function (t) {
      clearTimeout(hideT);
      var isRef = t.classList.contains("sp-ri"), k = isRef ? "r:" + t.getAttribute("data-ref") : "p:" + t.getAttribute("data-idx");
      if (k === cur && tip && !tip.hidden) return;
      cur = k; if (isRef) refShow(t); else { if (tip) tip.classList.remove("is-ref"); show(+t.getAttribute("data-idx")); }
    };
    var later = function (ms) { clearTimeout(hideT); hideT = setTimeout(hideAll, ms); };
    host.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch" || pinned) return;
      var t = hitOf(e.target);
      if (t) open(t);
      else if (cur && tip && tip.contains(e.target)) clearTimeout(hideT);
      else if (cur) later(cur.charAt(0) === "r" ? 220 : 40);
    });
    host.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch" && !pinned) later(cur && cur.charAt(0) === "r" ? 120 : 0); });
    host.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "touch") return;
      var t = hitOf(e.target);
      if (t) { open(t); pinned = true; } else if (!(tip && tip.contains(e.target))) hideAll();
    });
    host.addEventListener("focusin", function (e) { var t = hitOf(e.target); if (t && t.matches && t.matches(":focus-visible")) { kb = true; open(t); } });
    host.addEventListener("focusout", function (e) { if (kb && !(e.relatedTarget && host.contains(e.relatedTarget))) hideAll(); });
    host.addEventListener("keydown", function (e) { if (e.key === "Escape") hideAll(); });
    SC_TIP = { host: host, hideAll: hideAll, pinned: function () { return pinned; } };
    if (!SC_TIP_BOUND) {
      SC_TIP_BOUND = true;
      document.addEventListener("pointerdown", function (e) { if (SC_TIP && SC_TIP.pinned() && !SC_TIP.host.contains(e.target)) SC_TIP.hideAll(); }, true);
      window.addEventListener("scroll", function () { if (SC_TIP && !SC_TIP.pinned()) SC_TIP.hideAll(); }, { passive: true });
      window.addEventListener("blur", function () { if (SC_TIP) SC_TIP.hideAll(); });
    }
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
          var lb = lead.getBBox(), cb = c2.getBBox();
          /* clock (+) before the first line */
          var kx = lb.x - 16, ky = lb.y + lb.height * .55, g = mk(ext, "g", { "class": "sc-hand-clock", transform: "rotate(-4 " + kx + " " + ky + ")" });
          mk(g, "circle", { cx: kx, cy: ky, r: 8.5 });
          mk(g, "path", { d: "M" + kx + " " + (ky - 5) + " V" + ky + " L" + (kx + 3.6) + " " + (ky + 2.2) });
          mk(g, "path", { d: "M" + (kx + 9.5) + " " + (ky - 12.5) + " v6 M" + (kx + 6.5) + " " + (ky - 9.5) + " h6", "class": "sc-hand-plus" });
          var sx = cb.x + cb.width + 6, sy = cb.y + cb.height * .5;
          var ex = frameLeft - 4, ey = Math.max(yTop + 14, sy - 10);
          var mx = (sx + ex) / 2, my = Math.max(sy, ey) + 12;
          mk(ext, "path", { "class": "sc-hand-ar sc-cap-ar", d: "M" + sx + " " + sy + " Q" + mx + " " + my + " " + ex + " " + ey });
          var ang = Math.atan2(ey - my, ex - mx), hl1 = 8;
          mk(ext, "path", { "class": "sc-hand-ar sc-cap-ar", d: "M" + (ex - hl1 * Math.cos(ang - .45)) + " " + (ey - hl1 * Math.sin(ang - .45)) + " L" + ex + " " + ey + " L" + (ex - hl1 * Math.cos(ang + .45)) + " " + (ey - hl1 * Math.sin(ang + .45)) });
          /* Keep the sketch above the reference line, clear of the 24 h labels. */
          var d = mk(ext, "g", { "class": "sc-doodle", transform: "translate(" + (XM - (NW ? 0 : 55)) + " " + (Y(hiT) - 12) + ") scale(" + (NW ? 0.68 : 0.9) + ")" });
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
      /* the backdrop goes under the markers and value labels; the notes stay on top */
      var runEl = svgEl.querySelector(".sp-series"), under = document.createElementNS(NS, "g");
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
    var M = METRICS[curKey];
    scatterPlain(host, sorted().filter(function (e) { return M.get(e) > 0 && Number.isFinite(tpsOf(e.ms)); }), SHOW_LR);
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
  }

  /* ---------- leaderboard table: bar of equivalent TPS with a whisker over the four contexts ---------- */
  /* Leave room for both 24 h bars on the starter-relative scale. */
  var RLO = 0.8, RHI;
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
    var extended = continuations().filter(function (run) { return run.series.showOnBoard !== false; })
      .sort(function (a, b) { return tpsOf(b.last.ms) - tpsOf(a.last.ms); });
    RHI = Math.ceil(rel(tpsOf(extended[0].last.ms)) * 5) / 5;
    var h = '<div class="th"><div>Model</div><div>Harness</div><div>TPS vs starter' + (AVG ? "" : " · ctx 1,242") + '</div><div class="c-n">TPS</div><div class="c-n">Speedup</div><div class="c-n">Cost</div><div class="c-n">Out tok</div><div class="c-n">Steps</div><div class="c-n">Variants</div></div>';
    function appendContinuation(run) {
      var cs24 = run.series, k24 = run.last;
      var t24 = tpsOf(k24.ms);
      h += '<div class="tr r24 sp-' + cs24.accent + '" tabindex="0" data-i="' + cs24.accent + '24">' +
        '<div class="c-m"><img src="assets/img/' + cs24.icon + '.svg" alt="" width="16" height="16"><span>' + esc(cs24.model) + ' <em class="r24-k">24 h</em></span></div>' +
        '<div class="c-h"><span>' + esc(cs24.harness) + "</span>" + (cs24.effort ? "<em>" + esc(cs24.effort) + "</em>" : "") + "</div>" +
        '<div class="c-b"><i class="bar" style="--w:' + pct(t24).toFixed(2) + "%;--c:" + (cs24.color || vcol(cs24)) + '"></i>' +
        '<i class="g1" style="--x:' + pct(tpsOf(D.starter)).toFixed(2) + '%"></i><i class="g2" style="--x:' + pct(tpsOf(D.human.ms)).toFixed(2) + '%"></i></div>' +
        '<div class="c-n"><b>' + fTT(k24.ms) + "</b></div>" +
        '<div class="c-n">' + k24.speedup.toFixed(3) + "×</div>" +
        (cs24.usage ? [cs24.usage.cost == null ? "—" : fCostCell(cs24.usage), fTok(cs24.usage), fInt(cs24.usage, "steps"), "—"] : ["—", "—", "—", "—"]).map(function (c) { return '<div class="c-n">' + c + "</div>"; }).join("") + "</div>";
    }
    /* rows follow the bars: equivalent TPS, mean of the four contexts (the speedup column is their geometric mean) */
    var bRows = sorted().sort(function (a, b) { return tpsOf(b.ms) - tpsOf(a.ms); });
    /* closed-source / open-source divider, as in the chart: only when every closed-source run is faster than every open one */
    var bProp = bRows.filter(function (e) { return e.group === "prop"; }).map(function (e) { return tpsOf(e.ms); }),
        bOpen = bRows.filter(function (e) { return e.group === "open"; }).map(function (e) { return tpsOf(e.ms); });
    var bSplit = bProp.length && bOpen.length && Math.min.apply(null, bProp) > Math.max.apply(null, bOpen), bSeen = false, bSeenP = false;
    var lockC = '<svg viewBox="0 0 14 14" aria-hidden="true"><rect x="2" y="6" width="10" height="7" rx="1.6"/><path d="M4.2 6V4.6a2.8 2.8 0 0 1 5.6 0V6"/></svg>',
        lockO = '<svg viewBox="0 0 14 14" aria-hidden="true"><rect x="2" y="6" width="10" height="7" rx="1.6"/><path d="M4.2 6V4.6a2.8 2.8 0 0 1 5.4-1"/></svg>';
    // A 24 h result can fall below the human reference or an 8 h run.
    var extra = extended.map(function (r) { return { t: tpsOf(r.last.ms), run: r }; });
    extra.push({ t: tpsOf(D.human.ms) });
    extra.sort(function (a, b) { return b.t - a.t; });
    function appendUntil(t) {
      while (extra.length && extra[0].t >= t) {
        var item = extra.shift();
        if (item.run) appendContinuation(item.run);
        else h += trow(D.human, "human");
      }
    }
    bRows.forEach(function (e) {
      appendUntil(tpsOf(e.ms));
      /* two group headers: one above the first closed-source row, one above the first open-source row */
      if (bSplit && !bSeenP && e.group === "prop") { bSeenP = true; h += '<div class="lb-split lb-split-p" role="separator"><span class="lb-split-hi">' + lockC + 'Closed-source frontier models</span></div>'; }
      if (bSplit && !bSeen && e.group === "open") { bSeen = true; h += '<div class="lb-split lb-split-o" role="separator"><span class="lb-split-lo">' + lockO + 'Open-source models</span></div>'; }
      var subs = SHOW_EFF ? othersOf(e) : [];
      var r = trow(e);
      h += subs.length ? r.replace('<div class="tr', '<div class="tr has-sub') : r;
      subs.forEach(function (s) { h += subrow(s); });
    });
    appendUntil(-Infinity);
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
      ds: { name: "DeepSeek-V4.1-Flash-1214", img: "assets/img/deepseek.svg", soon: false },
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
  scatter("cost"); scatterTabs(); board(); dots(); views(); contents(); mailTemplate(); archCallouts();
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
