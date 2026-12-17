"""Build index.zh.html / details.zh.html from the English pages (html_tr.json + attr_zh.json) and
assets/js/i18n.zh.js (js_tr.json into i18n_tmpl.js). New English text shows up as "untranslated fragments":
add it to html_tr.json (or js_tr.json for script-rendered text) and re-run."""
import json, re, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE)); import frag
D = str(HERE) + '/'
ROOT = str(HERE.parent.parent) + '/'
tr = json.load(open(D + 'html_tr.json')); tr.update(json.load(open(D + 'attr_zh.json')))
def hero_fix(en, zh):
    i = en.index('<p class="question">'); j = en.index('</p>', i) + 4; p = en[i:j]
    g = lambda pat: re.search(pat, p, re.S).group(0)
    a = g(r'<span class="uf uf-a">.*?</span>'); b = g(r'<span class="uf uf-b">.*?</span>')
    mdl = g(r'<span class="q-model".*?</span>'); n = g(r'<span class="q-hl q-night">.*?</span>'); d = g(r'<span class="q-hl q-day">.*?</span>')
    newp = '<p class="question">Agent 能否在 ' + n + ' 内为 ' + mdl + ' 打造 ' + a + b + ' 的推理引擎，甚至在 ' + d + ' 内击败人类 SOTA？</p>'
    k = zh.index('<p class="question">'); l = zh.index('</p>', k) + 4
    return zh[:k] + newp + zh[l:]
for name, zhname in [('index.html', 'index.zh.html'), ('details.html', 'details.zh.html')]:
    en = open(ROOT + name).read()
    zh, miss = frag.inject(en, tr)
    # attributes inside inline tags of translated fragments
    def tagfix(m):
        t = m.group(0)
        if t.startswith('</') or t.startswith('<!--'): return t
        return frag.ATTR.sub(lambda a: '%s="%s"' % (a.group(1), tr[a.group(2)].replace('"', '&quot;')) if frag.attr_ok(t, a.group(1), a.group(2)) and a.group(2) in tr else a.group(0), t)
    zh = re.sub(r'<script\b.*?</script>|<style\b.*?</style>|<[^>]+>', lambda m: m.group(0) if m.group(0).startswith(('<script', '<style')) else tagfix(m), zh, flags=re.S)
    if name == 'index.html': zh = hero_fix(en, zh)
    zh = zh.replace('<html lang="en"', '<html lang="zh-CN"', 1)
    zh = re.sub(r'href="(index|details)\.html', r'href="\1.zh.html', zh)
    # language switch: 中文 active here, EN links back to the English page
    zh = re.sub(r'<span class="lang-sw"[^>]*>.*?</span>', lambda m: '<span class="lang-sw" role="group" aria-label="语言"><a href="%s" hreflang="en" lang="en">EN</a><a class="on" href="%s" hreflang="zh-CN" aria-current="true">中文</a></span>' % (name, zhname), zh, count=1, flags=re.S)
    # i18n runtime (dictionary + observer) before main.js
    zh = re.sub(r'(<script defer src="assets/js/data\.js\?v=\d+"></script>)', r'<script src="assets/js/i18n.zh.js?v=12"></script>\n\1', zh, count=1)
    open(ROOT + zhname, 'w').write(zh)
    print(zhname, 'untranslated fragments:', len(miss))

# runtime dictionary for script-rendered text
d = json.load(open(D + 'js_tr.json')); d["Agent@xt"] = "8h Agent"; d["for the 8-hour run →"] = "→"
d.update(json.load(open(D + 'js_tr_astra63.json')))   # GPT-6.3 Astra trajectory text (2026-12-13)
d.update(json.load(open(D + 'js_tr_dpsk1214.json')))   # DeepSeek V4.1 Flash 1214 trajectory text (2026-12-15)
d.update(json.load(open(D + 'js_tr_beat_human.json')))   # 24 h vs 54 human days figure, beat_human.js (2026-12-15)
d.update({"Run time →": "运行时长 →", "Cumulative agent time": "累计求解时间",
          "Independent verifier passed": "独立评测通过", "Checkpoint passed 11/11": "快照独立评测 11/11 通过", "T1.4 waived": "T1.4 获豁免",
          "After 24 hours@hl": "24 小时后", "Astra and Neon@hl": "Astra 和 Neon", "beat human SOTA@hl": "超过人类 SOTA"})
d.update({"Clear boundary between @hl": "清晰的分界：", "closed-source@hl": "闭源", "&amp; @hl": "与 ", "open-source@hl": "开源", "!@hl": "！", "Agent fully automated@hl": "Agent 全自动", "beats human SOTA@hl": "击败人类 SOTA", "Clear boundary: @hl": "分界清晰：", "closed@hl": "闭源", "vs @hl": "vs ", "open@hl": "开源"})   # highlight notes (scatterPlain)   # chart x-axis title only; plain "Agent" elsewhere stays "Agent"
open(ROOT + 'assets/js/i18n.zh.js', 'w').write(open(D + 'i18n_tmpl.js').read().replace('__DICT__', json.dumps(d, ensure_ascii=False)))
