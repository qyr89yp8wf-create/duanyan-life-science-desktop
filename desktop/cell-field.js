// 点阵底：清透的浅绿底上，用半色调圆点画一团正在分裂的细胞。暗面的点大而深，亮面的点小而浅，靠光影和接缝显出体积，不画轮廓线。
// 纯装饰：aria-hidden、不接收点击、不承载信息。鼠标像一盏灯，经过的地方圆点变浅，停住或移开后慢慢恢复。
// 首页和登录页的细胞缓慢变形、挤开又靠拢；其他页面只在换页和鼠标移动时重画。看不见时停止；没有 WebGL 时留下渐变底色，页面照常可用。
// 分两步画：先算每个圆点位置的大小和颜色（一个圆点一个像素），再按结果画圆点，所以全屏也很省。
const CELL_SCENES={
 // cells：[x, y, 半径, 前后]，单位是画布高度；前后越大越靠前。x≥0 从右边量（换窗口宽度时整组靠右），x<0 从左边量（垫在侧栏后面）。
 // reach：细胞从哪里开始显现 [起, 止, 最低]，0–1 的画布宽度；base：底层点阵的浓度；ink：细胞用色的深浅；dot：最大圆点的半径（像素）；live：是否持续流动。
 login:{live:true,base:.15,ink:1,dot:3.5,reach:[.36,.48,0],
  cells:[[.43,.49,.175,.10],[.62,.40,.150,.02],[.47,.25,.150,.0],[.27,.33,.160,.05],[.21,.56,.155,.02],[.36,.72,.155,.04],[.57,.65,.145,.0],[.12,.40,.11,-.06],[.86,.79,.060,0],[.09,.86,.075,0],[.76,.14,.040,0],[.05,.10,.085,0],[.70,.91,.024,0],[.93,.68,.016,0]]},
 home:{live:true,base:.14,ink:.80,dot:3.1,reach:[.34,.54,0],
  cells:[[.27,.17,.130,.08],[.42,.10,.110,.02],[.27,.00,.115,.0],[.12,.08,.120,.04],[.09,.25,.118,.02],[.22,.33,.100,.0],[.38,.26,.085,-.02],[.0,.17,.09,-.05],[.60,.21,.036,0],[.03,.62,.055,0],[.55,.02,.030,0],[-.02,1.02,.13,0],[-.20,1.04,.07,0],[.11,.55,.016,0]]},
 page:{live:false,base:.13,ink:.70,dot:2.9,reach:[.38,.60,0],
  cells:[[.23,.055,.100,.06],[.35,.015,.085,.02],[.22,-.06,.09,.0],[.10,.01,.095,.03],[.06,.145,.095,.01],[.18,.175,.080,.0],[.31,.135,.068,-.01],[.0,.06,.07,-.04],[.47,.085,.026,0],[.015,.86,.050,-.02],[-.02,1.02,.13,0],[-.20,1.04,.07,0],[.01,.93,.075,0],[.44,.005,.014,0]]},
 chat:{live:false,base:.10,ink:.62,dot:2.7,reach:[.62,.90,0],
  cells:[[.09,.93,.085,.04],[-.01,.88,.085,.02],[.17,1.00,.070,.0],[.03,1.02,.085,.03],[-.03,.76,.055,-.02],[.075,.80,.026,0],[-.02,1.02,.12,0],[-.19,1.04,.06,0],[0,-1,.01,0],[0,-1,.01,0],[0,-1,.01,0],[0,-1,.01,0],[0,-1,.01,0],[0,-1,.01,0]]}
};
// 直接落在底上的文字（不在玻璃卡片里），周围的圆点会淡下去；鼠标经过时也不会盖住它们。
const CELL_QUIET='.thread-controls,.iteration-head>*,.login-slogan,#desktop-login main .primary,#desktop-login .login-logo,#desktop-login footer,.login-auth,.login-account,.start-greeting h1,.quick-research section,.rw-head h1,.rd-heading h2,.rd-heading .rw-btn,.skill-section>header h2,.db-tabs,.rw-tabs,.my-files-title,.rw-hint,.detail-header,.detail-summary,.settings-content .lbl,.me-hd .col,.detail-switch,.skill-note,.page>h1,.rw-chat-title,.turn-ai .turn-p,.turn-ai .turn-acts,.rw-section-head,.settings-menu';
function cellField(first){
 const PITCH=8,ROW=8,COUNT=14,QUIET=16;
 const canvas=document.createElement('canvas');
 canvas.className='cell-field';canvas.setAttribute('aria-hidden','true');
 canvas.repaint=canvas.show=()=>{};
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'low-power'});
 if(!gl)return canvas;
 const css=getComputedStyle(document.documentElement);
 const rgb=(name,fallback)=>{const hex=css.getPropertyValue(name).trim();const v=/^#[\da-f]{6}$/i.test(hex)?hex:fallback;return [1,3,5].map(i=>parseInt(v.slice(i,i+2),16)/255);};
 const n=v=>Number(v).toFixed(4);
 const common=`precision highp float;const float G=${n(PITCH)},H=${n(ROW)};`;
 const field=common+`uniform vec2 R;uniform float T,L,I;uniform vec3 A,B,C,E,Q,U,K;uniform vec4 V[${QUIET}];uniform vec3 M0,M1;uniform vec4 P[${COUNT}];
 float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
 // 最靠前的两个细胞面：[最前的高度, 第二的高度, 最前细胞的编号]。细胞是微微起伏的球，挤在一起时露出弧形接缝。
 vec3 top(vec2 w,out vec3 N,out vec3 O){vec3 z=vec3(-9.,-9.,-1.);N=vec3(0,0,1);O=vec3(0);for(int i=0;i<${COUNT};i++){float k=float(i);vec4 o=P[i];
   vec2 c=o.xy+o.z*.07*vec2(sin(T*.23+k*1.7),cos(T*.19+k*2.3));float breath=1.+.035*sin(T*.31+k*2.1);
   vec2 d=w-c;float a=atan(d.y,d.x),r=o.z*breath*(1.+.050*sin(a*2.+k*2.1+T*.11)+.030*sin(a*3.-k*1.3-T*.08)),l=dot(d,d)/(r*r);if(l>=1.)continue;
   float up=sqrt(1.-l),y=o.w+r*up;if(y>z.x){z=vec3(y,z.x,k);N=vec3(d/r,up);O=vec3(r,o.w,l);}else if(y>z.y)z.y=y;}return z;}
 float clear(vec2 c,vec4 v){return v.z<=0.?1.:mix(.0,1.,smoothstep(6.,72.,length(max(abs(c-v.xy)-v.zw,0.))));}
 float near(vec2 c,vec3 m){return m.z*exp(-dot(c-m.xy,c-m.xy)/21000.);}
 void main(){vec2 c=vec2(gl_FragCoord.x*G,gl_FragCoord.y*H),u=c/R,w=c/R.y;
  float hover=clamp(near(c,M0)+.55*near(c,M1),0.,1.);
  vec3 N,O,z=top(w,N,O);float inside=step(0.,z.z);
  // 光从左上来，鼠标在附近时朝鼠标偏一点。
  vec3 light=normalize(vec3(-.50,-.60,.72)+vec3(clamp((M0.xy/R.y-w)*1.6,-.8,.8)*M0.z,0.));
  float lit=dot(N,light),shade=smoothstep(.98,-.35,lit);
  // 接缝：前后两个面高度接近的地方，后面的细胞压暗，前面的细胞边缘提亮，叠出层次。
  float seam=z.y>-8.?exp(-(z.x-z.y)/(.16*O.x)):0.,rim=smoothstep(.72,1.,O.z);
  shade=clamp(shade+.42*seam*(1.-.5*rim)+.14*rim,0.,1.);
  // 细胞里若隐若现的核和颗粒，只是稍密一点，没有边界。
  float seed=fract(z.z*.618),haze=exp(-dot(N.xy-.24*vec2(cos(z.z*2.4),sin(z.z*2.4)),N.xy-.24*vec2(cos(z.z*2.4),sin(z.z*2.4)))*9.);
  float grain=n(w*34.+z.z*7.+T*.03)-.5;
  float f=inside*(.23+.68*shade*shade*(3.-2.*shade)+.15*haze+.16*grain*(1.-.6*shade));
  vec3 col=mix(mix(mix(C,Q,.12),B,smoothstep(.06,.42,shade+.2*haze)),A,smoothstep(.38,.80,shade));
  col=mix(col,U,smoothstep(.78,1.05,shade+.12*seam)*.85);
  // 靠后的细胞淡一些，像隔着一层水。
  float back=smoothstep(.06,-.06,O.y)*inside;col=mix(col,C,.30*back+.18*seed);f*=1.-.22*back;
  float reach=max(mix(K.z,1.,smoothstep(K.x,K.y,u.x)),1.-smoothstep(236.,272.,c.x));
  f*=reach;
  // 底层点阵很轻，疏密有一点起伏。
  float base=L*(.62+.6*n(w*1.6+4.));
  float quiet=1.;for(int i=0;i<${QUIET};i++)quiet=min(quiet,clear(c,V[i]));
  col=mix(E,mix(mix(E,C,.7),col,I),smoothstep(.06,.24,f));
  col=mix(col,mix(Q,C,.28*inside),hover*.80);
  gl_FragColor=vec4(col,clamp(max(base,f)*mix(1.,.86,hover*inside)+hover*.16*(1.-inside),0.,1.)*mix(.0,1.,quiet));}`;
 const marks=common+`uniform vec2 R,N;uniform float D,W;uniform sampler2D F;
 void main(){vec2 p=vec2(gl_FragCoord.x,R.y*D-gl_FragCoord.y)/D,id=floor(p/vec2(G,H))+.5;vec4 s=texture2D(F,id/N);if(s.a<.012)discard;
  float r=mix(.55,W,pow(s.a,.9)),a=smoothstep(.7/D,-.7/D,length(p-id*vec2(G,H))-r)*mix(.34,.96,smoothstep(.05,.55,s.a));
  gl_FragColor=vec4(s.rgb*a,a);}`;
 function program(fragment){
  const p=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);gl.attachShader(p,shader);
  }
  gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))return null;
  const at={};
  return {use:()=>gl.useProgram(p),set:(name,...v)=>gl['uniform'+v.length+'f'](at[name]??=gl.getUniformLocation(p,name),...v),list:(name,v,size=3)=>gl['uniform'+size+'fv'](at[name]??=gl.getUniformLocation(p,name),v)};
 }
 const fieldPass=program(field),markPass=program(marks);
 if(!fieldPass||!markPass)return canvas;
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 for(const [key,value] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,key,value);
 const target=gl.createFramebuffer();
 fieldPass.use();
 // 样式表可能比脚本晚到，所以每次量尺寸时再读颜色。
 const tint=()=>{for(const [key,token,fallback] of [['A','--v3-cell-shade','#0B8C95'],['B','--v3-cell-mid','#58D0C4'],['C','--v3-cell-light','#9AD8C8'],['E','--v3-cell-base','#93BDB0'],['Q','--v3-cell-hover','#FFFFFF'],['U','--v3-cell-core','#07434F']])fieldPass.set(key,...rgb(token,fallback));};
 const still=matchMedia('(prefers-reduced-motion: reduce)');
 // now 是正在画的参数，goal 是要去的场景；换页时慢慢变过去。
 const params=scene=>{const s=CELL_SCENES[scene],a=canvas.clientWidth/(canvas.clientHeight||1);return {cells:s.cells.flatMap(([x,y,r,z])=>[x<0?-x:a-x,y,r,z]),rest:[s.base,s.ink,s.dot,...s.reach]};};
 const pointer={x:0,y:0,on:0,ax:0,ay:0,a:0,bx:0,by:0,b:0};
 let name=first,now=null,goal=null,visible=false,frame=0,last=0,clock=3,lost=false,cols=0,rows=0;
 function measure(){
  const box=canvas.getBoundingClientRect(),zones=[],range=document.createRange();
  for(const el of canvas.parentElement?.querySelectorAll(CELL_QUIET)||[]){
   range.selectNodeContents(el);const r=range.getBoundingClientRect();
   if(!r.width||r.bottom<0||r.top>innerHeight)continue;
   zones.push(r.x-box.x+r.width/2,r.y-box.y+r.height/2,r.width/2,r.height/2);
   if(zones.length===QUIET*4)break;
  }
  while(zones.length<QUIET*4)zones.push(0);
  fieldPass.use();fieldPass.list('V[0]',zones,4);
 }
 function paint(){
  if(lost||!cols||!now)return;
  const [base,ink,dot,...reach]=now.rest;
  gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.viewport(0,0,cols,rows);fieldPass.use();
  fieldPass.set('T',clock);fieldPass.set('L',base);fieldPass.set('I',ink);fieldPass.set('K',...reach);fieldPass.list('P[0]',now.cells,4);
  fieldPass.set('M0',pointer.ax,pointer.ay,pointer.a);fieldPass.set('M1',pointer.bx,pointer.by,pointer.b);
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);markPass.use();markPass.set('W',dot);gl.drawArrays(gl.TRIANGLES,0,3);
 }
 // 把数值往目标推一步，返回是否还没到位。
 function ease(dt){
  const near=(a,b,rate)=>Math.abs(b-a)<.002?b:a+(b-a)*(1-Math.exp(-dt*rate));let busy=false;
  for(const key of ['cells','rest'])now[key]=now[key].map((v,i)=>{const next=near(v,goal[key][i],5);busy||=next!==goal[key][i];return next;});
  const p=pointer,step=(key,to,rate)=>{const next=Math.abs(to-p[key])<(key.length>1?.5:.004)?to:p[key]+(to-p[key])*(1-Math.exp(-dt*rate));busy||=next!==to;p[key]=next;};
  step('ax',p.x,16);step('ay',p.y,16);step('bx',p.ax,6);step('by',p.ay,6);step('a',p.on,p.on===1?9:2.4);step('b',p.on,p.on===1?5:1.6);
  return busy;
 }
 function tick(time){
  frame=0;if(!visible||document.hidden)return;
  let busy=true;
  if(time-last>=30){const dt=Math.min(.1,(time-last)/1000);last=time;busy=ease(still.matches?10:dt);if(CELL_SCENES[name].live&&!still.matches)clock+=dt;paint();}
  if(busy||(CELL_SCENES[name].live&&!still.matches))frame=requestAnimationFrame(tick);
 }
 function wake(){if(visible&&now&&!frame&&!document.hidden){last=performance.now()-30;frame=requestAnimationFrame(tick);}}
 function size(){
  const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio||1);
  if(!w||!h||lost)return;
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
  cols=Math.ceil(w/PITCH)+1;rows=Math.ceil(h/ROW)+2;
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,cols,rows,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,gl.getParameter(gl.TEXTURE_BINDING_2D),0);
  goal=params(name);now=params(name);
  fieldPass.use();tint();fieldPass.set('R',w,h);measure();markPass.use();markPass.set('R',w,h);markPass.set('N',cols,rows);markPass.set('D',canvas.height/h);
  paint();
 }
 let rest=0;
 const move=e=>{
  if(e.pointerType==='touch')return;
  const box=canvas.getBoundingClientRect();pointer.x=e.clientX-box.x;pointer.y=e.clientY-box.y;
  if(!pointer.on&&pointer.a<.02){pointer.ax=pointer.bx=pointer.x;pointer.ay=pointer.by=pointer.y;}
  pointer.on=1;wake();
  // 停住一会儿就减弱，只留淡淡一点，不一直压在文字后面。
  clearTimeout(rest);rest=setTimeout(()=>{if(pointer.on){pointer.on=.3;wake();}},900);
 };
 const leave=()=>{clearTimeout(rest);pointer.on=0;wake();};
 // 内容滚动时，让位的区域跟着走。
 let scrolling=0;
 addEventListener('scroll',()=>{if(!scrolling)scrolling=requestAnimationFrame(()=>{scrolling=0;canvas.repaint();});},{capture:true,passive:true});
 addEventListener('pointermove',e=>{if(canvas.isConnected)move(e);},{passive:true});
 document.documentElement.addEventListener('pointerleave',leave);addEventListener('blur',leave);
 new ResizeObserver(size).observe(canvas);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake();}).observe(canvas);
 still.addEventListener('change',wake);document.addEventListener('visibilitychange',wake);
 canvas.addEventListener('webglcontextlost',()=>{lost=true;});
 canvas.repaint=()=>{if(lost||!cols||!canvas.isConnected||!canvas.clientWidth)return;measure();paint();};
 canvas.show=next=>{if(!CELL_SCENES[next]||next===name)return;name=next;if(!now)return;goal=params(next);measure();wake();};
 return canvas;
}
