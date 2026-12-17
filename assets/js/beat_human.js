/* "How did agents beat 54 human days in 24 hours?" (details.html #traj, above the 8-hour trajectory explorer).
   Three 24-hour runs (GPT-6.3 Astra, Gemini 4 Neon, Dpsk 1214 Max) against the human sgl-nvidia-mega engines (Oct 17 initial, Dec 10 SOTA).
   - 0-8 h: the same runs' curves from traj.js (self-check results; Neon before its first self-check: best A/B result).
   - 8 h: the graded leaderboard result (data.js agents); 16 h and 24 h: independent checkpoint tests (data.js caseStudy24h / astra24h / dpsk24h).
   - 8-24 h: AFTER8 below, every version that passed the run's full self-check, from the continuation runs' logs
     (ust_trials, 2026-12-15). Hours are cumulative agent time:
       Astra: astra63_high_front_twinswi_8h_20261213_01 (8 -> 15.22 h, ends at orderfast, which the comparison sheet puts at 15.2217 h)
              + astra63_high_front_orderfast_24h_20261214_01 (from 15.2217 h, wall clock from its start 16:15:18); each point is a
              "Deploy X after passing all nine checks" commit, ms = its full-suite timing (work/e4/progress.txt rows / agent reports).
       Neon:  gemini_neon_xhigh_node005_v10a_8h_20261210_dev_en_01 front (8 -> 16 h, from 17:17:43)
              + gemini_neon_xhigh_node005_3423_back_partition_20261210_01 (16 h + 3.55 h of the API-failed first attempt, from 07:03:48);
              points = "Checkpoint" commits (full run_all.sh) and v38_wob_ke12's fast_gate pass (no 128K in the fast gate).
       Dpsk 1214: 8 h + the completion time of each passing suite in the 16 h continuation.
         gpdl (suite 51) passed at 15.944 h. The 16 h point is its independent regrade. rw16 is the 24 h submission.
   - human: HUMAN below, the sgl-nvidia-mega trajectory on its own x axis (days since the repo's first commit, Oct 17 01:46 UTC).
       ticks: every deepseek_v41 / DSv4.1 / all: commit on github.com/sgl-project/sgl-nvidia-mega up to ae42f19 (gh api, 2026-12-15).
       points: B300 4 x TP4 measurements of the plugin + SGLang at a commit, ultraspeed-bench docs/history_runs/plugin_baseline
         (client.py: median chunk gap per request, ms per round; not graded by the benchmark):
         day 0 stock SGLang without the plugin (20261130_stock_sglang); 61d3a96 (20261201_61d3a96 "new", plugin TP4 default slots);
         ae42f19 (20261210_ae42f19). Early versions, other methods: 3333e4c 4.248 ms (PR #35, 824 tok/s median decode on B300;
         our 11-05 bench gave 4.24 ms at 8K) and c396f2a 3.86 ms (11-05, 8K, 1555 tok/s at acceptance 6). 4e897b8 (11-25) is left out:
         its run used a hand slot list on a shared host; the same-host rerun found it no faster than 61d3a96.
   ms are at context 1,242 (as in the explorer); TPS = mean of 1000 × acceptLen / ms over the four contexts. */
