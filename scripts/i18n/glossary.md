# Translation rules (English -> Simplified Chinese) for the Ultrafast-Bench project page

Audience: ML systems / inference engineers. Style: concise, natural technical Chinese (like a good Chinese tech blog), not word-by-word.

Keep in English exactly as written: product, model, company, repo and tool names (Ultrafast-Bench, SGLang, NaiveRT, DeepSeek-V4.1-Flash, Gemini 4 Neon, Claude Code, Codex, Harbor, Modal, Docker, KernelBench, sgl-nvidia-mega, megakernel-zoo, PyTorch, CUDA, Triton, FP8, NVFP4, MoE, RoPE, PDL, A/B, TP, DSpark, etc.), units and numbers (TPS, ms, h, $, ×, %, 1K–128K), code, file names, commands, URLs, commit hashes, citation markers like [12].

Glossary (use consistently — keep standard ML/infra English terms untranslated where Chinese systems engineers naturally use English):
- agent -> Agent ; coding agent -> Coding Agent ; human-agent / human-agent hybrid -> 人机协作
- human expert(s) -> 人类专家 ; current SOTA -> 当前 SOTA ; initial -> 初版
- harness -> harness (never add "（智能体框架）")
- benchmark -> Benchmark / benchmark (keep "为基准" only in idiomatic "as a reference") ; microbenchmark -> microbenchmark ; leaderboard -> 排行榜 ; task -> 任务
- inference engine -> 推理引擎 ; runtime -> runtime ; kernel -> kernel ; megakernel -> megakernel ; fusion/fuse -> 融合
- low-latency -> 低延迟 ; ultrafast -> 超高速 (in definition/prose explaining the word) or Ultrafast (in product/mode/section names)
- single-stream / batch-1 -> 单流 / batch-1 ; decode -> decode ; decode round -> decode round ; speculative decoding -> 投机解码 ; context -> 上下文
- speedup -> 加速比 ; throughput -> 吞吐 ; latency -> 延迟
- starter / starting point -> starter (never repeat "起点（starter）") ; frozen runtime -> 冻结的 runtime ; persistent runtime -> 常驻 runtime
- verifier -> verifier ; self-check -> 自检 ; correctness test -> 正确性测试 ; tolerance -> 容差
- reward hacking -> reward hacking (never "奖励投机") ; anti-hacking -> 反作弊
- trajectory -> 轨迹 ; checkpoint -> checkpoint ; candidate -> 候选 ; ablation -> 消融
- side stream -> side stream (never "侧流") ; round tail -> round tail ; draft layer/head/token -> draft 层 / draft head / draft token ; prompt -> prompt ; held-out prompt -> held-out prompt
- model endpoint -> 模型 endpoint ; proxy (network) -> proxy ; proxy (metric) -> 代理指标 ; RSI for infra -> RSI for Infra ; wall-clock time -> wall-clock 时间
- Pareto frontier -> Pareto frontier ; closed-source -> 闭源 ; open-weights / open-source -> 开源权重 / 开源
- frontier models -> 前沿模型 ; budget -> 预算 ; cost -> 成本 ; output tokens -> 输出 token ; model calls -> 模型调用
- Related work -> 相关工作 ; Acknowledgements -> 致谢 ; Work in progress -> 进行中 ; FAQ question titles stay as questions

Markup rules (critical):
- Input strings may contain HTML tags (<a ...>, <b>, <span class="...">, <code>, <mark>, <sup>, <br>, <i ...></i>, etc.) and HTML entities (&amp; &lt; &gt; &quot; &#x...;).
- Copy every tag EXACTLY (same tag names, same attributes and attribute values, same count). You may move a whole tag pair with its translated text to fit Chinese word order, but never drop, add, rename or edit tags or attributes.
- Text inside <code>...</code> stays unchanged. Keep entities as entities.
- Do not add or remove leading/trailing spaces. Chinese text needs no spaces between Chinese characters; keep a space between Chinese and adjacent English words/numbers only where it reads naturally.
- If a string has nothing to translate (only names/numbers), return it unchanged.
