// Static double helix. Project the two backbones and paired bases onto a depth-sorted point mesh.
function loginArtwork(){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=2200;
 canvas.setAttribute('aria-hidden','true');
 const ctx=canvas.getContext('2d'),{sin,cos,PI}=Math;
 ctx.scale(2.2,2.2);ctx.translate(500,500);
 // Fine drafting marks sit behind the helix, outside the login controls.
 ctx.save();
 ctx.strokeStyle='#477dad';ctx.fillStyle='#477dad';ctx.lineWidth=.8;
 function strokeMark(d){ctx.stroke(new Path2D(d))}
 ctx.globalAlpha=.065;
 for(let x=-330;x<=330;x+=30)strokeMark('M'+x+' -330v660');
 for(let y=-330;y<=330;y+=30)strokeMark('M-330 '+y+'h660');
 ctx.globalAlpha=.17;
 for(const [x,y] of [[-300,-240],[-210,90],[240,-180],[270,240],[-300,270],[120,150]]){
   ctx.save();ctx.translate(x,y);strokeMark('M-6 0H6M0 -6V6');ctx.restore();
 }
 // A dimensioned drawing and scale.
 ctx.save();ctx.translate(-255,-128);
 strokeMark('M-44 -38h101v74H-44zM-56 36v-74m-4 4 8-8m-8 82 8-8M-44 -50H57m-96 -4-9 8m109-8-9 8M-12 36V-38M24 -38V36M-44 15H57');
 strokeMark('M-27 -3a28 28 0 1 0 56 0a28 28 0 1 0-56 0M-35 28l70-60');
 ctx.restore();
 strokeMark('M-330 210H-80M213 -270V30');
 for(let j=0;j<=50;j++){
   const h=j%10===0?12:j%5===0?8:4;
   strokeMark('M'+(-330+j*5)+' 210v'+h+'M213 '+(-270+j*6)+'h'+h);
 }
 // Small monitor with a layered network.
 ctx.save();ctx.translate(190,120);
 strokeMark('M-53 -40h106v70H-53zM-53 21H53M-8 30v11h16V30M-26 41H26');
 const layers=[[-24,-10,4],[-30,-16,-2,12],[-18,-4]];
 for(let i=0;i<layers.length;i++)for(const y of layers[i]){
   const x=i*32-32;
   ctx.globalAlpha=.11;
   for(const b of layers[i+1]||[])strokeMark('M'+x+' '+y+'L'+(x+32)+' '+b);
   ctx.globalAlpha=.26;ctx.beginPath();ctx.arc(x,y,2.1,0,2*PI);ctx.fill();
 }
 ctx.restore();ctx.restore();
 let seed=207;
 const random=()=>((seed=1664525*seed+1013904223>>>0)/4294967296);
 const planes=Array.from({length:101},()=>[]);
 function point(x,y,z,r,a){
   planes[Math.max(0,Math.min(100,Math.round(50+z*.29)))].push([x,y,r,a]);
 }
 function project(t,u,r,alpha){
   const angle=t*.0142+.55;
   const center=-.48*t+40*sin(t*.007);
   const slope=-.48+.28*cos(t*.007);
   const across=u*cos(angle)/Math.hypot(1,slope);
   const depth=u*sin(angle);
   const x=center+across,y=t-slope*across+depth*.19;
   point(x,y,depth,r,alpha);
   return [x,y,depth];
 }
 for(let i=0;i<4500;i++){
   const t=random()*980-490,x=-.48*t+320*(random()+random()-1);
   point(x,t,0,random()**4*1.8+.28,.08+random()*.32);
 }
 for(let i=-28;i<=28;i++){
   const t=i*17;
   for(let j=-48;j<=48;j++){
     const u=j*2.65;
     project(t,u,1.15,.8);
     for(let k=0;k<6;k++)project(t+3*sin(k*PI/3),u,.66,.32);
     if(j%8===0)project(t,u,2.45,.66);
   }
 }
 for(const sign of [-1,1]){
   for(let i=-385;i<=385;i++){
     const t=i*1.25;
     const [x,y,z]=project(t,sign*129,1,.6);
     const [px,py]=project(t+.6,sign*129,.5,.4);
     const length=Math.hypot(px-x,py-y);
     for(let j=0;j<52;j++){
       const a=j*PI/26+t*.023;
       const radius=16+3*cos(t*.034);
       const shift=radius*cos(a);
       point(x+shift*(py-y)/length,y-shift*(px-x)/length,z+radius*sin(a),.93,.48+.25*sin(a));
     }
     for(let j=0;j<14;j++){
       const scatter=18+random()**2*30;
       point(x+(random()-.5)*scatter*2,y+(random()-.5)*scatter*2,z,.34+random()*.87,.1+random()*.42);
     }
     if(i%7===0)point(x,y,z+20,2.7,.8);
   }
 }
 for(const [i,plane] of planes.entries()){
   const f=i/100;
   ctx.fillStyle='rgb('+Math.round(109-94*f)+','+Math.round(178-111*f)+','+Math.round(214-73*f)+')';
   for(const [x,y,r,a] of plane){
     ctx.globalAlpha=a*(.4+.6*f)*Math.min(1,(500-Math.abs(y))/100,(500-Math.abs(x))/100);
     ctx.beginPath();ctx.arc(x,y,r*(.8+f*.55),0,2*PI);ctx.fill();
   }
 }
 return canvas;
}
