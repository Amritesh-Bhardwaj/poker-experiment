"""Renders the player portraits in public/avatars from the "Toon Head" avatar style.

The style is a JSON definition (shapes and colours only, no code) by Johan Melin, published in
https://github.com/dicebear/styles (src/toon-head.json) under CC BY 4.0; see public/avatars/CREDITS.md.
This script is our own small renderer for that definition: it picks one variant per part and one
colour per palette from a seeded random generator and writes plain SVG files.

    python3 scripts/render-avatars.py path/to/toon-head.json public/avatars
"""
import json, random, sys, os, html

def esc(v): return html.escape(str(v), quote=True)

def render(defn, rng, bg=None):
    colors = {}
    for name, c in defn['colors'].items():
        vals = list(c['values'])
        colors[name] = vals  # resolve lazily for notEqualTo
    chosen_colors = {}
    def color(name):
        if name in chosen_colors: return chosen_colors[name]
        c = defn['colors'][name]; vals = list(c['values'])
        for other in c.get('notEqualTo', []):
            if other not in defn['colors']: continue
            o = color(other)
            if o in vals and len(vals) > 1: vals.remove(o)
        chosen_colors[name] = rng.choice(vals); return chosen_colors[name]
    chosen = {}
    def pick(comp):
        if comp in chosen: return chosen[comp]
        c = defn['components'][comp]
        prob = c.get('probability', 100)
        if rng.random() * 100 >= prob: chosen[comp] = None; return None
        names = sorted(c['variants'])
        chosen[comp] = rng.choice(names); return chosen[comp]
    def attr_val(v):
        if isinstance(v, dict) and v.get('type') == 'color': return color(v['name'])
        return v
    def el(e):
        t = e['type']
        if t == 'component':
            v = pick(e['name'])
            if v is None: return ''
            inner = ''.join(el(x) for x in defn['components'][e['name']]['variants'][v]['elements'])
            a = ''.join(f' {k}="{esc(attr_val(x))}"' for k, x in (e.get('attributes') or {}).items())
            return f'<g{a}>{inner}</g>'
        if t == 'text': return esc(e.get('value', ''))
        a = ''.join(f' {k}="{esc(attr_val(x))}"' for k, x in (e.get('attributes') or {}).items())
        kids = ''.join(el(x) for x in e.get('children', []))
        return f'<{e["name"]}{a}>{kids}</{e["name"]}>'
    W, H = defn['canvas']['width'], defn['canvas']['height']
    body = ''.join(el(x) for x in defn['canvas']['elements'])
    root = ''.join(f' {k}="{esc(v)}"' for k, v in (defn.get('attributes') or {}).items())
    bgr = f'<rect width="{W}" height="{H}" fill="{bg}"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"{root}>{bgr}{body}</svg>', chosen, chosen_colors


# Only friendly faces at the table.
ALLOW = {'eyebrows': ['happy', 'neutral', 'raised'], 'eyes': ['happy', 'humble', 'wide', 'wink'], 'mouth': ['smile', 'laugh']}
# The 20 seeds kept out of the first 32, for a mix of faces, hair and skin tones.
KEEP = [0, 2, 3, 5, 6, 7, 8, 9, 10, 11, 15, 16, 19, 20, 21, 23, 24, 26, 27, 31]

if __name__ == '__main__':
    defn = json.load(open(sys.argv[1]))
    out = sys.argv[2]
    for k, v in ALLOW.items():
        defn['components'][k]['variants'] = {n: x for n, x in defn['components'][k]['variants'].items() if n in v}
    os.makedirs(out, exist_ok=True)
    for n, i in enumerate(KEEP, 1):
        svg, _, _ = render(defn, random.Random(f'pt-{i}'))
        open(os.path.join(out, f'p{n:02d}.svg'), 'w').write(svg)
    print('wrote', len(KEEP), 'portraits to', out)
