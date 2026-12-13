import * as THREE from './three.module.min.js';
import {setupControls} from './hands.js';
const canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d', {alpha:false});
const {sin,cos,PI,abs,sqrt,exp,min,max,pow} = Math, TAU = 2*PI;
const clamp = v => min(1,max(0,v));
function ease(a,b,t) {
  const x = clamp((t-a)/(b-a));
  return x*x*(3-2*x);
}
let seed = 823;
function rand() {
  seed = (Math.imul(1664525,seed)+1013904223) >>> 0;
  return seed/4294967296;
}
const noise = () => rand()+rand()+rand()-1.5;
function layer(w,h) {
  const c = document.createElement('canvas');
  c.width=w; c.height=h;
  return c.getContext('2d');
}
function polygon(c, color, points) {
  c.beginPath();
  for (let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
  c.closePath();
  c.fillStyle=color; c.fill();
}
function gradient(g,stops) {
  for (const [at,color] of stops) g.addColorStop(at,color);
  return g;
}
let W,H,S;
function resize() {
  const d = min(devicePixelRatio, (matchMedia('(pointer: coarse)').matches?1500:2300)/max(innerWidth,innerHeight));
  W=canvas.width=Math.round(innerWidth*d);
  H=canvas.height=Math.round(innerHeight*d);
  S=min(W/377,(H-(innerWidth<680?80:0)*d)/450);
}
resize();
addEventListener('resize',resize);

const terrain = layer(1600,900);
function landscape(c) {
  c.scale(2,2);
  c.fillStyle=gradient(c.createLinearGradient(0,0,0,450),[
    [0,'#030615'],[.25,'#05091a'],[.46,'#0b1429'],[.58,'#101d32'],
    [.664,'#1c3248'],[.67,'#15283d'],[.76,'#0b182a'],[1,'#101327']]);
  c.fillRect(0,0,800,450);
  polygon(c,'#1a2a41',[0,276,42,278,90,270,135,278,200,285,283,292,490,292,532,286,566,274,602,278,660,264,691,267,742,258,800,263,800,301,0,301]);
  polygon(c,'#122239',[0,285,40,280,79,289,101,278,151,290,303,297,501,295,586,283,612,285,657,271,679,281,717,276,757,268,800,265,800,300,0,300]);
  polygon(c,'#0b1729',[0,292,55,285,97,294,103,289,136,292,231,299,488,298,542,293,581,287,598,283,616,291,646,286,660,279,670,285,693,277,708,285,736,279,764,286,800,284,800,302,0,302]);
  polygon(c,'#284157',[18,291,62,274,42,289,55,294]);
  polygon(c,'#203549',[87,284,101,278,118,290,101,286,95,289]);
  polygon(c,'#233c51',[577,293,601,282,592,292,605,298]);
  polygon(c,'#2a455d',[636,292,665,269,657,286,669,289,653,287,645,293]);
  polygon(c,'#1e324a',[693,281,718,271,714,282,743,288,722,286,705,290]);
  c.fillStyle='#1b3148'; c.fillRect(0,300,800,1);
  c.fillStyle='#a9d8ff0a'; c.fillRect(0,301,800,.7);
  for(let i=0;i<500;i++){
    const x=rand()*850-25, v=rand(), y=303+v*v*155;
    const l=8+rand()*96, h=(1+v*v*22)*rand();
    polygon(c,i%2?'#628ec809':'#0003170f',[x,y,x+l,y+rand()*h,x+l*.65+(x-400)*h*.013,y+h]);
  }
}
landscape(terrain);

const sky = layer(400,96), lights = sky.createImageData(400,96);
function aurora(t) {
  const p=lights.data;
  p.fill(0);
  for(let i=0;i<400;i++) {
    const x=2*i, f=t*.28, u=x+10*sin(x*.036+f);
    const fold=sin(u*.024+f)+.23*sin(x*.076-f);
    const strand=sin(x*.24+f)+sin(x*.44-2*f)+.5*sin(x*.12);
    function band(y,w,a,r,g,b) {
      for(let j=0;j<min(96,(y+w*.63)/2);j++) {
        const v=(2*j-y)/w;
        const l=a*(.61*exp(-v*v*(v>0?11:1.1))+.39*exp(-abs(v+.09)*2.1))
                *(1+.021*strand+.17*sin(x*.043+f)+.07*cos(x*.07-f+v*.65));
        const k=(j*400+i)*4;
        p[k]+=r*l; p[k+1]+=g*l; p[k+2]+=b*l; p[k+3]=255;
      }
    }
    if (x<385) {
      const a=ease(375,235,x), v=ease(40,295,x);
      band(33+v*48+10*fold+9*sin(.031*x+f),24,a*.52,14+60*v,124-78*v,108+48*v);
      band(16+41*v+12*fold,27,a*.15,53,127,180);
    } else {
      const a=ease(439,580,x);
      const drift=u+36*sin(f*.93);
      band(90+46*cos((drift-714)*.016)+10*fold,32,ease(610,741,x)*.56,12,85,141);
      band(76+38*cos((drift-639)*.016)+11*fold,40,a*.76,15,148,107);
      band(28+28*cos((drift-683)*.019)+8*fold,48,a*ease(484,689,x)*.7,144,53,133);
      band(51+17*cos((x-680)*.017+f*.4)+6*fold,21,a*.43,76,72,153);
    }
  }
  sky.putImageData(lights,0,0);
}
const code = `def winter_night(time, snow):
    wind = sin(time * 0.3)
    for flake in snow:
        flake.drift(wind)
        flake.fall()
    return sky.reflect()

def frost(branch, radius):
    flakes = scatter(radius)
    return branch + flakes

def starlight(angle, time):
    pulse = 0.6 + 0.4*cos(time)
    rays = sin(angle * 8.0)
    return pulse * rays ** 2

def garland(height, time):
    turn = 13 * pi * height
    phase = turn + time * 0.05
    radius = 1 - height
    return orbit(radius, phase)

def snowfall(count, time, height):
    drift = 0.4*cos(time + 0.3)
    fall = speed * time + seed
    return drift, fall % height

def shimmer(seed, time):
    glow = 0.5 + 0.5 * sin(time)
    return 0.3 + 0.7 * glow ** 3

def ripple_waves(time):
    return cos(time)*0.2 + 0.8

draw_tree(starlight, snow)
`.split('\n');
function background(t,pan) {
  ctx.setTransform(W/800,0,0,H/450,0,0);
  ctx.globalCompositeOperation='source-over';
  ctx.drawImage(terrain.canvas,0,0,800,450+pan*1.5);
  ctx.globalCompositeOperation='lighter';
  ctx.drawImage(sky.canvas,0,0,800,192);
  ctx.save();
  ctx.globalAlpha=.27;
  ctx.translate(0,450+pan); ctx.scale(1,-1);
  ctx.drawImage(sky.canvas,-30,-21,841,177);
  ctx.restore();
  ctx.globalAlpha=1;
  if(W>H*1.18) {
    ctx.font='5.2px Consolas,monospace';
    for(let i=0;i<code.length;i++){
      const y=66+i*8.3+6*sin(t*.28);
      ctx.fillStyle='rgba(157,188,219,'+.24*ease(55,100,y)*ease(356,260,y)+')';
      ctx.fillText(code[i],25,y);
    }
  }
}

// Each branch is a curved spine with paired, slightly upward sweeping shoots.
const needles=[], tips=[];
function tree() {
  const tiers=[87,96,105,118,132,148,166,185,205,226,249,274,301,329,357];
  for(const [i,y] of tiers.entries()){
    const reach=(y-76)*.49+1.6, n=6+i;
    const offset=rand()*TAU;
    for(let j=0;j<n;j++){
      const a=offset+TAU*(j+.21*noise())/n;
      const r=reach*(.90+.16*rand()), dy=(y-77)*(.18+.06*rand())+9;
      const y0=y+noise()*(3+.5*i);
      const tip = new THREE.Vector3().setFromCylindricalCoords(r,a,y0);
      tips.push(tip);
      const count=149+i*59;
      for(let k=0;k<count;k++){
        const b=1-rand()**1.72, side=(rand()<.5?-1:1);
        const u=rand(), w=sin(PI*b)**.68;
        const twig=(.027+.155*w)*u;
        const radius=r*(b+twig*.7)+noise()*2;
        const theta=a+side*twig*1.11+noise()*(.031+.02*w);
        const h=y0-dy*(1-b)**1.61+sin(PI*b)*.135*dy
              -twig*(.18+u*.34)*dy + noise()*(2.2+w*4.4+i*.12);
        const v=new THREE.Vector3().setFromCylindricalCoords(radius,theta,h);
        v.light=(.029+.185*rand()**3)*(.42+.78*b);
        const phase=rand()*TAU;
        v.s=sin(phase); v.c=cos(phase);
        needles.push(v);
      }
    }
  }
}
tree();
const dust=layer(1280,896), frame=dust.createImageData(1280,896);
const pixels=new Uint32Array(frame.data.buffer), energy=new Float32Array(pixels.length);
// Precompute the silver-blue ramp once for both the needles and the lake.
const palette=new Uint32Array(333);
for(let i=0;i<palette.length;i++){
  palette[i]=0xff000000 | (min(255,i*1.06)<<16) | (min(255,i*.88)<<8) | min(255,i*.77);
}
// The camera looks down -Z. Keep the drawing's positive Y pointing down.
const camera=new THREE.PerspectiveCamera(2*Math.atan(224/1850)*180/PI,640/448,1,4000);
camera.position.z=1850;
camera.updateMatrixWorld();
const model=new THREE.Group(), cloud=new THREE.Group();
const projection=new THREE.Matrix4(), cloudProjection=new THREE.Matrix4();
const cloudPos=new THREE.Vector3();
const pos=new THREE.Vector3();
function project(v,shift=0) {
  pos.copy(v);
  pos.y-=218;
  pos.applyMatrix4(projection);
  if(shift>.0001) {
    cloudPos.copy(v.cloud);
    cloudPos.y-=218;
    pos.lerp(cloudPos.applyMatrix4(cloudProjection),shift);
  }
  pos.x*=320;
  pos.y=218+pos.y*224;
  return pos;
}
function glitter(x,y,intensity) {
  const u=(320+x)*2, v=(y+6)*2;
  if(u<0 || v<0 || u>=1279 || v>=895) return;
  const ix=u|0, iy=v|0, fx=u-ix, fy=v-iy, k=ix+iy*1280;
  energy[k]+=intensity*(1-fx)*(1-fy);
  energy[k+1]+=intensity*fx*(1-fy);
  energy[k+1280]+=intensity*(1-fx)*fy;
  energy[k+1281]+=intensity*fx*fy;
}
function branches(t,level) {
  energy.fill(0);
  const phase=t*3.6, a=sin(phase), b=cos(phase);
  for(const v of needles) {
    if(v.y<level-12)continue;
    project(v,spread);
    const e=model.matrix.elements;
    const z=e[2]*v.x+e[6]*(v.y-218)+e[10]*v.z;
    const depth=clamp(.46+z/(v.y+8));
    const l=v.light*(.26+1.42*depth)*(.92+.71*(a*v.c+b*v.s));
    glitter(pos.x,pos.y,l*ease(level-9,level+10,v.y)*(945+spread*870));
  }
  for(let i=0;i<energy.length;i++) pixels[i]=palette[min(332,energy[i]|0)];
  dust.putImageData(frame,0,0);
  ctx.drawImage(dust.canvas,-320,-6,640,448);
  for(let i=0;i<tips.length;i++){
    const tip=tips[i];
    if(tip.y<level) continue;
    project(tip,spread);
    const pulse=.5+.5*sin(t*3.9+i*123.4);
    const light=(.55+.38*spread)*pulse**4;
    if(light>.035) shine(pos.x,pos.y,8+9*pulse,light);
    if(light>.49) flare(pos.x,pos.y,4,light,.3*i);
  }
}

const glint=layer(72,72);
glint.fillStyle=gradient(glint.createRadialGradient(36,36,0,36,36,36),[
  [0,'#ffffff'],[.06,'#d9efffeb'],[.18,'#accfff74'],[.42,'#84b5fc23'],[1,'#729ff500']]);
glint.fillRect(0,0,72,72);
function shine(x,y,size,light) {
  ctx.globalAlpha=clamp(light);
  ctx.drawImage(glint.canvas,x-size/2,y-size/2,size,size);
  ctx.globalAlpha=1;
}
function flare(x,y,r,brightness,angle=0) {
  ctx.save();
  ctx.translate(x,y); ctx.rotate(angle);
  ctx.globalAlpha=brightness;
  for(let k=0;k<4;k++){
    const l=r*[1,.57,.72,.55][k], w=.27+r*.009;
    polygon(ctx,'#c1def5',[-l,0,0,w,l,0,0,-w]);
    ctx.rotate(PI/4);
  }
  ctx.restore();
}
function star(x,y,r,t) {
  const pulse=.63+.22*sin(3.1*t)+.15*cos(4*t);
  shine(x,y,9*r,.31); shine(x,y,4*r,.52);
  flare(x,y,37+20*pulse,.35+.39*pulse,.03*sin(t*3));
  ctx.save();
  ctx.translate(x,y); ctx.scale(r,r);
  ctx.rotate(-.21+.12*cos(t*1.7)+3.9*ease(0,6.85,t));
  ctx.globalCompositeOperation='source-over';
  const vertex=(i,s)=>[s*sin(i*PI/5),-s*cos(i*PI/5)];
  const pts=Array.from({length:10},(_,i)=>vertex(i,i%2?.46:1));
  for(let i=0;i<10;i++){
    const a=pts[i], b=pts[(i+1)%10], m=vertex(i+.55,.29);
    const v=122+88*(.5+.5*cos(i*3.5+3*t));
    const glass=gradient(ctx.createLinearGradient(0,0,...a),[
      [0,'#e2f6ff'],[.35,'rgb('+v+','+(v+20)+','+(v+40)+')'],[1,'#d5f7ff']]);
    polygon(ctx,glass,[0,0,...a,...b]);
    polygon(ctx,'#eafaff70',[...a,...b,...m]);
    ctx.lineWidth=.032;
    ctx.strokeStyle='#d9f6ffbd'; ctx.stroke();
  }
  ctx.restore();
  shine(x,y,r*1.7,.56);
}
const lake=layer(1360,150), reflection=lake.createImageData(1360,150);
const ringPixels=new Uint32Array(reflection.data.buffer);
const rings=Array.from({length:5700},(_,i)=>{
  const a=rand()*TAU, r=[163,205,263,332][i%4]+noise()*4;
  const x=Math.round(680+2*r*sin(a)), y=Math.round(75+.194*r*cos(a)+noise()*4.8);
  return {k:y*1360+x, phase:a*3+r*.044, b:345*rand()**2, outer:i%4===3};
});
function ripples(t) {
  const f=ease(2.4,5.6,t), scale=.28+.72*f+.09*sin(t*4)*(1-f);
  ringPixels.fill(0);
  const fade=ease(.05,.92,f);
  for(const p of rings){
    if(!p.outer && fade===0) continue;
    const l=.15+.8*pow(.5+.5*cos(p.phase+t*1.5),6);
    const v=l*p.b*(p.outer ? 1 : fade);
    ringPixels[p.k]=palette[v|0];
    ringPixels[p.k+1]=palette[(v*.45)|0];
    ringPixels[p.k+1360]=palette[(v*.35)|0];
  }
  lake.putImageData(reflection,0,0);
  const x=81*sin(t*2.9-1.1)*(1-f), y=372-28*(1-f);
  ctx.drawImage(lake.canvas,x-340*scale,y-37.5*scale,680*scale,75*scale);
}

function turns(t) {
  const u=max(0,t-1);
  return min(5.78,.475*u+.103*u*u);
}
function path(s,t,zoom) {
  const r=(170-26.3*s)*ease(5.78,5.32,s), theta=-TAU*s;
  const v=new THREE.Vector3().setFromCylindricalCoords(r,theta,369-49.4*s);
  v.y+=v.z*(.18*(zoom-1)-.035) - 12*ease(5.4,5.78,s);
  project(v);
  v.z=model.matrix.elements[2]*v.x+model.matrix.elements[10]*v.z;
  v.x=pos.x; v.y=pos.y;
  return v;
}
function ribbon(end,t,zoom) {
  const segments=Math.ceil(end*96);
  const line=[], sparks=[];
  for(let i=0;i<=segments;i++) {
    const s=min(end,i/96), p=path(s,t,zoom);
    const depth=p.z/(170-26.3*s);
    const fade=ease(0,.085,s)*ease(5.72,5.38,s)*(1-spread);
    line.push([p.x,p.y,fade*(.22+.78*ease(-.92,.72,depth))]);
    if(s<5.38 && (i%96===45 || i%96===77 || i%96===8)) {
      const v=path(max(0,s+.12*sin(t*1.4+i)),t,zoom);
      sparks.push([v.x,v.y,(1-spread)*(.52+.48*sin(t*3+i))]);
    }
  }
  ctx.lineCap='round';
  for (const [width,light] of [[9,.037],[4,.10],[2,.25],[.85,.94]]) {
    ctx.lineWidth=width;
    ctx.strokeStyle='#d2e8ff';
    for(let i=1;i<line.length;i+=4) {
      ctx.beginPath();
      ctx.moveTo(line[i-1][0],line[i-1][1]);
      for(let j=i;j<min(i+4,line.length);j++) ctx.lineTo(line[j][0],line[j][1]);
      ctx.globalAlpha=line[i][2]*light;
      ctx.stroke();
    }
  }
  ctx.globalAlpha=1;
  for(const [x,y,l] of sparks) {
    shine(x,y,16,l); flare(x,y,4,l);
  }
}
const snow=Array.from({length:285},()=>({x:rand(),y:rand(),z:rand(),a:rand()*TAU}));
function snowfall(t) {
  const w=W/S,h=H/S;
  ctx.setTransform(S,0,0,S,0,0);
  for(const p of snow){
    const x=p.x*w+7*sin(p.a+t*.67), y=(p.y*(h+18)+t*(5+24*p.z))%(h+18)-9;
    const l=(.28+.19*sin(t*1.5+p.a))*(.5+.65*p.z);
    if(p.z<.65) {
      ctx.fillStyle='#d6ebff'; ctx.globalAlpha=l;
      ctx.fillRect(x,y,.85,.85); ctx.globalAlpha=1;
    } else shine(x,y,2+p.z**5*11,l);
    if(p.z<.09) flare(x,y,2.4,.5,p.a+t*.5);
  }
}

const decorations=[
  [28,137,'bell'],[-28,157,'bell'],[45,164,'red'],[-52,184,'bell'],[-17,184,'red'],
  [61,212,'bell'],[15,217,'red'],[-52,218,'snow'],[46,240,'bell'],[-6,252,'gold'],
  [15,270,'white'],[-51,282,'bell'],[-69,307,'green'],[-65,334,'gold'],[114,333,'red'],
  [79,282,'snow'],[-15,120,'green'],[-95,253,'snow'],[85,246,'red',-1],[104,285,'red',-1],
  [108,310,'gold',-1],[84,322,'white',-1],[67,244,'gold',-1],[53,185,'gold',-1]
].map(([x,y,type,front=1])=>{
  const r=max(abs(x)+1,(y-71)*.45);
  return {p:new THREE.Vector3(x,y,front*sqrt(r*r-x*x)),type};
});
const colors={
  red:['#ffbec5','#ed2840','#570621'],gold:['#fff8bc','#e8ac40','#774017'],
  white:['#fff','#dce9ff','#67748b'],green:['#a8ffc7','#31b16a','#104739']
};
function ornament(type) {
  ctx.lineWidth=.58;
  ctx.strokeStyle='#d6edffb5';
  ctx.beginPath(); ctx.moveTo(0,-15); ctx.lineTo(0,-4); ctx.stroke();
  if(type==='bell') {
    ctx.strokeStyle='#ffe3ab';
    ctx.stroke(new Path2D('M-7 6 Q-5 4 -4 -2 C-3 -8 3 -8 4 -2 Q5 4 7 6 Q0 9 -7 6 Z M-7 6 Q0 4 7 6 M-4 1 Q0 -1 4 1 M0 -6 Q-3 -10 0 -10 T0 -6 M-2 7 Q0 11 2 7 M-1 -6 L-2 5 M1 -6 L2 5'));
    ctx.strokeStyle='#fff4df';
    ctx.stroke(new Path2D('M0 -6 C-9 -12 -8 -1 0 -6 C9 -12 8 -1 0 -6'));
  } else if(type==='snow'){
    for(let j=0;j<6;j++){
      ctx.stroke(new Path2D('M0 0 V9 M-2 5 L0 7 2 5 M-2 2 L0 4 2 2'));
      ctx.rotate(PI/3);
    }
  } else {
    const [a,b,c]=colors[type];
    ctx.fillStyle='#ccb891'; ctx.fillRect(-1.2,-5.2,2.4,2);
    ctx.fillStyle=gradient(ctx.createRadialGradient(-1.5,-1.8,.2,0,0,4),[[0,a],[.41,b],[1,c]]);
    ctx.beginPath(); ctx.arc(0,0,4,0,TAU); ctx.fill();
    ctx.fillStyle='white'; ctx.fillRect(-1.8,-2.1,1.05,.9);
  }
}
function ornaments(t,front) {
  ctx.save();
  ctx.globalCompositeOperation='source-over';
  for(const {p,type} of decorations){
    project(p,spread);
    pos.z=model.matrix.elements[2]*p.x+model.matrix.elements[10]*p.z;
    if((pos.z>0)!==front) continue;
    const f=ease(7.64,8.58,t-.26*sin(p.y));
    ctx.save();
    ctx.translate(pos.x,pos.y);
    const scale=(.89+.0021*pos.z)*f;
    ctx.scale(scale,scale);
    ctx.globalAlpha=clamp(f*(.23+.77*ease(-45,12,pos.z)+spread*.22));
    ornament(type);
    ctx.restore();
  }
  ctx.restore();
}

// Thin connecting strokes and filled downstrokes of a copperplate pen.
const letters={
  M:[35,'M-8 -3 C-13 4 1 2 6 -11 L12 -30 M13 -1 L29 -30 M28 0 Q32 0 35 -6',
    'M12 -30 L15 -31 L14 0 L12 0 Z M28 -30 L31 -31 Q27 1 29 0 L25 0 Z'],
  e:[13,'M-1 -4 C1 -8 9 -6 9 -12 C9 -17 1 -13 1 -5 Q1 6 13 -6',
    'M7 -14 C0 -14 -5 3 6 0 Q1 0 3 -8 Q4 -12 7 -14'],
  r:[12,'M0 -6 Q5 -18 4 -15 Q2 -11 8 -12 C6 -5 2 8 12 -6',
    'M7 -12 L10 -13 Q4 1 7 -1 C2 3 3 -4 7 -12'],
  y:[18,'M0 -6 L3 -14 M4 0 Q8 -1 13 -14 M12 -5 C10 22 -6 18 1 11 Q4 8 11 5 Q16 2 18 -6',
    'M2 -14 L5 -14 Q0 3 6 -1 Q-3 4 2 -14 M12 -14 L15 -14 Q12 10 4 14 Q10 9 12 -14'],
  C:[22,'M8 -14 C19 -11 25 -34 13 -30 C-4 -25 -6 14 22 -6 M17 -25 C21 -33 -6 -31 -4 -21 Q-2 -15 7 -22',
    'M17 -30 C3 -31 -11 4 10 0 C-5 0 9 -31 17 -30'],
  h:[16,'M0 -6 L6 -30 M2 -1 C8 -20 16 -18 10 -5 Q8 5 16 -6',
    'M5 -30 L8 -31 L3 0 L0 0 Z M9 -14 C15 -16 5 3 12 -1 Q8 0 13 -10 Q14 -15 9 -14'],
  i:[8,'M0 -6 L3 -14 M2 -8 Q-1 7 8 -6','M2 -14 H5 Q0 1 5 -1 Q-2 3 2 -14 M4 -18 a1.4 1.4 0 1 1 .1 0'],
  s:[12,'M0 -6 Q8 -17 7 -14 C3 -8 14 1 3 0 Q-1 -1 2 -4 M5 0 Q9 0 12 -6',
    'M7 -15 Q4 -12 5 -8 Q10 1 2 0 C14 2 6 -8 7 -15'],
  t:[10,'M0 -6 L6 -23 M-1 -14 L10 -14 M2 -6 Q1 6 10 -6',
    'M5 -23 L8 -24 Q1 0 5 -1 Q-2 4 5 -23'],
  m:[24,'M0 -6 L3 -14 M3 -5 Q15 -26 9 -4 Q21 -25 18 -5 Q16 6 24 -6',
    'M2 -14 H5 L2 0 H-1 Z M9 -14 Q11 -13 7 0 H10 Q15 -16 9 -14 M17 -14 Q19 -13 16 -4 Q15 1 20 0 Q17 0 20 -10 Q21 -15 17 -14'],
  a:[16,'M11 -11 Q7 -20 1 -7 C-2 3 6 3 11 -11 Q7 8 16 -6',
    'M9 -14 C1 -15 -5 2 4 0 Q0 -2 6 -11 Z M10 -13 L13 -14 Q8 0 12 -1 Q6 3 10 -13'],
  ' ':[12,'','']
};
function greeting(t,opacity) {
  ctx.save();
  ctx.globalAlpha=ease(8.24,9.15,t)*opacity;
  ctx.translate(-126,420);
  ctx.transform(1.06,0,-.94,1,0,0);
  ctx.strokeStyle=ctx.fillStyle='#e2f0ff';
  ctx.lineWidth=.62;
  for(const ch of 'Merry Christmas'){
    const [advance,thin,thick]=letters[ch];
    ctx.stroke(new Path2D(thin)); ctx.fill(new Path2D(thick));
    ctx.translate(advance,0);
  }
  ctx.restore();
}


function cloudPoint(v,i) {
  const r=12+rand()**.66*224, a=TAU*(i%4)/4+r*.021+noise()*.48;
  v.cloud=new THREE.Vector3(r*cos(a),218+.68*r*sin(a),noise()*134);
}
needles.forEach(cloudPoint);
tips.forEach(cloudPoint);
decorations.forEach(({p},i)=>cloudPoint(p,i));

const target=setupControls(canvas);
let previous=0, time=0, lastSky=-100, yaw=0, pitch=0, zoom=1, spread=0, drift=0, spin=0;
function draw(now) {
  const dt=previous?min(.1,(now-previous)*.001):0;
  previous=now;
  time+=dt;
  const damp=(v,end)=>THREE.MathUtils.damp(v,end,6,dt);
  if(target.reset){drift=0;target.reset=false}
  if(target.active) time=max(time,9.2);
  const t=time;
  yaw=damp(yaw,target.yaw);
  pitch=damp(pitch,target.pitch);
  spread=damp(spread,target.spread);
  zoom=damp(zoom,target.zoom);
  if(!target.holding) {
    drift-=dt*.062*(1-spread)*ease(6,8,t);
    spin+=dt*.18*spread;
  }
  const viewAngle=drift+yaw;
  model.rotation.set(-.035+pitch,viewAngle,0,'XYZ');
  model.updateMatrix();
  projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(model.matrix);
  cloud.rotation.set(pitch,.36*sin(yaw),spin+yaw*.48,'XYZ');
  cloud.updateMatrix();
  cloudProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(cloud.matrix);

  const near=1-ease(1.85,5.05,t);
  if(now-lastSky>55){aurora(t);lastSky=now}
  background(t,11*near);
  ctx.setTransform(S,0,0,S,W/2,H/2-225*S+(innerWidth<680?21*W/innerWidth:0));
  ripples(t);
  const approach=min(1+near*.49,W/S/354);
  const size=approach*zoom;
  const s=turns(t),head=path(s,t,approach);
  const base=369-near*67;
  ctx.save();
  ctx.translate(0,218+(base-369)-151*(approach-1));
  ctx.scale(size,size);
  ctx.translate(0,-218);
  if(t>7.3) ornaments(t,false);
  if(s>0){
    branches(t,369-49.4*s-12*ease(5.4,5.78,s));
    if(spread<.998) ribbon(s,t,approach);
  }
  if(t>7.3) ornaments(t,true);
  const arrival=ease(6.48,7.06,t), launch=ease(.66,1.23,t);
  project(new THREE.Vector3(0,62,0));
  const x=head.x*(1-arrival)+pos.x*arrival;
  const y=head.y*(1-arrival)+(pos.y*(1-spread)+218*spread)*arrival;
  star(x*launch+12*sin(4*t-.8)*(1-launch),
       (369+(257+7*cos(6*t)-base)/approach)*(1-launch)+y*launch,
       (25-12*ease(1.18,1.96,t)+2*arrival)/size,t);
  ctx.restore();
  const lowerEdge=zoom*(155+125*abs(pitch)+spread*16);
  if(t>8.24 && lowerEdge<185) greeting(t,ease(185,161,lowerEdge));
  snowfall(t);
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
