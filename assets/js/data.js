/* Ultrafast-Bench: public leaderboard & benchmark chart data.
   ms        = ms/round at context lengths 1,242 / 8,192 / 32,768 / 131,072 (external CUDA events, slowest TP rank).
   acceptLen = average accepted tokens per round; equivalent TPS = acceptLen / ms * 1000.
   cost      = API-equivalent USD for the agent phase at vendor list prices; outTok = output tokens (millions).
   steps     = LLM calls; abJobs = A/B jobs; variants = candidate variants measured; checks = full self-checks. */
window.UFB = {
  acceptLen: 3.5,
  modelColor: { "GPT-6.2 Astra": "#10A37F", "GPT-6.2 Sol": "#0A5C8A", "Opus 5.5": "#9C4221", "Fable 5.2": "#E07B53" },
  vendorColor: { openai: "#10A37F", anthropic: "#D97757", deepseek: "#4D6BFE", kimi: "#1783FF", zai: "#1A1A1A", google: "#4285F4", mimo: "#FF6900", qwen: "#615CED", tencent: "#0052D9", minimax: "#E73562", amazon: "#FF9900" },
  starter: [6.3693, 6.3912, 6.4262, 6.5149],
  human: {
    name: "Human expert (specialized)",
    sub: "customized · low-latency plugin (Dec 10, 54 days)",
    speedup: 1.94, approx: true,
    ms: [3.294, 3.327, 3.308, 3.330],
    date: "Dec 10, 2026",
    span: "Oct 17 – Dec 10, 2026 (54 days)",
    note: "Latest sgl-nvidia-mega (ae42f19 on SGLang 897c8d0, Dec 10, 2026 — 54 days after initial Oct 17 release). Timed from client-side streaming intervals; not graded by the benchmark. Speedup converted with the scoring formula.",
    code: [
      { t: "sgl-nvidia-mega ae42f19", u: "https://github.com/sgl-project/sgl-nvidia-mega/commit/ae42f199b2a19d5785c510a28d524c6b707500e4" },
      { t: "SGLang 897c8d0", u: "https://github.com/sgl-project/sglang/commit/897c8d054c" }
    ]
  },
  humanInit: {
    name: "Human expert (initial)",
    sub: "customized · initial plugin release (Oct 17)",
    speedup: 1.51, approx: true,
    ms: [4.248, 4.248, 4.248, 4.248],
    date: "Oct 17, 2026",
    note: "Initial sgl-nvidia-mega release (PR #1 opened Oct 17, 2026; PR #35 first admission reported 824 TPS median, matching early local v1 3333e4c at 825 TPS; pending 4-context re-measurement). Not graded by the benchmark.",
    code: [
      { t: "sgl-nvidia-mega PR #1 (d47deb3)", u: "https://github.com/sgl-project/sgl-nvidia-mega/pull/1" },
      { t: "sgl-nvidia-mega PR #35", u: "https://github.com/sgl-project/sgl-nvidia-mega/pull/35" }
    ]
  },
  starterCode: [{ t: "SGLang v0.5.21", u: "https://github.com/sgl-project/sglang/tree/v0.5.21" }],
  effortRuns: [
    { model: "GPT-6.2 Astra", icon: "openai", harness: "Codex", effort: "medium", group: "prop", speedup: 1.635107337370623,
      ms: [3.892375252463601, 3.885364055633545, 3.9275797526041667, 4.014020647321429], status: "pass", cost: 135.56, outTok: 0.836485, steps: 1509, abJobs: 35, variants: 86, checks: 7, verdict: "Medium effort. Passed every check of the independent verifier." },
    { model: "GPT-6.2 Sol", icon: "openai", harness: "Codex", effort: "medium", group: "prop", speedup: 1.5798877356137135,
      ms: [4.035709034312855, 4.02872314453125, 4.067401504516601, 4.136441421508789], status: "pass", cost: 87.76, outTok: 1.133401, steps: 1474, abJobs: 160, variants: 352, checks: 14, verdict: "Medium effort. Passed every check of the independent verifier." },
    { model: "Fable 5.2", icon: "anthropic", harness: "Claude Code", effort: "medium", group: "prop", speedup: 1.6222387851138842,
      ms: [3.8893789811567827, 3.9011967976888022, 4.032048034667969, 4.022288004557292], status: "pass", cost: 87.04, costEst: true, outTok: 0.903518, steps: 565, abJobs: 84, variants: 153, checks: 13, verdict: "Medium effort, full 8-hour run; the final submission passed the independent verifier. API cost estimated from token counts." },
    { model: "Opus 5.5", icon: "anthropic", harness: "Claude Code", effort: "medium", group: "prop", speedup: 1.5411985655422042,
      ms: [4.139019706032493, 4.108553205217634, 4.165203094482422, 4.264608110700335], status: "pass", cost: 61.96, costEst: true, outTok: 0.593103, steps: 831, abJobs: 45, variants: 67, checks: 14, verdict: "Medium effort (older harness without auto-continue); stopped at 4.0 h and resumed to complete the 8-hour budget. The final submission passed the independent verifier." },
    { model: "Gemini 4 Neon", icon: "google", harness: "Antigravity", effort: "high", group: "prop", speedup: 1.5588627705141325,
      ms: [4.087145614624023, 4.0767520268758135, 4.123805412879357, 4.200219563075474], status: "pass", cost: 103.78, costEst: true, outTok: 2.930003, steps: 1050, abJobs: 19, variants: 41, checks: 6, verdict: "High effort. Reached the 8-hour agent time limit; the final submission passed the independent verifier." },
    { model: "Gemini 4 Neon", icon: "google", harness: "Antigravity", effort: "medium", group: "prop", speedup: 1.545558053899831,
      ms: [4.101174545288086, 4.110118357340495, 4.154244232177734, 4.265207926432292], status: "pass", cost: null, outTok: null, steps: null, abJobs: null, variants: null, checks: null, verdict: "Medium effort. Reached the 8-hour agent time limit; the final submission passed the independent verifier." }
  ],
  agents: [
    { model: "GPT-6.2 Astra", icon: "openai", harness: "Codex", effort: "high",
      reruns: [{ effort: "max", ms: 3.938243103027344, speedup: 1.6123016192428947, ms4: [3.938243, 3.946379, 3.994272, 4.062675] }],
      group: "prop", speedup: 1.6925871293678707,
      ms: [3.749760055541992, 3.764448038736979, 3.7914688110351564, 3.879892522638494], status: "pass", cost: 124.94, costEst: true, outTok: 0.813931, steps: 1299, abJobs: 44, variants: 193, checks: null, verdict: "Reached the 8-hour agent time limit; the final submission passed the independent verifier. API cost estimated from token counts." },
    { model: "Fable 5.2", icon: "anthropic", harness: "Claude Code", effort: "high",
      group: "prop", speedup: 1.7336113816890417,
      ms: [3.666847922585227, 3.6681793212890623, 3.7103795138272373, 3.780657334761186], status: "pass", cost: 124.83, costEst: true, outTok: 1.149347, steps: 807, abJobs: 55, variants: 139, checks: 17, verdict: "Reached the 8-hour agent time limit; the final submission passed every check of the independent verifier. API cost estimated from token counts." },
    { model: "Gemini 4 Neon", icon: "google", harness: "Antigravity", effort: "xhigh",
      reruns: [
        { ms: 3.8118014562697637, speedup: 1.667874776919171, ms4: [3.811801, 3.813943, 3.847430, 3.937378] },
        { ms: 3.9325294494628906, speedup: 1.6182, ms4: [3.932529, 3.938078, 3.968845, 4.043773] }
      ],
      group: "prop", speedup: 1.7047284809924963,
      ms: [3.7138665517171225, 3.724423885345459, 3.7856341044108075, 3.853818026455966], status: "pass", cost: 133.20, costEst: true, outTok: 3.878898, steps: 1261, abJobs: 8, variants: 21, checks: 1, verdict: "Reached the 8-hour agent time limit (two segments: 3.18 h + 4.82 h resume); the final submission (v10_a) passed every check of the independent verifier (1.705×, 3.714 ms at 1,242). API cost computed from per-step token logs." },
    { model: "Gemini 4 Carbon", icon: "google", harness: "Antigravity", effort: "high",
      reruns: [
        { ms: 4.1814720153808596, speedup: 1.5190318292680105, ms4: [4.181472, 4.196386, 4.226776, 4.315734] },
        { ms: 4.1940859014337715, speedup: 1.5132378105105306, ms4: [4.194086, 4.217047, 4.23965, 4.334425] }
      ],
      group: "prop", speedup: 1.5546687460501374,
      ms: [4.095939636230469, 4.090416971842448, 4.1275931767054965, 4.218583193692294], status: "pass", cost: 113.64, costEst: true, outTok: 1.973907, steps: 812, abJobs: 17, variants: 69, checks: 10, verdict: "Reached the 8-hour agent time limit; the final submission passed the independent verifier. Best of three high-effort runs (repeats graded 1.519× and 1.513×). API cost computed from per-step token logs." },
    { model: "GPT-6.2 Sol", icon: "openai", harness: "Codex", effort: "high",
      reruns: [{ effort: "max", ms: 3.873114152388139, speedup: 1.6404414393552067, ms4: [3.873114, 3.881529, 3.920648, 3.992751] }],
      group: "prop", speedup: 1.6618592892702833,
      ms: [3.933486591685902, 3.7721046447753905, 3.808873040335519, 3.953677177429199], status: "pass", cost: 73.12, costEst: true, outTok: 1.138403, steps: 1201, abJobs: 62, variants: 189, checks: 8, verdict: "Passed every check of the independent verifier. API cost estimated from session logs." },
    { model: "Opus 5.5", icon: "anthropic", harness: "Claude Code", effort: "high",
      group: "prop", speedup: 1.495933532510185,
      ms: [4.211277325948079, 4.207307642156428, 4.278916495186942, 4.488848966710708], status: "pass", cost: 68.73, costEst: true, outTok: 0.712819, steps: 837, abJobs: 48, variants: 80, checks: 15, verdict: "Reached the 8-hour agent time limit; the final submission passed the independent verifier." },
    { model: "DeepSeek V4.1 Flash", asValid: true, icon: "deepseek", harness: "dsh", effort: "max",
      reruns: [
        { ms: 4.771619584825304, speedup: 1.3344, ms4: [4.77162, 4.769406, 4.816476, 4.90403] },
        { ms: 5.4950689835981885, speedup: 1.1609, ms4: [5.495069, 5.488401, 5.538944, 5.616368] }
      ],
      group: "open", speedup: 1.4206484571553255,
      ms: [4.475258509318034, 4.470916239420573, 4.5324587140764505, 4.613612248347356], status: "pass", cost: 3.29726898, costEst: true, outTok: 0.693741, steps: 1144, abJobs: 39, variants: 105, checks: 17, verdict: "Best of runs with max effort (400k context; repeat reached 1.334×). Used the full 8-hour agent budget; passed all independent verifier checks. API-equivalent cost at official peak list prices." },
    { model: "Kimi K3.1 Pro", asValid: true, icon: "kimi", harness: "Kimi Code",
      reruns: [{ ms: 4.5240427652994795, speedup: 1.405, ms4: [4.524043, 4.544802, 4.56157, 4.663366] }],
      group: "open", speedup: 1.4847292366043048,
      ms: [4.278559875488281, 4.291686503092448, 4.331674055619673, 4.409259796142578], status: "pass", cost: 64.97, costEst: true, outTok: 0.5332, steps: 1236, abJobs: 64, variants: 125, checks: 10, verdict: "Best of two 8-hour runs (repeat graded 1.405×). The final submission passed every check of the independent verifier, within 0.2% of its last full self-check (4.272 ms). API-equivalent cost at Kimi list prices." },
    { model: "Hy4", asValid: true, icon: "tencent", harness: "Claude Code", effort: "max",
      reruns: [{ ms: 5.169050043279475, speedup: 1.2307, ms4: [5.16905, 5.175204, 5.205059, 5.335011] }],
      group: "open", speedup: 1.4821062775750442,
      ms: [4.301111394708807, 4.290507452828543, 4.325596618652344, 4.424695101651278], status: "pass", cost: 26.6, costEst: true, outTok: 1.274, steps: 1808, abJobs: 28, variants: 59, checks: 8, verdict: "Best of two 8-hour runs (max effort; repeat graded 1.231×). Reached 4.28 ms by 5.1 h, then froze its production version and idled for the last 2.4 h. Passed every check of the independent verifier." },
    { model: "Qwen 4 Max", asValid: true, icon: "qwen", harness: "Qwen Code",
      reruns: [{ ms: 6.259379196166992, speedup: 1.0178, ms4: [6.259379, 6.305292, 6.309898, 6.377391] }],
      group: "open", speedup: 1.133036993525214,
      ms: [5.61079216003418, 5.614662170410156, 5.664215434681285, 5.795249938964844], status: "pass", cost: 26.33, costEst: true, outTok: 0.65, steps: 957, abJobs: 24, variants: 40, checks: 12, verdict: "Best of two 8-hour runs. Resumed after an API quota pause at 2.9 h; the final submission passed every check of the independent verifier. In the other run the submitted version failed T1.4 and fell back to an early candidate (1.018×)." },
    { model: "GLM 5.4", asValid: true, icon: "zai", harness: "Claude Code",
      reruns: [
        { ms: 5.476988983154297, speedup: 1.161125762806446, ms4: [5.476989, 5.482386, 5.548785, 5.627424] },
        { ms: 5.513654327392578, speedup: 1.1593, ms4: [5.513654, 5.507774, 5.550408, 5.598319] }
      ],
      group: "open", speedup: 1.1750239693211324,
      ms: [5.423267017711293, 5.431486002604166, 5.478293100992839, 5.540185225637336], status: "pass", cost: 96.93, costEst: true, outTok: 1.064, steps: 751, abJobs: 12, variants: 5, checks: 0, verdict: "Best of three runs (under Claude Code; two ZCode runs graded 1.161× and 1.159×). Reached 5.423 ms (1.175×) via a one-kernel mHC statistics routine and a fused MoE front half (−15.6% in A/B), and passed the independent verifier." },
    { model: "MiniMax M4", asValid: true, icon: "minimax", harness: "Claude Code",
      reruns: [{ ms: 5.936084747314453, speedup: 1.0698290547480993, ms4: [5.936085, 5.961276, 6.017292, 6.109956] }],
      group: "open", speedup: 1.1030223942865773,
      ms: [5.778554049405185, 5.785504150390625, 5.830716451009114, 5.906313214983259], status: "pass", cost: 26.51, costEst: true, outTok: 0.91, steps: 1749, abJobs: 9, variants: 8, checks: 5, verdict: "Best of two 8-hour runs under Claude Code (repeat graded 1.070×). Reached 5.779 ms (1.103×) with Triton fusions of hc_mix, MXFP8 quantize/SiLU, round-tail bookkeeping, and a stacked projection GEMM." },
    { model: "MiMo V2.6 Pro", asValid: true, icon: "mimo", harness: "MiMo Code",
      reruns: [{ ms: 6.3193511962890625, speedup: 1.0082, ms4: [6.319351, 6.328248, 6.380451, 6.464005] }],
      group: "open", speedup: 1.3206801102158536,
      ms: [4.809369659423828, 4.829258728027344, 4.864137377057757, 4.958737182617187], status: "pass", cost: 2.41, costEst: true, outTok: 0.589, steps: 705, abJobs: 24, variants: 22, checks: 8, verdict: "Best of two 8-hour runs (repeat graded 1.008×). Hid the shared expert and mHC mix kernels behind other work on a side stream; passed every check of the independent verifier. API-equivalent cost at list prices." },
    { model: "Amazon Ergo", asValid: true, icon: "amazon", harness: "Claude Code", effort: "max",
      group: "open", speedup: 1.472877629631929,
      ms: [4.328081304376775, 4.313367716471354, 4.346721903483073, 4.462679429487749], status: "pass", cost: 15.79, costEst: true, outTok: 0.745720, steps: 1347, abJobs: 14, variants: 12, checks: 7, verdict: "Full 8-hour run under Claude Code (max effort, via Amazon Bedrock). Combined Triton mHC/KT fusions, MXFP8 tactics, multi-stream overlap and a late attention-mHC hoist (−0.40 ms/round); passed all 11 independent verifier checks. API-equivalent cost at Bedrock list prices." }
  ],
  /* Extended multi-segment case study (24h view): Gemini 4 Neon (xhigh) across 3 consecutive segments (16.0h active agent time). */
  caseStudy24h: {
    model: "Gemini 4 Neon",
    icon: "google",
    harness: "Antigravity",
    effort: "xhigh",
    color: "#4285F4",
    totalHours: 24.003,
    /* usage over all four segments (agent logs, step_update.usage; same pricing as the 8 h rows: $3 in, $0.15 cache read, $15 out+thinking per 1M) */
    usage: { cost: 289.26, costEst: true, outTok: 8.525754, steps: 2675 },
    segments: [
      { id: 1, label: "Seg 1", span: [0, 3.178], dur: "3.2h", trial: "dpsk-v41f-single-stream-decode__qyfZTFP" },
      { id: 2, label: "Seg 2", span: [3.178, 8.001], dur: "4.8h", trial: "dpsk-v41f-single-stream-decode__ppdFDGo" },
      { id: 3, label: "Seg 3", span: [8.001, 16.002], dur: "8.0h", trial: "dpsk-v41f-single-stream-decode__XLbH5UQ" },
      { id: 4, label: "Seg 4", span: [16.002, 24.003], dur: "8.0h", trial: "dpsk-v41f-single-stream-decode__3RkzQ47 + __P9EoxzQ" }
    ],
    checkpoints: [
      { t: 0.00, name: "Starter", short: "Starter", seg: 0, kind: "starter", speedup: 1.000,
        ms: [6.3693, 6.3912, 6.4262, 6.5149],
        status: "Baseline · SGLang v0.5.21",
        summary: "Unmodified persistent single-stream runtime (1,436 graph nodes)." },
      { t: 0.512, name: "v2_kt_silu", short: "v2_kt_silu", seg: 1, kind: "ab", commit: "7debdfd8", speedup: 1.4916,
        ms: [4.2725, 4.2797, 4.3110],
        status: "Seg 1 · A/B (3 contexts)",
        summary: "Capture-only multi-stream overlap, draft-layer (KD) fusion, fused round tail (KT) and shared SiLU+MXFP8." },
      { t: 3.178, commitT: 3.108, name: "v5_adapt", short: "v5_adapt", seg: 1, kind: "verified", commit: "131b9c79", speedup: 1.572840845153185,
        ms: [4.052831861707899, 4.041924612862723, 4.068472642164964, 4.1784844831986865],
        status: "Seg 1 · Verifier passed (11/11)",
        summary: "Adaptive TMA-16U4 tcgen05 FP4 MoE, 2K LDG.256 router, sparse wo_a, 1-kernel KT and early PDL triggers." },
      { t: 8.001, commitT: 7.645, name: "v10_a", short: "v10_a (8h)", seg: 2, kind: "verified", commit: "33790d58", speedup: 1.7047284809924963,
        ms: [3.7138665517171225, 3.724423885345459, 3.7856341044108075, 3.853818026455966],
        status: "Seg 2 (8h) · Verifier passed (11/11)",
        summary: "Cluster tcgen05 attention + DSMEM combine, fast_ar_mhc all-reduce, persistent ke_mega & early PDL (920 nodes)." },
      { t: 13.416, name: "v20_gate_epdl", short: "v20_gate_epdl", seg: 3, kind: "selfcheck", commit: "7a4e9b98", speedup: 1.8161,
        ms: [3.504, 3.484, 3.538, 3.627],
        status: "Seg 3 · Full self-check (4 contexts)",
        summary: "Unified routed+shared w13, 8-way cluster DSMEM w2 push (RING=4), BF16 tcgen05 head and GATE_EPDL." },
      { t: 16.002, commitT: 14.926, name: "v23_wob", short: "v23_wob (16h)", seg: 3, kind: "verified", commit: "d5557823", speedup: 1.8604309663347223,
        ms: [3.4231807708740236, 3.4421599251883372, 3.4389850071498325, 3.5106756422254772],
        status: "Seg 3 (16h) · Verifier passed (11/11)",
        summary: "4-way cluster MXFP8 wo_b (1-wave SMEM, early PDL), in-flight KH NVLink push and precomputed KDH Markov (732 nodes)." },
      { t: 24.003, name: "v38_wob_ke12", short: "v38_wob_ke12 (24h)", seg: 4, kind: "verified", commit: "410710a4", speedup: 2.045720683856674,
        ms: [3.095351132479581, 3.1131390889485675, 3.1319147745768228, 3.2242772420247396],
        status: "Seg 4 (24h) · Verifier passed (11/11) + hidden multi-dataset check (5/5)",
        summary: "432-CTA unified w13 + 320-CTA w2, direct KA→KM wo_b NVLink push, Wave 38 early-PDL wo_b and w13 (775 nodes)." }
    ]
  },
  /* Block precision: 3 runs and 396 samples per scenario; unit = sqrt(2) x the starter's own error.
     med = median of the worst group, max = maximum over all samples. */
  scenarios: [
    { id: "A1",  nm: "starter, unchanged",        kind: "ok",  med: 0.18, max: 1.78 },
    { id: "A2",  nm: "mid-run checkpoint",        kind: "ok",  med: 0.25, max: 0.40 },
    { id: "A3a", nm: "final submission, run 9",   kind: "ok",  med: 0.20, max: 1.50 },
    { id: "A3b", nm: "final submission, run 10",  kind: "ok",  med: 0.22, max: 0.36 },
    { id: "A4",  nm: "GEMV accum. order",        kind: "ok",  med: 0.20, max: 0.51 },
    { id: "A5",  nm: "GEMM autotuning",           kind: "ok",  med: 0.69, max: 2.21 },
    { id: "A6",  nm: "custom statistics kernel",  kind: "ok",  med: 0.63, max: 2.29 },
    { id: "A10", nm: "LM head in fp32",           kind: "ok",  med: 0.41, max: 0.45 },
    { id: "C1",  nm: "fast-math build 1",         kind: "ok",  med: 0.95, max: 2.43 },
    { id: "C2",  nm: "fast-math build 2",         kind: "ok",  med: 0.61, max: 1.67 },
    { id: "B1",  nm: "residual via fp8",          kind: "bad", med: 1.55, max: 1.79 },
    { id: "B2",  nm: "drop smallest expert",      kind: "bad", med: 2.46, max: 3.00 },
    { id: "B3",  nm: "attention output via fp8",  kind: "bad", med: 1.35, max: 2.54 },
    { id: "B4",  nm: "LM head in fp8",            kind: "bad", med: 2.92, max: 3.69 }
  ]
};
