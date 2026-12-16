"""Edit js/texts.js by key from a JSON list of operations.

Usage: python3 tools/tedit.py ops.json
  ["set", key, text]                  replace a text
  ["del", key]                        remove a text
  ["add", afterKey, key, where, text] add a new text after an existing key
"""
import re, sys, json
import os
P=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'js', 'texts.js')
src=open(P,encoding='utf-8').read()
def esc(s): return s.replace("\\","\\\\").replace("'","\\'")
def line_re(k): return re.compile(r"^(    \['"+re.escape(k)+r"', '(?:[^'\\]|\\.)*', ')((?:[^'\\]|\\.)*)('\],\n)", re.M)
def set_(k,v):
    global src
    r=line_re(k); m=r.search(src)
    if not m: sys.exit('missing '+k)
    src=src[:m.start()]+m.group(1)+esc(v)+m.group(3)+src[m.end():]
def delete(k):
    global src
    r=line_re(k); m=r.search(src)
    if not m: sys.exit('missing '+k)
    src=src[:m.start()]+src[m.end():]
def add(after,k,where,v):
    global src
    if line_re(k).search(src): sys.exit('exists '+k)
    m=line_re(after).search(src)
    if not m: sys.exit('missing '+after)
    src=src[:m.end()]+f"    ['{k}', '{esc(where)}', '{esc(v)}'],\n"+src[m.end():]
ops=json.load(open(sys.argv[1],encoding='utf-8'))
for op in ops:
    {'set':lambda o:set_(o[1],o[2]),'del':lambda o:delete(o[1]),'add':lambda o:add(o[1],o[2],o[3],o[4])}[op[0]](op)
open(P,'w',encoding='utf-8').write(src)
print('ok',len(ops))
