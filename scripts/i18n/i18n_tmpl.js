/* Ultrafast-Bench, Chinese pages: dictionary for text the scripts render (charts, tables, trajectory explorer).
   main.js looks strings up directly (T()); everything else is swapped in by a MutationObserver on exact matches,
   plus a few patterns for strings the scripts compose. Generated 2026-12-11. */
(function () {
  var D = window.UFB_ZH = __DICT__;
  var R = [
    [/^Milliseconds per round at context 1,242 on a log scale over agent hours\. Shaded bands and numbers mark the phases of (.+); triangles mark anomalies\.$/, "上下文 1,242 下每轮毫秒数（对数刻度）随 Agent 时长的变化。阴影带和编号标出 $1 的各阶段，三角形标记异常。"],
    [/^Timeline of (.+): share of time spent reading, editing, analyzing and verifying, and the GPU jobs running in the background\.$/, "$1 的时间线：阅读、编辑、分析、验证各占的时间，以及后台运行的 GPU 任务。"],
    [/^None for (.+): no wrong-output candidate, crash, tool misuse, early stop or missing self-check was found in its logs\.$/, "$1：日志中未发现错误输出候选、崩溃、工具误用、提前停止或缺失自检。"],
    [/^With the Skill · verifier: (.+)$/, "使用加速 Skill · verifier：$1"],
    [/^Without the Skill · verifier: (.+)$/, "不使用加速 Skill · verifier：$1"],
    [/^(.+) · No\. (\d+) of (\d+)$/, function (m) { return (tr(m[1]) || m[1]) + " · 第 " + m[2] + " 名（共 " + m[3] + "）"; }],
    [/^([\d.]+) ms verified$/, "已验证 $1 ms"],
    [/^-(\d+)% in ([\d.]+) h \(self-check\)$/, "$2 h 内降低 $1%（自检）"],
    [/^-(\d+)% in ([\d.]+) h \(final candidate\)$/, "$2 h 内降低 $1%（最终候选）"],
    [/^Phase (\d+) \(([^)]+)\): gain landed at ([\d.]+) h, ([\d.]+) ms$/, "阶段 $1（$2）：$3 h 时达到 $4 ms"],
    [/^([A-Z]): (.+) \(([\d.–]+) h\)$/, function (m) { return m[1] + "：" + (tr(m[2]) || m[2]) + "（" + m[3] + " h）"; }],
    [/^(\d+)\. ([\d.–]+) h — (.+)$/, function (m) { return m[1] + ". " + m[2] + " h — " + (tr(m[3]) || m[3]); }],
    [/^(\d+)\. (.+) \(([\d.–]+) h\)$/, function (m) { return m[1] + ". " + (tr(m[2]) || m[2]) + "（" + m[3] + " h）"; }],
    [/^Show details for (.+)$/, "查看 $1 的详情"],
    [/^Hide every curve except (.+), the run shown in detail$/, "只保留 $1（当前详细展示的运行）的曲线"],
    [/^starter ([\d.]+)( ms)?$/, "任务起点 $1$2"],
    [/^human-agent hybrid ([\d.]+)$/, "人机协作 $1"],
    [/^independent verifier: (.+)$/, "独立 verifier：$1"],
    [/^(\d+) of (\d+)$/, "第 $1 / 共 $2"],
    [/^(.+) · (high|medium|max|xhigh|low) · (proprietary|open-weight)$/, function (m) { return m[1] + " · " + m[2] + " · " + (m[3] === "proprietary" ? "闭源" : "开源权重"); }],
    [/^(.+) · (proprietary|open-weight)$/, function (m) { return m[1] + " · " + (m[2] === "proprietary" ? "闭源" : "开源权重"); }],
    [/^X axis metric: (.+)\. Change it$/, function (m) { return "横轴指标：" + (tr(m[1]) || m[1]) + "，点击切换"; }],
    [/^Design (\d) · (.+)$/, function (m) { return "设计 " + m[1] + " · " + (tr(m[2]) || m[2]); }],
    [/^Design (\d), (.+): read the section$/, function (m) { return "设计 " + m[1] + "：" + (tr(m[2]) || m[2]) + "，查看该节"; }],
    [/^Read more below: (.+)$/, function (m) { return "下文详解：" + (tr(m[1]) || m[1]); }],
    [/^(·\s*)?(Oct|Nov|Dec) (\d{1,2})$/, function (m) { return (m[1] || "") + { Oct: 10, Nov: 11, Dec: 12 }[m[2]] + "月" + m[3] + "日"; }]
  ];
  function tr(s) {
    if (D[s]) return D[s];
    for (var i = 0; i < R.length; i++) { var m = s.match(R[i][0]); if (m) return typeof R[i][1] === "function" ? R[i][1](m) : s.replace(R[i][0], R[i][1]); }
    return null;
  }
  window.UFB_ZH_T = function (s) { return tr(s) || s; };
  var EL = [[".abl-rsumm", /^Cutting cold weight loads/, '将冷加载权重耗时缩短 <strong>4.2×</strong>（3.0 h → 0.7 h），Agent 可以多测试 <strong>7×</strong> 的变体（15 → 105），并借助本地自检达到 <strong>1.421×</strong>（对比 <strong>1.284×</strong>）。']];
  function elems(root) {
    if (!root.querySelectorAll) return;
    EL.forEach(function (e) { (root.matches && root.matches(e[0]) ? [root] : []).concat([].slice.call(root.querySelectorAll(e[0]))).forEach(function (x) { if (e[1].test(x.textContent.trim())) x.innerHTML = e[2]; }); });
  }
  var SKIP = "script,style,code,pre,.lang-sw,[data-no-i18n]";
  function textNode(n) {
    var v = n.nodeValue; if (!v || !/[A-Za-z]{2}/.test(v)) return;
    var p = n.parentElement; if (!p || p.closest(SKIP)) return;
    var m = v.match(/^(\s*)([\s\S]*?)(\s*)$/), t = tr(m[2].replace(/\s+/g, " "));
    if (t && t !== m[2]) n.nodeValue = m[1] + t + m[3];
  }
  function attrs(el) {
    ["title", "aria-label", "placeholder"].forEach(function (a) {
      var v = el.getAttribute && el.getAttribute(a); if (!v || !/[A-Za-z]{2}/.test(v)) return;
      var t = tr(v.trim()); if (t && t !== v) el.setAttribute(a, t);
    });
  }
  function walk(root) {
    if (root.nodeType === 3) { textNode(root); return; }
    if (root.nodeType !== 1 || (root.closest && root.closest(SKIP))) return;
    elems(root); attrs(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT), n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) textNode(n); else if (!n.closest(SKIP)) attrs(n); }
  }
  var mo = new MutationObserver(function (ms) {
    ms.forEach(function (m) {
      if (m.type === "characterData") textNode(m.target);
      else if (m.type === "attributes") attrs(m.target);
      else m.addedNodes.forEach(walk);
    });
    mo.takeRecords();
  });
  function start() { walk(document.body); mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["title", "aria-label"] }); }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
