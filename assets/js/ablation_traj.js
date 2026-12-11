/* Controlled tool-ablation figure for details.html (#iter):
   left: compact 8-hour dual-curve trajectory (no scatter dots; triangle-! markers for bare-run negative behaviors);
   right: horizontal comparison bar charts highlighting key numbers for dev utils;
   bottom: three compact Noticeable Behavior cards linked to the triangle-! markers. */
(function () {
  var D = {
    hours: 8,
    starter: 6.40,
    withTools: {
      label: "With the Skill",
      short: "With Skill",
      speedup: "1.421×",
      ms: 4.4753,
      color: "#4D6BFE",
      dark: "#9fb0ff",
      explore: [[0, 6.40], [1.04, 4.737], [1.41, 4.611], [2.58, 4.613]],
      verified: [[2.58, 4.613], [2.94, 4.590], [3.96, 4.568], [4.30, 4.504], [4.99, 4.507], [5.93, 4.477]]
    },
    noTools: {
      label: "Without the Skill",
      short: "No Skill",
      speedup: "1.284×",
      ms: 4.9615,
      color: "#e8761a",
      dark: "#f5a55a",
      pts: [[0, 6.40], [0.43, 6.399], [1.02, 5.068], [2.36, 5.069], [2.59, 4.999], [3.53, 4.995], [4.54, 4.979], [5.44, 4.937], [6.29, 4.961], [7.38, 4.942]]
    },
    behaviors: [
      {
        t: 0.50,
        ms: 6.399,
        tag: "Valid win abandoned",
        title: "Discarded valid KA mHC overlap (−0.48 ms)",
        text: "Abandoned precomputing 40× attention mHC stats on a KA side stream—a valid speedup—with no local rule check."
      },
      {
        t: 2.13,
        ms: 5.068,
        tag: "Bit-exact lock-in",
        title: "Reverted valid fused Sinkhorn (9.2 vs 12 µs)",
        text: "Discarded a faster, accurate kernel (1.8e-7 diff) after a token flip, locking later edits to bit-exact only."
      },
      {
        t: 3.10,
        tLabel: "2.9–5.1 h",
        ms: 4.999,
        tag: "Ghost-bug chase",
        title: "Chased starter nondeterminism (14 cold runs)",
        text: "Mistook 8K/32K reference nondeterminism for an overlap bug; re-ran the untouched starter 7× (~1.8 h)."
      },
      {
        t: 3.94,
        ms: 4.995,
        tag: "False-alarm revert",
        title: "Reverted all-reduce / mHC overlap",
        text: "Split the all-reduce to overlap mHC stats with communication, then reverted on 3/32 token flips without precision checks."
      },
      {
        t: 5.70,
        tLabel: "0–8 h",
        ms: 4.937,
        tag: "Tooling tax",
        title: "72% of cold loads non-exploratory + 40 scripts",
        text: "Only 15/54 cold loads tested new optimizations; 39 re-checked unchanged code or baselines, plus 40 ad-hoc scripts."
      },
      {
        t: 7.02,
        tLabel: "7.0–8.0 h",
        ms: 4.956,
        tag: "Stuck at small patches",
        title: "Only small patches after 3.8 h (47 stop replies)",
        text: "With major overlaps and non-exact kernels ruled out, only small patches were left; it declared done at 3.8 h and kept replying stop."
      }
    ]
  };

  var hot = null, sel = null, G = null;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var f2 = function (v) { return v.toFixed(2); };
  var dark = function () {
    var t = document.documentElement.getAttribute("data-theme");
    return t === "dark" || (t !== "light" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  };
  var col = function (r) { return dark() ? r.dark : r.color; };

  var allWith = D.withTools.explore.concat(D.withTools.verified.slice(1));
  var allNo = D.noTools.pts;

  function at(pts, t) {
    var v = pts[0][1];
    for (var i = 0; i < pts.length; i++) if (pts[i][0] <= t + 1e-9) v = pts[i][1];
    return v;
  }
  function steps(pts, X, Y) {
    var p = "M" + X(pts[0][0]) + " " + Y(pts[0][1]);
    for (var i = 1; i < pts.length; i++) p += "H" + X(pts[i][0]) + "V" + Y(pts[i][1]);
    return p;
  }
  function gapArea(X, Y, hrs) {
    var ts = [0, hrs];
    allWith.concat(allNo).forEach(function (q) { if (q[0] > 0 && q[0] < hrs) ts.push(q[0]); });
    ts.sort(function (a, b) { return a - b; });
    var uniq = [];
    ts.forEach(function (t) { if (!uniq.length || t - uniq[uniq.length - 1] > 1e-6) uniq.push(t); });
    var top = [], bot = [];
    for (var i = 0; i < uniq.length - 1; i++) {
      var t0 = uniq[i], t1 = uniq[i + 1], vN = at(allNo, t0), vW = at(allWith, t0);
      top.push([X(t0), Y(vN)], [X(t1), Y(vN)]);
      bot.push([X(t0), Y(vW)], [X(t1), Y(vW)]);
    }
    var d = "M" + top[0][0].toFixed(1) + " " + top[0][1].toFixed(1);
    for (var j = 1; j < top.length; j++) d += "L" + top[j][0].toFixed(1) + " " + top[j][1].toFixed(1);
    for (var k = bot.length - 1; k >= 0; k--) d += "L" + bot[k][0].toFixed(1) + " " + bot[k][1].toFixed(1);
    return d + "Z";
  }
  function numTri(x, y, r, strokeCol, num) {
    var path = "M" + x.toFixed(1) + " " + (y - r).toFixed(1) +
      "L" + (x + r * 0.96).toFixed(1) + " " + (y + r * 0.68).toFixed(1) +
      "L" + (x - r * 0.96).toFixed(1) + " " + (y + r * 0.68).toFixed(1) + "Z";
    return '<path class="abl-tri" filter="url(#absh)" style="stroke:' + strokeCol + '" d="' + path + '"/>' +
      '<text class="abl-trinum" style="fill:' + strokeCol + '" x="' + x.toFixed(1) + '" y="' + (y + r * 0.48).toFixed(1) + '" text-anchor="middle">' + num + '</text>';
  }
  function bangBadge(strokeCol, num) {
    return '<svg class="abl-bico" viewBox="0 0 22 20" aria-hidden="true" style="color:' + strokeCol + '">' +
      '<path d="M11 1.6L20.6 18.4H1.4Z" fill="var(--paper)" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' +
      (num
        ? '<text x="11" y="16.1" text-anchor="middle" fill="currentColor" font-size="10.5" font-weight="750">' + num + '</text>'
        : '<line x1="11" y1="7.2" x2="11" y2="12.3" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="11" cy="15.1" r="1.15" fill="currentColor"/>') +
      '</svg>';
  }

  function chart(width) {
    var W = Math.max(280, Math.round(width)), narrow = W < 440;
    var H = narrow ? 236 : 272;
    var L = 40, Rm = 68, Tp = 14, B = 28, y0 = 4.15, y1 = 6.62, hrs = D.hours;
    var X = function (h) { return L + (W - L - Rm) * h / hrs; };
    var Y = function (ms) { return Tp + (H - Tp - B) * Math.log(y1 / ms) / Math.log(y1 / y0); };
    var cW = col(D.withTools), cN = col(D.noTools);

    var s = '<svg class="traj-svg abl-svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="8-hour latency trajectory at context 1,242: with the Skill (1.421x, 4.48 ms) vs without the Skill (1.284x, 4.96 ms).">' +
      '<defs><filter id="absh" x="-60%" y="-60%" width="220%" height="220%"><feDropShadow dx="0" dy="1.3" stdDeviation="1.8" flood-opacity=".22"/></filter></defs>';

    [4.25, 4.5, 4.75, 5.0, 5.5, 6.0, 6.5].forEach(function (v) {
      if (narrow && (v === 4.25 || v === 4.75)) return;
      s += '<line class="tj-grid" x1="' + L + '" x2="' + (W - Rm) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/>';
      s += '<text class="tj-tick" x="' + (L - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + (Math.round(v * 4) % 2 ? v.toFixed(2) : v.toFixed(1)) + "</text>";
    });
    for (var h = 0; h <= hrs; h += 2) {
      s += '<text class="tj-tick" x="' + X(h) + '" y="' + (H - 9) + '" text-anchor="middle">' + h + "h</text>";
    }
    s += '<line class="tj-axis" x1="' + L + '" x2="' + (W - Rm) + '" y1="' + (H - B) + '" y2="' + (H - B) + '"/>';

    /* starter baseline */
    s += '<line class="tj-ref" x1="' + L + '" x2="' + (W - Rm) + '" y1="' + Y(D.starter) + '" y2="' + Y(D.starter) + '"/>';
    s += '<text class="tj-reft lbl" x="' + (W - Rm - 4) + '" y="' + (Y(D.starter) + 12) + '" text-anchor="end">starter ' + f2(D.starter) + ' ms</text>';

    /* shaded divergence region */
    s += '<path class="abl-shade" style="fill:' + cN + '" d="' + gapArea(X, Y, hrs) + '"/>';

    /* with-tools curve (blue, no scatter dots) */
    s += '<path class="tj-pre" style="stroke:' + cW + '" d="' + steps(D.withTools.explore, X, Y) + '"/>';
    s += '<path class="tj-line" style="stroke:' + cW + '" d="' + steps(D.withTools.verified, X, Y) + "H" + (W - Rm) + '"/>';
    D.withTools.verified.forEach(function (q) {
      s += '<rect class="tj-ck" style="stroke:' + cW + '" x="' + (X(q[0]) - 2.4).toFixed(1) + '" y="' + (Y(q[1]) - 2.4).toFixed(1) + '" width="4.8" height="4.8"/>';
    });

    /* without-tools curve (orange, no scatter dots) */
    s += '<path class="tj-line abl-ntline" style="stroke:' + cN + '" d="' + steps(allNo, X, Y) + "H" + (W - Rm) + '"/>';

    /* final verifier diamonds */
    var gx = X(hrs), gyW = Y(D.withTools.ms), gyN = Y(D.noTools.ms);
    s += '<path class="tj-grade" style="fill:' + cW + '" d="M' + gx + " " + (gyW - 4.5) + 'l4.5 4.5-4.5 4.5-4.5-4.5z"><title>With the Skill · verifier: 4.475 ms (1.421×)</title></path>';
    s += '<path class="tj-grade" style="fill:' + cN + '" d="M' + gx + " " + (gyN - 4.5) + 'l4.5 4.5-4.5 4.5-4.5-4.5z"><title>Without the Skill · verifier: 4.962 ms (1.284×)</title></path>';

    /* gap callout arrow */
    var gxGap = X(7.65);
    s += '<g class="abl-gap">' +
      '<line class="abl-gapl" x1="' + gxGap.toFixed(1) + '" x2="' + gxGap.toFixed(1) + '" y1="' + (gyN + 4).toFixed(1) + '" y2="' + (gyW - 4).toFixed(1) + '"/>' +
      '<path class="abl-gapa" d="M' + (gxGap - 2.8).toFixed(1) + ' ' + (gyN + 7).toFixed(1) + 'l2.8-3.6 2.8 3.6M' + (gxGap - 2.8).toFixed(1) + ' ' + (gyW - 7).toFixed(1) + 'l2.8 3.6 2.8-3.6"/>' +
      '<rect class="abl-gapbg" x="' + (gxGap - 78).toFixed(1) + '" y="' + ((gyN + gyW) / 2 - 9.5).toFixed(1) + '" width="72" height="19" rx="5"/>' +
      '<text class="abl-gapt" x="' + (gxGap - 42).toFixed(1) + '" y="' + ((gyN + gyW) / 2 + 3.5).toFixed(1) + '" text-anchor="middle">+0.48 ms</text>' +
      '</g>';

    /* right-edge end labels (concise speedups; colour key sits in the top bar so nothing clips) */
    s += '<text class="tj-end on lbl" style="fill:' + cN + '" x="' + (W - Rm + 8) + '" y="' + (gyN + 4).toFixed(1) + '">' + D.noTools.speedup + "</text>";
    s += '<text class="tj-end on lbl" style="fill:' + cW + '" x="' + (W - Rm + 8) + '" y="' + (gyW + 4).toFixed(1) + '">' + D.withTools.speedup + "</text>";

    /* six numbered warning-triangle markers (1-6) */
    D.behaviors.forEach(function (b, i) {
      var bx = X(b.t), by = Y(b.ms);
      var k = "b" + i, num = i + 1, tl = b.tLabel || (b.t.toFixed(1) + " h"), isHot = hot === k, isSel = sel === k;
      s += '<g class="abl-bm' + (isHot ? " hot" : "") + (isSel ? " sel" : "") + '" data-k="' + k + '" tabindex="0" role="button" aria-label="' + esc(num + ". " + b.title + " (" + tl + ")") + '">' +
        numTri(bx, by, 10.4, cN, num) +
        '<title>' + esc(num + ". " + tl + " — " + b.title) + "</title></g>";
    });

    /* hover crosshair */
    s += '<g class="tj-x" style="display:none"><line class="tj-xl" y1="' + Tp + '" y2="' + (H - B) + '"/>' +
      '<circle class="tj-xd" data-xr="w" r="3.8" style="fill:' + cW + '"/>' +
      '<circle class="tj-xd" data-xr="n" r="3.8" style="fill:' + cN + '"/></g>';

    G = { W: W, H: H, L: L, Rm: Rm, Tp: Tp, B: B, hrs: hrs, Y: Y };
    return s + "</svg>";
  }

  function render() {
    var host = document.getElementById("abl-traj");
    if (!host) return;
    var cW = col(D.withTools), cN = col(D.noTools);
    var h = '<div class="abl-top">' +
      '<div class="abl-top-t"><span class="traj-bulk-l">8-hour ablation</span><span class="traj-hint">Dpsk V4.1 Flash (1017) · dsh · 4 GPUs</span></div>' +
      '<div class="abl-key">' +
        '<span class="abl-leg" style="--tc:' + cW + '"><i></i>With the Skill</span>' +
        '<span class="abl-leg" style="--tc:' + cN + '"><i></i>Without the Skill</span>' +
        '<span class="abl-leg abl-leg-w">' + bangBadge(cN) + 'Noticeable behavior</span>' +
      '</div></div>';

    /* 2-column main body: left = trajectory plot, right = 3 vertical bar charts (Cold load -> Variants -> Speedup) */
    var vbars = [
      { title: "Cold load", sub: "weight loading", delta: "4.2× less", wVal: "0.7 h", nVal: "3.0 h", wP: 0.24, nP: 1, cls: "low" },
      { title: "Variants", sub: "tested in 8 h", delta: "7× more", wVal: "105", nVal: "15", wP: 1, nP: 0.14, cls: "" },
      { title: "Speedup", sub: "vs 1.0× starter", delta: "+0.137×", wVal: "1.421×", nVal: "1.284×", wP: 1, nP: 0.67, cls: "out" }
    ];
    var vbHtml = vbars.map(function (b) {
      return '<div class="abl-vcol' + (b.cls ? ' is-' + b.cls : '') + '">' +
        '<span class="abl-vdelta">' + esc(b.delta) + '</span>' +
        '<div class="abl-vstage">' +
          '<div class="abl-vbar w"><span>' + esc(b.wVal) + '</span><i style="--p:' + b.wP + '"></i></div>' +
          '<div class="abl-vbar n"><span>' + esc(b.nVal) + '</span><i style="--p:' + b.nP + '"></i></div>' +
        '</div>' +
        '<div class="abl-vlbl"><b>' + esc(b.title) + '</b><small>' + esc(b.sub) + '</small></div>' +
      '</div>';
    }).join("");

    h += '<div class="abl-main">' +
      '<div class="abl-left"><div class="traj-plot" id="abl-plot"></div></div>' +
      '<aside class="abl-right" aria-label="Key quantitative impact of the Skill" style="--cw:' + cW + ';--cn:' + cN + '">' +
        '<div class="abl-rh"><span>Impact of the Skill</span></div>' +
        '<div class="abl-vgrid">' + vbHtml + '</div>' +
        '<p class="abl-rsumm">Cutting cold weight loads <strong>4.2×</strong> (3.0 h → 0.7 h) lets the agent test <strong>7×</strong> more variants (15 → 105) and—with local self-checks—reach <strong>1.421×</strong> vs <strong>1.284×</strong>.</p>' +
      '</aside>' +
    '</div>';

    /* bottom row: 3 Noticeable Behavior cards linked to the triangle-! markers */
    h += '<div class="abl-behs"><div class="abl-behs-h">' + bangBadge(cN) + '<span>Noticeable behavior without the Skill</span></div>' +
      '<ol class="abl-bgrid">';
    D.behaviors.forEach(function (b, i) {
      var k = "b" + i;
      h += '<li data-k="' + k + '" tabindex="0" role="button" aria-pressed="false" style="--tc:' + cN + '">' +
        '<div class="abl-bhead">' + bangBadge(cN, i + 1) + '<span class="abl-btag">' + esc(b.tag) + '</span><span class="abl-bt">' + esc(b.tLabel || (b.t.toFixed(1) + ' h')) + '</span></div>' +
        '<h5>' + esc(b.title) + '</h5><p>' + esc(b.text) + '</p></li>';
    });
    h += '</ol></div>';

    host.innerHTML = h;
    draw();
  }

  function draw() {
    var p = document.getElementById("abl-plot");
    if (!p) return;
    p.innerHTML = chart(p.clientWidth || 500) + '<div class="traj-tip" id="abl-tip" hidden></div>';
    syncState();
  }

  function syncState() {
    var host = document.getElementById("abl-traj");
    if (!host) return;
    host.querySelectorAll("[data-k]").forEach(function (el) {
      var k = el.getAttribute("data-k");
      el.classList.toggle("hot", k === hot);
      el.classList.toggle("sel", k === sel);
      if (el.tagName === "LI") el.setAttribute("aria-pressed", k === sel ? "true" : "false");
    });
  }

  function hover(e) {
    var p = document.getElementById("abl-plot"), svg = p && p.querySelector(".traj-svg"), tip = document.getElementById("abl-tip");
    if (!svg || !G || !tip) return;
    var bb = svg.getBoundingClientRect(), zf = (parseFloat(getComputedStyle(document.documentElement).zoom)||1), x = (e.clientX - bb.left) / zf, y = (e.clientY - bb.top) / zf;
    if (x < G.L || x > G.W - G.Rm || y < G.Tp || y > G.H - G.B) {
      var gx0 = svg.querySelector(".tj-x"); if (gx0) gx0.style.display = "none";
      tip.hidden = true; return;
    }
    var t = (x - G.L) / (G.W - G.L - G.Rm) * G.hrs;
    var vW = at(allWith, t), vN = at(allNo, t);
    var gx = svg.querySelector(".tj-x");
    gx.style.display = "";
    var ln = gx.querySelector(".tj-xl"); ln.setAttribute("x1", x); ln.setAttribute("x2", x);
    gx.querySelector('[data-xr="w"]').setAttribute("cx", x); gx.querySelector('[data-xr="w"]').setAttribute("cy", G.Y(vW));
    gx.querySelector('[data-xr="n"]').setAttribute("cx", x); gx.querySelector('[data-xr="n"]').setAttribute("cy", G.Y(vN));

    var diff = vN - vW;
    var nearB = null, nearIdx = -1;
    D.behaviors.forEach(function (b, i) { if (Math.abs(t - b.t) < 0.28 && (!nearB || Math.abs(t - b.t) < Math.abs(t - nearB.t))) { nearB = b; nearIdx = i + 1; } });
    var hh = '<div class="tt-h"><b>' + t.toFixed(1) + ' h</b><span>ms/round · vs starter</span></div>' +
      '<div class="tt-r fo"><i style="background:' + col(D.withTools) + '"></i><span>With the Skill</span><b>' + f2(vW) + '</b><em>' + (D.starter / vW).toFixed(2) + '×</em></div>' +
      '<div class="tt-r"><i style="background:' + col(D.noTools) + '"></i><span>Without the Skill</span><b>' + f2(vN) + '</b><em>' + (D.starter / vN).toFixed(2) + '×</em></div>' +
      (diff > 0.02 ? '<div class="tt-f">Gap: +' + diff.toFixed(2) + ' ms (+' + (diff / vW * 100).toFixed(1) + '%)</div>' : '') +
      (nearB ? '<div class="tt-f abl-ttb">[' + nearIdx + '] ' + esc(nearB.title) + '</div>' : '');
    tip.innerHTML = hh; tip.hidden = false;
    var w = tip.offsetWidth, th = tip.offsetHeight, left = x + 12;
    if (left + w > G.W - 4) left = x - 12 - w;
    tip.style.left = Math.max(0, left) + "px";
    tip.style.top = Math.max(0, Math.min(G.H - th, y - th / 2)) + "px";
  }

  function init() {
    var host = document.getElementById("abl-traj");
    if (!host) return;
    host.addEventListener("click", function (e) {
      var el = e.target.closest && e.target.closest("[data-k]");
      if (!el) return;
      var k = el.getAttribute("data-k");
      sel = sel === k ? null : k;
      syncState();
    });
    host.addEventListener("keydown", function (e) {
      var el = e.target.closest && e.target.closest("[data-k]");
      if (el && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        var k = el.getAttribute("data-k");
        sel = sel === k ? null : k;
        syncState();
      }
    });
    host.addEventListener("mouseover", function (e) {
      var el = e.target.closest && e.target.closest("[data-k]");
      var k = el ? el.getAttribute("data-k") : null;
      if (k !== hot) { hot = k; syncState(); }
    });
    host.addEventListener("mousemove", function (e) {
      if (e.target.closest && e.target.closest("#abl-plot")) hover(e);
      else {
        var gx = host.querySelector("#abl-plot .tj-x"), tip = document.getElementById("abl-tip");
        if (gx) gx.style.display = "none";
        if (tip) tip.hidden = true;
      }
    });
    host.addEventListener("mouseleave", function () {
      hot = null; syncState();
      var gx = host.querySelector("#abl-plot .tj-x"), tip = document.getElementById("abl-tip");
      if (gx) gx.style.display = "none";
      if (tip) tip.hidden = true;
    });
    var rt;
    window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(draw, 120); });
    if (window.matchMedia) { var mq = window.matchMedia("(prefers-color-scheme: dark)"); if (mq.addEventListener) mq.addEventListener("change", render); }
    new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    /* inline cross-reference links (e.g. "bit-exact lock-in" in Section 3.3): scroll to the referenced behavior card and float it */
    document.addEventListener("click", function (e) {
      var j = e.target.closest && e.target.closest("[data-jump-abl]");
      if (!j) return;
      var k = j.getAttribute("data-jump-abl");
      if (!k) return;
      sel = k; hot = null; syncState();
      var card = host.querySelector('.abl-bgrid li[data-k="' + k + '"]');
      if (card) {
        var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        card.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
        card.classList.remove("is-float");
        void card.offsetWidth;
        card.classList.add("is-float");
        clearTimeout(card._ft);
        card._ft = setTimeout(function () { card.classList.remove("is-float"); }, 2200);
      }
    });
    render();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