(function () {
  var D = window.UFB, TJ = window.UFB_TRAJ;
  var host = document.getElementById("beat-human");
  if (!D || !TJ || !host) return;
  var L10N = function (s) { var d = window.UFB_ZH; return (d && d[s]) || s; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var mean = function (a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; };
  var tps = function (ms4) { return mean(ms4.map(function (ms) { return D.acceptLen * 1000 / ms; })); };
  var fI = function (v) { return Math.round(v).toLocaleString("en-US"); };

  var traj = function (id) { return TJ.runs.find(function (r) { return r.id === id; }); };
  var base = function (s) { return D.agents.find(function (e) { return e.model === s.model && e.effort === s.effort; }); };
  var AFTER8 = {
    dpsk: [
      [12.2815, "final", [4.022, 4.0, 4.056, 4.165]],
      [14.5681, "s5b", [4.0, 3.962, 4.038, 4.144]],
      [15.944, "gpdl", [3.97, 3.998, 4.024, 4.074]],
      [16.5429, "et", [3.979, 3.943, 3.982, 4.029]],
      [17.1248, "ret", [3.971, 3.974, 3.998, 4.09]],
      [17.7023, "aretf", [3.949, 3.927, 3.957, 4.005]],
      [18.5787, "qet", [3.947, 3.947, 3.986, 4.013]],
      [19.3517, "qet2", [3.937, 3.919, 3.942, 4.05]],
      [19.8781, "rmset", [3.866, 3.852, 3.89, 3.989]],
      [20.4101, "hcet", [3.832, 3.836, 3.886, 4.013]],
      [20.9879, "cet2", [3.853, 3.821, 3.88, 3.982]],
      [23.5984, "rw16", [3.852, 3.856, 3.916, 3.975]]
    ],
    astra: [
      [10.35, "unified63", [3.592, 3.571, 3.599, 3.679]], [12.19, "torchread", [3.320, 3.297, 3.326, 3.421]],
      [12.96, "eightread", [3.209, 3.207, 3.257, 3.340]], [13.85, "stripturn", [3.158, 3.157, 3.193, 3.278]],
      [14.53, "ribbonlead", [3.108, 3.105, 3.150, 3.234]], [15.22, "orderfast", [3.039, 3.056, 3.060, 3.159]],
      [15.82, "nearpost", [3.031, 3.043, 3.076, 3.136]], [16.77, "apex00v00", [2.951, 2.968, 2.987, 3.080]],
      [19.40, "apex09v05", [2.927, 2.938, 2.981, 3.000]], [20.87, "apex64v00", [2.904, 2.913, 2.951, 3.033]],
      [21.85, "apex83v06", [2.865, 2.874, 2.905, 2.983]], [22.68, "apex94v09", [2.895, 2.890, 2.916, 2.999]],
      [23.71, "apex96v04", [2.882, 2.893, 2.921, 3.004]]
    ],
    neon: [
      [13.42, "v20_gate_epdl", [3.504, 3.484, 3.538, 3.627]], [14.92, "v23_wob", [3.414, 3.405, 3.443, 3.532]],
      [23.08, "ckpt3", [3.152, 3.157, 3.181, 3.250]], [23.97, "v38_wob_ke12", [3.115, 3.087, 3.153], "fast gate"]
    ]
  };
  var HUMAN = {
    commits: [
      [2.17, "d47deb3", "feat", "NVIDIA megakernel plugin for DeepSeek-V4.1 decode on GB300 (#1)"],
      [3.70, "e34ae8b", "fix", "Keep the Engram prefetch's all-reduced rows alive (#7)"], [3.85, "7af6201", "fix", "Router shared top-k slots from TopKConfig (#15)"],
      [3.89, "7af804d", "perf", "Hop B to 48 rows, decode indexer and shared expert in the plugin, batch-1 LM head (#18)"],
      [3.89, "3333e4c", "fix", "Follow SGLang's kernel regrouping (#16)"], [9.21, "3959506", "fix", "Group the indexer's paged logits operands (#26)"],
      [11.75, "4f1cefc", "fix", "Engram host table layout (#29)"], [11.76, "54b4289", "fix", "Build FlashMLA schedules ahead only where SGLang would (#27)"],
      [13.77, "b61745e", "feat", "Admit 148-SM B300 behind the sm148 opt-in (#35)"],
      [25.17, "d431243", "perf", "Opt-in hop mbarrier exchange and in-boundary final collapse (#45)"],
      [25.22, "98f42c6", "perf", "Fuse the batch-1 indexer consumer logits and top-k (#46)"],
      [25.25, "7775d5e", "perf", "Opt-in MXFP8 target LM head at 1-8 rows (#47)"], [25.25, "e7af743", "perf", "Shared expert SwiGLU + MXFP8 quant in the gate_up epilogue (#48)"],
      [25.25, "7b8b296", "perf", "Fork the step prologue, mHC coefficients in one launch (#50)"], [25.25, "223e268", "feat", "Attention TP8 + MoE TP4 x EP2 on two trays (#51)"],
      [25.72, "3bac40f", "fix", "Restore stock-step parity with SGLang (#58)"], [30.38, "8168afd", "fix", "Run on FlashInfer 0.7.4 (#63)"],
      [33.68, "7101de9", "perf", "Batch-1 slots for routed MoE, attention chain and DSpark draft; measured stack by default (#57)"],
      [44.23, "61d3a96", "feat", "Serve one request at TP8 with no slot list (#94)"], [45.18, "d523878", "fix", "Follow SGLang main's megakernel API v4 (#136)"],
      [47.91, "e668952", "fix", "Follow SGLang main past the DSv4.1 top-k selector (#148)"], [48.06, "49c0930", "feat", "PD disaggregation; target_lm_head_mxfp8 to 9-48 rows (#145)"],
      [51.92, "746797b", "perf", "Low-latency decode optimizations + FlashInfer 0.7.5 (#140)"], [52.26, "abd82a7", "fix", "Follow FlashInfer 0.7.6.post1 GEMM synchronization (#159)"],
      [54.00, "ae42f19", "fix", "Follow SGLang main in five mirror pins (#171)"]
    ],
    /* [day, version, ms at 1,242 / 8K / 32K / 128K (or one value), source, same client method as the page's human numbers] */
    pts: [
      [0, "stock SGLang (no plugin)", [6.759, 6.778, 6.825, 6.838], "measured 2026-11-30 on B300, plugin off", true],
      [3.89, "3333e4c", [4.248], "824 tok/s median decode on B300 (PR #35); 11-05 bench: 4.24 ms at 8K", false],
      [17.0, "c396f2a", [3.86], "11-05 bench on B300, 8K only, 1,555 tok/s at acceptance 6 (different method)", false],
      [44.23, "61d3a96", [3.360, 3.385, 3.346, 3.400], "measured 2026-12-01 on B300, plugin's TP4 default slots", true],
      [54.0, "ae42f19", [3.294, 3.327, 3.308, 3.330], "measured 2026-12-10 on B300 (SGLang 897c8d0)", true]
    ]
  };
  var RUNS = [
    { key: "astra", s: D.astra24h, t: traj("astra63"), color: "#0E8A6B", dark: "#5fd3b0" },
    { key: "neon", s: D.caseStudy24h, t: traj("neon"), color: "#4285F4", dark: "#7aa7ff" },
    { key: "dpsk", s: D.dpsk24h, t: traj("dpsk14"), color: D.dpsk24h.color, dark: "#cc99ff" }
  ].filter(function (r) { return r.s && r.t; });
  RUNS.forEach(function (r) {
    var b = base(r.s);
    /* 0-8 h path: explore then verified, as one step curve ending at the graded 8 h result */
    var p = (r.t.explore || []).concat((r.t.verified || []).slice(1));
    if (r.t.verified && r.t.verified.length && (!r.t.explore || !r.t.explore.length)) p = r.t.verified.slice();
    r.path = p;
    r.cps = [{ t: 8, ms: b.ms[0], ms4: b.ms, name: r.s.startName, note: r.s.startNote }].concat(
      r.s.checkpoints.filter(function (c) { return c.kind === "verified" || c.kind === "regrade"; })
        .map(function (c) { return { t: Math.round(c.t), ms: c.ms[0], ms4: c.ms, name: c.name }; }));
    r.last = r.cps[r.cps.length - 1];
    r.after = (AFTER8[r.key] || []).map(function (a) { return { t: a[0], name: a[1], ms: a[2][0], ms4: a[2], note: a[3] }; });
  });
  var HU = D.human, HI = D.humanInit;
  var huMs = HU.ms[0], hiMs = HI ? HI.ms[0] : null;
  /* first self-check-passed version below the human SOTA on the plotted metric (ms per round at context 1,242), i.e. where the lines cross */
  var faster = function (c) { return c.ms < huMs; };
  RUNS.forEach(function (r) {
    r.beat = r.after.find(faster) || r.cps.find(faster);
    r.beatSpan = r.beat ? (Math.round(r.beat.t * 10 + 1e-6) / 10).toFixed(1) + " h" : null;
  });

  /* ---------- stat strip ---------- */
  var strip = '<div class="bh-stats">';
  strip += '<div class="bh-stat bh-hum"><span class="bh-k">' + L10N("Human experts") + '</span>' +
    '<span class="bh-v"><b>54</b> ' + L10N("days") + '</span>' +
    '<span class="bh-s">' + fI(tps(HU.ms)) + ' TPS · ' + huMs.toFixed(2) + ' ms</span>' +
    '<span class="bh-n">' + L10N("sgl-nvidia-mega, Oct 17 → Dec 10") + '</span></div>';
  RUNS.forEach(function (r) {
    strip += '<div class="bh-stat bh-' + r.key + '" style="--bh-c:' + r.color + ';--bh-cd:' + r.dark + '">' +
      '<span class="bh-k"><img src="assets/img/' + r.s.icon + '.svg" alt="" width="14" height="14">' + esc(r.s.model) + '</span>' +
      '<span class="bh-v"><b>24</b> ' + L10N("hours") + '</span>' +
      '<span class="bh-s">' + fI(tps(r.last.ms4)) + ' TPS · ' + r.last.ms.toFixed(2) + ' ms</span>' +
      '<span class="bh-n">' + (r.beat ? L10N("passes the human SOTA at") + " " + r.beatSpan : L10N("24 h submission") + " · " + esc(r.last.name)) +
      (r.s.usage && r.s.usage.cost != null ? (r.beat ? ' · ' : '') + '≈ $' + fI(r.s.usage.cost) : "") + '</span></div>';
  });
  strip += "</div>";

  /* ---------- chart: one plot, two x axes stacked at the bottom (agent hours 0-24, then human days 0-54) ---------- */
  var W = 1110, L = 62, T = 42, B = T + 330, H = B + 70;
  var A0 = L, A1 = 990;   /* right margin holds the end-value pills */
  var YLO = 2.7, YHI = 7.0;   /* log scale: equal ratios get equal height, so the 3-4 ms end is not squeezed */
  var X = function (h) { return A0 + (A1 - A0) * h / 24; };
  var XD = function (d) { return A0 + (A1 - A0) * d / 54; };
  var Y = function (ms) { return T + (B - T) * Math.log(YHI / ms) / Math.log(YHI / YLO); };
  var f1 = function (v) { return v.toFixed(1); };
  var hp = HUMAN.pts, hLast = hp[hp.length - 1];
  var pill = function (cls, x, y, txt, anchor, w) {   /* rounded label; width estimated from the text */
    var w0 = w; w = w || txt.length * 6.9 + 16;
    var x0 = anchor === "end" ? x - w : anchor === "middle" ? x - w / 2 : x;
    return '<g class="bh-pill ' + cls + '" data-a="' + (anchor || "start") + '" data-x="' + f1(x) + '" data-w="' + (w0 ? 1 : 0) + '"><rect x="' + f1(x0) + '" y="' + f1(y - 12) + '" width="' + f1(w) + '" height="24" rx="12"/>' +
      '<text x="' + f1(x0 + w / 2) + '" y="' + f1(y + 4.5) + '" text-anchor="middle">' + esc(txt) + '</text></g>';
  };
  var s = '<svg class="bh-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(
    "Milliseconds per round. First x axis: agent hours 0 to 24 for GPT-6.3 Astra, Gemini 4 Neon and Dpsk 1214 Max. Second x axis, below it: days 0 to 54 for the human sgl-nvidia-mega engine. " +
    RUNS.map(function (r) { return r.s.model + " reaches " + r.last.ms.toFixed(2) + " ms at 24 h"; }).join("; ") +
    "; human experts " + huMs.toFixed(2) + " ms after 54 days.") + '">';
  /* the 8-hour band (agent axis) */
  s += '<rect class="bh-band8" x="' + X(0) + '" y="' + T + '" width="' + f1(X(8) - X(0)) + '" height="' + (B - T) + '"/>';
  s += '<line class="bh-b8" x1="' + f1(X(8)) + '" x2="' + f1(X(8)) + '" y1="' + T + '" y2="' + B + '"/>';
  s += '<text class="bh-bandt" x="' + f1(X(8) - 10) + '" y="' + (T - 10) + '" text-anchor="end">' + L10N("8-hour leaderboard budget") + '</text>';
  s += '<text class="bh-bandt" x="' + f1(X(8) + 10) + '" y="' + (T - 10) + '">' + L10N("same runs, continued to 24 h") + ' →</text>';
  /* grid + y ticks */
  [3, 3.5, 4, 5, 6].forEach(function (v) {
    s += '<line class="bh-grid" x1="' + A0 + '" x2="' + A1 + '" y1="' + f1(Y(v)) + '" y2="' + f1(Y(v)) + '"/>' +
      '<text class="bh-tk" x="' + (L - 10) + '" y="' + f1(Y(v) + 4) + '" text-anchor="end">' + v.toFixed(1) + '</text>';
  });
  s += '<text class="bh-yt" x="4" y="' + (T - 10) + '">' + L10N("ms / round") + '</text>';
  /* bottom axis: agent hours */
  s += '<line class="bh-axis" x1="' + A0 + '" x2="' + A1 + '" y1="' + B + '" y2="' + B + '"/>';
  [0, 4, 8, 12, 16, 20, 24].forEach(function (h) {
    s += '<line class="bh-tkl" x1="' + f1(X(h)) + '" x2="' + f1(X(h)) + '" y1="' + B + '" y2="' + (B + 4) + '"/>' +
      '<text class="bh-tk' + (h === 24 ? " bh-tk-hi" : "") + '" x="' + f1(X(h)) + '" y="' + (B + 20) + '" text-anchor="middle">' + h + ' h</text>';
  });
  s += '<text class="bh-rowt" x="' + (L - 18) + '" y="' + (B + 20) + '" text-anchor="end">' + L10N("agents") + '</text>';
  /* human days, with every official deepseek_v41 commit as a tick */
  var DA = B + 38;   /* second x axis, under the hours axis */
  s += '<line class="bh-axis bh-axis-hu" x1="' + A0 + '" x2="' + A1 + '" y1="' + DA + '" y2="' + DA + '"/>';
  HUMAN.commits.forEach(function (c) {
    var len = c[2] === "perf" ? 8 : c[2] === "feat" ? 5 : 3;
    s += '<g class="bh-cm bh-cm-' + c[2] + '" tabindex="0"><line x1="' + f1(XD(c[0])) + '" x2="' + f1(XD(c[0])) + '" y1="' + DA + '" y2="' + (DA - len) + '"/>' +
      '<rect x="' + f1(XD(c[0]) - 3) + '" y="' + (DA - 11) + '" width="6" height="12" fill="transparent"/>' +
      '<title>' + esc(c[1] + " · day " + c[0].toFixed(1) + " · [" + c[2] + "] " + c[3]) + '</title></g>';
  });
  [[0, "Oct 17"], [14, "Oct 31"], [28, "Nov 14"], [42, "Nov 28"], [54, "Dec 10"]].forEach(function (d) {
    s += '<text class="bh-tk bh-tk-hu' + (d[0] === 54 ? " bh-tk-hi" : "") + '" x="' + f1(XD(d[0])) + '" y="' + (DA + 20) + '" text-anchor="' + (d[0] === 0 ? "start" : d[0] === 54 ? "end" : "middle") + '">' + (d[0] ? L10N("day {n}").replace("{n}", d[0]) + " · " : "") + L10N(d[1]) + '</text>';
  });
  s += '<text class="bh-rowt bh-rowt-hu" x="' + (L - 18) + '" y="' + (DA + 20) + '" text-anchor="end">' + L10N("humans") + '</text>';
  /* human SOTA level as a faint guide, so "beats" can be read off */
  s += '<line class="bh-hl bh-hl-sota" x1="' + A0 + '" x2="' + A1 + '" y1="' + f1(Y(huMs)) + '" y2="' + f1(Y(huMs)) + '"/>';
  /* agent paths (step lines) */
  var paths = {};
  RUNS.forEach(function (r) {
    var d = "", prev = null;
    r.path.forEach(function (p) {
      if (!prev) d += "M" + f1(X(p[0])) + " " + f1(Y(p[1]));
      else d += " H" + f1(X(p[0])) + " V" + f1(Y(p[1]));
      prev = p;
    });
    d += " H" + f1(X(8)) + " V" + f1(Y(r.cps[0].ms));
    r.after.forEach(function (a) { d += " H" + f1(X(a.t)) + " V" + f1(Y(a.ms)); });
    d += " H" + f1(X(24));
    paths[r.key] = d;
  });
  /* human trajectory: steps at the measured commits */
  var dia = function (x, y, r) { return "M" + f1(x) + " " + f1(y - r) + " L" + f1(x + r) + " " + f1(y) + " L" + f1(x) + " " + f1(y + r) + " L" + f1(x - r) + " " + f1(y) + " Z"; };
  var hd = "";
  hp.forEach(function (p, k) { hd += k ? " H" + f1(XD(p[0])) + " V" + f1(Y(p[2][0])) : "M" + f1(XD(p[0])) + " " + f1(Y(p[2][0])); });
  s += '<g class="bh-hum"><path class="bh-halo" d="' + hd + '"/><path class="bh-hline" d="' + hd + '"/>';
  hp.forEach(function (p) {
    s += '<g class="bh-hpt' + (p[4] ? "" : " is-other") + (p === hLast ? " is-last" : "") + '" tabindex="0"><path d="' + dia(XD(p[0]), Y(p[2][0]), p === hLast ? 6 : 5) + '"/>' +
      '<title>' + esc("Human · day " + p[0].toFixed(1) + " · " + p[1] + ": " + p[2].map(function (v) { return v.toFixed(3); }).join(" / ") + " ms · " + p[3]) + '</title></g>';
  });
  s += '</g>';
  s += '<text class="bh-lab bh-lab-h" x="' + f1(XD(hp[1][0]) + 8) + '" y="' + f1(Y(hp[0][2][0]) + 4) + '">' + L10N("stock SGLang, no plugin") + " · " + hp[0][2][0].toFixed(2) + '</text>';
  /* agent runs */
  RUNS.forEach(function (r) {
    var g = '<g class="bh-run bh-' + r.key + '" style="--bh-c:' + r.color + ';--bh-cd:' + r.dark + '">';
    g += '<path class="bh-halo" d="' + paths[r.key] + '"/><path class="bh-line" d="' + paths[r.key] + '"/>';
    r.after.forEach(function (a) {
      g += '<g class="bh-sc' + (a === r.beat ? " is-beat" : "") + '" tabindex="0"><circle cx="' + f1(X(a.t)) + '" cy="' + f1(Y(a.ms)) + '" r="' + (a === r.beat ? 5 : 2.8) + '"/>' +
        '<title>' + esc(r.s.model + " · " + a.t.toFixed(1) + " h · " + a.name + " — " + L10N(a.note || "full self-check passed") + ": " + a.ms4.map(function (v) { return v.toFixed(3); }).join(" / ") + " " + L10N("ms at 1,242 / 8K / 32K") + (a.ms4.length === 4 ? " / 128K" : "")) + '</title></g>';
    });
    r.cps.forEach(function (c) {
      g += '<g class="bh-cp' + (c === r.last ? " is-last" : "") + '" tabindex="0"><circle cx="' + f1(X(c.t)) + '" cy="' + f1(Y(c.ms)) + '" r="' + (c === r.last ? 5.5 : 4.8) + '"/>' +
        '<title>' + esc(r.s.model + " · " + c.t + " h · " + c.name + " — " + L10N(c.t === 8 ? "graded leaderboard result" : "independent checkpoint test") + ": " + c.ms.toFixed(3) + " " + L10N("ms at 1,242") + ", " + fI(tps(c.ms4)) + " " + L10N("TPS (mean of 4 contexts)") + (c.note ? " · " + c.note : "")) + '</title></g>';
    });
    g += "</g>";
    s += g;
  });
  /* end values as pills, nudged apart */
  var ends = [{ y: Y(huMs), v: huMs, cls: "bh-pill-hu", st: "", img: 'assets/img/' + "sglang" + '.png' }].concat(RUNS.map(function (r) {
    return { y: Y(r.last.ms), v: r.last.ms, cls: "bh-pill-run", st: '--bh-c:' + r.color + ';--bh-cd:' + r.dark, img: 'assets/img/' + r.s.icon + '.svg' };
  })).sort(function (a, b) { return a.y - b.y; });
  for (var k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 27) ends[k].y = ends[k - 1].y + 27;
  ends.forEach(function (e) {
    s += '<g class="bh-endg" style="' + e.st + '">' + '<circle class="bh-logo-bg" cx="' + f1(A1 + 22) + '" cy="' + f1(e.y) + '" r="12"/>' +
      '<image href="' + e.img + '" x="' + f1(A1 + 14) + '" y="' + f1(e.y - 8) + '" width="16" height="16"/>' +
      pill(e.cls, A1 + 38, e.y, e.v.toFixed(2) + " ms", "start", 72) + '</g>';
  });
  /* "beats the 54-day human SOTA" markers: a ring on the crossing step and a pill in open space */
  RUNS.forEach(function (r) {
    if (!r.beat) return;
    var cx = X(r.beat.t), cy = Y(r.beat.ms), below = r.key === "astra";
    var txt = "★ " + r.s.model.replace(/^(GPT-6\.3|Gemini 4) /, "") + " " + L10N("beats 54 human days at") + " " + r.beatSpan;
    var px = below ? cx - 28 : cx - 40, py = below ? cy + 48 : cy - 52;
    s += '<g class="bh-call bh-' + r.key + '" style="--bh-c:' + r.color + ';--bh-cd:' + r.dark + '">' +
      '<circle class="bh-call-r" cx="' + f1(cx) + '" cy="' + f1(cy) + '" r="9"/>' +
      '<path class="bh-call-l" d="M' + f1(cx + (below ? -4 : -4)) + " " + f1(cy + (below ? 8 : -8)) + " L" + f1(px - 20) + " " + f1(py + (below ? -12 : 12)) + '"/>' +
      pill("bh-pill-run", px, py, txt, "end") + '</g>';
  });
  /* open-source note for the visualizer, in the empty top-right of the plot (2026-12-17) */
  (function () {
    var zw = 392, zh = 48, zx = A1 - zw, zy = T + 14;
    s += '<a class="bh-zoo" href="https://github.com/ultrafast-bench/ultrafast-zoo" target="_blank" rel="noopener">' +
      '<rect x="' + zx + '" y="' + zy + '" width="' + zw + '" height="' + zh + '" rx="12"/>' +
      '<g class="bh-zoo-i" transform="translate(' + (zx + 14) + ' ' + (zy + 13) + ') scale(1.375)"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></g>' +
      '<text class="bh-zoo-t" x="' + (zx + 48) + '" y="' + (zy + 21) + '">' + esc(L10N("Interactive trajectory visualizer")) + '</text>' +
      '<text class="bh-zoo-s" x="' + (zx + 48) + '" y="' + (zy + 38) + '">' + esc(L10N("open-sourced at ultrafast-bench/ultrafast-zoo")) + ' ↗</text></a>';
  })();
  s += "</svg>";

  var legend = '<div class="bh-leg">' + RUNS.map(function (r) {
    return '<span class="bh-li" style="--bh-c:' + r.color + ';--bh-cd:' + r.dark + '"><i class="bh-sw"></i>' + esc(r.s.model) + "</span>";
  }).join("") + '<span class="bh-li bh-li-h"><i class="bh-sw"></i>' + L10N("Human experts (sgl-nvidia-mega)") + '</span>' +
    '<span class="bh-li bh-li-t"><i class="bh-sw"></i>' + L10N("official commit") + '</span></div>';


  var TLAB = { kernel: "Custom kernel", fusion: "Fusion", overlap: "Overlap", comm: "Communication", pdl: "PDL", tuning: "Kernel-config tuning" };
  var TICO = {
    overlap: '<path d="M2 5.5h9M8.5 3l2.5 2.5L8.5 8M5 10.5h9M11.5 8l2.5 2.5-2.5 2.5"/>',
    fusion: '<path d="M2.5 3.5 8 8l5.5-4.5M8 8v5.5M2.5 8H5.5M10.5 8h3"/>',
    kernel: '<rect x="4.5" y="4.5" width="7" height="7" rx="1.2"/><path d="M6.5 2v2.5M9.5 2v2.5M6.5 11.5V14M9.5 11.5V14M2 6.5h2.5M2 9.5h2.5M11.5 6.5H14M11.5 9.5H14"/>',
    comm: '<circle cx="3.5" cy="8" r="1.7"/><circle cx="12.5" cy="3.8" r="1.7"/><circle cx="12.5" cy="12.2" r="1.7"/><path d="M5 7.2 11 4.6M5 8.8l6 2.6"/>',
    tuning: '<path d="M2.5 4h11M2.5 8h11M2.5 12h11"/><circle cx="6" cy="4" r="1.5" fill="var(--paper)"/><circle cx="10.5" cy="8" r="1.5" fill="var(--paper)"/><circle cx="5" cy="12" r="1.5" fill="var(--paper)"/>',
    pdl: '<path d="M2.5 4v8l5-4zM8 4v8l5-4z" fill="currentColor" stroke-linejoin="round"/>'
  };
  var late = '<span class="bh-late" title="' + esc(L10N("added after the 8-hour budget")) + '">8 h+</span>';
  /* key optimizations as a git diff: the human solution is the base, each 24 h run is a commit on top (presentation only, see the note) */
  var DIFF = {"astra": {"kernel": [["-", "Indexer logits + top-512 in one 16-CTA cluster"], ["-", "MXFP8 weight-streaming LM head"], ["-", "Routed experts on a block-scaled tcgen05 GEMM pair"], ["~", "Own two-stage routed-expert GEMMs", 0, "Routed experts on a block-scaled tcgen05 GEMM pair"], ["+", "Own mHC kernel, 11.8 → 6.9 µs"], ["+", "Register-resident Sinkhorn", 1], ["+", "Round-tail kernel, 13.3 → 3.2 µs", 1]], "fusion": [["-", "Shared-expert SwiGLU + MXFP8 quant in the gate_up epilogue"], ["-", "mHC prenorm + Sinkhorn in one launch"], ["-", "Router top-k + MXFP8 quant in one launch"], ["~", "Round tail, mHC, projections and routing fused", 0, "mHC prenorm + Sinkhorn in one launch"], ["+", "Shared and routed experts in the same two kernels", 1], ["+", "Fused Engram lookup, 10.9 → 2.0 µs", 1]], "overlap": [["-", "Engram prefetch on a side stream at step start"], ["-", "Shared expert and index query on side streams"], ["-", "Routed GEMM2 sized to share SMs with the next kernel"], ["~", "FFN mix, shared and routed experts on three graph branches", 0, "Shared expert and index query on side streams"], ["+", "Next layer's weights load during the FFN reduction"], ["+", "Expert tiles issue activation and weight loads together", 1], ["+", "Historical KV prefetched", 1]], "comm": [["-", "All-reduce as Lamport mailboxes from the wo_b epilogue"], ["-", "In-cluster partial sums via st.async + mbarrier"], ["-", "NVLS multicast of the draft logits"], ["+", "Attention collective overlaps the rank exchange with mHC norm, −86.5 µs"], ["+", "Draft-head peer exchanges fused with the MMA, 53 → 37 µs", 1]], "pdl": [[" ", "Every kernel boundary is a PDL handoff"], ["-", "Early triggers once weight loads are issued"], ["+", "PDL before Sinkhorn"], ["~", "Earlier Sinkhorn trigger, −10 µs per round", 1, "Early triggers once weight loads are issued"]], "tuning": [["-", "Fixed LM-head tactic per row count"], ["-", "GEMM2 with K-tile 128, three CTAs per SM"], ["-", "Sliding-window attention in 16-key CTAs"], ["~", "Eight-way Q/KV split, two-way WO-B split, 32-key attention tiles", 0, "Sliding-window attention in 16-key CTAs"], ["+", "Eight-column WO-A accumulator, reordered Q-B", 1], ["+", "Paired W13 warps", 1]]}, "neon": {"kernel": [["-", "Indexer logits + top-512 in one 16-CTA cluster"], ["-", "MXFP8 weight-streaming LM head"], ["-", "Routed experts on a block-scaled tcgen05 GEMM pair"], ["+", "Cluster tcgen05 attention with a DSMEM ring combine"], ["~", "Own adaptive tcgen05 MoE kernel", 0, "Routed experts on a block-scaled tcgen05 GEMM pair"], ["+", "One-wave MoE: routed + shared experts + SwiGLU", 1], ["~", "tcgen05 LM head instead of cuBLAS", 1, "MXFP8 weight-streaming LM head"]], "fusion": [["-", "Shared-expert SwiGLU + MXFP8 quant in the gate_up epilogue"], ["-", "mHC prenorm + Sinkhorn in one launch"], ["-", "Router top-k + MXFP8 quant in one launch"], ["+", "Draft layer, round tail and embed + all-reduce + norm + quant fused"], ["+", "MoE down-projection, cluster reduce and NVLink push in one kernel", 1], ["+", "Lossless FP8 re-encode of wo_a, −361 MB read per round", 1]], "overlap": [["-", "Engram prefetch on a side stream at step start"], ["-", "Shared expert and index query on side streams"], ["-", "Routed GEMM2 sized to share SMs with the next kernel"], ["~", "Capture-only side streams, 6.41 → 4.48 ms", 0, "Shared expert and index query on side streams"], ["+", "mHC statistics and Sinkhorn on a side stream", 1]], "comm": [["-", "All-reduce as Lamport mailboxes from the wo_b epilogue"], ["-", "In-cluster partial sums via st.async + mbarrier"], ["-", "NVLS multicast of the draft logits"], ["~", "Cluster all-reduce that hides residual mixing", 0, "In-cluster partial sums via st.async + mbarrier"], ["~", "Persistent kernel fusing two Lamport all-reduces", 0, "All-reduce as Lamport mailboxes from the wo_b epilogue"], ["~", "wo_b pushes straight into the MoE all-reduce, −45.6 µs", 1, "All-reduce as Lamport mailboxes from the wo_b epilogue"]], "pdl": [[" ", "Every kernel boundary is a PDL handoff"], ["-", "Early triggers once weight loads are issued"], ["~", "Early triggers overlap wq_b / wo_a weight loads", 0, "Early triggers once weight loads are issued"], ["~", "Router early trigger, −43 µs per round", 1, "Early triggers once weight loads are issued"], ["~", "wo_b weights preloaded before the PDL wait", 1, "Early triggers once weight loads are issued"]], "tuning": [["-", "Fixed LM-head tactic per row count"], ["-", "GEMM2 with K-tile 128, three CTAs per SM"], ["-", "Sliding-window attention in 16-key CTAs"], ["+", "MoE down-projection SMEM ring depth 4, −19 µs per round", 1], ["+", "L2 evict-first on weight streams", 1], ["+", "Cluster sizes chosen by sweep", 1]]}};
  DIFF.dpsk = {
    kernel: [["~", "CUDA router gate with bitwise matching top-k reductions", true]],
    fusion: [["~", "Combine the mHC reduction and Sinkhorn normalization", true]],
    overlap: [["~", "Run shared experts and FFN statistics alongside routed MoE"], ["~", "Prepare embeddings and engram data on side streams", true]],
    comm: [["~", "Fuse slab all-reduce with mHC and normalization", true]],
    pdl: [["~", "Trigger attention, RoPE and RMSNorm consumers early so they can prefetch", true]],
    tuning: [["+", "Raise the MXFP8 RMSNorm warp count from 8 to 16", true]]
  };
  var CATS = ["kernel", "fusion", "overlap", "comm", "pdl", "tuning"];
  /* human column = the base, listed as is; each run column = a commit, showing only what it adds */
  var HUM = {}; CATS.forEach(function (c) { HUM[c] = DIFF.astra[c].filter(function (l) { return l[0] === "-" || l[0] === " "; }).map(function (l) { return l[1]; }); });
  var adds = function (k, c) { return DIFF[k][c].filter(function (l) { return l[0] !== "-"; }); };
  var cxi = function (op, txt, lt, ref) {
    var sg = { "+": '<span class="cx-sg cx-p">+</span>', "~": '<span class="cx-sg cx-s">≈</span>', "=": '<span class="cx-sg cx-e">=</span>' }[op] || '<span class="cx-sg cx-b"></span>';
    return '<li class="cx-o' + ({ "+": "p", "~": "s", "=": "e" }[op] || "b") + '">' + sg + "<span>" + esc(L10N(txt)) + (lt ? " " + late : "") +
      (ref ? '<small class="cx-ref">' + L10N("like the base:") + " " + esc(L10N(ref)) + "</small>" : "") + "</span></li>";
  };
  var tech = '<div class="bh-tech"><p class="bh-tech-h">' + L10N("Key optimizations: human base vs. agent changes") + ' <span class="bh-tech-k">' + late + " " + L10N("added after the 8-hour budget") + "</span></p>" +
    '<p class="cx-note">' + L10N("The diff form only highlights how each run differs from the human solution. Each run began with the benchmark starter.") + "</p>" +
    '<div class="cx"><div class="cx-c0"></div><div class="cx-sup cx-sup-b">' + L10N("Base · what human experts built") + '</div><div class="cx-sup cx-sup-d">' + L10N("Changes · what each agent did differently, compared with the base") + "</div>" +
    '<div class="cx-c0"></div><div class="cx-h cx-hb"><span class="cx-hn"><img src="' + 'assets/img/' + "sglang" + '.png' + '" alt="" width="18" height="18">' + L10N("Human experts (sgl-nvidia-mega)") + '</span><span class="cx-ms">54 ' + L10N("days") + " · " + huMs.toFixed(2) + ' ms</span><span class="cx-ar">' + L10N("~44 custom kernels swapped into SGLang, chained by PDL") + "</span></div>";
  RUNS.forEach(function (r) {
    var A = 0, S = 0; CATS.forEach(function (c) { adds(r.key, c).forEach(function (l) { if (l[0] === "+") A++; else if (l[0] === "~") S++; }); });
    tech += '<div class="cx-h cx-hr" style="--bh-c:' + r.color + ";--bh-cd:" + r.dark + '"><span class="cx-hn"><img src="' + 'assets/img/' + r.s.icon + '.svg' + '" alt="" width="18" height="18">' + esc(r.s.shortName || r.s.model) + '<span class="cx-cnt"><b class="cx-p">+' + A + '</b><b class="cx-s">≈' + S + "</b></span></span>" +
      '<span class="cx-ms">24 ' + L10N("hours") + " · " + r.last.ms.toFixed(2) + ' ms <em>' + (r.last.ms > huMs ? "+" : "") + ((r.last.ms / huMs - 1) * 100).toFixed(0).replace("-", "−") + "% " + L10N("vs. base") + "</em></span>" +
      '<span class="cx-ar">' + L10N(r.key === "dpsk" ? "An 8 h run followed by a 16 h continuation, both at Max" : r.key === "astra" ? "~794 kernels per round in CUDA graphs, chained by PDL" : "~776 graph nodes per round, chained by PDL") + "</span></div>";
  });
  CATS.forEach(function (c) {
    tech += '<div class="cx-k t-' + c + '"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">' + TICO[c] + "</svg>" + L10N(TLAB[c]) + "</div>";
    tech += '<ul class="cx-d cx-db" data-run="' + esc(L10N("Human experts")) + '">' + HUM[c].map(function (t) { return cxi("", t); }).join("") + "</ul>";
    RUNS.forEach(function (r) {
      tech += '<ul class="cx-d" data-run="' + esc(r.s.model) + '">' + adds(r.key, c).map(function (l) { return cxi(l[0] === " " ? "=" : l[0], l[1], l[2], l[3]); }).join("") + "</ul>";
    });
  });
  tech += '</div><p class="cx-key"><span><span class="cx-sg cx-p">+</span>' + L10N("new idea, not in the human solution") + '</span><span><span class="cx-sg cx-s">≈</span>' + L10N("same idea as the human solution, own implementation") + '</span><span><span class="cx-sg cx-e">=</span>' + L10N("same as the human solution") + "</span></p>";
  tech += '<div class="bh-info" role="note"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M8 7.2v4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="8" cy="4.9" r=".95" fill="currentColor"/></svg><p><b>' + L10N("Same compute precision.") + '</b> ' + L10N("A source check of the starter (6b80b1e8), Neon\'s 24 h version (410710a4) and SGLang + sgl-nvidia-mega found identical activation quantization, MMA instruction precision and accumulation precision: routed experts stay MXFP4 as shipped, activations MXFP8. None lowers precision, e.g. to W4A4 or FP16 accumulation.") + "</p></div></div>";

  legend += '<p class="fine">' + L10N("Dots after 8 h show self-checks. Larger circles at 8, 16 and 24 h show independent tests. Times use 1,242 tokens. TPS averages the four contexts at 3.5 accepted tokens per round.") + ' ' + L10N("Dpsk 1214 Max continued from its 8 h submission. At 16 h, the verifier retested gpdl, the last snapshot to pass the full self-check before the cutoff. The final submission was rw16.") + '</p>';
  host.innerHTML = strip + '<div class="bh-plot">' + s + "</div>" + legend + tech;
  /* size free-width pills to their rendered text (CJK is wider than the estimate) */
  host.querySelectorAll(".bh-pill").forEach(function (g) {
    if (g.getAttribute("data-w") === "1") return;
    var t = g.querySelector("text"), r = g.querySelector("rect"), w = t.getComputedTextLength() + 18;
    if (!(w > 18)) return;
    var x = +g.getAttribute("data-x"), a = g.getAttribute("data-a");
    var x0 = a === "end" ? x - w : a === "middle" ? x - w / 2 : x;
    r.setAttribute("x", x0.toFixed(1)); r.setAttribute("width", w.toFixed(1)); t.setAttribute("x", (x0 + w / 2).toFixed(1));
  });
})();
