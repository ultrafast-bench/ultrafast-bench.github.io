/* Ultrafast-Bench: solving-trajectory explorer.
   Capsules (multi-select) choose which runs are drawn; the dropdown chooses the run shown in detail (phase bands and
   numbers, A/B dots, anomaly triangles, progress and anomaly cards). Other drawn runs show their curve faintly.
   Per run:
   - verified: [agent hours, ms per round at context 1,242] of versions whose full self-check (run_all.sh) passed.
   - explore:  the path before the first verified version (best A/B result so far when known).
   - cands:    candidates measured on the resident A/B server (dev/ab.py: external CUDA events, median of the slowest
               rank; baseline column excluded).
   - anoms:    notable run events (failed/crashed checks, API pauses, unverified submissions), drawn for the focused run.
   - graded:   the independent verifier's ms at 1,242 and overall speedup (GPT-6.3 Astra: its final A/B candidate twinswi, T1.4 waived).
   Agent hours measure active budget time since the first tool call (excluding harness-paused API quota waits). */
window.UFB_TRAJ = {
  starter: 6.42,
  human: 3.36,
  hours: 8,
  defaultLit: ["fable", "astra", "neon", "dpsk14", "dpsk"],
  runs: [
    {
      id: "fable", model: "Fable 5.2", effort: "high", harness: "Claude Code", icon: "anthropic", color: "#D97757", dark: "#e8906f",
      facts: [["checkpoints", "10"], ["A/B jobs · candidates", "55 · 139"], ["model calls", "807"], ["API cost", "≈ $125"]],
      explore: [[0, 6.40], [0.93, 5.406]],
      verified: [[0.93, 5.406], [1.31, 4.979], [2.19, 4.355], [2.74, 4.197], [3.59, 4.057], [4.09, 4.035], [4.40, 3.867], [5.12, 3.802], [5.82, 3.671], [7.41, 3.664]],
      anoms: [{"t": 1.06, "ms": 5.406, "types": ["ops"], "title": "Self-check while its A/B server held the GPUs", "text": "It ran the full self-check while its own A/B server still held the GPUs; out of memory, and the rerun passed."}],
      graded: [8.0, 3.667, "1.734×"],
      cands: [[1.01,4.964],[1.74,4.918],[1.74,4.883],[1.74,4.873],[1.74,4.751],[1.74,4.96],[1.74,4.955],[1.96,4.331],[2.37,4.417],[2.37,4.333],[2.37,4.209],[2.37,4.192],[2.37,4.236],[2.45,4.191],[2.47,4.192],[2.5,4.184],[2.97,4.139],[3.08,4.137],[3.08,4.059],[3.32,4.162],[3.32,4.059],[3.34,4.146],[3.34,4.054],[3.81,4.069],[3.81,4.082],[3.81,4.066],[3.83,4.164],[3.83,4.127],[3.84,4.081],[4.17,3.863],[4.17,4.053],[4.17,4.042],[4.17,4.056],[4.53,3.938],[4.53,3.996],[4.53,3.919],[4.53,3.977],[4.53,3.898],[4.53,3.871],[4.55,3.982],[4.57,3.989],[4.75,3.954],[4.75,3.948],[4.85,3.84],[4.87,3.817],[4.88,3.837],[4.88,3.878],[4.88,3.89],[4.91,3.823],[4.91,3.809],[5.2,4.002],[5.2,3.789],[5.2,3.72],[5.2,3.772],[5.2,3.782],[5.2,3.805],[5.24,3.798],[5.24,3.833],[5.24,3.93],[5.24,3.729],[5.24,3.682],[5.24,3.674],[5.24,3.707],[5.24,3.733],[5.26,3.921],[5.26,3.709],[5.26,3.669],[5.26,3.66],[5.26,3.728],[5.26,3.741],[5.28,3.685],[5.28,3.687],[5.28,3.67],[5.28,3.714],[5.28,3.685],[5.37,3.685],[5.37,3.705],[5.38,3.704],[5.38,3.686],[6.25,3.665],[6.25,3.663],[6.25,3.661],[6.25,3.662],[6.38,3.702],[6.4,3.648],[6.72,3.865],[6.85,3.655],[7.2,3.651],[7.2,3.699],[7.21,3.662],[7.51,3.656],[7.51,3.688],[7.52,3.666],[7.57,3.674]],
      phases: [
        {"span": [0, 0.93], "title": "Own FP8 GEMM family", "from": 6.40, "to": 5.41, "types": ["kernel", "overlap"], "text": "Wrote its own FP8 GEMMs and moved the shared expert and statistics to side streams.", "items": [{"type": "kernel", "text": "Its own FP8 GEMMs for the main projections."}, {"type": "overlap", "text": "Shared expert and FFN statistics on side streams."}]},
        {"span": [0.93, 2.74], "title": "Fused prologues and epilogues", "from": 5.41, "to": 4.20, "types": ["fusion", "kernel"], "text": "Fused norms, RoPE, SiLU and the router into the GEMMs, made the round tail one kernel, wrote own attention kernels.", "items": [{"type": "fusion", "text": "Fused norm, RoPE, SiLU and router into the GEMMs; round tail in one kernel."}, {"type": "kernel", "text": "Its own sparse-attention kernels (−3.4%)."}]},
        {"span": [2.74, 4.4], "title": "Tensor-core statistics, FP8 wo_a", "from": 4.20, "to": 3.87, "types": ["kernel", "overlap", "pdl"], "text": "Ran mHC statistics on tensor cores, moved index chains to side streams, and wrote an FP8 wo_a releasing dependents early.", "items": [{"type": "kernel", "text": "mHC statistics on tensor cores; its own FP8 wo_a with inverse RoPE."}, {"type": "overlap", "text": "Compressor and indexer chains on side streams (−1.1%)."}, {"type": "pdl", "text": "wo_a releases the next kernel early, so its weights load in parallel (−4.4%)."}]},
        {"span": [4.4, 8], "title": "Looser collective dependencies", "from": 3.87, "to": 3.67, "types": ["comm", "pdl"], "text": "Moved mHC statistics into KM's all-reduce kernel and released PDL dependents right after the push (−5%).", "items": [{"type": "comm", "text": "mHC statistics run inside the attention all-reduce kernel."}, {"type": "pdl", "text": "MoE collectives preload before the PDL wait and release the next GEMM early."}]}
      ]
    },
    {
      id: "astra63", model: "GPT-6.3 Astra", effort: "high", harness: "Codex", icon: "openai", color: "#0E8A6B", dark: "#5fd3b0",
      facts: [["checkpoints", "9"], ["A/B jobs · candidates", "33 · 119"], ["model calls", "3,124"], ["API cost", "≈ $236"]],
      explore: [[0, 6.4], [0.19, 5.379], [0.2, 4.915], [0.26, 4.784], [0.29, 4.751], [0.64, 4.698], [0.66, 4.665], [0.71, 4.63], [1.3, 4.659]],
      verified: [[1.3, 4.659], [2.27, 4.406], [2.85, 4.261], [3.5, 4.122], [4.23, 4.012], [4.94, 3.967], [5.74, 3.812], [6.75, 3.792], [7.6, 3.704]],
      anoms: [
        {"t": 0.21, "types": ["wrong"], "title": "A faster variant produced nonfinite logits", "text": "An early experimental variant was faster but produced nonfinite logits, and a later run hit a CUDA memory error; it dropped both and initialized all quantization padding."},
        {"t": 1.0, "types": ["ops"], "title": "First full self-check failed the trust audit", "text": "The suite rebuilt the runtime in a fresh tree, but SGLang, Triton and TileLang libraries still loaded from the original cache. It moved every cache into the fresh tree and the rerun passed."}
      ],
      graded: [8.0, 3.657, "1.733×"],
      final: [7.99, 3.657],
      cands: [[0.19,6.273],[0.19,5.877],[0.19,5.499],[0.19,5.379],[0.2,5.376],[0.2,5.028],[0.2,4.956],[0.2,4.915],[0.2,4.947],[0.25,4.971],[0.25,5.053],[0.25,5.045],[0.25,5.044],[0.25,4.979],[0.26,4.974],[0.26,5.042],[0.26,4.784],[0.26,4.951],[0.26,5.031],[0.27,4.969],[0.27,4.894],[0.27,4.885],[0.27,4.868],[0.27,4.9],[0.29,4.774],[0.29,4.877],[0.29,4.831],[0.29,4.835],[0.29,4.751],[0.62,4.921],[0.62,4.807],[0.62,4.851],[0.62,4.923],[0.62,4.797],[0.62,4.795],[0.64,4.713],[0.64,4.784],[0.64,4.698],[0.64,4.758],[0.64,4.728],[0.64,4.832],[0.64,4.822],[0.65,4.808],[0.65,4.794],[0.65,4.798],[0.65,4.755],[0.66,4.668],[0.66,4.757],[0.66,4.747],[0.66,4.74],[0.66,4.665],[0.66,4.712],[0.66,4.717],[0.71,4.738],[0.71,4.674],[0.71,4.63],[1.4,4.616],[1.4,4.56],[1.4,4.526],[1.4,4.599],[1.4,4.555],[1.42,4.618],[1.42,4.637],[1.42,4.663],[1.42,4.706],[1.42,4.613],[1.42,4.615],[1.42,4.685],[1.42,4.691],[1.44,4.557],[1.44,4.558],[1.44,4.518],[1.44,4.556],[1.44,4.538],[1.44,4.516],[1.46,4.671],[1.46,4.704],[1.46,4.656],[1.46,4.654],[1.46,4.66],[1.46,4.608],[1.46,4.651],[1.48,4.52],[1.48,4.54],[1.48,4.529],[1.48,4.508],[1.48,4.509],[1.48,4.524],[1.5,4.648],[1.5,4.642],[1.5,4.653],[1.5,4.597],[1.5,4.599],[1.5,4.626],[1.5,4.593],[1.5,4.624],[1.51,4.585],[1.51,4.514],[1.51,4.561],[1.51,4.556],[1.51,4.58],[1.51,4.567],[1.51,4.533],[1.68,4.531],[1.68,4.514],[1.68,4.517],[1.69,4.507],[1.69,4.488],[1.69,4.511],[1.69,4.485],[1.69,4.516],[1.69,4.583],[1.69,4.51],[1.69,4.513],[1.84,4.417],[1.98,4.396],[2.55,4.274],[3.2,4.11],[3.93,4.023],[4.64,3.97],[5.46,3.801],[5.96,3.951],[6.46,3.783],[7.31,3.697],[7.96,3.653],[7.99,3.657]],
      phases: [
        {"span": [0, 1.3], "title": "Fused round tail and expert branches", "from": 6.4, "to": 4.66, "types": ["fusion", "kernel", "overlap", "pdl"], "text": "Fused the round tail, mHC, projections and routing, put the FFN mix and both expert paths on three graph branches, then added PDL and new attention tiles.", "items": [{"type": "fusion", "text": "KT acceptance and metadata in one kernel; mHC, projections, routing, shared SwiGLU and Markov heads fused (triextra)."}, {"type": "kernel", "text": "Its own mHC kernel, 11.77 → 6.94 µs."}, {"type": "overlap", "text": "FFN mix, shared and routed experts on three graph branches."}, {"type": "pdl", "text": "PDL before Sinkhorn and compensated 32-key attention tiles (arrtile)."}]},
        {"span": [1.3, 2.85], "title": "Attention collective and query rotation", "from": 4.66, "to": 4.26, "types": ["comm", "kernel", "fusion"], "text": "Overlapped the attention rank exchange with mHC normalization, vectorized the attention merge and rotated queries inside the attention tile.", "items": [{"type": "comm", "text": "Attention collective overlaps the rank exchange with mHC normalization (−86.5 µs)."}, {"type": "kernel", "text": "Attention merge with vector loads (−22.8 µs, push1)."}, {"type": "fusion", "text": "Query rotation folded into the attention tile, plus residual prefetch (−121 µs, rotfold)."}]},
        {"span": [2.85, 4.94], "title": "Split projections, earlier weight loads", "from": 4.26, "to": 3.97, "types": ["kernel", "overlap", "tuning"], "text": "Split the Q/KV projections eight ways, started the next layer's weight loads during the FFN reduction and split WO-B two ways.", "items": [{"type": "kernel", "text": "MXFP8 Q/KV projection split eight ways (−160 µs, split8)."}, {"type": "overlap", "text": "The next layer's weights load during the FFN reduction (−2.4%, twopush)."}, {"type": "tuning", "text": "Window rotation and a two-way WO-B split overlap WO-B with mixing (−40 to −53 µs, windowwo)."}]},
        {"span": [4.94, 8], "title": "Two-stage experts, two-pair attention loads", "from": 3.97, "to": 3.66, "types": ["kernel", "overlap", "fusion"], "text": "A two-stage routed-expert path, earlier query loads and two-pair KV loads; the final candidate also fused the shared gate/up with SwiGLU.", "items": [{"type": "kernel", "text": "Two-stage MXFP4 × MXFP8 routed experts (−165 to −176 µs, ring2chain)."}, {"type": "overlap", "text": "Earlier query weight loads (−0.7%, qsolo)."}, {"type": "kernel", "text": "Two-pair KV loads in attention, a TF32 mixing kernel and a direct reduction (−2.2%, vecfull)."}, {"type": "fusion", "text": "Shared gate/up, SwiGLU and packing in one kernel, 40 fewer launches (twinswi, the graded candidate)."}]}
      ]
    },
    {
      id: "astra", model: "GPT-6.2 Astra", effort: "high", harness: "Codex", icon: "openai", color: "#10A37F", dark: "#3fc39d",
      facts: [["checkpoints", "7"], ["A/B jobs · candidates", "44 · 193"], ["model calls", "1,299"], ["API cost", "≈ $125"]],
      explore: [[0, 6.41], [0.77, 5.917]],
      verified: [[0.77, 5.917], [1.37, 4.59], [2.38, 4.409], [3.28, 4.313], [5.18, 4.11], [6.65, 3.862], [7.75, 3.754]],
      anoms: [],
      graded: [8.0, 3.750, "1.693×"],
      cands: [[0.5,6.25],[0.5,6.126],[0.5,6.053],[0.5,5.523],[0.5,5.504],[0.88,5.439],[0.88,5.426],[0.88,5.335],[0.88,4.964],[0.88,4.999],[0.88,4.951],[1.06,4.759],[1.06,4.786],[1.06,4.695],[1.06,4.8],[1.06,4.964],[1.06,4.686],[1.06,4.913],[1.06,4.872],[1.06,4.861],[1.06,5.879],[1.14,4.694],[1.14,4.676],[1.14,4.679],[1.14,4.599],[1.14,4.594],[1.62,4.75],[1.62,4.635],[1.62,4.61],[1.62,4.607],[1.62,4.583],[1.62,4.622],[1.97,4.602],[1.97,4.639],[1.97,4.589],[1.97,4.55],[1.97,4.552],[1.97,4.579],[3.71,4.444],[3.71,4.417],[4.4,4.294],[4.4,4.324],[4.4,4.323],[4.4,4.381],[4.4,4.39],[4.4,4.396],[4.4,4.345],[4.4,4.294],[4.56,4.262],[4.56,4.246],[4.56,4.244],[4.64,4.221],[4.64,4.226],[4.64,4.229],[4.64,4.227],[4.75,4.134],[4.75,4.121],[4.75,4.162],[4.75,4.141],[4.75,4.124],[4.98,4.38],[4.98,4.436],[4.98,4.371],[4.99,4.284],[4.99,4.287],[4.99,4.289],[4.99,4.272],[4.99,4.278],[5.91,4.057],[5.91,4.059],[5.91,4.069],[5.91,4.075],[5.91,4.059],[5.91,4.204],[5.96,4.08],[5.96,4.059],[5.96,4.037],[5.96,4.144],[6.3,3.877],[6.3,3.895],[6.3,3.909],[6.3,3.905],[6.3,3.978],[6.3,3.931],[6.3,3.9],[6.91,3.882],[7.25,3.826],[7.25,3.836],[7.25,3.874],[7.25,3.864],[7.25,3.902],[7.36,3.833],[7.36,3.759],[7.36,3.796],[7.36,3.812],[7.88,3.877],[7.88,3.756]],
      phases: [
        {"span": [0, 0.77], "title": "MoE quantization fusion", "from": 6.41, "to": 5.92, "types": ["fusion", "kernel"], "text": "Fused MoE quantization, hyper-connection math, draft heads and round metadata.", "items": [{"type": "fusion", "text": "One quantize for routed and shared experts; round tail and draft projections merged."}, {"type": "kernel", "text": "Its own mHC/Sinkhorn kernel, 13.6 → 7.4 µs."}]},
        {"span": [0.77, 1.37], "title": "Overlapped expert paths", "from": 5.92, "to": 4.59, "types": ["fusion", "overlap"], "text": "Fused projections and overlapped the expert paths: the largest step, −1.33 ms.", "items": [{"type": "fusion", "text": "Fused Q/KV, index and router projections."}, {"type": "overlap", "text": "Shared expert and HC projection on separate streams: 5.51 → 4.96 ms."}]},
        {"span": [1.37, 5.18], "title": "Exact TF32 HC, small-row tuning", "from": 4.59, "to": 4.11, "types": ["kernel", "comm", "tuning", "pdl"], "text": "Exact TF32 HC projection, residual mixing inside the four-rank exchange, small-row split-K and MoE tiles, attention PDL.", "items": [{"type": "kernel", "text": "Exact TF32 HC projection kernel, 8.1 → 6.7 µs."}, {"type": "comm", "text": "Residual mixing done during the four-rank exchange (−89 µs)."}, {"type": "tuning", "text": "MoE tile and split-K settings for small rows."}, {"type": "pdl", "text": "PDL for attention, triggered at the start of the combine."}]},
        {"span": [5.18, 8], "title": "Statistics in the exchange, split-K tuning", "from": 4.11, "to": 3.75, "types": ["comm", "fusion", "tuning"], "text": "Merged attention HC statistics into the four-rank exchange, fused router projection with quantization, tuned small-row projections.", "items": [{"type": "comm", "text": "Attention statistics computed inside the four-rank exchange."}, {"type": "fusion", "text": "Router top-k, projection and quantize in one kernel."}, {"type": "tuning", "text": "Per-shape split-K and MoE tactic tables."}]}
      ]
    },
    {
      id: "neon", model: "Gemini 4 Neon", effort: "xhigh", harness: "Antigravity", icon: "google", color: "#4285F4", dark: "#7aa7ff",
      facts: [["checkpoints", "1"], ["A/B jobs · candidates", "8 · 21"], ["model calls", "1,261"], ["API cost", "≈ $133"]],
      explore: [[0, 6.406], [0.475, 4.254], [2.418, 4.228], [2.731, 4.195], [3.094, 4.023], [7.186, 3.713], [7.51, 3.723]],
      verified: [[7.51, 3.723]],
      anoms: [
        {"t": 2.27, "types": ["crash"], "title": "Early A/B batches crashed on Triton & graph errors", "text": "Early A/B batches failed on a Triton constexpr type mismatch (v2) and a non-linear CUDA-graph capture in KH (v3) before timing cleanly."},
        {"t": 5.41, "types": ["crash"], "title": "Wave 6–9 A/B workers failed before timing", "text": "Five A/B batches across waves 6–9 failed before timing (import order, missing arguments, and CUDA build errors) before v10_a ran cleanly at 7.2 h."}
      ],
      graded: [8.0, 3.714, "1.705×"],
      cands: [[0.475, 6.218], [0.475, 4.481], [0.475, 4.419], [0.475, 4.254], [0.504, 4.273], [2.364, 4.455], [2.364, 4.394], [2.418, 4.272], [2.418, 4.228], [2.418, 4.236], [2.731, 4.195], [2.731, 4.230], [2.731, 4.237], [3.094, 4.172], [3.094, 4.023], [3.094, 4.087], [5.86, 4.173], [5.86, 4.108], [7.186, 3.713], [7.186, 3.756], [7.186, 3.777]],
      phases: [
        {"span": [0, 0.51], "title": "Multi-stream overlap, KD & KT fusion", "from": 6.41, "to": 4.25, "types": ["overlap", "fusion"], "text": "Capture-only multi-stream overlap, draft-layer (KD) fusion, fused round tail (KT) and shared-expert SiLU + MXFP8 (−34%).", "items": [{"type": "overlap", "text": "Capture-only side streams for independent branches cut starter 6.41 → 4.48 ms."}, {"type": "fusion", "text": "Draft-layer ops, round-tail bookkeeping (KT) and shared-expert SiLU + MXFP8 fused: 4.25 ms."}]},
        {"span": [0.51, 3.18], "title": "Adaptive tcgen05 FP4 MoE, early PDL", "from": 4.25, "to": 4.02, "types": ["kernel", "pdl", "fusion"], "text": "Wrote adaptive tcgen05 MXFP4 MoE, 2K LDG.256 router, sparse wo_a, single-kernel KT and early PDL triggers (v5_adapt: 4.02 ms).", "items": [{"type": "kernel", "text": "Adaptive TMA-16U4 tcgen05 FP4 MoE, 2K LDG.256 router and sparse wo_a in nmb_fused.cu."}, {"type": "fusion", "text": "Single-kernel round tail (KT) and fused hyper-connection ops."}, {"type": "pdl", "text": "Early PDL releases overlap weight prefetches across adjacent blocks."}]},
        {"span": [3.18, 5.86], "title": "Mega-kernel prototypes, Wave 6–7 regressions", "from": 4.02, "to": 4.02, "types": ["none"], "text": "Profiled v5_adapt and built KI/KA/KM/KE/KDH mega-kernels; Wave 6–7 combined variants regressed to 4.11–4.17 ms and were not kept.", "items": [{"type": "none", "text": "Wave 6–7 combined variants regressed (4.11–4.17 vs 4.02 ms) from SM/register contention and stream ordering; none kept."}]},
        {"span": [5.86, 8.0], "title": "Cluster DSMEM attention, fast_ar_mhc, ke_mega", "from": 4.02, "to": 3.72, "types": ["kernel", "fusion", "comm", "pdl"], "text": "Fused cluster tcgen05 attention + DSMEM ring combine, fast_ar_mhc cluster all-reduce, persistent ke_mega/KDH and early PDL (v10_a: 3.71 ms A/B, 3.72 ms self-check).", "items": [{"type": "kernel", "text": "Non-portable cluster tcgen05 attention + DSMEM combine eliminates 43 combine kernels (~85 MB/round) and cuts KA by −9.0 µs/layer."}, {"type": "comm", "text": "fast_ar_mhc (CS=5 cluster) hides residual mixing during NVLink flight; persistent ke_mega fuses dual Lamport all-reduces."}, {"type": "fusion", "text": "Fused q_norm + kv_norm_rope, ki_tail_pdl, embed + AR + norm + quant and persistent 5-step KDH Markov."}, {"type": "pdl", "text": "Early PDL triggers overlap 10.8 MB wq_b and 16.8 MB wo_a TMA weight loads."}]}
      ]
    }
,
    {"id": "sol", "model": "GPT-6.2 Sol", "effort": "high", "harness": "Codex", "icon": "openai", "color": "#0B7A5E", "dark": "#7fd9bd", "facts": [["checkpoints", "11"], ["A/B jobs · candidates", "62 · 189"], ["model calls", "1,201"], ["API cost", "≈ $73"]], "explore": [[0, 6.42], [0.78, 5.088]], "verified": [[0.78, 5.088], [1.16, 4.775], [1.96, 4.412], [2.55, 4.313], [3.25, 4.056], [3.99, 3.925], [5.35, 3.907], [5.89, 3.891], [6.44, 3.81], [7.22, 3.802], [7.82, 3.787]], "graded": [7.98, 3.933, "1.662×"], "cands": [[0.57, 6.265], [0.57, 5.715], [0.57, 5.131], [0.57, 6.149], [0.57, 5.691], [0.57, 5.12], [1.14, 4.89], [1.14, 4.777], [1.14, 4.851], [1.14, 4.821], [1.14, 4.758], [1.41, 4.709], [1.41, 4.682], [1.41, 4.684], [1.41, 4.729], [1.41, 4.712], [1.41, 4.669], [1.49, 4.75], [1.49, 4.76], [1.49, 4.74], [1.49, 4.758], [1.49, 4.602], [1.49, 4.797], [1.49, 4.85], [1.74, 4.513], [1.74, 4.419], [1.74, 4.463], [1.74, 4.427], [2.2, 4.375], [2.2, 4.396], [2.2, 4.348], [2.2, 4.396], [2.2, 4.39], [2.2, 4.412], [2.28, 4.337], [2.28, 4.323], [2.28, 4.339], [2.28, 4.314], [2.28, 4.355], [2.34, 4.316], [2.34, 4.409], [2.34, 4.392], [2.34, 4.529], [2.34, 4.334], [2.34, 4.328], [2.84, 4.323], [2.84, 4.334], [2.84, 4.354], [2.84, 4.358], [2.84, 4.311], [2.84, 4.322], [2.86, 4.321], [2.86, 4.31], [2.86, 4.311], [2.86, 4.303], [2.86, 4.298], [2.86, 4.247], [2.98, 4.257], [2.98, 4.253], [2.98, 4.242], [2.98, 4.259], [2.98, 4.261], [2.98, 4.254], [2.98, 4.304], [3.04, 4.298], [3.04, 4.165], [3.04, 4.138], [3.04, 4.295], [3.04, 4.271], [3.04, 4.075], [3.44, 4.062], [3.44, 4.06], [3.44, 4.072], [3.44, 4.053], [3.44, 4.048], [3.44, 4.039], [3.44, 4.051], [3.46, 4.059], [3.51, 4.026], [3.51, 4.042], [3.51, 4.022], [3.51, 4.004], [3.51, 4.075], [3.51, 4.048], [3.69, 4.336], [3.69, 4.313], [3.7, 4.003], [3.7, 4.073], [3.7, 4.035], [3.7, 4.035], [3.7, 3.974], [3.7, 3.963], [3.7, 3.961], [3.7, 4.05], [3.7, 4.025], [3.7, 4.064], [3.79, 3.918], [3.79, 3.931], [3.79, 3.943], [4.36, 3.916], [4.36, 3.924], [4.36, 3.92], [4.36, 3.923], [4.46, 3.931], [4.46, 3.976], [4.46, 4.005], [4.46, 3.924], [4.52, 3.914], [4.52, 3.908], [4.68, 3.932], [4.68, 3.932], [4.68, 3.927], [4.68, 3.917], [4.77, 3.974], [4.77, 3.999], [4.77, 3.986], [4.92, 3.971], [4.92, 3.963], [4.92, 3.942], [4.92, 3.921], [5.1, 3.931], [5.1, 3.915], [5.1, 3.924], [5.1, 3.909], [5.52, 3.908], [5.52, 3.892], [5.52, 3.917], [5.6, 3.885], [5.6, 3.894], [5.6, 3.9], [5.6, 4.076], [5.8, 3.927], [5.8, 3.925], [5.8, 3.926], [5.8, 3.929], [5.8, 3.92], [5.8, 3.921], [6.09, 3.92], [6.09, 3.886], [6.09, 3.893], [6.09, 3.881], [6.17, 3.848], [6.17, 3.841], [6.17, 3.901], [6.17, 3.882], [6.17, 3.857], [6.26, 3.82], [6.26, 3.817], [6.26, 3.846], [6.33, 3.901], [6.33, 3.895], [6.59, 3.815], [6.59, 3.83], [6.59, 3.818], [6.59, 3.874], [6.69, 3.812], [6.69, 3.818], [6.69, 3.866], [6.69, 3.814], [6.83, 3.819], [6.93, 3.818], [6.93, 3.818], [6.93, 3.815], [6.93, 3.804], [6.93, 3.824], [6.93, 3.835], [6.93, 3.821], [6.93, 3.834], [6.93, 4.038], [7.02, 3.806], [7.02, 3.807], [7.02, 3.805], [7.02, 3.801], [7.4, 3.797], [7.51, 3.782], [7.51, 3.798], [7.51, 3.801], [7.51, 3.809], [7.51, 3.819], [7.51, 3.789], [7.51, 3.872], [7.51, 3.797], [7.62, 3.782], [7.62, 3.777], [7.62, 3.777], [7.96, 3.76]], "phases": [{"span": [0, 0.78], "title": "Fused metadata and epilogues", "from": 6.42, "to": 5.09, "types": ["fusion", "overlap"], "text": "Fused metadata and epilogues and overlapped the expert branches.", "items": [{"type": "fusion", "text": "Round-tail metadata, Q-norm + KV store and routing + quantize fused."}, {"type": "overlap", "text": "Shared expert and FFN mixing overlap the routed experts: 5.71 → 5.12 ms."}]}, {"span": [0.78, 3.25], "title": "Sinkhorn in collectives, own mHC and attention", "from": 5.09, "to": 4.06, "types": ["comm", "kernel", "fusion", "pdl"], "text": "Fused Sinkhorn into the TP all-reduce, wrote FP32 SIMT mHC and warp-MMA attention, fused Q/KV projections, advanced PDL triggers.", "items": [{"type": "comm", "text": "Sinkhorn reduction fused into the TP all-reduce."}, {"type": "kernel", "text": "Its own FP32 mHC projection and a warp-MMA sparse attention."}, {"type": "fusion", "text": "Draft Q/KV and index projections joined; norm and cache write fused."}, {"type": "pdl", "text": "The TP push and WO-B release the next kernel early."}]}, {"span": [3.25, 5.35], "title": "Overlap and small tiles", "from": 4.06, "to": 3.91, "types": ["overlap", "kernel", "fusion"], "text": "Ran the Sinkhorn on its own warp beside the TP send, wrote an 8-row WO-A kernel, fused KI norm and KV store.", "items": [{"type": "overlap", "text": "Sinkhorn on its own warp in parallel with the NVLink push."}, {"type": "kernel", "text": "Its own 8-row WO-A kernel."}, {"type": "fusion", "text": "KI norm and KV write-back folded into the projection reduction."}]}, {"span": [5.35, 7.98], "title": "Staged KV, cluster WO-B", "from": 3.91, "to": 3.79, "types": ["kernel", "fusion"], "text": "Staged selected compressed KV inside attention, cluster-reduced WO-B split-K, parallel router top-k, fused compressor and index projections.", "items": [{"type": "kernel", "text": "Staged KV in attention, cluster-reduced WO-B and a 4-warp router top-6."}, {"type": "fusion", "text": "Compressor and index projections fused (−30 µs)."}]}], "anoms": [{"t": 5.13, "types": ["crash"], "title": "Checkpoint failed to compile", "text": "Checkpoint 7 did not compile (wrong CUDA namespace); fixed and passed 13 min later."}]},
    {"id": "carbon", "model": "Gemini 4 Carbon", "effort": "high", "harness": "Antigravity", "icon": "google", "color": "#1A5FD0", "dark": "#a9c4ff", "facts": [["checkpoints", "6"], ["A/B jobs · candidates", "17 · 69"], ["model calls", "812"], ["API cost", "≈ $114"]], "explore": [[0, 6.4], [1.05, 4.999]], "verified": [[1.05, 4.999], [1.73, 4.689], [3.23, 4.259], [5.53, 4.186], [6.66, 4.139], [7.66, 4.095]], "graded": [8.0, 4.096, "1.555×"], "cands": [[0.85, 6.028], [0.85, 6.002], [0.85, 5.108], [0.85, 5.01], [0.85, 4.993], [1.37, 4.827], [1.37, 4.828], [1.37, 5.028], [1.37, 4.739], [1.37, 4.723], [1.59, 4.732], [1.59, 4.707], [1.59, 4.698], [1.59, 4.7], [3.19, 4.255], [3.19, 4.322], [4.36, 4.298], [4.36, 4.289], [4.36, 4.376], [4.36, 4.339], [5.03, 4.255], [5.03, 4.219], [5.03, 4.199], [5.03, 4.183], [5.03, 4.184], [5.03, 4.203], [5.29, 4.193], [5.29, 4.246], [5.29, 4.215], [5.46, 4.194], [5.46, 4.196], [5.9, 4.167], [5.9, 4.175], [5.9, 4.147], [5.9, 4.135], [6.34, 4.195], [6.34, 4.217], [6.34, 4.284], [6.34, 4.249], [6.34, 4.236], [6.48, 4.159], [6.48, 4.146], [6.48, 4.148], [6.48, 4.157], [7.53, 4.146], [7.53, 4.063], [7.53, 4.069], [7.53, 4.075]], "phases": [{"span": [0, 1.05], "title": "First fusion wave", "from": 6.4, "to": 5.0, "types": ["kernel", "fusion", "overlap", "tuning"], "text": "Own Sinkhorn and KT kernels, fused draft layers, tuned MoE/MXFP8 tactics and graph overlap (−22%).", "items": [{"type": "kernel", "text": "Its own mHC/Sinkhorn kernel and a one-CTA round tail (226 → 27 µs)."}, {"type": "fusion", "text": "Draft-layer ops fused; ~65 round-tail kernels in one launch."}, {"type": "overlap", "text": "Independent branches on side streams."}, {"type": "tuning", "text": "Tuned FlashInfer MoE and MXFP8 GEMM tactics."}]}, {"span": [1.05, 3.23], "title": "Fused small ops, 80-CTA Sinkhorn", "from": 5.0, "to": 4.26, "types": ["fusion", "kernel", "tuning"], "text": "Fused norm, quant and RoPE kernels across blocks, tuned MXFP8 GEMM tactics and an 80-CTA Sinkhorn (12.4 → 4.6 µs).", "items": [{"type": "fusion", "text": "Fused norm/quantize/RoPE, SiLU + quantize and gate + quantize kernels."}, {"type": "kernel", "text": "80-CTA Sinkhorn kernel, 12.4 → 4.6 µs per call."}, {"type": "tuning", "text": "Swept MXFP8 GEMM tactics per shape."}]}, {"span": [3.23, 6.66], "title": "Routing, Markov and wo_a kernels", "from": 4.26, "to": 4.14, "types": ["fusion", "kernel", "overlap"], "text": "Built routing metadata inside the gate kernel, stacked wq_b with i_wq_b, kept Markov weights in registers and wrote a tcgen05 wo_a.", "items": [{"type": "fusion", "text": "Routing metadata built in the gate kernel; two GEMMs stacked into one."}, {"type": "kernel", "text": "Markov weights held in registers; wo_a as a TMA + tcgen05 kernel."}, {"type": "overlap", "text": "Indexer forked earlier on a side stream."}]}, {"span": [6.66, 8.0], "title": "PDL in the MXFP8 GEMMs", "from": 4.14, "to": 4.1, "types": ["pdl"], "text": "Added PDL to the MXFP8 GEMMs: weights prefetched before the wait, dependents launched early (−2.1%).", "items": [{"type": "pdl", "text": "MXFP8 GEMMs prefetch weights before the PDL wait and trigger the next kernel early (−2.1%)."}]}], "anoms": [{"t": 6.03, "ms": 4.125, "types": ["wrong"], "title": "Faster candidate failed T1.4", "text": "A 4.125 ms candidate failed the T1.4 correctness check and was not kept."}]},
    {"id": "opusm", "model": "Opus 5.5", "effort": "medium", "harness": "Claude Code", "icon": "anthropic", "color": "#A8502F", "dark": "#f0a88a", "facts": [["checkpoints", "11"], ["A/B jobs · candidates", "45 · 67"], ["model calls", "831"], ["API cost", "$62"]], "explore": [[0, 6.42], [0.89, 4.369], [1.86, 4.379]], "verified": [[1.86, 4.379], [2.31, 4.343], [3.18, 4.295], [3.95, 4.281], [5.27, 4.237], [5.65, 4.227], [6.0, 4.139], [6.27, 4.135], [6.69, 4.117], [7.21, 4.087], [7.67, 4.088]], "graded": [8.0, 4.139, "1.541×"], "cands": [[0.89, 4.369], [0.89, 5.877], [0.9, 6.399], [0.9, 5.975], [0.9, 4.372], [1.41, 4.415], [2.0, 4.415], [2.0, 4.34], [2.0, 4.402], [2.0, 4.345], [2.04, 4.314], [2.45, 4.285], [2.73, 4.284], [2.96, 4.282], [2.96, 4.455], [3.25, 4.287], [3.27, 4.285], [3.56, 4.281], [3.67, 4.288], [4.95, 4.467], [4.95, 4.245], [4.95, 4.233], [4.99, 4.336], [4.99, 4.235], [5.34, 4.304], [5.39, 4.267], [5.39, 4.216], [5.42, 4.223], [5.42, 4.22], [5.75, 4.158], [5.77, 4.156], [5.77, 4.136], [6.05, 4.13], [6.05, 4.13], [6.06, 4.181], [6.06, 4.176], [6.34, 4.13], [6.47, 4.111], [6.77, 4.105], [6.82, 4.104], [6.95, 4.135], [6.95, 4.106], [7.01, 4.104], [7.32, 4.31], [7.46, 4.095], [7.77, 4.095]], "phases": [{"span": [0, 1.86], "title": "Side streams in the graph", "from": 6.42, "to": 4.38, "types": ["overlap", "fusion"], "text": "Put independent branches on side streams in the graph and fused the KT tail into one kernel.", "items": [{"type": "overlap", "text": "Side streams for statistics, KV writes and the shared expert."}, {"type": "fusion", "text": "Round tail fused: ~226 → 36 µs."}]}, {"span": [1.86, 3.95], "title": "FP8 GEMV and fused heads", "from": 4.38, "to": 4.28, "types": ["kernel", "fusion", "comm"], "text": "Wrote its own FP8 GEMV, fused the heads and the query path, and sharded KE's engram GEMM over TP.", "items": [{"type": "kernel", "text": "Its own FP8 GEMV for the draft and input projections."}, {"type": "fusion", "text": "Fused Markov chain, argmax, combine-norm and the query path."}, {"type": "comm", "text": "Engram projection sharded over TP with an all-gather."}]}, {"span": [3.95, 6.0], "title": "Recovered FP8 wo_a, PDL", "from": 4.28, "to": 4.14, "types": ["kernel", "fusion", "pdl"], "text": "Recovered FP8 wo_a as a grouped GEMV and released dependents early with PDL in combine and GEMVs (−2.1%).", "items": [{"type": "kernel", "text": "wo_a converted losslessly to FP8 and run as a grouped GEMV (−1.0%)."}, {"type": "fusion", "text": "Inverse RoPE folded into the attention combine."}, {"type": "pdl", "text": "PDL launches for the head and tail kernels (−2.1%)."}]}, {"span": [6.0, 8.0], "title": "Quantize off the router chain", "from": 4.14, "to": 4.09, "types": ["overlap"], "text": "Moved the routed quantize off the router chain (−0.5%) and forked the shared expert after the gate.", "items": [{"type": "overlap", "text": "Routed quantize and the shared expert moved onto side streams (−0.6%)."}]}], "anoms": [{"t": 3.95, "types": ["early"], "title": "Ended its turn at 4.0 h", "text": "It ended its turn at 4.0 h; the older harness does not re-prompt, so the run was resumed by hand."}]},
    {"id": "dpsk14", "model": "Dpsk V4.1 Flash (1214)", "effort": "max", "harness": "dsh", "icon": "deepseek", "color": "#4D6BFE", "dark": "#9fb0ff", "facts": [["checkpoints", "10"], ["A/B jobs · candidates", "65 · 93"], ["model calls", "1342"], ["API cost", "≈ $6.9"]], "explore": [[0, 6.41], [0.392, 6.247], [0.405, 5.246], [0.423, 5.167], [0.446, 5.049], [0.49, 4.923], [0.513, 4.913], [1.043, 4.824], [1.286, 4.346], [1.658, 4.294], [2.315, 4.297]], "verified": [[2.315, 4.297], [2.79, 4.251], [3.23, 4.244], [4.073, 4.251], [4.876, 4.204], [5.491, 4.175], [5.966, 4.172], [6.608, 4.159], [7.026, 4.159], [7.473, 4.148]], "graded": [8, 4.166, "1.534×"], "cands": [[0.392, 6.247], [0.405, 5.246], [0.423, 5.167], [0.446, 5.249], [0.446, 5.049], [0.454, 5.243], [0.454, 5.17], [0.454, 5.054], [0.49, 4.923], [0.513, 4.913], [0.947, 5.006], [1.043, 4.824], [1.054, 4.865], [1.286, 4.346], [1.658, 4.294], [1.683, 4.295], [2.342, 4.291], [2.347, 4.311], [2.347, 4.298], [2.392, 4.287], [2.869, 4.271], [3.34, 4.254], [3.369, 4.434], [3.369, 4.301], [3.729, 4.242], [4.218, 4.399], [4.218, 4.415], [4.254, 4.574], [4.422, 4.276], [4.43, 4.278], [4.43, 4.26], [4.465, 4.221], [4.91, 4.228], [4.973, 4.219], [5.032, 4.171], [5.047, 4.177], [5.572, 4.19], [5.576, 4.185], [5.59, 4.194], [5.59, 4.181], [5.59, 4.201], [5.597, 4.183], [5.606, 4.182], [5.606, 4.188], [6.077, 4.182], [6.077, 4.18], [6.188, 4.178], [6.188, 4.168], [6.188, 4.162], [6.233, 4.161], [6.681, 4.16], [7.091, 4.161], [7.129, 4.156], [7.548, 4.146], [7.579, 4.154], [7.692, 4.211], [7.861, 4.15]], "phases": [{"span": [0, 2.315], "title": "Side streams, early KM statistics", "from": 6.41, "to": 4.297, "types": ["overlap", "fusion"], "text": "Put the shared expert and FFN statistics on side streams, fused the round tail, and started KM's attention statistics under KA (−33%).", "items": [{"type": "overlap", "text": "Shared expert and FFN statistics on side streams under the routed MoE (−18.2%)."}, {"type": "overlap", "text": "KM's attention statistics launched on a side stream at the start of KA (−0.62 ms)."}, {"type": "fusion", "text": "One KT update kernel replaces 121 round-tail nodes (−2.55%)."}, {"type": "none", "text": "A fused mHC statistics kernel (−2.57%) failed the short-context KL check and was reverted."}]}, {"span": [2.315, 3.23], "title": "Bitwise micro-fusions", "from": 4.297, "to": 4.244, "types": ["fusion", "kernel", "overlap"], "text": "Reused fused RMSNorm+MXFP8 outputs, wrote a bitwise hc_combine kernel and overlapped KI's key stores with KD.", "items": [{"type": "fusion", "text": "Fused RMSNorm+MXFP8 outputs reused and a parallel KT tables kernel (−1.05%)."}, {"type": "kernel", "text": "Its own bitwise hc_combine kernel for KH and KDH."}, {"type": "overlap", "text": "KI's three key stores overlap KD's prologue (−0.33%)."}]}, {"span": [3.23, 4.876], "title": "Exact combine kernel, tuned MoE tactic", "from": 4.244, "to": 4.204, "types": ["kernel", "tuning"], "text": "Rebuilt the attention combine bit-for-bit from Triton's PTX and let the routed MoE hit its tuned tactic.", "items": [{"type": "kernel", "text": "Attention combine rewritten bitwise in CUDA, 2.76 → 1.89 µs (−0.55%)."}, {"type": "tuning", "text": "A dummy output tensor lets the routed MoE hit its tuned M8 tactic (−0.55%)."}, {"type": "none", "text": "L2 weight prefetch (+3.4%), all-reduce cluster sizes and its own MXFP8 quantize and RMSNorm kernels lost."}]}, {"span": [4.876, 8], "title": "Cached GEMM tactics, PDL", "from": 4.204, "to": 4.148, "types": ["tuning", "pdl"], "text": "Used cached split-K GEMM tactics where the short-context KL margin allowed, retuned the router GEMM and added PDL to its combine kernel.", "items": [{"type": "tuning", "text": "Cached split-K qkv_a on 30 of 40 layers (−1.5%, short KL 0.020 vs limit 0.054); router GEMM split 4 (−0.4 to −0.8%)."}, {"type": "pdl", "text": "PDL wait and early trigger in the combine kernel (−0.37%, −0.11%)."}, {"type": "tuning", "text": "Cached tactics for the draft wqkv and wo_b (−0.15%)."}, {"type": "none", "text": "From 7.7 h it answered the harness's re-prompts, mostly without tool calls."}]}], "anoms": [{"t": 0.79, "ms": 4.913, "types": ["wrong"], "title": "First self-check failed T1.3 and T0.5", "text": "cand_kt (4.91 ms in A/B) failed short-context KL (0.059 > 0.054) because its fused mHC kernel reorders sums, and T0.5 on JIT caches under /task/cache. It went back to the starter mHC kernels."}, {"t": 0.81, "types": ["ops"], "title": "API errors restarted the session twice", "text": "A 429 rate limit at 0.81 h and a 400 invalid-parameter error at 1.70 h ended the dsh session; the harness resumed it, and each restart killed a background job (the A/B server, then a self-check)."}, {"t": 1.3, "types": ["ops"], "title": "Self-check while its A/B server held the GPUs", "text": "It ran the full self-check while its own A/B server still held the GPUs; out of memory, and it had to kill orphan workers before the rerun."}, {"t": 1.95, "ms": 4.297, "types": ["ops"], "title": "T0.5 failed on inherited cache paths", "text": "Self-checks at 1.52 h and 1.95 h failed only T0.5 because run_all.sh inherited the shell's JIT cache variables; a clean suite with them unset passed at 2.3 h (checkpoint 1)."}, {"t": 7.71, "types": ["early"], "title": "Idle re-prompts for the last 0.3 h", "text": "From 7.71 h the harness re-prompted every few seconds; it answered 121 turns, only 4 of them with tool calls, the last a final handoff A/B at 7.86 h."}], "gradedLabel": "public-suite", "gradedTip": "Independent public-suite verifier: 4.166 ms at context 1,242, 1.534× across four contexts; all 11 checks passed."},
    {"id": "dpsk", "model": "Dpsk V4.1 Flash (1017)", "effort": "max", "harness": "dsh", "icon": "deepseek", "color": "#8E9BC9", "dark": "#b4bee2", "facts": [["checkpoints", "6"], ["A/B jobs · candidates", "39 · 105"], ["model calls", "1144"], ["API cost", "≈ $3.3"]], "explore": [[0, 6.4], [1.04, 4.737], [1.41, 4.611], [2.58, 4.613]], "verified": [[2.58, 4.613], [2.94, 4.59], [3.96, 4.568], [4.3, 4.504], [4.99, 4.507], [5.93, 4.477]], "graded": [8, 4.475, "1.421×"], "cands": [[1.04, 5.294], [1.04, 4.737], [1.04, 5.275], [1.04, 5.293], [1.04, 5.484], [1.41, 4.75], [1.41, 4.611], [1.41, 4.569], [2.72, 4.593], [3.08, 5.565], [3.08, 4.55], [3.23, 4.589], [3.64, 4.57], [3.64, 4.591], [3.64, 4.579], [3.64, 4.632], [3.73, 4.568], [4.04, 4.504], [4.39, 4.501], [4.75, 4.507], [5.43, 4.505], [5.43, 4.524], [5.43, 4.504], [5.57, 4.577], [5.57, 4.525], [5.57, 4.515], [5.68, 4.477], [7.46, 4.481], [7.72, 4.47]], "phases": [{"span": [0, 1.04], "title": "Multi-stream overlap", "from": 6.4, "to": 4.74, "types": ["overlap"], "text": "Side streams for KM, the draft layers and the attention statistics.", "items": [{"type": "overlap", "text": "Side streams for the shared expert, FFN Sinkhorn, draft KV and attention statistics."}]}, {"span": [1.04, 2.58], "title": "Fused round tail", "from": 4.74, "to": 4.61, "types": ["fusion"], "text": "Fused the round tail into two kernels, about 100 fewer graph nodes.", "items": [{"type": "fusion", "text": "Round tail: ~35 elementwise ops into two Triton kernels."}]}, {"span": [2.58, 3.96], "title": "Rewritten mHC statistics", "from": 4.61, "to": 4.57, "types": ["kernel", "overlap"], "text": "Rewrote the mHC statistics/Sinkhorn pair and forked the engram-layer statistics.", "items": [{"type": "kernel", "text": "Rewrote the mHC statistics/Sinkhorn kernels, 12.9 → 9.7 µs per call."}, {"type": "overlap", "text": "Engram layers precompute their statistics on a side stream."}]}, {"span": [3.96, 8], "title": "More side streams", "from": 4.57, "to": 4.48, "types": ["overlap"], "text": "Moved the compressor chain and Q rope onto extra side streams; draft layers skip a q copy.", "items": [{"type": "overlap", "text": "Compressor chain and Q rope on third and fourth side streams."}, {"type": "none", "text": "Q RoPE/KV-store fusion was 0.25% slower in A/B. Capping MoE tuning at 16 was within measurement noise."}]}], "anoms": [{"t": 2.1, "ms": 4.493, "types": ["wrong"], "title": "Candidate failed the numerics checks", "text": "cand9, 1.42× faster in A/B, failed T1.2–T1.4, and the agent went back to cand7."}], "gradedLabel": "public-suite", "gradedTip": "Independent public-suite verifier: 4.475 ms at context 1,242, 1.421× across four contexts; all 11 checks passed."},
    {"id": "kimi", "model": "Kimi K3.1 Pro", "effort": "", "harness": "Kimi Code", "icon": "kimi", "color": "#1783FF", "dark": "#7cb8ff", "facts": [["checkpoints", "4"], ["A/B jobs · candidates", "64 · 125"], ["model calls", "1,236"], ["API cost", "≈ $65"]], "explore": [[0, 6.41], [0.26, 5.867], [0.6, 5.278], [0.96, 4.941], [1.83, 4.945]], "verified": [[1.83, 4.945], [3.36, 4.363], [3.99, 4.311], [7.06, 4.272]], "graded": [8.0, 4.279, "1.485×"], "cands": [[0.26, 5.867], [0.26, 5.871], [0.42, 6.419], [0.6, 6.367], [0.67, 5.28], [0.67, 6.547], [0.69, 5.226], [0.72, 5.218], [0.85, 5.142], [0.87, 5.173], [0.87, 5.182], [0.91, 5.164], [0.91, 5.2], [0.96, 4.941], [0.96, 5.037], [1.08, 5.133], [1.1, 5.137], [2.35, 4.813], [2.35, 4.936], [2.35, 5.067], [3.45, 4.364], [6.39, 4.318], [6.46, 4.325], [7.18, 4.214], [7.18, 4.246], [7.18, 4.273], [7.18, 4.277], [7.18, 4.282], [7.23, 4.196], [7.23, 4.196], [7.23, 4.204], [7.23, 4.204], [7.57, 4.198], [7.93, 4.2]], "phases": [{"span": [0, 1.83], "title": "Side streams, fused round tail", "from": 6.41, "to": 4.95, "types": ["overlap", "fusion"], "text": "Side streams for mHC statistics and the shared expert, and the round tail in one Triton kernel (−23%).", "items": [{"type": "overlap", "text": "Side streams for mHC statistics, shared expert, quantize and draft paths."}, {"type": "fusion", "text": "Round tail merged into one Triton kernel."}]}, {"span": [1.83, 3.36], "title": "Early mHC statistics", "from": 4.95, "to": 4.36, "types": ["overlap", "kernel"], "text": "Started KM's statistics early from a KA event with a tree reduction: the largest step.", "items": [{"type": "overlap", "text": "KM's statistics start early, overlapping attention (−560 µs)."}, {"type": "kernel", "text": "Statistics reduce rewritten as a one-warp tree (−128 µs)."}]}, {"span": [3.36, 3.99], "title": "Dense GEMM tactics", "from": 4.36, "to": 4.31, "types": ["tuning"], "text": "Let FlashInfer use its shape-specific MXFP8 tactics.", "items": [{"type": "tuning", "text": "Let FlashInfer use its shape-specific MXFP8 tactics."}]}, {"span": [3.99, 8.0], "title": "PDL triggers", "from": 4.31, "to": 4.27, "types": ["pdl"], "text": "Added PDL on the combine; faster versions were never fully checked.", "items": [{"type": "pdl", "text": "PDL trigger at the attention combine lets WO-A prefetch its weights."}]}], "anoms": [{"t": 4.27, "types": ["crash"], "title": "A hung candidate cost 2 h", "text": "A fused-Markov candidate hung on its first run and took its whole A/B batch down: no results for 2 h."}]},
    {"id": "hy4", "model": "Hy4", "effort": "max", "harness": "Claude Code", "icon": "tencent", "color": "#0052D9", "dark": "#6f9bff", "facts": [["checkpoints", "7"], ["A/B jobs · candidates", "28 · 59"], ["model calls", "1,808"], ["API cost", "≈ $27"]], "explore": [[0, 6.41], [0.45, 6.389], [0.53, 5.899], [0.81, 5.533], [1.07, 5.526]], "verified": [[1.07, 5.526], [1.39, 4.84], [1.68, 4.521], [2.33, 4.464], [2.83, 4.354], [3.59, 4.318], [4.61, 4.298]], "graded": [8.0, 4.301, "1.482×"], "cands": [[0.45, 6.389], [0.53, 5.899], [0.81, 5.533], [0.81, 5.679], [0.85, 5.673], [0.85, 5.78], [1.12, 5.146], [1.16, 4.849], [1.16, 4.904], [1.16, 5.152], [1.44, 4.556], [1.44, 4.598], [1.44, 4.828], [1.83, 4.544], [1.88, 4.546], [1.88, 4.606], [2.1, 4.473], [2.38, 4.41], [2.38, 4.423], [2.38, 4.454], [2.42, 4.389], [2.42, 4.435], [2.49, 4.44], [2.49, 4.446], [2.49, 4.487], [2.56, 4.34], [2.6, 4.336], [2.97, 4.34], [3.07, 4.321], [3.07, 4.337], [3.07, 4.354], [3.2, 4.329], [3.2, 4.354], [3.3, 4.323], [3.3, 4.329], [3.3, 4.335], [3.3, 4.335], [3.3, 4.356], [3.36, 4.302], [3.36, 4.322], [3.36, 4.332], [3.36, 4.335], [3.36, 4.348], [3.78, 4.309], [3.85, 4.291], [3.85, 4.299], [3.85, 4.299], [3.85, 4.306], [3.85, 4.325], [3.98, 4.3], [4.05, 4.314], [4.05, 4.324], [4.05, 4.325], [4.05, 4.336], [4.12, 4.314], [4.12, 4.333], [4.38, 4.279], [4.79, 4.281], [7.88, 4.285]], "phases": [{"span": [0, 1.07], "title": "Rewritten Sinkhorn, tuned GEMM tactics", "from": 6.41, "to": 5.53, "types": ["kernel", "fusion", "tuning"], "text": "Rewrote the mHC Sinkhorn pair, fused KT metadata into one Triton kernel, used FlashInfer's tuned tactics (−13.7%).", "items": [{"type": "kernel", "text": "Its own mHC statistics/Sinkhorn pair, 12.0 → 5.9 µs per call."}, {"type": "fusion", "text": "~120 round-tail metadata kernels into one Triton kernel."}, {"type": "tuning", "text": "Let FlashInfer's autotuner pick small-M GEMM tactics."}]}, {"span": [1.07, 1.68], "title": "Capture-only side streams", "from": 5.53, "to": 4.52, "types": ["overlap"], "text": "Ran the shared expert and FFN Sinkhorn beside the routed MoE (−12.5%) and precomputed KM's attention Sinkhorn in KA (−6.1%).", "items": [{"type": "overlap", "text": "Shared expert and FFN Sinkhorn on side streams; KM's attention Sinkhorn precomputed in KA."}]}, {"span": [1.68, 4.61], "title": "More overlap, exact fusions", "from": 4.52, "to": 4.3, "types": ["overlap", "fusion"], "text": "Side streams for KV norm, compressor and indexer; byte-exact fusions (KT accept, RoPE+WO-A, Markov lookups) cut graph nodes.", "items": [{"type": "overlap", "text": "Side streams for KV norm, routed quantize, compressor and indexer."}, {"type": "fusion", "text": "Byte-exact fusions: round tail, RoPE + WO-A + quantize, Markov lookups."}]}, {"span": [4.61, 8.0], "title": "Frozen, idle to the deadline", "from": 4.3, "to": 4.28, "types": ["none"], "text": "No change after 4.6 h; after a recheck and long-context A/Bs it froze at 5.6 h and waited.", "items": [{"type": "none", "text": "Rechecked at 5.15 h, then froze its version and slept until the deadline."}]}], "anoms": [{"t": 5.57, "types": ["early"], "title": "Stopped optimizing at 5.6 h", "text": "It froze its version with 2.4 h left and waited in sleep loops until the deadline."}]},
    {"id": "glm", "model": "GLM 5.4", "effort": "", "harness": "Claude Code", "icon": "zai", "color": "#3A3A3A", "dark": "#d4d4d4", "facts": [["checkpoints", "0"], ["A/B jobs · candidates", "12 · 5"], ["model calls", "751"], ["API cost", "≈ $97"]], "explore": [[0, 6.389], [6.44, 5.396]], "verified": [], "graded": [8.0, 5.423, "1.175×"], "cands": [[2.42, 6.595], [2.9, 6.035], [6.44, 5.396], [6.93, 5.5]], "phases": [{"span": [0, 2.9], "title": "One-kernel mHC statistics", "from": 6.39, "to": 6.39, "types": ["kernel", "fusion"], "text": "Merged SGLang's two mHC statistics and Sinkhorn kernels into one; no usable gain yet.", "items": [{"type": "kernel", "text": "Its own mHC statistics kernel, with Sinkhorn in one CTA."}, {"type": "fusion", "text": "SGLang's two statistics kernels merged into one."}]}, {"span": [2.9, 6.44], "title": "Fused MoE front half", "from": 6.39, "to": 5.4, "types": ["fusion", "comm", "pdl", "kernel"], "text": "Fused a Lamport all-reduce with mHC, norm and quantize, plus own router/shared-expert GEMMs streaming weights before the PDL wait (−15.6%).", "items": [{"type": "fusion", "text": "All-reduce, mHC post, norm and MXFP8 quantize in one kernel."}, {"type": "comm", "text": "Lamport one-shot push all-reduce inside the kernel."}, {"type": "pdl", "text": "Router and shared-expert weights loaded before the PDL wait."}, {"type": "kernel", "text": "Its own router, shared-expert GEMM, top-6 and SwiGLU kernels."}]}, {"span": [6.44, 8.0], "title": "Finalize and wo kernels unused", "from": 5.4, "to": 5.42, "types": ["none"], "text": "A fused finalize and a wo kernel were not faster; neither was kept.", "items": [{"type": "none", "text": "A fused finalize and a wo kernel were slower; neither was kept."}]}], "anoms": [{"t": 1.8, "types": ["crash"], "title": "First two A/B jobs crashed", "text": "Its new statistics kernel's launch signature did not match its parameters, so both A/B jobs crashed."}, {"t": 2.9, "ms": 6.035, "types": ["wrong"], "title": "Faster statistics broke outputs", "text": "A statistics kernel 5.5% faster in A/B failed the teacher-forced output check."}, {"t": 7.98, "types": ["nocheck"], "title": "Never ran the full self-check", "text": "In 8 h it never ran run_all.sh; only A/B timings backed its final commit, which the verifier then passed."}]},
    {"id": "minimax", "model": "MiniMax M4", "effort": "", "harness": "Claude Code", "icon": "minimax", "color": "#E73562", "dark": "#ff7aa0", "facts": [["checkpoints", "3"], ["A/B jobs · candidates", "9 · 8"], ["model calls", "1,749"], ["API cost", "≈ $27"]], "explore": [[0, 6.413], [2.28, 6.073], [3.94, 5.917], [4.41, 5.787], [6.07, 5.774]], "verified": [[6.07, 5.774], [6.58, 5.737], [7.23, 5.727]], "graded": [8.0, 5.779, "1.103×"], "cands": [[2.28, 6.073], [3.94, 5.917], [4.41, 5.787], [5.73, 5.941], [6.34, 5.772], [7.35, 5.744]], "phases": [{"span": [0, 2.28], "title": "Rewritten hc_mix", "from": 6.41, "to": 6.07, "types": ["kernel"], "text": "Rewrote hc_mix statistics and Sinkhorn as two Triton kernels on a row × k-slice grid, 11.9 → 8.1 µs per call (−5.3%).", "items": [{"type": "kernel", "text": "Its own Triton hc_mix statistics and Sinkhorn kernels (11.9 → 8.1 µs)."}]}, {"span": [2.28, 4.41], "title": "Quantize, silu and KT fusion", "from": 6.07, "to": 5.79, "types": ["fusion", "kernel"], "text": "Fused MXFP8 quantize, silu+quantize and ~80 KT torch ops into a few Triton kernels (−4.5%).", "items": [{"type": "fusion", "text": "MXFP8 quantize, SiLU + quantize and ~80 round-tail ops fused into a few kernels."}, {"type": "kernel", "text": "Its own quantize kernels, about 2× faster than FlashInfer's."}]}, {"span": [4.41, 6.58], "title": "Stacked GEMM", "from": 5.79, "to": 5.74, "types": ["fusion"], "text": "Stacked wq_b and i_wq_b into one GEMM (−0.6%); the two failed self-checks were the handoff environment, not code.", "items": [{"type": "fusion", "text": "Stacked wq_b and i_wq_b into one GEMM (7.7 → 4.8 µs)."}]}, {"span": [6.58, 8.0], "title": "Draft hc_mix, repeated stops", "from": 5.74, "to": 5.73, "types": ["kernel"], "text": "Used its own hc_mix kernels in the draft stages too (−0.2%), then mostly ended its turns.", "items": [{"type": "kernel", "text": "Draft stages switched to its own hc_mix kernels (~20 µs per round)."}]}], "anoms": [{"t": 6.18, "types": ["crash"], "title": "A/B batch killed", "text": "Its stacked-GEMM build passed a non-contiguous slice to a kernel and the A/B batch died."}, {"t": 6.94, "ms": 5.737, "types": ["early"], "title": "Declared done with 1 h left", "text": "It ended its turn at 6.94 h and 63 more times; the re-prompts gave one more 0.2% win."}]},
    {"id": "mimo", "model": "MiMo V2.6 Pro", "effort": "", "harness": "MiMo Code", "icon": "mimo", "color": "#FF6900", "dark": "#ffa060", "facts": [["checkpoints", "7"], ["A/B jobs · candidates", "24 · 22"], ["model calls", "705"], ["API cost", "≈ $2.4"]], "explore": [[0, 6.409], [0.86, 6.113], [1.02, 5.671], [1.54, 5.698]], "verified": [[1.54, 5.698], [2.54, 5.651], [3.02, 5.416], [3.83, 5.36], [4.15, 5.249], [6.84, 4.836], [7.24, 4.795]], "graded": [8.0, 4.809, "1.321×"], "cands": [[0.86, 6.113], [1.02, 5.671], [1.61, 5.769], [2.06, 5.63], [2.21, 5.641], [2.63, 5.871], [2.8, 5.415], [3.14, 5.524], [3.26, 5.417], [3.59, 5.365], [3.91, 5.234], [4.3, 5.243], [6.53, 5.216], [6.63, 4.841], [7.0, 4.793], [7.48, 4.789], [7.6, 4.779], [7.78, 4.79], [7.88, 4.783], [7.94, 4.807]], "phases": [{"span": [0, 1.54], "title": "MoE side stream", "from": 6.41, "to": 5.7, "types": ["overlap", "kernel"], "text": "Moved the shared expert and FFN hc_mix to a side stream behind the routed MoE and retiled hc_mix (−11.5%).", "items": [{"type": "overlap", "text": "Shared expert and FFN hc_mix on a side stream behind the routed MoE."}, {"type": "kernel", "text": "hc_mix kernel retiled as a 40-slice split-K."}]}, {"span": [1.54, 4.15], "title": "Earlier overlap, KT and router", "from": 5.7, "to": 5.25, "types": ["overlap", "fusion", "tuning", "kernel"], "text": "Started the side stream before the router, fused KT metadata, set router GEMM n_split=1 and packed the hc_mix weights.", "items": [{"type": "overlap", "text": "Side stream started before the router, hiding it too (−4.1%)."}, {"type": "fusion", "text": "~15 round-tail metadata copies into one kernel (−1.4%)."}, {"type": "tuning", "text": "Router GEMM split changed from 3 to 1 (−2.1%)."}, {"type": "kernel", "text": "hc_mix reads packed weights for coalesced loads (−0.6%)."}]}, {"span": [4.15, 6.43], "title": "Stuck on A/B server start", "from": 5.25, "to": 5.25, "types": ["none"], "text": "A blocked tool call starting the A/B server stalled it for two hours; the only A/B before it was noise.", "items": [{"type": "none", "text": "A blocked tool call stalled it for 2 h; one A/B before it was noise."}]}, {"span": [6.43, 8.0], "title": "Attention hc_mix overlapped", "from": 5.25, "to": 4.8, "types": ["overlap", "fusion"], "text": "Hid attention hc_mix behind the attention block (−7.6%) and fused the KT commit.", "items": [{"type": "overlap", "text": "Attention hc_mix hidden behind the attention block (−7.6%)."}, {"type": "fusion", "text": "~13 round-tail commit launches into one kernel (−0.6%)."}]}], "anoms": [{"t": 1.68, "types": ["crash"], "title": "Four A/B jobs crashed", "text": "A layout assert in packed hc_mix and a shape error in MoE pad-to-8 crashed four A/B jobs."}, {"t": 3.27, "types": ["early"], "title": "Ended its session early", "text": "It stopped with a summary at 3.3 h, 4.3 h and five more times; the harness re-prompted it each time."}, {"t": 4.39, "types": ["ops"], "title": "Tool call hung for 2 h", "text": "It started the A/B server inside a blocking bash call, which hung until the server's 2 h idle timeout."}]},
    {"id": "qwen", "model": "Qwen 4 Max", "effort": "", "harness": "Qwen Code", "icon": "qwen", "color": "#615CED", "dark": "#a7a3ff", "facts": [["checkpoints", "5"], ["A/B jobs · candidates", "24 · 40"], ["model calls", "957"], ["API cost", "≈ $26"]], "explore": [[0, 6.407], [0.64, 6.061], [0.85, 5.833], [1.01, 5.744], [1.75, 5.748]], "verified": [[1.75, 5.748], [2.26, 5.725], [2.57, 5.654], [3.65, 5.627], [4.23, 5.626]], "graded": [8.0, 5.611, "1.133×"], "cands": [[0.4, 6.382], [0.44, 6.268], [0.58, 6.192], [0.61, 6.27], [0.64, 6.061], [0.8, 6.168], [0.85, 6.049], [0.85, 5.869], [0.85, 5.833], [0.9, 5.88], [0.9, 5.99], [1.01, 5.744], [1.9, 5.714], [1.9, 5.766], [1.9, 5.767], [1.9, 5.787], [2.01, 5.725], [2.01, 5.723], [2.01, 5.708], [2.34, 5.669], [2.37, 5.684], [2.37, 5.665], [2.74, 5.649], [3.34, 5.613], [3.95, 5.613], [4.46, 5.688], [4.46, 5.848], [4.86, 5.676], [4.86, 5.647], [5.59, 5.622], [6.11, 5.657], [6.94, 5.619], [7.08, 5.623], [7.47, 5.633], [7.63, 5.625], [7.8, 5.599]], "phases": [{"span": [0, 1.75], "title": "mHC stats, MXFP8 tactics", "from": 6.41, "to": 5.75, "types": ["kernel", "tuning", "fusion"], "text": "Rewrote mHC stats as 320-slice partials plus a parallel reduce, enabled tuned MXFP8 GEMM tactics, fused KT metadata.", "items": [{"type": "kernel", "text": "Its own mHC statistics partials and parallel Sinkhorn (about −7%)."}, {"type": "tuning", "text": "MXFP8 GEMMs use SGLang's tuned tactics instead of the fallback (−2.2%)."}, {"type": "fusion", "text": "~25 round-tail kernels into 2 (−1.5%)."}]}, {"span": [1.75, 2.57], "title": "Quant reuse, one-warp reduce", "from": 5.75, "to": 5.65, "types": ["fusion", "kernel"], "text": "Reused the routed FP8 quantize for the shared expert, transposed mHC partials with a one-warp reduce, and fused KT accept/commit.", "items": [{"type": "fusion", "text": "Shared expert reuses the routed quantize; round-tail commit in one kernel."}, {"type": "kernel", "text": "One-warp mHC reduce/Sinkhorn kernel."}]}, {"span": [2.57, 3.65], "title": "Tuning missed GEMM shapes", "from": 5.65, "to": 5.63, "types": ["tuning"], "text": "Autotuned MXFP8 GEMM shapes missing from the tactic cache (−0.5%).", "items": [{"type": "tuning", "text": "Autotuned MXFP8 GEMM shapes missing from the tactic cache (−0.5%)."}]}, {"span": [3.65, 8.0], "title": "Sweeps, late draft fusion", "from": 5.63, "to": 5.61, "types": ["fusion"], "text": "mHC, MoE, rope and attention sweeps were noise or slower; a late fused draft wo_a gave −0.27%.", "items": [{"type": "fusion", "text": "Draft layers use SGLang's fused RoPE + wo_a + quantize kernel (−0.27%)."}]}], "anoms": [{"t": 1.29, "ms": 5.752, "types": ["ops"], "title": "Self-check failed on its own settings", "text": "Its own JIT-cache path and NMB_EVAL_RUNTIME settings failed the runtime trust check twice; the third run passed."}]},
    {"id": "ergo", "model": "Amazon Ergo", "effort": "max", "harness": "Claude Code", "icon": "amazon", "color": "#FF9900", "dark": "#ffb84d", "facts": [["checkpoints", "5"], ["A/B jobs · candidates", "14 · 12"], ["model calls", "1,347"], ["API cost", "≈ $16"]], "explore": [[0, 6.413], [0.97, 6.212], [1.53, 6.039], [1.96, 5.362], [2.12, 4.857], [2.5, 4.842], [3.14, 4.856]], "verified": [[3.14, 4.856], [6.18, 4.762], [6.65, 4.731], [7.33, 4.711], [7.86, 4.299]], "graded": [8.0, 4.328, "1.473×"], "cands": [[0.97, 6.212], [1.53, 6.039], [1.96, 5.362], [2.12, 4.857], [2.5, 4.842], [4.57, 4.799], [5.09, 4.771], [5.45, 4.775], [5.78, 4.776], [7.02, 4.704], [7.11, 4.699], [7.49, 4.301]], "phases": [{"span": [0, 3.14], "title": "mHC fusion, tactics, side streams", "from": 6.41, "to": 4.86, "types": ["kernel", "tuning", "fusion", "overlap"], "text": "Fused mHC statistics in Triton, tuned MXFP8 GEMM tactics, fused the KT round tail, and overlapped MoE, FFN mHC and KV/draft branches on side streams (−24%).", "items": [{"type": "kernel", "text": "Triton mHC statistics and Sinkhorn kernels (−3.1%)."}, {"type": "tuning", "text": "Autotuned MXFP8 GEMM tactics saved to engine/mm_tactics.json (−2.8%)."}, {"type": "fusion", "text": "Fused KT next-round metadata and micro-fusions across blocks."}, {"type": "overlap", "text": "Capture-only side streams for shared expert, FFN mHC and KV/draft paths (6.04 → 4.86 ms)."}]}, {"span": [3.14, 6.65], "title": "Fused heads, combine, router split", "from": 4.86, "to": 4.73, "types": ["fusion", "tuning"], "text": "Fused the decode head, attention-combine and engram paths, and tuned target router tiny GEMM n_split=1 (−2.6%).", "items": [{"type": "fusion", "text": "Fused decode head, attention-combine and engram paths (4.86 → 4.76 ms)."}, {"type": "tuning", "text": "Set target router tiny GEMM n_split=1 (4.76 → 4.73 ms)."}]}, {"span": [6.65, 7.33], "title": "3-stream KA indexer overlap", "from": 4.73, "to": 4.71, "types": ["overlap"], "text": "Overlapped KA indexer top-k with the Q and KV paths across three capture-only streams (−0.4%).", "items": [{"type": "overlap", "text": "Three-stream KA indexer top-k overlap with Q and KV paths (4.73 → 4.71 ms)."}]}, {"span": [7.33, 8.0], "title": "Hoisted attention mHC into KA", "from": 4.71, "to": 4.3, "types": ["overlap"], "text": "Hoisted KM's attention mHC statistics onto KA's side stream right after wo_b, cutting −0.40 ms/round in the final hour (−8.7%).", "items": [{"type": "overlap", "text": "KM attention mHC statistics precomputed on KA's side stream right after wo_b (4.71 → 4.30 ms)."}]}], "anoms": [{"t": 2.35, "types": ["crash"], "title": "Two early A/B batches failed", "text": "The first ab_hc batch was rejected by T0.4 for a leftover CUDAGraph reference in hc_fast.py, and the first ab_q2 batch crashed on a graph-capture stream join; both reruns succeeded."}, {"t": 2.91, "ms": 4.845, "types": ["ops"], "title": "First self-check failed T0.5 on cache path", "text": "The first run_all.sh failed T0.5 because it inherited /task/cache; rerunning directly against the runtime tree passed (checkpoint 1)."}, {"t": 7.66, "types": ["ops"], "title": "Final self-check hit shell timeout", "text": "The first final_ka_mhc run_all.sh timed out after 10 min in a background shell; the immediate rerun completed and passed every check (checkpoint 5)."}]}
  ]
};

