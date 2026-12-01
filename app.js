'use strict';
const $=id=>document.getElementById(id),c=$('space'),g=c.getContext('2d',{alpha:false}),W=c.width,H=c.height,TAU=Math.PI*2;
let seed=734197;const R=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
let mode='deep',yaw=0,pitch=.05,zoom=1,automatic=true,time=0,last=0,drag=false,cam=[0,0,0];
const keys=new Set();
const stars=Array.from({length:9500},()=>({x:(R()-.5)*5000,y:(R()-.5)*5000,z:(R()-.5)*5000,b:.1+Math.pow(R(),2)*.9,s:.3+Math.pow(R(),5)*2.8,col:R(),phase:R()*TAU}));
const galaxy=Array.from({length:11000},()=>{let r=Math.pow(R(),.72)*1800,arm=Math.floor(R()*4),a=arm*Math.PI/2+r*.0035+(R()-.5)*(.23+350/(r+100));return{x:Math.cos(a)*r,y:(R()-.5)*(35+170*Math.exp(-r/260)),z:Math.sin(a)*r,b:.12+R()*.88,s:.4+R()*1.3,col:R(),phase:R()*TAU}});
const planets=[['太陽',0,75,'#fff2bb',0],['水星',135,8,'#aaa49c',4.15],['金星',200,14,'#e4c492',1.62],['地球',280,16,'#478dd6',1],['火星',365,11,'#c46b4c',.53],['木星',515,42,'#d9b897',.084],['土星',690,34,'#d6c9a3',.034],['天王星',850,23,'#95ced5',.012],['海王星',1000,22,'#547fce',.006]];
function reset(){yaw=0;pitch=mode==='deep'?.05:mode==='galaxy'?.5:.55;zoom=1;cam=[0,0,0];$('target').value='-1'}
function change(m){mode=m;reset();for(const id of ['deep','galaxy','solar'])$(id).classList.toggle('active',id===m);$('target').disabled=m!=='solar'}
for(const id of ['deep','galaxy','solar'])$(id).onclick=()=>change(id);
$('auto').onclick=()=>{automatic=!automatic;$('auto').textContent='自動移動 '+(automatic?'ON':'OFF')};
$('reset').onclick=reset;$('full').onclick=()=>c.requestFullscreen?.().catch(()=>{});
$('snapshot').onclick=()=>c.toBlob(blob=>{if(!blob)return;const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='cosmic-explorer.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)},'image/png');
let prevX=0,prevY=0;
c.onpointerdown=e=>{drag=true;prevX=e.clientX;prevY=e.clientY;c.setPointerCapture(e.pointerId);c.style.cursor='grabbing'};
c.onpointerup=c.onpointercancel=c.onlostpointercapture=()=>{drag=false;c.style.cursor='grab'};
c.onpointermove=e=>{if(drag){yaw-=(e.clientX-prevX)*.004;pitch=Math.max(-1.54,Math.min(1.54,pitch+(e.clientY-prevY)*.004));prevX=e.clientX;prevY=e.clientY}};
c.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.2,Math.min(15,zoom*Math.exp(-e.deltaY*.001)))},{passive:false});
window.addEventListener('keydown',e=>{if(!['INPUT','SELECT','BUTTON','TEXTAREA'].includes(document.activeElement?.tagName))keys.add(e.code)});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());
function positions(){return planets.map((p,i)=>{let a=time*.12*p[4]+i*1.7;return[Math.cos(a)*p[1],0,Math.sin(a)*p[1]]})}
function glow(x,y,r,color,alpha){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,color);q.addColorStop(1,'transparent');g.globalAlpha=alpha;g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);g.globalAlpha=1}
const wrap=v=>((v+2500)%5000+5000)%5000-2500;
function draw(now){
const dt=Math.min(.05,(now-(last||now))/1000);last=now;const speed=+$('velocity').value/100;
time+=dt*speed*4;if(automatic&&!drag)yaw+=dt*speed*.09;
const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
if(mode==='deep'){
const forward=(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0)+(automatic?speed*.65:0);
const side=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0),up=(keys.has('KeyE')?1:0)-(keys.has('KeyQ')?1:0);
const step=dt*240;cam[0]+=step*(forward*sy*cp+side*cy);cam[1]+=step*(forward*sp+up);cam[2]+=step*(forward*cy*cp-side*sy);
}
const pos=positions(),target=+$('target').value,focus=mode==='solar'&&target>=0?pos[target]:[0,0,0];
const dist=mode==='deep'?0:mode==='galaxy'?3000/zoom:target>=0?Math.max(40,planets[target][2]*7)/zoom:1850/zoom;
const focal=W*.5/Math.tan(Number($('fov').value)*Math.PI/360)*(mode==='deep'?zoom:1);
function project(x,y,z,distance=dist,center=focus){
x-=center[0];y-=center[1];z-=center[2];
const a=x*cy-z*sy,b=x*sy+z*cy,v=y*cp-b*sp,d=y*sp+b*cp+distance;
if(d<4)return null;return{x:W/2+a*focal/d,y:H/2-v*focal/d,k:focal/d,d}}
g.fillStyle='#02040a';g.fillRect(0,0,W,H);
const neb=g.createRadialGradient(W*.55,H*.48,0,W*.55,H*.48,W*.7);neb.addColorStop(0,'#0a1022');neb.addColorStop(.65,'#040812');neb.addColorStop(1,'#010208');g.fillStyle=neb;g.fillRect(0,0,W,H);
const list=mode==='galaxy'?galaxy:stars,limit=Math.floor(list.length*(+$('density').value/100)),light=+$('brightness').value/100;
g.globalCompositeOperation='screen';
for(let i=0;i<limit;i++){const s=list[i];
const p=mode==='deep'?project(wrap(s.x-cam[0]),wrap(s.y-cam[1]),wrap(s.z-cam[2])):project(s.x,s.y,s.z,mode==='solar'?1850:dist,mode==='solar'?[0,0,0]:focus);
if(!p||p.x<0||p.x>W||p.y<0||p.y>H)continue;
const r=Math.max(.35,Math.min(5,s.s*(mode==='deep'?Math.min(3,600/p.d)*zoom:mode==='galaxy'?1.4:1))),a=s.b*light*(.86+.14*Math.sin(time+s.phase));
const col=s.col<.12?'255,213,163':s.col>.82?'177,189,255':'172,208,255';
g.fillStyle='rgba('+col+','+Math.min(1,a)+')';g.beginPath();g.arc(p.x,p.y,r,0,TAU);g.fill();
if(r>1.5)glow(p.x,p.y,r*4,'rgba('+col+',.5)',a*.5);
}
if(mode==='galaxy'){const p=project(0,0,0);if(p)glow(p.x,p.y,100*zoom,'rgba(255,215,173,.55)',.75)}
g.globalCompositeOperation='source-over';
if(mode==='solar'){
if($('orbits').checked){g.lineWidth=.8;g.strokeStyle='rgba(145,170,210,.25)';for(const p of planets.slice(1)){g.beginPath();let started=false;for(let j=0;j<=180;j++){const a=j/180*TAU,q=project(Math.cos(a)*p[1],0,Math.sin(a)*p[1]);if(q){if(!started){g.moveTo(q.x,q.y);started=true}else g.lineTo(q.x,q.y)}else started=false}g.stroke()}}
const visible=pos.map((v,i)=>({p:project(...v),i})).filter(v=>v.p).sort((a,b)=>b.p.d-a.p.d);
for(const {p,i} of visible){const body=planets[i],r=Math.max(2,body[2]*p.k);if(p.x+r*3<0||p.x-r*3>W||p.y+r*3<0||p.y-r*3>H)continue;if(i===0)glow(p.x,p.y,r*3,'rgba(255,189,72,.8)',.9);
if(i===6){g.save();g.translate(p.x,p.y);g.rotate(-.22);g.strokeStyle='rgba(220,201,162,.7)';g.lineWidth=r*.35;g.beginPath();g.ellipse(0,0,r*1.8,r*.65,0,0,TAU);g.stroke();g.restore()}
g.save();g.beginPath();g.arc(p.x,p.y,r,0,TAU);g.clip();
const q=g.createRadialGradient(p.x-r*.35,p.y-r*.4,r*.05,p.x,p.y,r);q.addColorStop(0,i===0?'#fffde6':body[3]);q.addColorStop(.65,body[3]);q.addColorStop(1,i===0?'#efa34c':'#111722');g.fillStyle=q;g.fillRect(p.x-r,p.y-r,r*2,r*2);
if(i===3){g.fillStyle='#6b9d76';for(let k=0;k<5;k++){const a=k*2.4+time*.08;g.beginPath();g.ellipse(p.x+Math.cos(a)*r*.6,p.y+Math.sin(a*2)*r*.65,r*.29,r*.17,a,0,TAU);g.fill()}}
if(i===5||i===6){for(let j=0;j<8;j++){g.fillStyle=j%2?'rgba(100,60,39,.18)':'rgba(255,240,205,.18)';g.fillRect(p.x-r,p.y-r+j*r/4,r*2,r*.12)}}
g.restore();if($('orbits').checked){g.font='14px system-ui';g.fillStyle='#cbd8ec';g.fillText(body[0],p.x+r+6,p.y+4)}
}}
$('stats').textContent=mode==='solar'?'SUN + 8 PLANETS':limit.toLocaleString()+' STARS';requestAnimationFrame(draw)}
change('deep');requestAnimationFrame(draw);
