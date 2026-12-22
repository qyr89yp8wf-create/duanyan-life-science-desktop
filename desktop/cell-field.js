// 点阵底：浅绿渐变上铺一层细小圆点，细胞只靠圆点大小和深浅的微小变化浮现，没有描边，相邻细胞会融合成一片。
// 纯装饰：aria-hidden、不接收点击、不承载信息。鼠标经过时附近的圆点变深，停住或移开后慢慢褪回去。
// 首页和登录页缓慢流动；其他页面只在换页和鼠标移动时重画。看不见时停止；没有 WebGL 时留下渐变底色，页面照常可用。
// 分两步画：先算每个圆点位置的浓度和颜色（一个圆点一个像素），再按结果画圆点，所以全屏也很省。
const CELL_SCENES={
 // cells：[x, y, 半径]，单位是画布高度。x≥0 从右边量（换窗口宽度时整组靠右），x<0 从左边量（垫在侧栏后面）。
 // reach：细胞从哪里开始显现 [起, 止, 最低]，0–1 的画布宽度；base：底层点阵的浓度；ink：细胞用色的深浅；edge：细胞膜的明显程度，低了就是柔和的一片；live：是否持续流动。
 login:{live:true,scale:.64,base:.20,ink:.34,edge:.16,reach:[.34,.62,0],
  cells:[[.64,.93,.15],[.42,.80,.20],[.11,.92,.15],[.19,.58,.18],[0,.36,.17],[.48,.52,.10],[.26,.20,.15],[.48,.04,.14],[0,.04,.13],[.70,1.04,.12]]},
 home:{live:true,scale:.66,base:.20,ink:.28,edge:.12,reach:[.30,.60,0],
  cells:[[.65,-.02,.13],[.44,.10,.15],[.50,.32,.10],[.24,.24,.17],[.03,.06,.16],[.26,.47,.12],[0,.44,.15],[.10,.68,.14],[-.10,.92,.18],[-.06,.26,.14]]},
 page:{live:false,scale:.74,base:.20,ink:.16,edge:.06,reach:[.36,.62,0],
  cells:[[.66,.04,.12],[.50,.20,.13],[.34,.05,.15],[.20,.24,.16],[.04,.08,.15],[.02,.44,.14],[.16,.52,.11],[-.02,.86,.16],[-.20,1.0,.15],[-.10,.22,.13]]},
 chat:{live:false,scale:.58,base:.16,ink:.12,edge:.04,reach:[.55,.95,0],
  cells:[[.10,-.04,.12],[-.02,.06,.11],[.02,.12,.10],[.02,.98,.12],[.14,1.04,.10],[-.20,1.02,.14],[-.08,.90,.18],[-.05,.28,.14],[-.18,.10,.11],[-.02,.60,.10]]}
};
// 直接落在底上的文字（不在玻璃卡片里），周围的圆点会淡下去；鼠标经过时也不会盖住它们。
const CELL_QUIET='.login-slogan,#desktop-login main .primary,#desktop-login footer,.login-auth,.login-account,.start-greeting h1,.quick-research section,.rw-head h1,.rd-heading h2,.rd-heading .rw-btn,.skill-section>header h2,.db-tabs,.rw-tabs,.my-files-title,.rw-hint,.detail-header,.detail-summary,.settings-content .lbl,.me-hd .col,.detail-switch,.skill-note,.page>h1,.rw-chat-title,.turn-ai .turn-p,.turn-ai .turn-acts,.rw-section-head,.settings-menu';
function cellField(first){
 const PITCH=8,ROW=8,COUNT=10,QUIET=14;
 const canvas=document.createElement('canvas');
 canvas.className='cell-field';canvas.setAttribute('aria-hidden','true');
 canvas.repaint=canvas.show=()=>{};
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'low-power'});
 if(!gl)return canvas;
 const css=getComputedStyle(document.documentElement);
 const rgb=(name,fallback)=>{const hex=css.getPropertyValue(name).trim();const v=/^#[\da-f]{6}$/i.test(hex)?hex:fallback;return [1,3,5].map(i=>parseInt(v.slice(i,i+2),16)/255);};
 const n=v=>Number(v).toFixed(4);
 const common=`precision highp float;const float G=${n(PITCH)},H=${n(ROW)};`;
 const field=common+`uniform vec2 R;uniform float T,S,L,I,J;uniform vec3 A,B,C,E,Q,K;uniform vec4 V[${QUIET}];uniform vec3 M0,M1;uniform vec3 P[${COUNT}];
 float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
 vec3 sum;
 void cell(vec2 w,vec3 o,float i){vec2 d=w-o.xy-.018*vec2(sin(T*.16+i*1.7),cos(T*.13+i*2.3));d*=mat2(cos(i),-sin(i),sin(i),cos(i));d*=vec2(.82,1.34);float r=o.z*S,g=r*r/(dot(d,d)+1e-4);sum+=vec3(g,g*fract(i*.37),0.);}
 float clear(vec2 c,vec4 v){return v.z<=0.?1.:mix(.10,1.,smoothstep(4.,64.,length(max(abs(c-v.xy)-v.zw,0.))));}
 float near(vec2 c,vec3 m){return m.z*exp(-dot(c-m.xy,c-m.xy)/19000.);}
 void main(){vec2 c=vec2(gl_FragCoord.x*G,gl_FragCoord.y*H),u=c/R,w=c/R.y;
  float hover=clamp(near(c,M0)+.55*near(c,M1),0.,1.);
  w+=.20*(vec2(n(w*2.3+T*.05),n(w*2.3+31.-T*.04))-.5)+.035*(vec2(n(w*7.),n(w*7.+17.))-.5);
  sum=vec3(0);for(int i=0;i<${COUNT};i++)cell(w,P[i],float(i));
  float lv=log(sum.x),k=sum.y/sum.x,inside=smoothstep(-.03,.05,lv);
  float flow=.65*n(w*vec2(3.1,2.3)+vec2(T*.05,-T*.03))+.35*n(w*vec2(7.,5.)+9.);
  // 膜厚随位置变化；两个细胞相接的窄处最浓，越往里越透。
  float width=.10+.42*smoothstep(.35,.75,flow);
  float membrane=exp(-pow(max(lv-.02,0.)/width,2.))*smoothstep(-.10,.03,lv);
  float rim=smoothstep(mix(-1.1,-.03,J),mix(.7,.05,J),lv);
  float f=.20*smoothstep(-1.5,-.05,lv)*(1.-inside)*J+rim*(mix(.52,.40,J)+.36*smoothstep(.30,.75,flow)-.16*J*smoothstep(.2,2.4,lv))+membrane*.46*J;
  // 侧栏后面不压淡，让颜色从玻璃里透出来。
  f=clamp(f,0.,1.)*max(mix(K.z,1.,smoothstep(K.x,K.y,u.x)),1.-smoothstep(236.,272.,c.x));
  // 底层点阵本身也有疏密，斜着从浅到深。
  float base=L*(.55+.55*n(w*1.4+4.)+.35*(u.x-u.y));
  float quiet=1.;for(int i=0;i<${QUIET};i++)quiet=min(quiet,clear(c,V[i]));
  float m=clamp(.15+.7*k+.25*sin(w.x*2.2-w.y*1.6)+.2*(1.-membrane),0.,1.);
  vec3 deep=mix(m<.5?mix(A,B,m*2.):mix(B,C,m*2.-1.),A,clamp(membrane*flow*.75*J,0.,1.));
  vec3 col=mix(E,mix(mix(E,C,.45),deep,I),smoothstep(.04,.55,f));
  float g=max(base,f*mix(.62,1.,I));
  col=mix(col,mix(Q,A,smoothstep(.5,1.,f)*.5),hover*.7);
  gl_FragColor=vec4(col,clamp((g+hover*.20)*quiet,0.,1.));}`;
 const marks=common+`uniform vec2 R,N;uniform float D;uniform sampler2D F;
 float mark(vec2 d,float f){return length(d)-mix(.55,1.75,smoothstep(0.,.85,f));}
 void main(){vec2 p=vec2(gl_FragCoord.x,R.y*D-gl_FragCoord.y)/D,id=floor(p/vec2(G,H));float a=0.;vec3 rgb=vec3(0);
  for(int j=-1;j<=1;j++){vec2 q=id+vec2(.5,.5+float(j));vec4 s=texture2D(F,q/N);if(s.a<.012)continue;
   float k=smoothstep(.8/D,-.8/D,mark(p-q*vec2(G,H),s.a))*mix(.42,.92,smoothstep(0.,.85,s.a));if(k>a){a=k;rgb=s.rgb;}}
  gl_FragColor=vec4(rgb*a,a);}`;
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
 for(const [name,token,fallback] of [['A','--v3-cell-start','#063B46'],['B','--v3-cell-mid','#0B8C95'],['C','--v3-cell-end','#58D0C4'],['E','--v3-cell-base','#9AD8C8'],['Q','--v3-cell-hover','#0FA3A0']])fieldPass.set(name,...rgb(token,fallback));
 const still=matchMedia('(prefers-reduced-motion: reduce)');
 // now 是正在画的参数，goal 是要去的场景；换页时慢慢变过去。
 const params=scene=>{const s=CELL_SCENES[scene],a=canvas.clientWidth/(canvas.clientHeight||1);return {cells:s.cells.flatMap(([x,y,r])=>[x<0||Object.is(x,-0)?-x:a-x,y,r]),rest:[s.scale,s.base,s.ink,s.edge,...s.reach]};};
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
  const [scale,base,ink,edge,...reach]=now.rest;
  gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.viewport(0,0,cols,rows);fieldPass.use();
  fieldPass.set('T',clock);fieldPass.set('S',scale);fieldPass.set('L',base);fieldPass.set('I',ink);fieldPass.set('J',edge);fieldPass.set('K',...reach);fieldPass.list('P[0]',now.cells);
  fieldPass.set('M0',pointer.ax,pointer.ay,pointer.a);fieldPass.set('M1',pointer.bx,pointer.by,pointer.b);
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);markPass.use();gl.drawArrays(gl.TRIANGLES,0,3);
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
  fieldPass.use();fieldPass.set('R',w,h);measure();markPass.use();markPass.set('R',w,h);markPass.set('N',cols,rows);markPass.set('D',canvas.height/h);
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
