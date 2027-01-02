// 点阵：每个点都钉在规整的网格上，只改大小和深浅。
// 先用很低的分辨率算出一个有光影的立体形（相连的细胞、正在分裂的细胞、双螺旋），再让每个点取自己位置上的明暗。
// 形态之间是同一个体积连续变过去的，从一端走到另一端。
const CELL_FORMS={cell:0,divide:1,helix:2};
// at：中心离右边、离上边多远（以窗口高度为 1）；size：大小；tilt：倾斜；ink：浓淡；reach：离中心多远就化进底纹里；cycle：依次变成哪些形态；start：一打开就变到几成；form：形体显多少，0 是只留底纹。
const CELL_SCENES={
 login:{at:[.50,.50],size:.60,tilt:-.40,ink:1,reach:9,cycle:['helix','divide','cell']},
 home:{at:[.24,.17],size:.42,tilt:-.98,ink:.60,reach:.62,cycle:['helix','cell','divide']},
};
// 启动界面和登录页同一个位置、同一个大小，形态不自己轮换，由加载进度一步步推着走：细胞、分裂、双螺旋。
CELL_SCENES.launch={...CELL_SCENES.login,cycle:['cell'],hand:true,morph:2.1};
// 首页之外都是内容：形体原地淡出，不移动也不变形，只留底纹很慢地起伏。
CELL_SCENES.page={...CELL_SCENES.home,ink:.34,form:0};
const CELL_QUIET='.launch-logo,.launch-state,.thread-controls,.iteration-head>*,.login-slogan,#desktop-login main .primary,#desktop-login .login-logo,#desktop-login footer,.login-auth,.login-account,.start-greeting h1,.quick-research,.rw-head h1,.rd-heading h2,.rd-heading .rw-btn,.skill-section>header h2,.db-tabs,.rw-tabs,.my-files-title,.rw-hint,.detail-header,.detail-summary,.settings-content .lbl,.me-hd .col,.detail-switch,.file-search,.skill-search,.tool-bar .rw-filters,.skill-note,.page>h1,.rw-chat-title,.turn-ai .turn-p,.turn-ai .turn-acts,.rw-section-head,.settings-menu';
function cellField(first='page'){
 const PITCH=10,HOLD=1.2,MORPH=9,QUIET=16,OVER=2;
 const canvas=document.createElement('canvas');canvas.className='cell-field';canvas.setAttribute('aria-hidden','true');
 canvas.show=canvas.repaint=canvas.become=canvas.ripple=canvas.match=()=>{};canvas.moment=()=>null;
 const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true});
 if(!gl)return canvas;
 const css=getComputedStyle(document.documentElement);
 const rgb=(name,or)=>{const v=(css.getPropertyValue(name).trim()||or).replace('#','');return [0,2,4].map(i=>parseInt(v.slice(i,i+2),16)/255);};
 const quad='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
 const form=`precision highp float;
 uniform vec2 N,R;uniform vec4 O;uniform vec3 F;uniform vec2 W;uniform float L;
 float blend(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*h*k/6.;}
 float ball(vec3 p,vec3 c,float r){return length(p-c)-r;}
 mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
 // 相连的细胞：六个大小不一的泡挤在一起，交界处自然长出颈和褶。
 float cells(vec3 p,float t){
  p.xz*=turn(t*.13);
  float d=ball(p,vec3(-.10+.03*sin(t*.31),.66,.05),.30);
  d=blend(d,ball(p,vec3(.30,.42+.03*sin(t*.27),-.12),.27),.22);
  d=blend(d,ball(p,vec3(-.26,.20+.03*cos(t*.23),.12),.29),.22);
  d=blend(d,ball(p,vec3(.16,-.06,.16+.05*sin(t*.2)),.31),.22);
  d=blend(d,ball(p,vec3(-.24,-.38+.03*sin(t*.35),-.08),.27),.22);
  d=blend(d,ball(p,vec3(.24,-.60,.02),.25+.015*sin(t*.4)),.22);
  d=blend(d,ball(p,vec3(.02,1.06,-.04),.20),.22);
  return blend(d,ball(p,vec3(-.08,-.94,.06),.21),.22);}
 // 分裂：一个细胞拉长、收腰，两半由一根细颈连着。
 float split(vec3 p,float t){
  p.xz*=turn(t*.10);float g=.43+.05*sin(t*.33);
  float d=ball(p,vec3(.06,g,0.),.40);
  d=blend(d,ball(p,vec3(-.06,-g,.05),.37),.52);
  d=blend(d,ball(p,vec3(.20,g+.52,-.05),.24),.34);
  d=blend(d,ball(p,vec3(-.24,-g-.46,.0),.21),.34);
  return d;}
 // 双螺旋：两股粗细一致的管子，中间是横档。
 float helix(vec3 p,float t){
  float a=p.y*3.35+t*.32;p.xz*=turn(a);
  float open=.40,s=p.y*1.0;
  float d=min(length(p.xz-vec2(open,0.)),length(p.xz-vec2(-open*.80,open*.60)))-.105;
  float y=mod(p.y+.095,.19)-.095;
  vec2 A=vec2(open,0.),B=vec2(-open*.80,open*.60),q=p.xz-A,e=B-A;float k=clamp(dot(q,e)/dot(e,e),0.,1.);
  return min(d,length(vec2(length(q-e*k),y))-.030);}
 float one(vec3 p,float f,float t){return f<.5?cells(p,t):f<1.5?split(p,t):helix(p,t);}
 float map(vec3 p){
  if(F.z<=0.||F.x==F.y)return one(p,F.x,W.x);
  if(F.z>=1.)return one(p,F.y,W.y);
  // 从上往下变过去；中间一段两种形态各占一部分，像被拉开。
  float w=smoothstep(0.,1.,clamp(F.z*2.-(1.5-p.y)/3.,0.,1.));
  return mix(one(p,F.x,W.x),one(p,F.y,W.y),w)-.05*w*(1.-w)*4.;}
 void main(){
  vec2 s=vec2(gl_FragCoord.x,N.y-gl_FragCoord.y)/N*R/R.y;
  vec2 q=(s-O.xy)/O.z;q.y=-q.y;q=turn(O.w)*q;
  float ink=0.,light=0.,cover=0.;
  if(abs(q.x)<1.15){
   vec3 p=vec3(q,1.3);float d=0.,go=0.;
   for(int i=0;i<44;i++){d=map(p);if(d<.004||go>2.6)break;d*=.72;p.z-=d;go+=d;}
   if(d<.02){
    vec2 e=vec2(.012,-.012);
    vec3 n=normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));
    // 光在屏幕右上方，不跟着形体转。
    vec3 v=n;v.xy=n.xy*turn(O.w);
    light=dot(v,normalize(vec3(.62,.58,.52)));
    float edge=1.-clamp(v.z,0.,1.),depth=smoothstep(-.55,.45,p.z);
    // 离光越远点越大；边缘收小，形体就化进底纹里；远处的一股淡一些。
    ink=mix(.96,.20,smoothstep(-.15,.92,light));
    ink*=mix(1.,.42,smoothstep(.55,1.,edge))*mix(.30,1.,depth);ink*=1.-smoothstep(.35,1.,length(s-O.xy)/L);cover=1.;}
  }
  gl_FragColor=vec4(ink,light*.5+.5,cover,1.);}`;
 // 每个点都有惯性：大小、深浅和让位都慢慢跟上，不会突然跳。
 const settle=`precision highp float;
 uniform sampler2D S,Q;uniform vec2 N,R;uniform float K,G;uniform vec4 V[${QUIET}];
 float quiet(vec2 s){float q=1.;for(int i=0;i<${QUIET};i++)if(V[i].z>0.){vec2 d=max(abs(s-V[i].xy)-V[i].zw,0.);q*=smoothstep(4.,70.,length(d));}return q;}
 void main(){
  vec2 u=gl_FragCoord.xy/N;vec4 to=vec4(texture2D(S,u).xyz,quiet(vec2(u.x,1.-u.y)*R)),was=texture2D(Q,u),d=to-was;
  // 颜色只有 256 级，每次至少走一级，保证能走到头。
  gl_FragColor=was+sign(d)*min(abs(d),max(abs(d)*vec4(K,K,K,G),vec4(1./255.)));}`;
 const print=`precision highp float;
 uniform sampler2D S;uniform vec2 N,R;uniform float P,D,I,T,H;uniform vec3 M,A,B,E;uniform vec4 Z;uniform float J;
 void main(){
  vec2 s=vec2(gl_FragCoord.x/D,R.y-gl_FragCoord.y/D),cell=floor(s/P),c=(cell+.5)*P;
  vec2 u=vec2((cell.x+.5)/N.x,1.-(cell.y+.5)/N.y),h=.25/N;
  vec4 f=(texture2D(S,u+h)+texture2D(S,u-h)+texture2D(S,u+vec2(h.x,-h.y))+texture2D(S,u+vec2(-h.x,h.y)))*.25;
  float light=f.z>.01?(f.y-.5*(1.-f.z))/f.z:0.;
  float calm=f.w,swell=.5+.5*sin(c.x*.0052+c.y*.0041+T*.22)*sin(c.y*.0068-c.x*.0023-T*.15);
  vec2 away=c-M.xy;
  // 鼠标附近只比底纹大一点、深一点；到了标题和控件旁边就让开。
  // 内容页没有形体，右上角留一片慢慢走过的波：点略大、略深，越往左下越平。
  vec2 w=vec2(c.x/R.x,c.y/R.y);float far=(1.-H)*calm*smoothstep(.30,1.05,w.x)*(1.-smoothstep(.02,.62,w.y));
  float tide=far*pow(.5+.5*sin(c.x*.0105-c.y*.0165+T*.34+1.7*sin(c.y*.0085+c.x*.003+T*.17)),2.2);
  float near=M.z*calm*exp(-dot(away,away)/12000.);
  float tone=pow(f.x,mix(2.1,1.,I))*calm*mix(.66,1.,I)*H;
  // 开场：形体跟着涟漪走到哪里亮到哪里。
  if(J>0.)tone*=smoothstep(-20.,150.,Z.z-length(c-Z.xy));
  // 底纹永远在：没有形体的地方是一层很小的点，跟着一阵慢慢的起伏变大变小。
  float r=max(P*.505*sqrt(tone),mix(.62,mix(.78,.9,I),swell)+near*.45);
  r+=tide*2.1;
  // 一圈涟漪从一点往外走，经过的底纹点变大一点、深一点。
  float ring=Z.w*calm*exp(-pow((length(c-Z.xy)-Z.z)/46.,2.));r+=ring*(1.35-min(r,1.35)*.5);
  float lit=smoothstep(.62,.96,light)*step(.02,f.z);
  vec3 col=mix(A,B,max(lit,(1.-I)*.75));
  float body=smoothstep(.015,.08,tone),k=smoothstep(r+.55/D,r-.55/D,length(s-c));
  col=mix(mix(E,col,body),B,max(max(near*.4,tide*.55*(1.-body)),ring*.75*(1.-body)));
  k*=mix(mix(.36,mix(.44,.52,I),swell)*mix(1.,calm,.5),mix(.62,1.,I),body)+(near*.06+ring*.5+tide*.10)*(1.-body);
  k=min(k,1.);gl_FragColor=vec4(col*k,k);}`;
 function program(fragment){
  const p=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,quad],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);gl.attachShader(p,shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))console.warn(gl.getShaderInfoLog(shader));
  }
  gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))return null;
  const at={};
  return {use:()=>gl.useProgram(p),set:(name,...v)=>gl['uniform'+v.length+'f'](at[name]??=gl.getUniformLocation(p,name),...v),list:(name,v)=>gl.uniform4fv(at[name]??=gl.getUniformLocation(p,name),v),unit:(name,i)=>gl.uniform1i(at[name]??=gl.getUniformLocation(p,name),i)};
 }
 const shape=program(form),soften=program(settle),press=program(print);
 if(!shape||!soften||!press)return canvas;
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 // raw：这一刻算出来的明暗；ink 两张轮换：带惯性的明暗。
 const plate=()=>{
  const texture=gl.createTexture(),frame=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,texture);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  return {texture,frame};
 };
 const raw=plate();let ink=[plate(),plate()];
 gl.disable(gl.BLEND);
 const still=matchMedia('(prefers-reduced-motion: reduce)');
 const wave={x:0,y:0,r:0,a:0,age:9};
 const pointer={x:0,y:0,on:0,ax:0,ay:0,a:0};
 let name=CELL_SCENES[first]?first:'page',now=null,goal=null,visible=false,frame=0,last=0,clock=20,fromTime=20,toTime=20,lost=false,cols=0,rows=0,zones=[],speed=[0,0,0,0,0,0,0],calm=0,born=0,idle=false,drift=20;
 // step：现在在循环里的第几个形态；from/to/part：正在从哪个形态变到哪个形态，变了多少。
 let step=0,from=CELL_FORMS[CELL_SCENES[name].cycle[0]],to=from,part=1,held=0;
 if(CELL_SCENES[name].start){step=1;to=CELL_FORMS[CELL_SCENES[name].cycle[1]];part=CELL_SCENES[name].start;}
 // 登录页盖在上面时，底下这块不用动。
 // 弹窗打开时背景是虚化的，点阵再动也看不见，还要每帧重算虚化，先停住，关掉再接着走。
 const covered=()=>[...document.querySelectorAll('dialog[open]')].some(d=>!d.contains(canvas)&&d.matches(':modal'));
 const plain=()=>CELL_SCENES[name].form===0;
 const live=()=>!plain()&&!still.matches;
 const params=scene=>{const s=CELL_SCENES[scene],a=canvas.clientWidth/(canvas.clientHeight||1);return [a-s.at[0]*Math.min(1,a/1.5),s.at[1],s.size*Math.min(1,a/1.35),s.tilt,s.ink,s.reach,s.form??1];};
 const become=next=>{if(part>.5){from=to;fromTime=toTime;}to=next;toTime=clock;part=still.matches?1:0;held=0;};
 function measure(){
  const box=canvas.getBoundingClientRect(),range=document.createRange();zones=[];
  for(const el of canvas.parentElement?.querySelectorAll(CELL_QUIET)||[]){
   range.selectNodeContents(el);const r=range.getBoundingClientRect();
   if(!r.width||r.bottom<0||r.top>innerHeight)continue;
   zones.push(r.x-box.x+r.width/2,r.y-box.y+r.height/2,r.width/2,r.height/2);
   if(zones.length===QUIET*4)break;
  }
  while(zones.length<QUIET*4)zones.push(0);
 }
 // dt：离上一帧多久；0 表示直接到位，不要惯性。
 function paint(dt=0){
  if(lost||!now||!canvas.width)return;
  const h=canvas.clientHeight,w=canvas.clientWidth,W=cols*OVER,H=rows*OVER,k=h/(rows*PITCH);
  gl.viewport(0,0,W,H);gl.activeTexture(gl.TEXTURE0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,raw.frame);
  shape.use();shape.set('N',W,H);shape.set('R',cols*PITCH,rows*PITCH);shape.set('L',now[5]*k);
  const p=part,smooth=p*p*p*(p*(p*6-15)+10);
  shape.set('O',now[0]*k,now[1]*k,now[2]*k,now[3]);shape.set('F',from,to,smooth);shape.set('W',fromTime,toTime);
  // 形体完全淡出后不用再算它。
  if(now[6]>0)gl.drawArrays(gl.TRIANGLES,0,3);
  gl.bindFramebuffer(gl.FRAMEBUFFER,ink[1].frame);
  gl.bindTexture(gl.TEXTURE_2D,raw.texture);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,ink[0].texture);
  soften.use();soften.unit('S',0);soften.unit('Q',1);soften.set('N',W,H);soften.set('R',cols*PITCH,rows*PITCH);
  soften.set('K',dt?1-Math.exp(-dt*(goal[6]?born<1.6?2.2:6:24)):1);soften.set('G',dt?1-Math.exp(-dt*7):1);soften.list('V[0]',zones);
  gl.drawArrays(gl.TRIANGLES,0,3);ink.reverse();
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,ink[0].texture);
  press.use();press.unit('S',0);press.set('N',cols,rows);press.set('R',w,h);press.set('P',PITCH);press.set('D',canvas.height/h);press.set('I',now[4]);press.set('T',drift);press.set('H',now[6]);
  press.set('M',pointer.ax,pointer.ay,pointer.a*(.4+.6*now[6]));
  press.set('Z',wave.x,wave.y,wave.r,wave.a);press.set('J',wave.open&&wave.age<1.9?1:0);
  press.set('A',...rgb('--v3-dot-ink','#0E2A4A'));press.set('B',...rgb('--v3-dot-lit','#0E8C8C'));press.set('E',...rgb('--v3-dot-base','#8AA0B0'));
  gl.drawArrays(gl.TRIANGLES,0,3);
 }
 // 把数值往目标推一步，返回是否还没到位。
 function ease(dt){
  let busy=false;
  // 位置和大小走弹簧：先慢慢加速，再慢慢停下，不回弹。
  // 淡出比淡入快，进到内容页很快就安静下来。
  now=now.map((v,i)=>{
   const pull=i===6&&!goal[6]?20:2.7,decay=Math.exp(-pull*dt);
   if(still.matches){speed[i]=0;return goal[i];}
   const off=v-goal[i],push=(speed[i]+pull*off)*dt,next=goal[i]+(off+push)*decay;speed[i]=(speed[i]-pull*push)*decay;
   if(Math.abs(next-goal[i])<.0008&&Math.abs(speed[i])<.0008){speed[i]=0;return goal[i];}
   busy=true;return next;});
  if(live()&&part<1){part=Math.min(1,part+dt/(CELL_SCENES[name].morph||MORPH));busy=true;}
  else if(live()&&!CELL_SCENES[name].hand&&(held+=dt)>HOLD){const cycle=CELL_SCENES[name].cycle;step=(step+1)%cycle.length;become(CELL_FORMS[cycle[step]]);}
  if(wave.age<1.9){wave.age+=dt;wave.r=wave.reach*(1-Math.pow(1-Math.min(1,wave.age/1.9),2.2));wave.a=Math.min(1,wave.age/.12)*Math.pow(Math.max(0,1-wave.age/1.9),1.4);busy=true;}else wave.a=0;
  const p=pointer,follow=(key,to,rate,near)=>{const next=Math.abs(to-p[key])<near?to:p[key]+(to-p[key])*(1-Math.exp(-dt*rate));busy||=next!==to;p[key]=next;};
  follow('ax',p.x,7,.5);follow('ay',p.y,7,.5);follow('a',p.on,p.on===1?3.5:1.4,.004);
  return busy;
 }
 function tick(time){
  frame=0;if(!visible||document.hidden||covered())return;
  let busy=true;
  // 高刷新率屏幕也只画到每秒 60 次左右；内容页只有底纹在慢慢起伏，每秒 20 次就够。
  if(time-last>=(idle?48:12)){
   const dt=Math.min(.06,(time-last)/1000);last=time;born+=dt;busy=ease(still.matches?10:dt);
   if(!still.matches){clock+=dt;fromTime+=dt;toTime+=dt;drift+=dt*(plain()?2.4:1);}
   // 数值到位以后再画一秒，让每个点都停稳。
   calm=busy?0:calm+dt;busy=!still.matches&&calm<1;idle=plain()&&!busy;
   paint(still.matches?0:dt);
  }
  if(busy||!still.matches)frame=requestAnimationFrame(tick);
 }
 function wake(){calm=0;idle=false;if(visible&&now&&!frame&&!document.hidden){last=performance.now()-16;frame=requestAnimationFrame(tick);}}
 function size(){
  const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio||1);
  if(!w||!h||lost)return;
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
  cols=Math.ceil(w/PITCH);rows=Math.ceil(h/PITCH);
  gl.activeTexture(gl.TEXTURE0);
  for(const p of [raw,...ink]){
   gl.bindTexture(gl.TEXTURE_2D,p.texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,cols*OVER,rows*OVER,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
   gl.bindFramebuffer(gl.FRAMEBUFFER,p.frame);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,p.texture,0);
  }
  goal=params(name);now=[...goal];speed.fill(0);measure();
  // 第一次出现时，点从无到有长出来；之后改窗口大小直接到位。
  if(born||still.matches)paint();else{paint(.001);wake();}
 }
 let rest=0;
 const move=e=>{
  if(e.pointerType==='touch')return;
  const box=canvas.getBoundingClientRect();pointer.x=e.clientX-box.x;pointer.y=e.clientY-box.y;
  if(!pointer.on&&pointer.a<.02){pointer.ax=pointer.x;pointer.ay=pointer.y;}
  pointer.on=1;wake();
  // 停住一会儿就减弱，只留淡淡一点。
  clearTimeout(rest);rest=setTimeout(()=>{if(pointer.on){pointer.on=.3;wake();}},900);
 };
 const leave=()=>{clearTimeout(rest);pointer.on=0;wake();};
 // 内容滚动时，让位的区域跟着走。
 const off=new AbortController(),on={signal:off.signal};
 let scrolling=0;
 addEventListener('scroll',()=>{if(!scrolling)scrolling=requestAnimationFrame(()=>{scrolling=0;canvas.repaint();});},{capture:true,passive:true,...on});
 addEventListener('pointermove',e=>{if(canvas.isConnected)move(e);},{passive:true,...on});
 document.documentElement.addEventListener('pointerleave',leave,on);addEventListener('blur',leave,on);
 const sizes=new ResizeObserver(size);sizes.observe(canvas);
 const sight=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake();});sight.observe(canvas);
 document.addEventListener('close',wake,{capture:true,...on});still.addEventListener('change',wake,on);document.addEventListener('visibilitychange',wake,on);
 // 用完就拆掉：浏览器同时只保留有限个画布，登录页反复打开会挤掉首页的。
 canvas.destroy=()=>{off.abort();sizes.disconnect();sight.disconnect();clearTimeout(rest);lost=true;gl.getExtension('WEBGL_lose_context')?.loseContext();};
 canvas.addEventListener('webglcontextlost',()=>{lost=true;});
 canvas.repaint=()=>{if(lost||!canvas.isConnected||!canvas.clientWidth)return;measure();if(still.matches)paint();else wake();};
 canvas.show=next=>{if(!CELL_SCENES[next]||next===name)return;name=next;if(!now)return;goal=params(next);measure();if(still.matches){now=[...goal];speed.fill(0);paint();}else wake();};
 // 启动界面用：换成指定形态；从一点荡开一圈；把这一刻的姿态交给另一块点阵接着画，两块画面对得上。
 canvas.become=(next,now)=>{const f=CELL_FORMS[next];if(f===undefined||f===to)return;become(f);if(now){from=f;part=1;}wake();};
 canvas.ripple=(x,y,open=false)=>{if(still.matches)return;Object.assign(wave,{x,y,open,age:0,r:0,a:0,reach:Math.hypot(canvas.clientWidth,canvas.clientHeight)*.9});wake();};
 canvas.moment=()=>({clock:toTime,drift});
 canvas.match=at=>{if(!at||plain())return;step=0;from=to=CELL_FORMS[CELL_SCENES[name].cycle[0]];part=1;held=0;clock=fromTime=toTime=at.clock;drift=at.drift;if(goal){now=[...goal];speed.fill(0);}born=2;paint(0);wake();};
 return canvas;
}
