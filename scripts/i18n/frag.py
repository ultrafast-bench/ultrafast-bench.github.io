"""Split an HTML file into translatable fragments: maximal runs of text + inline tags between block boundaries.
extract: writes {id: fragment} ; inject: replaces fragments with translations."""
import re, json, sys, hashlib
INLINE = set('a b strong em i mark span code sup sub small abbr br kbd u s q cite time var tspan wbr'.split())
SKIPBLOCK = set('script style pre code kbd'.split())   # whole element left untouched
TOK = re.compile(r'(<!--.*?-->|<[^>]+>)', re.S)
def tagname(t):
    m = re.match(r'</?\s*([a-zA-Z0-9]+)', t); return m.group(1).lower() if m else None
def tokens(s): return [t for t in TOK.split(s) if t != '']
def units(s):
    """yield (start_idx, end_idx_exclusive, is_fragment) over token list"""
    toks = tokens(s); out = []; i = 0; skip = None; run = []
    def flush():
        if run:
            out.append(('F', run[:])); run.clear()
    for t in toks:
        if skip:
            out.append(('K', [t]))
            if t.startswith('</') and tagname(t) == skip: skip = None
            continue
        if t.startswith('<!--'):
            flush(); out.append(('K', [t])); continue
        if t.startswith('<'):
            n = tagname(t)
            if n in ('script', 'style', 'pre') and not t.startswith('</'):
                flush(); out.append(('K', [t]))
                if not t.endswith('/>'): skip = n
                continue
            if n in INLINE:
                run.append(t); continue
            flush(); out.append(('K', [t])); continue
        run.append(t)
    flush()
    return out
def needs(frag):
    txt = re.sub(r'<code\b.*?</code>', '', frag, flags=re.S)
    txt = re.sub(r'<[^>]+>', '', txt)
    return bool(re.search(r'[A-Za-z]{2}', txt))
def split_ws(frag):
    m = re.match(r'^(\s*)(.*?)(\s*)$', frag, re.S); return m.group(1), m.group(2), m.group(3)
ATTR = re.compile(r'\b(title|aria-label|alt|placeholder|content|data-tip)="([^"]*)"')
def attr_ok(tag, name, val):
    if name == 'content' and not re.search(r'name="(description|twitter:description|og:description)"|property="og:(title|description)"|name="twitter:title"', tag): return False
    return bool(re.search(r'[A-Za-z]{2}', val)) and not val.startswith(('http', '#', 'assets/'))
def collect(s):
    segs = {}
    for kind, run in units(s):
        if kind == 'F':
            frag = ''.join(run); a, core, b = split_ws(frag)
            if core and needs(core): segs[core] = 1
        else:
            t = run[0]
            if t.startswith('<') and not t.startswith('</'):
                for m in ATTR.finditer(t):
                    if attr_ok(t, m.group(1), m.group(2)): segs[m.group(2)] = 1
    return list(segs)
def inject(s, tr):
    out = []; miss = set()
    for kind, run in units(s):
        if kind == 'F':
            frag = ''.join(run); a, core, b = split_ws(frag)
            if core and needs(core):
                if core in tr: out.append(a + tr[core] + b); continue
                miss.add(core)
            out.append(frag)
        else:
            t = run[0]
            if t.startswith('<') and not t.startswith('</'):
                def rp(m):
                    v = m.group(2)
                    if attr_ok(t, m.group(1), v):
                        if v in tr: return '%s="%s"' % (m.group(1), tr[v].replace('"', '&quot;'))
                        miss.add(v)
                    return m.group(0)
                t = ATTR.sub(rp, t)
            out.append(t)
    return ''.join(out), miss
if __name__ == '__main__':
    if sys.argv[1] == 'extract':
        allsegs = {}
        for f in sys.argv[3:]:
            for x in collect(open(f).read()): allsegs[x] = 1
        json.dump(list(allsegs), open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
        print(len(allsegs), sum(len(x) for x in allsegs))
