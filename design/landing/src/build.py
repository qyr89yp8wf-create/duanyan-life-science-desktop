import re,base64,io,sys,os,hashlib
os.chdir(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,'.')
import parts
from PIL import Image
ROOT='../../../';cache={}
def uri(b,m): return f'data:{m};base64,'+base64.b64encode(b).decode()
def img(name,w):
  k=(name,w)
  if k not in cache:
    p=next((f for f in (f'../shots/{name}.png',f'../shots/{name}.webp') if os.path.exists(f)),f'{ROOT}assets/home/{name}.jpg')
    a=Image.open(p).convert('RGB')
    if w and a.width>w: a=a.resize((w,round(a.height*w/a.width)),Image.LANCZOS)
    f=io.BytesIO();a.save(f,'WEBP',quality=84,method=5);cache[k]=(uri(f.getvalue(),'image/webp'),a.size)
  return cache[k]
cell=open(ROOT+'desktop/cell-field.js').read()
def sub(a,b):
  global cell
  assert cell.count(a)==1,(a,cell.count(a));cell=cell.replace(a,b)
cell=re.sub(r"const CELL_QUIET='[^']*'","const CELL_QUIET='.quiet'",cell)
# 下载页里点阵的姿态由滚动控制；cx 是横向位置（0 到 1）
sub("return [a-s.at[0]*Math.min(1,a/1.5),","return [s.cx!=null?a*s.cx:a-s.at[0]*Math.min(1,a/1.5),")
sub(" canvas.show=next=>"," canvas.pose=v=>{Object.assign(CELL_SCENES[name],v);if(now){goal=params(name);wake();}};\n canvas.show=next=>")
# 单文件：图片内嵌；站点：图片单独存放，文件名固定，地址带内容版本号
def make(n,to,site=False):
  s=open(f'{n}.html').read();first=[True];base=os.path.dirname(to)
  s=re.sub(r'\{\{py:(.+?)\}\}',lambda m:str(eval(m[1],vars(parts))),s)
  s=s.replace('{{base.css}}',open('base.css').read()).replace('{{lib.js}}',open('lib.js').read()).replace('{{cell.js}}',cell)
  def put(name,data,mime):
    if not site: return uri(data,mime)
    os.makedirs(base+'/assets',exist_ok=True);open(f'{base}/assets/{name}','wb').write(data);return f'assets/{name}?v={hashlib.sha256(data).hexdigest()[:8]}'
  if '{{icon}}' in s: s=s.replace('{{icon}}',put('icon.svg',open('../../v3/app-icon.svg','rb').read(),'image/svg+xml'))
  s=re.sub(r'\{\{font:([\w-]+)\}\}',lambda m:put(m[1]+'.woff2',open(f'{ROOT}dist/www/assets/fonts/{m[1]}.woff2','rb').read(),'font/woff2'),s)
  def pic(name,w):
    u,size=img(name,w);return put(f'{name}-{size[0]}.webp',base64.b64decode(u.split(',',1)[1]),'image/webp'),size
  s=re.sub(r'\{\{src:([\w-]+)(?::(\d+))?\}\}',lambda m:pic(m[1],int(m[2] or 0))[0],s)
  def tag(m):
    u,(w,h)=pic(m[1],int(m[2] or 0));lazy='' if first[0] else ' loading="lazy"';first[0]=False
    return f'<img src="{u}" width="{w}" height="{h}" alt="{m[3]}" decoding="{"sync" if m[1].startswith("flow") or m[1].endswith("-dock") else "async"}"{lazy}>'
  s=re.sub(r'\{\{img:([\w-]+)(?::(\d+))?\|(.*?)\}\}',tag,s)
  assert '{{' not in s,s[s.index('{{'):][:80]
  os.makedirs(base,exist_ok=True);open(to,'w').write(s);print(to,round(len(s)/1e6,2),'MB')
make('index','../端砚下载页.html');make('index','../site/index.html',True)