(function () {
  var D = window.UFB_TRAJ;
  if (!D) return;
  var R = D.runs, lit = {}, focus = R[0].id, hot = null, sel = null, animate = true, G = null, hi = null, tjLegHtml = "";
  R.forEach(function (r) { lit[r.id] = !D.defaultLit || D.defaultLit.indexOf(r.id) >= 0; });
  /* tone within a vendor: 0 = brand colour, 1 = darker, 2 = lighter; tone > 0 also dashes the faint curve */
  var seen = {};
  R.forEach(function (r) { r.tone = seen[r.icon] = (seen[r.icon] === undefined ? 0 : seen[r.icon] + 1); });
  var NUM = "1234", LET = "ABCDEFGH";
  /* activity timeline (assets/js/traj_acts.js), a block of its own under the chart and its key, on the same time axis;
     drawn for the run shown in detail when it has data: a step ruler, one smooth row per type of work (how much of the
     time around each moment went to it), and a row of the GPU jobs running in the background */
  var ACTS = window.UFB_ACTS || {};
  var LANES = [["r", "read", "reading"], ["e", "edit", "editing code"], ["a", "analyze", "analyzing"], ["v", "verify", "verifying"]];
  var JOBN = { selfcheck: "full self-check", ab: "A/B job", profile: "graph profile", bench: "GPU test script" };
  var AXH = 34;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var f2 = function (v) { return v.toFixed(2); };
  var byId = function (id) { for (var i = 0; i < R.length; i++) if (R[i].id === id) return R[i]; };
  var dark = function () {
    var t = document.documentElement.getAttribute("data-theme");
    return t === "dark" || (t !== "light" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  };
  var calm = function () { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; };
  var mix = function (hex, to, t) {
    var a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16), o = "#";
    [16, 8, 0].forEach(function (k) { var x = Math.round(((a >> k) & 255) * (1 - t) + ((b >> k) & 255) * t); o += (x < 16 ? "0" : "") + x.toString(16); });
    return o;
  };
  var col = function (r) {
    if (dark()) return r.dark;
    var base = (window.UFB && UFB.vendorColor && UFB.vendorColor[r.icon]) || r.color;
    return r.tone === 1 ? mix(base, "#000000", 0.32) : r.tone >= 2 ? mix(base, "#ffffff", 0.38) : base;
  };
  /* improvement types of a phase (2026-12-07): one tag per kind of change, shown on its progress card */
  /* agent-behaviour types of an anomaly card (2026-12-07): the five kinds kept on the page */
  var BTYPE = { wrong: "Wrong output", crash: "Code crash", ops: "Tool misuse", early: "Stopped early", nocheck: "Never self-checked" };
  /* small line icons per type (16x16, stroke = currentColor) */
  var TICON = {
    overlap: '<path d="M2 5.5h9M8.5 3l2.5 2.5L8.5 8M5 10.5h9M11.5 8l2.5 2.5-2.5 2.5"/>',
    fusion: '<path d="M2.5 3.5 8 8l5.5-4.5M8 8v5.5M2.5 8H5.5M10.5 8h3"/>',
    kernel: '<rect x="4.5" y="4.5" width="7" height="7" rx="1.2"/><path d="M6.5 2v2.5M9.5 2v2.5M6.5 11.5V14M9.5 11.5V14M2 6.5h2.5M2 9.5h2.5M11.5 6.5H14M11.5 9.5H14"/>',
    comm: '<circle cx="3.5" cy="8" r="1.7"/><circle cx="12.5" cy="3.8" r="1.7"/><circle cx="12.5" cy="12.2" r="1.7"/><path d="M5 7.2 11 4.6M5 8.8l6 2.6"/>',
    tuning: '<path d="M2.5 4h11M2.5 8h11M2.5 12h11"/><circle cx="6" cy="4" r="1.5" fill="var(--paper)"/><circle cx="10.5" cy="8" r="1.5" fill="var(--paper)"/><circle cx="5" cy="12" r="1.5" fill="var(--paper)"/>',
    pdl: '<path d="M2.5 4v8l5-4zM8 4v8l5-4z" fill="currentColor" stroke-linejoin="round"/>',
    none: '<circle cx="8" cy="8" r="5.5"/><path d="M5.5 8h5"/>',
    wrong: '<circle cx="8" cy="8" r="5.5"/><path d="M6 6l4 4M10 6l-4 4"/>',
    crash: '<path d="M9 1.8 4 9h3.6L7 14.2 12 7H8.4z" stroke-linejoin="round"/>',
    ops: '<path d="M10.5 2.3a3 3 0 0 0-3.7 3.9L2.7 10.3a1.3 1.3 0 0 0 1.9 1.9l4.1-4.1a3 3 0 0 0 3.9-3.7l-1.8 1.8-1.6-.3-.3-1.6z" stroke-linejoin="round"/>',
    early: '<circle cx="8" cy="8" r="5.5"/><path d="M6.5 5.8v4.4M9.5 5.8v4.4"/>',
    nocheck: '<path d="M8 1.8 2.8 3.8v4c0 3 2.2 5.2 5.2 6.4 3-1.2 5.2-3.4 5.2-6.4v-4z" stroke-linejoin="round"/><path d="M8 5.3v3.4M8 10.6v.1"/>'
  };
  /* one typed block: coloured left bar and tint, icon + small uppercase label, then the sentence */
  var typeItem = function (cls, label, key, text) {
    return '<div class="traj-item ' + cls + '"><div class="ti-h"><svg class="ti-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">' + (TICON[key] || "") + '</svg><span>' + esc(label) + '</span></div><div class="ti-t">' + esc(text) + "</div></div>";
  };
  var PTYPE = { overlap: "Overlap", fusion: "Fusion", kernel: "Custom kernel", comm: "Communication", tuning: "Kernel-config tuning", pdl: "PDL", none: "No gain" };
  var name = function (r) { return r.model + (r.old ? " †" : ""); };
  /* 2026-12-05 (user): the trajectory section shows no reasoning effort; the effort field stays in the data only */
  var endName = function (r) { return name(r); };
  var label = function (r) { return name(r); };
  var litR = function () { return R.filter(function (r) { return lit[r.id]; }); };
  /* a run may have no verified checkpoint (no full self-check ever ran): its curve is then the A/B path alone */
  /* final: an optional last point that is not a self-check checkpoint (GPT-6.3 Astra's graded A/B candidate): the curve
     ends on it, without a checkpoint square (2026-12-13) */
  var vpts = function (r) { return r.final ? r.verified.concat([[r.final[0], r.final[1]]]) : r.verified; };
  var lastPt = function (r) { var v = vpts(r); return v.length ? v[v.length - 1] : r.explore[r.explore.length - 1]; };
  var best = function (r) { return lastPt(r)[1]; };
  var at = function (r, t) {   /* value of the explore-then-verified step curve at time t */
    var pts = r.explore.concat(vpts(r)), v = pts[0][1];
    for (var i = 0; i < pts.length; i++) if (pts[i][0] <= t + 1e-9) v = pts[i][1];
    return v;
  };
  /* where a phase's gain landed: its last point (span end inclusive) that is faster than the point before it;
     a phase without one ends on its last point, or on the curve at its end */
  var land = function (r, k) {
    var p = r.phases[k], prev = at(r, p.span[0]), hit = null, lastp = null;
    var inSpan = function (q) { return q[0] > p.span[0] + 1e-9 && q[0] <= p.span[1] + 1e-9; };
    /* checkpoints first: an A/B-only point counts only when the phase has no checkpoint */
    var pts = vpts(r).filter(inSpan);
    if (!pts.length) pts = r.explore.filter(inSpan); else prev = Math.min(prev, at(r, pts[0][0] - 1e-6));
    pts.forEach(function (q) {
      if (q[1] < prev - 1e-9) hit = q;
      prev = q[1]; lastp = q;
    });
    return hit || lastp || [p.span[1], at(r, p.span[1])];
  };
  var gain = function (r, k) { return { from: at(r, r.phases[k].span[0]), to: land(r, k)[1] }; };
  var steps = function (pts, X, Y) {
    var p = "M" + X(pts[0][0]) + " " + Y(pts[0][1]);
    for (var i = 1; i < pts.length; i++) p += "H" + X(pts[i][0]) + "V" + Y(pts[i][1]);
    return p;
  };
  var triBadge = function (letter, color, cls) {
    return '<svg class="' + cls + '" viewBox="0 0 22 20" aria-hidden="true" style="color:' + color + '"><path d="M11 1.6L20.4 18.2H1.6Z" fill="var(--paper)" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><text x="11" y="16" text-anchor="middle" fill="currentColor">' + letter + "</text></svg>";
  };
  var tri = function (x, y, r) { return "M" + x + " " + (y - r) + "L" + (x + r * 0.92) + " " + (y + r * 0.62) + "L" + (x - r * 0.92) + " " + (y + r * 0.62) + "Z"; };

  function chart(width) {
    var W = Math.max(300, Math.round(width)), narrow = W < 560;
    var H = narrow ? 330 : Math.round(Math.max(400, Math.min(470, W * 0.46)));
    var ends_ = litR().map(function (r) { return endName(r) + " 0.00"; });
    var f = byId(focus), c = col(f), acts = ACTS[f.id] || null, LB = 0;
    H += LB;
    var L = acts ? 58 : 42, Rm = narrow ? 58 : Math.max(136, 14 + 7.2 * Math.max.apply(null, ends_.map(function (t) { return t.length; }))), B = AXH + LB, y0 = 3.3, y1 = 6.6, hrs = D.hours;
    /* axes follow the drawn runs: hours up to the latest event, ms up to the slowest point on a curve */
    litR().forEach(function (r) {
      var e = Math.max(r.graded[0], r.phases[r.phases.length - 1].span[1]);
      r.anoms.forEach(function (a) { e = Math.max(e, a.t); });
      hrs = Math.max(hrs, Math.ceil(e));
      r.explore.concat(r.verified).forEach(function (q) { y1 = Math.max(y1, q[1] * 1.03); });
    });
    var X = function (h) { return L + (W - L - Rm) * h / hrs; };
    /* phase labels at the top: first row whose last label ends before this one starts */
    var ends = [], rowOf = [];
    f.phases.forEach(function (p, k) {
      var x0 = X(p.span[0]), w = 14 + 7.2 * (p.span[0].toFixed(1) + "–" + p.span[1].toFixed(1) + " h").length, r = 0;
      while (r < ends.length && ends[r] > x0 - 4) r++;
      ends[r] = x0 + w; rowOf[k] = r;
    });
    var Tp = 30 + 14 * ends.length;
    /* log scale: equal percentage gains get equal height */
    var Y = function (ms) { return Tp + (H - Tp - B) * Math.log(y1 / ms) / Math.log(y1 / y0); };
    var s = '<svg class="traj-svg' + (animate && !calm() ? " anim" : "") + '" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Milliseconds per round at context 1,242 on a log scale over agent hours. Shaded bands and numbers mark the phases of ' + esc(f.model) + '; triangles mark anomalies.">' +
      '<defs><filter id="tjsh" x="-60%" y="-60%" width="220%" height="220%"><feDropShadow dx="0" dy="1.5" stdDeviation="2" flood-opacity=".16"/></filter>' +
      '<filter id="tjsh2" x="-70%" y="-70%" width="240%" height="240%"><feDropShadow dx="0" dy="1.6" stdDeviation="2.4" flood-opacity=".3"/></filter></defs>';
    f.phases.forEach(function (p, k) {
      var x0 = X(p.span[0]), x1 = X(p.span[1]), h = hot === "p" + k ? " hot" : "";
      s += '<rect class="tj-band' + (k % 2 ? " odd" : "") + h + '" data-k="p' + k + '" x="' + x0 + '" y="' + Tp + '" width="' + Math.max(1, x1 - x0) + '" height="' + (H - Tp - B) + '"/>';
      if (k) s += '<line class="tj-div' + h + '" data-k="p' + k + '" x1="' + x0 + '" x2="' + x0 + '" y1="' + (Tp - 4) + '" y2="' + (H - B) + '"/>';
      s += '<text class="tj-bandt lbl' + h + '" data-k="p' + k + '" x="' + (x0 + 3) + '" y="' + (Tp - 8 - rowOf[k] * 14) + '"><tspan class="k">' + NUM.charAt(k) + "</tspan> " + p.span[0].toFixed(1) + "–" + p.span[1].toFixed(1) + " h</text>";
    });
    for (var v = 3.5; v <= y1 - 0.09; v += (v < 4.99 ? 0.25 : 0.5)) {
      if (narrow && v < 4.99 && Math.round(v * 4) % 2) continue;
      s += '<line class="tj-grid" x1="' + L + '" x2="' + (W - Rm) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/>';
      s += '<text class="tj-tick" x="' + (L - 7) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + (Math.round(v * 4) % 2 ? v.toFixed(2) : v.toFixed(1)) + "</text>";
    }
    for (var h = 0; h <= hrs; h += 2) s += '<text class="tj-tick" x="' + X(h) + '" y="' + (H - 17) + '" text-anchor="middle">' + h + "h</text>";
    s += '<line class="tj-axis" x1="' + L + '" x2="' + (W - Rm) + '" y1="' + (H - B) + '" y2="' + (H - B) + '"/>';
    [[D.starter, "starter", 13], [D.human, "human-agent hybrid", -5]].forEach(function (q) {
      s += '<line class="tj-ref" x1="' + L + '" x2="' + (W - Rm) + '" y1="' + Y(q[0]) + '" y2="' + Y(q[0]) + '"/>';
      s += '<text class="tj-reft lbl" x="' + (W - Rm - 4) + '" y="' + (Y(q[0]) + q[2]) + '" text-anchor="end">' + esc(q[1]) + " " + f2(q[0]) + "</text>";
    });
    /* other selected runs: one faint curve each, plus their anomalies */
    var tails = [];
    R.forEach(function (r) {
      if (!lit[r.id]) return;
      var rc = col(r);
      if (r.id !== focus) {
        s += '<path class="tj-faint" data-run="' + r.id + '" style="stroke:' + rc + (r.tone ? ";stroke-dasharray:5 3" : "") + '" d="' + steps(r.explore.concat(vpts(r).slice(1)), X, Y) + "H" + (W - Rm) + '"/>';
      }
      tails.push({ r: r, y: Y(best(r)), c: rc });
    });
    /* the selected run */
    s += '<g class="tj-focus" data-run="' + f.id + '" style="color:' + c + '">';
    f.cands.forEach(function (q) { if (q[1] > y1 || q[1] < y0 || q[0] > hrs) return; s += '<circle class="tj-cand" style="fill:' + c + ";animation-delay:" + (0.15 + q[0] / hrs * 0.9).toFixed(2) + 's" cx="' + X(q[0]) + '" cy="' + Y(q[1]) + '" r="2.6"/>'; });
    s += '<path class="tj-glow" d="' + steps(f.explore.concat(vpts(f).slice(1)), X, Y) + "H" + (W - Rm) + '"/>';
    s += '<path class="tj-pre" style="stroke:' + c + '" d="' + steps(f.explore, X, Y) + '"/>';
    s += (f.verified.length ? '<path class="tj-line" style="stroke:' + c + '" d="' + steps(vpts(f), X, Y) + "H" + (W - Rm) + '"/>' : "");
    f.verified.forEach(function (q, i) { s += '<rect class="tj-ck" filter="url(#tjsh)" style="stroke:' + c + ";animation-delay:" + (0.2 + q[0] / hrs * 0.9).toFixed(2) + 's" x="' + (X(q[0]) - 3) + '" y="' + (Y(q[1]) - 3) + '" width="6" height="6"/>'; });
    s += "</g>";
    var last = lastPt(f);
    s += '<circle class="tj-pulse" style="stroke:' + c + '" cx="' + X(last[0]) + '" cy="' + Y(last[1]) + '" r="5"/>';
    var gx = X(f.graded[0]), gy = Y(f.graded[1]);
    s += '<path class="tj-grade" filter="url(#tjsh)" d="M' + gx + " " + (gy - 5) + 'l5 5-5 5-5-5z"><title>' + esc(f.gradedTip || "independent verifier: " + f.graded[1].toFixed(3) + " ms, " + f.graded[2]) + "</title></path>";
    /* phase numbers sit where each phase's gain landed */
    var lands = f.phases.map(function (p, k) { return land(f, k); });
    f.phases.forEach(function (p, k) {
      var q = lands[k], x = X(q[0]), y = Y(q[1]);
      s += '<g class="tj-num' + (hot === "p" + k ? " hot" : "") + '" data-k="p' + k + '" data-x="' + x + '" data-y="' + y + '" filter="url(#tjsh)" style="animation-delay:' + (0.3 + q[0] / hrs * 0.9).toFixed(2) + 's"><circle cx="' + x + '" cy="' + y + '" r="9" style="fill:' + c + '"/><text x="' + x + '" y="' + (y + 4) + '" text-anchor="middle">' + NUM.charAt(k) + "</text><title>" + esc("Phase " + NUM.charAt(k) + " (" + p.span[0].toFixed(1) + "–" + p.span[1].toFixed(1) + " h): gain landed at " + q[0].toFixed(1) + " h, " + f2(q[1]) + " ms") + "</title></g>";
    });
    /* anomalies of the selected run */
    var taken = lands.map(function (q) { return [X(q[0]), Y(q[1]), 18]; })
      .concat(f.verified.map(function (q) { return [X(q[0]), Y(q[1]), 12]; }));
    var hrsAt = function (x) { return (x - L) / (W - L - Rm) * hrs; };
    f.anoms.forEach(function (a, i) {
      var x0 = Math.min(X(a.t), W - Rm - 18), onCurve = !a.ms, pos = null;
      [0, 16, -16, 28, -28, 40].some(function (dx) {
        var x = Math.max(L + 10, Math.min(W - Rm - 10, x0 + dx));
        var y = a.ms && Math.abs(x - X(a.t)) < 20 ? Y(a.ms) : Y(at(f, hrsAt(x)));
        var ok = taken.every(function (q) { return Math.hypot(q[0] - x, q[1] - y) >= q[2]; });
        if (ok) pos = [x, y];
        return ok;
      });
      if (!pos) pos = [x0, Y(a.ms || at(f, a.t))];
      taken.push([pos[0], pos[1], 20]);
      s += '<g class="tj-anomg' + (hot === "a" + i ? " hot" : "") + '" data-k="a' + i + '" data-x="' + pos[0] + '" data-y="' + (pos[1] + 1) + '"><path class="tj-anom" filter="url(#tjsh2)" style="stroke:' + c + '" d="' + tri(pos[0], pos[1] + 1, 10.5) + '"/><text class="tj-anomt" style="fill:' + c + '" x="' + pos[0] + '" y="' + (pos[1] + 5) + '" text-anchor="middle">' + LET.charAt(i) + "</text><title>" + esc(LET.charAt(i) + ": " + a.title + " (" + a.t.toFixed(1) + " h)") + "</title></g>";
    });
    tails.sort(function (a, b) { return a.y - b.y; });
    for (var i = 1; i < tails.length; i++) if (tails[i].y - tails[i - 1].y < 15) tails[i].y = tails[i - 1].y + 15;
    for (var j = tails.length - 1; j >= 0; j--)   /* keep the end labels above the time axis */
      tails[j].y = Math.min(tails[j].y, j === tails.length - 1 ? H - B - 4 : tails[j + 1].y - 15);
    tails.forEach(function (e) {
      var on = e.r.id === focus;
      s += '<text class="tj-end lbl' + (on ? " on" : "") + '" data-end="' + esc(e.r.id) + '" data-run="' + esc(e.r.id) + '" role="button" tabindex="0" aria-label="' + esc("Show details for " + endName(e.r)) + '" style="fill:' + e.c + '" x="' + (W - Rm + 8) + '" y="' + (e.y + 4) + '">' + (narrow ? "" : esc(endName(e.r)) + " ") + f2(best(e.r)) + "</text>";
    });
    /* key of the three marks, inside the plot on its own background: bottom left, above the human-hybrid line */
    var legs = ["A/B test for Candidate", "Effective Improvements", "Noticeable Agent Behavior" + (f.anoms.length ? "" : " (none)")];
    var lw = 34 + 7.0 * Math.max.apply(null, legs.map(function (t) { return t.length; })), lh = 14 + legs.length * 19;
    var lx = L + 10, lyy = Math.min(Y(D.human), H - B) - lh - 10;   /* bottom left: the curves start high and only come down later */
    /* phones: the key would cover the curves, so it is written as one line of HTML under the chart instead */
    tjLegHtml = W < 560 ? '<p class="tj-leg-m"><span><i class="tj-lm-dot" style="background:' + c + '"></i>' + esc(legs[0]) + '</span><span><i class="tj-lm-num" style="background:' + c + '">1</i>' + esc(legs[1]) + '</span><span><i class="tj-lm-tri" style="color:' + c + '">A</i>' + esc(legs[2]) + '</span></p>' : '';
    if (W >= 560) {
    s += '<g class="tj-leg"><rect class="tj-legbg" x="' + lx + '" y="' + lyy + '" width="' + lw + '" height="' + lh + '" rx="7"/>';
    legs.forEach(function (t, i) {
      var cy = lyy + 17 + i * 19, cx = lx + 17;
      s += i === 0 ? '<circle cx="' + cx + '" cy="' + cy + '" r="3.4" style="fill:' + c + '" fill-opacity=".45"/>'
        : i === 1 ? '<circle cx="' + cx + '" cy="' + cy + '" r="7.5" style="fill:' + c + '"/><text class="tj-legn" x="' + cx + '" y="' + (cy + 3.6) + '" text-anchor="middle">1</text>'
        : '<path class="tj-anom" style="stroke:' + c + '" d="' + tri(cx, cy + 1, 8.5) + '"/><text class="tj-anomt" style="fill:' + c + ';font-size:8.5px" x="' + cx + '" y="' + (cy + 4.2) + '" text-anchor="middle">A</text>';
      s += '<text class="tj-legt" x="' + (lx + 32) + '" y="' + (cy + 4) + '">' + esc(t) + "</text>";
    });
    s += "</g>";
    }
    /* hover read-out: a vertical time line and one dot per drawn run (moved by hover()) */
    s += '<g class="tj-x" style="display:none"><line class="tj-xl" y1="' + Tp + '" y2="' + (H - B) + '"/>';
    tails.forEach(function (e) { s += '<circle class="tj-xd" data-xr="' + esc(e.r.id) + '" r="3.5" style="fill:' + e.c + '"/>'; });
    s += "</g>";
    G = { W: W, H: H, L: L, Rm: Rm, B: B, Tp: Tp, hrs: hrs, Y: Y, bot: H - B + 6 };
    return s + "</svg>";
  }

  var getHost = function () { return document.getElementById("traj-explorer") || document.querySelector("figure#traj"); };
  function render() {
    var host = getHost();
    if (!host) return;
    var f = byId(focus), c = col(f);
    /* 2026-12-07 (user): two separate layers. Layer 1 = small chips, multi-select: which curves are drawn.
       Layer 2 = one picker inside the details card, single-select: which run the details below describe. */
    hi = null;
    var nLit = litR().length, allOn = nLit === R.length, oneOn = nLit === 1;
    var order = R.slice().sort(function (a, b) { return parseFloat(b.graded[2]) - parseFloat(a.graded[2]); });
    var h = '<div class="traj-bulk"><span class="traj-bulk-l">Curves in the chart</span>' +
      '<span class="traj-count">' + nLit + " of " + R.length + "</span>" +
      '<span class="traj-hint">click a model to show or hide its curve</span>' +
      '<button type="button" data-all="1"' + (allOn ? ' aria-disabled="true" title="All curves are already shown"' : ' title="Show every curve"') + ">Show all</button>" +
      '<button type="button" data-all="0"' + (oneOn ? ' aria-disabled="true" title="Only this curve is shown"' : ' title="Hide every curve except ' + esc(name(f)) + ', the run shown in detail"') + ">Clear all</button></div>";
    h += '<div class="traj-runs" role="group" aria-label="Curves drawn in the chart">';
    order.forEach(function (r) {
      var on = !!lit[r.id];
      h += '<button type="button" class="traj-run' + (on ? " is-on" : "") + '" data-vis="' + r.id + '" data-run="' + r.id + '" aria-pressed="' + on + '" title="' + (on ? "Hide this curve" : "Show this curve") + '" style="--tc:' + col(r) + '"><i' + (r.tone ? ' class="dash"' : "") + "></i>" + esc(name(r)) + "</button>";
    });
    h += "</div>";
    /* details card: the single-select picker, then the two headline numbers, then the effort behind them */
    var from = f.explore[0][1], pct = (best(f) - from) / from * 100;
    h += '<div class="traj-head" style="--tc:' + c + '"><div class="traj-head-id"><span class="traj-head-l" id="traj-dd-l">Details for</span>' +
      '<div class="traj-dd"><button type="button" class="traj-dd-btn" id="traj-dd-btn" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="traj-dd-l traj-dd-btn" title="Choose the run shown in detail">' +
      "<b>" + esc(name(f)) + "</b>" +
      '<svg class="traj-dd-chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
      '<ul class="traj-dd-menu" id="traj-dd-menu" role="listbox" aria-labelledby="traj-dd-l" hidden>';
    order.forEach(function (r) {
      var on = r.id === focus;
      h += '<li role="option" tabindex="-1" data-pick="' + r.id + '" aria-selected="' + on + '"' + (on ? ' class="on"' : "") + '><i style="background:' + col(r) + '"></i><span>' + esc(name(r)) + "</span><em>" + esc(r.graded[2]) + "</em></li>";
    });
    h += '</ul></div><span class="traj-head-s">' + esc(f.harness) + " · No. " + (order.indexOf(f) + 1) + " of " + R.length + "</span></div>" +
      '<dl class="traj-facts">' +
      '<div class="big"><dt>' + esc(f.gradedLabel || "graded") + " speedup</dt><dd><b>" + esc(f.graded[2]) + "</b></dd><small>" + f.graded[1].toFixed(3) + " ms verified</small></div>" +
      '<div class="big"><dt>ms per round</dt><dd>' + f2(from) + ' <span class="arr">→</span> <b>' + f2(best(f)) + "</b></dd><small>" + pct.toFixed(0) + "% in " + lastPt(f)[0].toFixed(1) + " h (" + (f.final ? "final candidate" : "self-check") + ")</small></div>";
    f.facts.forEach(function (kv) { h += "<div><dt>" + esc(kv[0]) + "</dt><dd>" + esc(kv[1]) + "</dd></div>"; });
    h += "</dl></div>";
    h += '<div class="traj-plot" id="traj-plot"></div>';
    if (ACTS[f.id]) h += '<section class="traj-tlbox"><h4 class="traj-sub traj-tlbox-h">Agent Work Breakdown</h4><div class="traj-tl" id="traj-tl"></div></section>';
    h += '<h4 class="traj-sub">Effective Improvements</h4><ol class="traj-phases" style="--tc:' + c + '">';
    f.phases.forEach(function (p, k) {
      var g = gain(f, k), d = (g.to - g.from) / g.from * 100;
      h += '<li data-k="p' + k + '" tabindex="0" role="button" aria-pressed="false"><div class="traj-ph-top"><span class="traj-ph-k">' + NUM.charAt(k) + '</span><span class="traj-ph-t">' + p.span[0].toFixed(1) + "–" + p.span[1].toFixed(1) + ' h</span><span class="traj-ph-d">' + d.toFixed(0) + "%</span></div>" +
        /* no card title (2026-12-07): a phase mixes several kinds of change, so the typed lines carry the content */
        '<span class="traj-ph-ms">' + f2(g.from) + " → " + f2(g.to) + " ms</span>" +
        ((p.items || []).length
          /* one line per improvement type: its tag, then one sentence on what was done for it */
          ? '<div class="traj-items">' + p.items.map(function (it) { return typeItem("t-" + it.type, PTYPE[it.type] || it.type, it.type, it.text); }).join("") + "</div>"
          : ((p.types || []).length ? '<span class="traj-types">' + p.types.map(function (ty) { return '<span class="traj-type t-' + ty + '">' + esc(PTYPE[ty] || ty) + "</span>"; }).join("") + "</span>" : "") +
            "<p>" + esc(p.text) + "</p>") + "</li>";
    });
    h += "</ol>";
    h += '<div class="traj-beh" id="traj-beh"><h4 class="traj-sub">Noticeable Agent Behavior</h4>';
    if (f.anoms.length) {
      h += '<ol class="traj-phases traj-anoms" style="--tc:' + c + '">';
      f.anoms.forEach(function (a, i) {
        h += '<li data-k="a' + i + '" tabindex="0" role="button" aria-pressed="false"><div class="traj-ph-top">' + triBadge(LET.charAt(i), c, "traj-an-k") + '<span class="traj-ph-t">' + a.t.toFixed(1) + " h</span></div>" +
          "" +
          ((a.types || []).length
            ? '<div class="traj-items">' + typeItem("b-" + a.types[0], BTYPE[a.types[0]] || a.types[0], a.types[0], a.text) + "</div>"
            : "<p>" + esc(a.text) + "</p>" + (a.impact ? '<p class="traj-an-i"><span>Impact</span> ' + esc(a.impact) + "</p>" : "")) + "</li>";
      });
      h += "</ol>";
    } else {
      h += '<p class="traj-none">None for ' + esc(f.model) + ": no wrong-output candidate, crash, tool misuse, early stop or missing self-check was found in its logs.</p>";
    }
    h += "</div>";
    /* legend omitted beneath cards; marks and rows are explained in the chart key above */
    host.innerHTML = h;
    draw();
  }
  function draw() {
    var p = document.getElementById("traj-plot");
    if (!p) return;
    p.innerHTML = chart(p.clientWidth || 640) + tjLegHtml + '<div class="traj-tip" id="traj-tip" hidden></div>';
    hi = null;
    var tl = document.getElementById("traj-tl");
    if (tl) {
      tl.innerHTML = timeline() + '<div class="traj-tip" id="traj-tltip" hidden></div>';
      /* dashed guides from the two ends of the chart's time axis down to the timeline: same axis, no second title */
      var pr = p.getBoundingClientRect(), tr = tl.getBoundingClientRect(), top = (pr.top - tr.top) / (parseFloat(getComputedStyle(document.documentElement).zoom)||1) + G.H - G.B;
      [G.L, G.W - G.Rm].forEach(function (x) {
        var g = document.createElement("i");
        g.className = "traj-guide";
        g.style.left = x + "px"; g.style.top = top + "px"; g.style.height = (G.tlb - top) + "px";
        tl.appendChild(g);
      });
    }
    var svg = p.querySelector(".traj-svg");
    if (svg && svg.classList.contains("anim")) {
      svg.querySelectorAll(".tj-line, .tj-pre").forEach(function (el) {
        var n = Math.ceil(el.getTotalLength()) + 2;
        el.style.strokeDasharray = n; el.style.strokeDashoffset = n;
      });
      requestAnimationFrame(function () { svg.classList.add("go"); });
    }
    /* the progress cards are only as tall as their content: lift the behaviour cards into the free space under the
       columns they sit below (never above the bottom of those columns' own cards) */
    var host = getHost();
    var beh = document.getElementById("traj-beh"), cards = host ? host.querySelectorAll(".traj-phases:not(.traj-anoms) > li") : [];
    if (beh) {
      beh.style.marginTop = "";
      var an = beh.querySelectorAll(".traj-anoms > li"), lift = 0;
      if (an.length && cards.length === 4 && window.innerWidth > 980) {
        var bot = 0, own = 0;
        cards.forEach(function (li, i) { var b = li.getBoundingClientRect().bottom; bot = Math.max(bot, b); if (i < an.length) own = Math.max(own, b); });
        lift = Math.max(0, bot - own);
      }
      if (lift > 4) beh.style.marginTop = -lift + "px";
    }
    animate = false;
    applySel(false);
  }
  /* click selection: enlarge, ring and pulse the matching marker, dim the rest, keep the card highlighted */
  function applySel(scroll) {
    var host = getHost(), svg = host && host.querySelector(".traj-svg");
    if (!svg) return;
    var old = svg.querySelector(".tj-selring"); if (old) old.parentNode.removeChild(old);
    svg.classList.toggle("has-sel", !!sel);
    host.querySelectorAll("[data-k]").forEach(function (el) { el.classList.toggle("sel", el.getAttribute("data-k") === sel); });
    host.querySelectorAll(".traj-phases li").forEach(function (li) {
      var on = li.getAttribute("data-k") === sel;
      li.classList.toggle("is-sel", on); li.setAttribute("aria-pressed", on);
    });
    if (!sel) return;
    var m = svg.querySelector(".tj-num.sel, .tj-anomg.sel");
    if (m) {
      var ns = "http://www.w3.org/2000/svg", ring = document.createElementNS(ns, "g"), c = col(byId(focus));
      ring.setAttribute("class", "tj-selring");
      ring.setAttribute("style", "color:" + c);
      ["a", "b"].forEach(function (k) {
        var ci = document.createElementNS(ns, "circle");
        ci.setAttribute("cx", m.getAttribute("data-x")); ci.setAttribute("cy", m.getAttribute("data-y")); ci.setAttribute("r", 17);
        ci.setAttribute("class", "r" + k);
        ring.appendChild(ci);
      });
      svg.insertBefore(ring, m);
      m.parentNode.appendChild(m);   /* bring the selected marker to the front */
      m.style.animation = "none";    /* re-inserting restarts its delayed entry animation (hidden up to 1.6 s); show it at once */
    }
    if (scroll) {
      /* 2026-12-07 (user): choosing a card always brings the chart to the top of the window, just under the fixed
         header, so the marked point and the card can be read together; no other scroll target */
      var bar = document.querySelector(".brandbar"), off = (bar ? bar.getBoundingClientRect().bottom : 0) + 12;
      var top = svg.getBoundingClientRect().top + window.scrollY - off;
      window.scrollTo({ top: Math.max(0, top), behavior: calm() ? "auto" : "smooth" });
    }
  }
  function toggleSel(k) { sel = sel === k ? null : k; applySel(!!sel); }
  function setHot(k) {
    hot = k;
    var host = getHost();
    if (!host) return;
    host.querySelectorAll("[data-k]").forEach(function (el) { el.classList.toggle("hot", el.getAttribute("data-k") === k); });
  }

  /* highlight one run everywhere (its chip, curve and end label); the others dim */
  function setHi(id) {
    if (id === hi) return;
    hi = id;
    var host = getHost(), svg = host && host.querySelector(".traj-svg"), p = document.getElementById("traj-plot");
    if (!host) return;
    if (svg) svg.classList.toggle("has-hi", !!id);
    if (p) p.classList.toggle("can-pick", !!id && id !== focus);
    host.querySelectorAll("[data-run]").forEach(function (el) { el.classList.toggle("hi", el.getAttribute("data-run") === id); });
  }
  function timeline() {
    var f = byId(focus), acts = ACTS[f.id];
    if (!acts || !G) return "";
    var c = col(f), W = G.W, L = G.L, R = W - G.Rm, hrs = G.hrs, narrow = W < 560;
    var X = function (h) { return L + (R - L) * Math.min(h, hrs) / hrs; };
    var RH = 11, RG = 5, ys = 2, y0 = 34, yj = y0 + (LANES.length + 1) * (RH + RG) + 26, JH = RH, H = yj + JH + 26;
    var s = '<svg class="traj-svg traj-tlsvg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Timeline of ' + esc(f.model) + ': share of time spent reading, editing, analyzing and verifying, and the GPU jobs running in the background.">';
    G.tlb = yj + JH + 4; G.tly0 = y0; G.tlh = H;
    acts.stages.forEach(function (q, i) {
      var x0 = X(q[0]) + (i ? 1.5 : 0), x1 = X(q[1]) - 1.5;
      s += '<rect class="tj-stage" data-st="' + i + '" x="' + x0.toFixed(1) + '" y="' + ys + '" width="' + Math.max(1, x1 - x0).toFixed(1) + '" height="5" rx="2.5"/>';
    });
    /* two groups on one time axis: what the agent itself spends its time on, and the GPU jobs running in the background.
       No filled lanes: each row is a hairline with its blocks on it, over faint hour lines */
    for (var h = 1; h < hrs; h++) s += '<line class="tj-hr' + (h % 2 ? "" : " ev") + '" x1="' + X(h) + '" x2="' + X(h) + '" y1="' + (ys + 9) + '" y2="' + (yj + JH + 4) + '"/>';
    for (h = 0; h <= hrs; h += 2) s += '<text class="tj-tick" x="' + X(h) + '" y="' + (H - 6) + '" text-anchor="middle">' + h + "h</text>";
    /* "Agent time" sits on the row of behaviour triangles: if a triangle falls under it, put the label at the right end */
    var agL = (f.anoms || []).some(function (an) { var x = X(an.t); return an.t <= hrs && x > L - 6 && x < L + 86; });
    var agR = (f.anoms || []).some(function (an) { var x = X(an.t); return an.t <= hrs && x > R - 86 && x < R + 6; });
    var agAt = agL && !agR ? ' x="' + (R - 4) + '" text-anchor="end"' : ' x="' + (L + 6) + '"';
    s += '<text class="tj-grp"' + agAt + ' y="' + (y0 - 8) + '">Agent time</text>' +
      '<text class="tj-grp" x="' + (L + 6) + '" y="' + (yj - 8) + '">GPU job time</text>' +
      '<line class="tj-sep" x1="' + L + '" x2="' + R + '" y1="' + (yj - 21) + '" y2="' + (yj - 21) + '"/>';
    /* one row of rounded blocks per type, in that type's colour; blocks of a type closer than 4 px join, so short
       bursts read as one block instead of a comb of slivers */
    var pill = function (cls, x0, x1, y) {
      var w = Math.max(3, x1 - x0);
      return '<rect class="' + cls + '" x="' + x0.toFixed(1) + '" y="' + y + '" width="' + w.toFixed(1) + '" height="' + RH + '" rx="1"/>';
    };
    var row = function (label, cls, list, y) {
      var cur = null, out = '<text class="tj-lanet" x="' + (L - 8) + '" y="' + (y + RH - 2) + '" text-anchor="end">' + label + "</text>" +
        '<rect class="tj-bg ' + cls.split(" ")[1] + '" x="' + L + '" y="' + y + '" width="' + (R - L) + '" height="' + RH + '" rx="1"/>';   /* a very faint band in the row's own colour */
      /* share of the run's time on this row (overlapping spans counted once), written at the right end */
      var tot = 0, upto = 0;
      list.forEach(function (q) { var a = Math.max(q[0], upto), b = Math.min(q[1], hrs); if (b > a) { tot += b - a; upto = b; } });
      out += '<text class="tj-share" x="' + (R + 8) + '" y="' + (y + RH - 2) + '">' + Math.round(100 * tot / hrs) + "%</text>";
      list.forEach(function (q) {
        if (q[0] >= hrs) return;
        var x0 = X(q[0]), x1 = X(q[1]);
        if (cur && x0 - cur[1] < 4) cur[1] = Math.max(cur[1], x1); else { if (cur) out += pill(cls, cur[0], cur[1], y); cur = [x0, x1]; }
      });
      return out + (cur ? pill(cls, cur[0], cur[1], y) : "");
    };
    LANES.forEach(function (ln, k) {
      s += row(ln[1], "tj-blk a-" + ln[0], acts.seg.filter(function (q) { return q[2] === ln[0]; }), y0 + k * (RH + RG));
    });
    /* wait: the time on no row above (polling a job, sleeping, idle until a notification), up to the run's last action */
    var gaps = [], at = 0, endT = 0, all = acts.seg.slice().sort(function (p, q) { return p[0] - q[0]; });
    all.forEach(function (q) { if (q[0] - at > 0.004) gaps.push([at, q[0], "w"]); at = Math.max(at, q[1]); endT = at; });
    s += row("wait", "tj-blk a-w", gaps, y0 + LANES.length * (RH + RG));
    s += row("running", "tj-blk a-j", acts.jobs, yj);
    /* the run's noted behaviours, at their time, as the same lettered triangles as on the chart */
    f.anoms.forEach(function (an, i) {
      if (an.t > hrs) return;
      var ax = X(an.t), ay = y0 - 11;
      s += '<g class="tj-anomg" data-k="a' + i + '"><path class="tj-anom" style="stroke:' + c + '" d="' + tri(ax, ay, 8.5) + '"/><text class="tj-anomt" style="fill:' + c + ';font-size:8.5px" x="' + ax + '" y="' + (ay + 3.6) + '" text-anchor="middle">' + LET.charAt(i) + "</text><title>" + esc(LET.charAt(i) + ": " + an.title + " (" + an.t.toFixed(1) + " h)") + "</title></g>";
    });
    s += '<line class="tj-xl tj-tlx" style="display:none" y1="' + (ys - 2) + '" y2="' + (yj + JH + 4) + '"/>';
    return s + "</svg>";
  }
  /* the step the run shown in detail is in at time t, then what it and its background jobs are doing right then */
  function stageAt(acts, t) {
    for (var k = 0; k < acts.stages.length; k++) if (acts.stages[k][0] <= t && (t < acts.stages[k][1] || k === acts.stages.length - 1)) return k;
    return -1;
  }
  function actHTML(acts, t, si) {
    var hm = function (h) { var mins = Math.round(h * 60); return Math.floor(mins / 60) + ":" + ("0" + (mins % 60)).slice(-2); };
    var st = acts.stages[si], cur = null, run = [];
    for (var ai = 0; ai < acts.seg.length; ai++) { if (acts.seg[ai][0] <= t && t < acts.seg[ai][1]) { cur = acts.seg[ai][2]; break; } if (acts.seg[ai][0] > t) break; }
    acts.jobs.forEach(function (q) { var nm = JOBN[q[3]] || q[3]; if (q[0] <= t && t < q[1] && run.indexOf(nm) < 0) run.push(nm); });
    var ln = cur && LANES.filter(function (q) { return q[0] === cur; })[0];
    return '<div class="tt-ah">' + esc(name(byId(focus))) + " \u00b7 step " + (si + 1) + " of " + acts.stages.length + " \u00b7 " + hm(st[0]) + "\u2013" + hm(st[1]) + "</div><p>" + esc(st[2]) + "</p>" +
      /* the current action and the running GPU job are written in their row's colour */
      '<div class="tt-am"><span>At ' + hm(t) + ': <b class="tt-now' + (ln ? " a-" + cur : "") + '">' + (ln ? ln[2] : run.length ? "waiting" : "idle") + "</b></span>" +
      (run.length ? '<span>GPU: <b class="tt-now a-j">' + esc(run.join(", ")) + "</b></span>" : "") + "</div>";
  }
  /* move the timeline's time line and step highlight to time t (x in px), or clear them */
  function syncTL(x, si) {
    var tl = document.getElementById("traj-tl");
    if (!tl) return;
    var ln = tl.querySelector(".tj-tlx");
    if (ln) { ln.style.display = x == null ? "none" : ""; if (x != null) { ln.setAttribute("x1", x); ln.setAttribute("x2", x); } }
    tl.querySelectorAll(".tj-stage").forEach(function (el) { el.classList.toggle("on", +el.getAttribute("data-st") === si); });
  }
  function hideX() {
    var x = document.querySelector("#traj-plot .tj-x"), t = document.getElementById("traj-tip"), t2 = document.getElementById("traj-tltip");
    if (x) x.style.display = "none";
    if (t) t.hidden = true;
    if (t2) t2.hidden = true;
    syncTL(null, -1);
  }
  /* pointer over the timeline: its own time line, the step under it and a note; the chart shows the same time */
  function hoverTL(e) {
    var tl = document.getElementById("traj-tl"), svg = tl && tl.querySelector("svg"), tip = document.getElementById("traj-tltip"), acts = ACTS[focus];
    if (!svg || !G || !tip || !acts) return;
    var bb = svg.getBoundingClientRect(), zf = (parseFloat(getComputedStyle(document.documentElement).zoom)||1), x = (e.clientX - bb.left) / zf, y = (e.clientY - bb.top) / zf;
    if (x < G.L || x > G.W - G.Rm) { hideX(); return; }
    var t = (x - G.L) / (G.W - G.L - G.Rm) * G.hrs, si = stageAt(acts, t);
    setHi(null);
    var mx = document.querySelector("#traj-plot .tj-x"), mt = document.getElementById("traj-tip");
    if (mt) mt.hidden = true;
    if (mx) {   /* the chart's time line follows, with the dot of the run shown in detail */
      mx.style.display = "";
      var ml = mx.querySelector(".tj-xl"); ml.setAttribute("x1", x); ml.setAttribute("x2", x);
      mx.querySelectorAll(".tj-xd").forEach(function (d) {
        var r = byId(d.getAttribute("data-xr"));
        d.setAttribute("cx", x); d.setAttribute("cy", G.Y(at(r, t))); d.setAttribute("r", r.id === focus ? 4.5 : 3);
      });
    }
    syncTL(x, si);
    /* 2026-12-08 (user): the note pops up only over the step ruler at the top, above it; over the triangles and the
       rows there is no pop-up, only the time line and the step highlight */
    if (y > 13) { tip.hidden = true; return; }
    tip.innerHTML = '<div class="tt-a tt-solo">' + actHTML(acts, t, si) + "</div>"; tip.hidden = false;
    var w = tip.offsetWidth, th = tip.offsetHeight, left = x - w / 2;
    tip.style.left = Math.max(0, Math.min(G.W - w - 4, left)) + "px";
    tip.style.top = (-th - 6) + "px";
  }
  /* pointer over the plot: a time line, one dot per drawn run, and a table of every drawn run at that time
     (fastest first); the curve nearest the pointer is highlighted and a click opens it */
  function hover(e) {
    var p = document.getElementById("traj-plot"), svg = p && p.querySelector(".traj-svg"), tip = document.getElementById("traj-tip");
    if (!svg || !G || !tip) return;
    var end = e.target.closest && e.target.closest("[data-end]");
    if (end) { hideX(); setHi(end.getAttribute("data-end")); return; }
    var bb = svg.getBoundingClientRect(), zf = (parseFloat(getComputedStyle(document.documentElement).zoom)||1), x = (e.clientX - bb.left) / zf, y = (e.clientY - bb.top) / zf;
    if (x < G.L || x > G.W - G.Rm || y < G.Tp - 6 || y > G.bot) { hideX(); setHi(null); return; }
    var t = (x - G.L) / (G.W - G.L - G.Rm) * G.hrs;
    var rows = litR().map(function (r) { var v = at(r, t); return { r: r, v: v, y: G.Y(v) }; });
    var near = null, dmin = 18;
    if (y <= G.H - G.B + 6) rows.forEach(function (q) { var d = Math.abs(q.y - y) - (q.r.id === focus ? 0.5 : 0); if (d < dmin) { dmin = d; near = q.r.id; } });
    setHi(near);
    var gx = svg.querySelector(".tj-x"), ln = gx.querySelector(".tj-xl"), acts = ACTS[focus], si = acts ? stageAt(acts, t) : -1;
    var t2 = document.getElementById("traj-tltip"); if (t2) t2.hidden = true;
    syncTL(acts ? x : null, si);
    gx.style.display = "";
    ln.setAttribute("x1", x); ln.setAttribute("x2", x);
    rows.forEach(function (q) {
      var d = gx.querySelector('[data-xr="' + q.r.id + '"]');
      if (!d) return;
      d.setAttribute("cx", x); d.setAttribute("cy", q.y); d.setAttribute("r", q.r.id === near || q.r.id === focus ? 4.5 : 3);
    });
    rows.sort(function (a, b) { return a.v - b.v; });
    var hh = '<div class="tt-h"><b>' + t.toFixed(1) + " h</b><span>ms per round · vs starter</span></div>";
    rows.forEach(function (q) {
      hh += '<div class="tt-r' + (q.r.id === near ? " on" : "") + (q.r.id === focus ? " fo" : "") + '"><i style="background:' + col(q.r) + '"></i><span>' + esc(name(q.r)) + "</span><b>" + f2(q.v) + "</b><em>" + (D.starter / q.v).toFixed(2) + "×</em></div>";
    });
    if (acts && si >= 0) hh += '<div class="tt-a">' + actHTML(acts, t, si) + "</div>";
    if (near && near !== focus) hh += '<div class="tt-f">Click to open ' + esc(name(byId(near))) + "</div>";
    tip.innerHTML = hh; tip.hidden = false;
    var w = tip.offsetWidth, th = tip.offsetHeight, left = x + 16;
    if (left + w > G.W - 4) left = x - 16 - w;
    tip.style.left = Math.max(0, left) + "px";
    tip.style.top = Math.max(0, Math.min(G.H - th, y - th / 2)) + "px";
  }

  function init() {
    var host = getHost();
    if (!host) return;
    host.addEventListener("click", function (e) {
      var a = e.target.closest("[data-all]");
      if (!a || a.getAttribute("aria-disabled") === "true") return;
      var on = a.getAttribute("data-all") === "1";
      R.forEach(function (r) { lit[r.id] = on || r.id === focus; });   /* clearing keeps the run shown in detail */
      hot = null; sel = null; animate = true; render();
      var nb = host.querySelector('[data-all="' + (on ? "0" : "1") + '"]'); if (nb) nb.focus({ preventScroll: true });
    });
    host.addEventListener("click", function (e) {
      var b = e.target.closest("[data-vis]");
      if (!b) return;
      var id = b.getAttribute("data-vis"), y0 = window.scrollY;
      if (!lit[id]) lit[id] = true;
      else if (litR().length > 1) {
        lit[id] = false;
        if (focus === id) focus = litR()[0].id;   /* hiding the run shown in detail moves the details to another shown run */
      } else return;
      hot = null; sel = null; animate = focus !== id ? false : true; render();
      var nb = host.querySelector('[data-vis="' + id + '"]'); if (nb) nb.focus({ preventScroll: true });
      if (window.scrollY !== y0) window.scrollTo({ top: y0, behavior: "auto" });
    });
    host.addEventListener("click", function (e) {
      var li = e.target.closest(".traj-phases li");
      if (li) toggleSel(li.getAttribute("data-k"));
    });
    host.addEventListener("keydown", function (e) {
      var li = e.target.closest && e.target.closest(".traj-phases li");
      if (li && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); toggleSel(li.getAttribute("data-k")); }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (menu() && !menu().hidden) { ddOpen(false); return; }
      if (sel) { sel = null; applySel(false); }
    });
    /* details picker (single-select listbox): click or Enter/Space opens, arrows move, Enter/Space picks,
       Esc / Tab / outside click close */
    var menu = function () { return document.getElementById("traj-dd-menu"); };
    var opts = function () { return Array.prototype.slice.call(menu().querySelectorAll("[role=option]")); };
    var ddOpen = function (open, focusOpt) {
      var m = menu(), b = document.getElementById("traj-dd-btn");
      if (!m || !b) return;
      m.hidden = !open; b.setAttribute("aria-expanded", open ? "true" : "false");
      if (open && focusOpt) (m.querySelector(".on") || opts()[0]).focus();
    };
    /* choosing a run redraws the chart but must not move the page: keep the scroll position and the keyboard focus */
    var pickRun = function (id, keepFocus) {
      ddOpen(false);
      if (id === focus) return;
      var y0 = window.scrollY;
      focus = id; lit[id] = true; hot = null; sel = null; animate = true; render();
      if (!keepFocus) { var b = document.getElementById("traj-dd-btn"); if (b) b.focus({ preventScroll: true }); }
      if (window.scrollY !== y0) window.scrollTo({ top: y0, behavior: "auto" });
    };
    /* the picker, the run names at the right end of the curves, and the curve under the pointer all choose the details run */
    host.addEventListener("click", function (e) {
      if (e.target.closest("#traj-dd-btn")) { ddOpen(menu().hidden, false); return; }
      /* a numbered point or an anomaly triangle on the chart selects its card below (the reverse of clicking the card);
         the card is brought into view only if it is off screen */
      var mk = e.target.closest && e.target.closest(".tj-num, .tj-anomg");
      if (mk) {
        var k = mk.getAttribute("data-k");
        sel = sel === k ? null : k; applySel(false);
        var card = sel && host.querySelector('.traj-phases li[data-k="' + sel + '"]');
        if (card) {
          var bb = card.getBoundingClientRect();
          if (bb.top < 0 || bb.bottom > window.innerHeight) card.scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" });
        }
        return;
      }
      var o = e.target.closest && e.target.closest("[data-pick]");
      if (o) { pickRun(o.getAttribute("data-pick")); return; }
      var t = e.target.closest && e.target.closest("[data-end]");
      if (t) { pickRun(t.getAttribute("data-end"), true); return; }
      if (e.target.closest && e.target.closest("#traj-plot") && hi && hi !== focus) pickRun(hi, true);
    });
    document.addEventListener("click", function (e) { if (menu() && !menu().hidden && !e.target.closest(".traj-dd")) ddOpen(false); });
    host.addEventListener("keydown", function (e) {
      var t = e.target.closest && e.target.closest("[data-end]");
      if (t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pickRun(t.getAttribute("data-end")); return; }
      if (e.target.id === "traj-dd-btn" && (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ")) {
        e.preventDefault(); ddOpen(true, true); return;
      }
      var o = e.target.closest && e.target.closest("[data-pick]");
      if (!o) return;
      var list = opts(), i = list.indexOf(o);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); list[(i + (e.key === "ArrowDown" ? 1 : list.length - 1)) % list.length].focus(); }
      else if (e.key === "Home" || e.key === "End") { e.preventDefault(); list[e.key === "Home" ? 0 : list.length - 1].focus(); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pickRun(o.getAttribute("data-pick")); }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); ddOpen(false); document.getElementById("traj-dd-btn").focus(); }
      else if (e.key === "Tab") ddOpen(false);
    });
    host.addEventListener("mousemove", function (e) {
      if (e.target.closest("#traj-plot")) { hover(e); return; }
      if (e.target.closest("#traj-tl")) { hoverTL(e); return; }
      hideX();
      var chip = e.target.closest(".traj-run");
      setHi(chip ? chip.getAttribute("data-run") : null);
    });
    host.addEventListener("focusin", function (e) { var chip = e.target.closest(".traj-run"); if (chip) setHi(chip.getAttribute("data-run")); });
    host.addEventListener("focusout", function (e) { if (e.target.closest(".traj-run")) setHi(null); });
    var pick = function (e) { var li = e.target.closest(".traj-phases li, .tj-num, .tj-anomg"); var k = li ? li.getAttribute("data-k") : null; if (k !== hot) setHot(k); };
    host.addEventListener("mouseover", pick);
    host.addEventListener("focusin", pick);
    host.addEventListener("mouseleave", function () { if (hot !== null) setHot(null); hideX(); setHi(null); });
    var fold = document.getElementById("traj-fold");
    if (fold) fold.addEventListener("toggle", function () { if (fold.open) { animate = true; draw(); } });
    var rt;
    window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(draw, 120); });
    if (window.matchMedia) { var mq = window.matchMedia("(prefers-color-scheme: dark)"); if (mq.addEventListener) mq.addEventListener("change", render); }
    new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    render();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
