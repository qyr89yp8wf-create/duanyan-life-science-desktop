"""tokens.json 生成 desktop/v3-tokens.css。改颜色只改 JSON。"""
import json,os
H=os.path.dirname(os.path.abspath(__file__)); t=json.load(open(H+'/tokens.json')); P=t['primitive']; n=lambda s:s.replace('/','-').replace(' ','-').lower()
o=['/* 由 design/v3/tokens.py 生成，请改 tokens.json */',':root{']
o+=[f' --v3-{n(k)}:{v};' for k,v in P.items()]+[f' --v3-{n(k)}:var(--v3-{n(v)});' for k,v in t['semantic'].items()]
o+=[f' --v3-space-{k}:{v}px;' for k,v in t['space'].items()]+[f' --v3-gap-{k}:{v}px;' for k,v in t['gap'].items()]+[f' --v3-radius-{k}:{v}px;' for k,v in t['radius'].items()]+[f' --v3-size-{k}:{v}px;' for k,v in t['size'].items()]
o+=[f' --v3-type-{n(k)}:{w} {s}px/{l}px var(--sans);' for k,(s,l,w,_) in t['type'].items()]
o+=[f' --v3-{k}:{v};' for k,v in t['material'].items()]+[f' --v3-shadow-{k}:{v};' for k,v in t['shadow'].items()]+[' --v3-shadow-rest:var(--v3-shadow-glass);','}']
open(H+'/../../desktop/v3-tokens.css','w').write('\n'.join(o)+'\n')
def L(h): c=[int(h[i:i+2],16)/255 for i in(1,3,5)]; c=[x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]; return .2126*c[0]+.7152*c[1]+.0722*c[2]
def cr(a,b): a,b=sorted((L(P[a]),L(P[b])),reverse=True); return (a+.05)/(b+.05)
for a,b,m in [('ink/500','mist/200',4.5),('ink/500','mist/300',4.5),('ink/700','mist/200',4.5),('blue/700','mist/200',4.5),('blue/600','mist/50',4.5),('ink/950','ice/50',4.5),('ink/500','ice/100',4.5),('ink/500','ice/200',4.5),('blue/700','ice/200',4.5),('ink/950','ink/50',4.5),('ink/700','ink/50',4.5),('ink/500','ink/50',4.5),('ink/500','ink/100',4.5),('ink/500','blue/50',4.5),('ink/500','ice/150',4.5),('blue/700','ice/150',4.5),('blue/700','blue/50',4.5),('blue/600','ink/50',4.5),('blue/600','ink/0',4.5),('red/700','red/50',4.5),('red/700','ink/50',4.5),('amber/700','amber/50',4.5),('green/700','green/50',4.5),('ink/0','blue/800',4.5),('ink/400','ink/0',2.9),('red/500','ink/0',3),('data/1','ink/0',3)]:
    r=cr(a,b); print('OK ' if r>=m else 'LOW',f'{a} on {b} {r:.2f}')
