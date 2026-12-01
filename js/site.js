{
const NS='http://www.w3.org/2000/svg';
const $=id=>document.getElementById(id);
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;};
// sine ease: a gentle start and finish with a soft middle (peaks at half the speed of ease), used for the unzip
const easeSoft=x=>{x=clamp(x);return (1-Math.cos(Math.PI*x))/2;};
const easeOut=x=>{x=clamp(x);return 1-Math.pow(1-x,3);};
const backOut=x=>{x=clamp(x);const c1=1.4,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2);};
const seg=(t,a,b)=>(t-a)/(b-a);
const lerp=(a,b,k)=>a+(b-a)*k;
// Attribute writes skip values that haven't changed, so resting scenes cost almost nothing per frame.
const set=(el,o)=>{const c=el.__a||(el.__a={});for(const k in o){const v=String(o[k]);if(c[k]!==v){c[k]=v;el.setAttribute(k,v);}}};
const sa=(el,k,v)=>set(el,{[k]:v});
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
/* Layout cache: section positions are measured once, and again after a resize or font load,
   instead of every frame. */
let L=null;
const pins=[...document.querySelectorAll('.pin')].map(sec=>({sec,stage:sec.querySelector('.stage'),y:null}));
function measure(){L=new Map();for(const el of document.querySelectorAll('section'))L.set(el,{top:el.offsetTop,h:el.offsetHeight});for(const p of pins)p.sh=p.stage.offsetHeight;L.max=document.documentElement.scrollHeight-innerHeight;}
const lay=el=>{if(!L)measure();return L.get(el);};
const relayout=()=>{L=null;for(const p of pins)p.y=null;};
// During a glide, scenes follow the glide's exact position (glideY), not scrollY: Safari rounds scrolling to
// whole pixels, so at the slow start and end of a glide scrollY moves in uneven 0/1/2px steps and the
// animation stutters. Pinned stages still follow the real scrollY, so they stay perfectly still.
let glideY=null;
const progressAt=(el,y)=>{const b=lay(el);return clamp((y-b.top)/Math.max(1,b.h-innerHeight));};
const progress=el=>progressAt(el,glideY??scrollY);
// Where the page is heading: the end of the current glide, or where it is now. Pinned scenes that change in
// steps (the feed, Inner Circle) follow this, so they change the moment you swipe, not halfway through.
const aimY=()=>scrollAnim?scrollAnim.y1:(glideY??scrollY);
const near=(el,m=200)=>{const b=lay(el);return scrollY+innerHeight>b.top-m&&scrollY<b.top+b.h+m;};
/* Pinned scenes are held in place by the animation loop (not CSS position:sticky). iPhone Safari
   paints a frozen colour behind its status bar and address bar when a sticky panel touches them;
   with ordinary content it shows the page itself, so the hero's picture can run on behind the bars.
   This runs in the same frame as the stepped scroll, so the two never drift apart. */
function pinStages(){for(const p of pins){const b=lay(p.sec),y=Math.round(Math.max(0,Math.min(scrollY-b.top,b.h-p.sh)));if(p.y!==y){p.y=y;p.stage.style.transform=`translate3d(0,${y}px,0)`;}}}

/* ---------- HERO: port of setT from timesake-welcome.html ---------- */
const hero=$('hero'), hsvg=$('heroSvg');
const starData=[[120,560,3,1.0],[960,520,2.5,1.1],[210,860,2.5,1.2],[880,900,3,1.3],[700,830,2,1.4],[360,950,2,1.5],[1000,1010,2,1.6],[80,1040,2,1.7],[300,1080,1.8,1.8],[640,1010,1.6,1.9],
  // outside the phone's view (x < 0 or > 1080): only seen through the wider windscreen on landscape screens
  [-380,600,2.5,1.15],[-760,880,2,1.35],[-1100,700,2.2,1.55],[-560,1040,1.8,1.75],[1460,580,2.5,1.25],[1840,900,2,1.45],[2200,680,2.2,1.65],[1640,1060,1.8,1.85]];
const stars=$('stars'); starData.forEach(()=>stars.appendChild(document.createElementNS(NS,'circle')));
const dashes=$('dashes'), ND=6; for(let i=0;i<ND;i++) dashes.appendChild(document.createElementNS(NS,'rect'));
const mdashes=$('mdashes'), MD=5; for(let i=0;i<MD;i++) mdashes.appendChild(document.createElementNS(NS,'rect'));
const CROP={x:380,y:350,w:320}, TILE={x:240,y:520,w:600};
const Z0=1.9, Z1=3.9;
/* The mirror's soft shadow (a pill blurred with stdDeviation 22, opacity .28) is built from stacked pills,
   each a little smaller, whose opacities add up to the same Gaussian fade. A live feGaussianBlur inside the
   zooming camera made Safari re-blur it in software on every frame of the dashboard-to-icon zoom. */
{const SD=22,R=2.4*SD,N=18,A=.28,g=$('mshadow');
  const Phi=x=>{const t=1/(1+.3275911*Math.abs(x)/Math.SQRT2),e=1-t*(.254829592+t*(-.284496736+t*(1.421413741+t*(-1.453152027+t*1.061405429))))*Math.exp(-x*x/2);return .5*(1+Math.sign(x)*e);};
  let prev=0;
  for(let j=0;j<=N;j++){const o=R-j*2*R/N, T=j<N?A*Phi(-(o-R/N)/SD):A, op=1-(1-T)/(1-prev); prev=T;
    const r=document.createElementNS(NS,'rect');
    set(r,{x:170-o,y:470-o,width:800+2*o,height:300+2*o,rx:150+o,opacity:op.toFixed(4)}); g.appendChild(r);}
}
// The dusk surround with the icon-shaped hole cut out, as one even-odd path (cheaper than an SVG mask).
const rrect=(x,y,w,h,r)=>{r=Math.min(r,w/2,h/2);const f=v=>v.toFixed(2);
  return `M${f(x+r)} ${f(y)}H${f(x+w-r)}A${f(r)} ${f(r)} 0 0 1 ${f(x+w)} ${f(y+r)}V${f(y+h-r)}A${f(r)} ${f(r)} 0 0 1 ${f(x+w-r)} ${f(y+h)}H${f(x+r)}A${f(r)} ${f(r)} 0 0 1 ${f(x)} ${f(y+h-r)}V${f(y+r)}A${f(r)} ${f(r)} 0 0 1 ${f(x+r)} ${f(y)}Z`;};
const T_COPY=Z1-0.2, T_HINT=Z1+0.9, T_PULSE=Z1+1.2, T_SEAM=Z1+2.7, T_DRAG=Z1+3.3, T_DRAG_END=Z1+4.3, T_EXPAND=Z1+4.2, T_EXPAND_END=Z1+5.2;
let vb={x:0,y:0,w:1080,h:1920}, xb=vb;
// The hero SVG runs BLEED px past the top and bottom of the screen (see #heroSvg in site.css), so on
// iPhone its picture shows behind the status bar and address bar. vb is the on-screen area as before;
// xb is vb plus the bleed, used for backgrounds that should fill everything.
const BLEED=160;
function layoutHero(){
  const H=hero.querySelector('.stage').offsetHeight||innerHeight, a=innerWidth/H;
  const w=Math.max(1080,1920*a), h=Math.max(1920,1080/a);
  vb={x:540-w/2,y:960-h/2,w,h};
  const bu=BLEED*h/H; xb={x:vb.x,y:vb.y-bu,w:vb.w,h:vb.h+2*bu};
  sa(hsvg,'viewBox',`${xb.x} ${xb.y} ${xb.w} ${xb.h}`);
  // On screens wider than the phone's 9:16 view, the windscreen pillars move outwards (80% of the extra
  // width), showing more sky and landscape either side of the road. On a phone dx is 0: nothing changes.
  const dx=Math.max(0,(w-1080)/2*.8);
  sa($('pillarL').firstElementChild,'points',`-3000,360 ${170-dx},410 ${50-dx},1560 -3000,1560`);
  sa($('pillarR').firstElementChild,'points',`4080,360 ${910+dx},410 ${1030+dx},1560 4080,1560`);
  for(const id of ['bgR','vbgR']) set($(id),{x:xb.x,y:xb.y,width:xb.w,height:xb.h});
}
function fadeMove(id,t,a,b,dx,dy,fn){const k=(fn||easeOut)(seg(t,a,b));const el=$(id);sa(el,'opacity',clamp(seg(t,a,a+(b-a)*.6)).toFixed(3));sa(el,'transform',`translate(${(1-k)*dx},${(1-k)*dy})`);}
let tapAt=-9, heroArmed=false, heroArmAt=-9;
function heroFrame(t,a){
  fadeMove('pillarL',t,0,.55,-260,0); fadeMove('pillarR',t,0,.55,260,0);
  fadeMove('dash',t,.15,.70,0,380); fadeMove('head',t,.25,.80,0,-420);
  fadeMove('sky',t,.35,.95,0,0); fadeMove('ground',t,.55,1.05,0,90);
  {const k=easeOut(seg(t,.70,1.25)),r=$('road');sa(r,'opacity',clamp(seg(t,.70,.95)).toFixed(3));sa(r,'transform',`translate(0,1560) scale(1,${(0.2+0.8*k).toFixed(4)}) translate(0,-1560)`);}
  fadeMove('mirror',t,.85,1.55,0,-520,backOut);
  [...stars.children].forEach((c,i)=>{const[x,y,r,st]=starData[i];const al=easeOut(seg(t,st,st+.5));const tw=.75+.25*Math.sin(a*5+i*1.7);set(c,{cx:x,cy:y,r,opacity:(al*tw*.85).toFixed(3)});});
  sa($('moon'),'opacity',(.9*easeOut(seg(t,1.2,1.9))).toFixed(3));
  const da=clamp(seg(t,1.0,1.4));
  [...dashes.children].forEach((d,i)=>{const s=((i/ND)+a*.32)%1;const y=1180+330*s*s,w=3+13*s*s,h=6+70*s*s*s+18*s;set(d,{x:540-w/2,y,width:w,height:h,rx:w/2,opacity:(clamp(s*6)*da).toFixed(3)});});
  const k=easeSoft(seg(t,Z0,Z1));
  const ma=clamp(seg(t,1.3,1.6))*(1-clamp(seg(t,Z1-.6,Z1)));
  [...mdashes.children].forEach((d,i)=>{const s=(((i/MD)-a*.38)%1+1)%1;const y=539.3+150*s*s,w=2+9*s*s,h=3+30*s*s*s+8*s;set(d,{x:540-w/2,y,width:w,height:h,rx:w/2,opacity:(.55*clamp(s*5)*ma).toFixed(3)});});
  sa($('glare'),'transform',`translate(${-320+1250*easeOut(seg(t,1.5,2.4))},0)`);
  sa($('sun'),'cy',(539.3+46*(1-easeSoft(seg(t,Z0-.2,Z1)))).toFixed(2));
  const s=Math.exp(lerp(0,Math.log(TILE.w/CROP.w),k));
  const cx=lerp(540,CROP.x+CROP.w/2,k), cy=lerp(960,CROP.y+CROP.w/2,k), py=lerp(960,TILE.y+TILE.w/2,k);
  sa($('cam'),'transform',`translate(540,${py}) scale(${s}) translate(${-cx},${-cy})`);
  {const outer=`M${xb.x} ${xb.y}h${xb.w}v${xb.h}h${-xb.w}Z`;
   sa($('surround'),'d',t>=Z1?outer:outer+rrect(lerp(xb.x,TILE.x,k),lerp(xb.y,TILE.y,k),lerp(xb.w,TILE.w,k),lerp(xb.h,TILE.w,k),lerp(0,135,k)));}
  const out=1-easeOut(seg(t,T_DRAG,T_DRAG+.4));
  const wa=easeOut(seg(t,T_COPY,T_COPY+.7));
  sa($('word'),'opacity',(wa*out).toFixed(3)); sa($('word'),'transform',`translate(0,${(1-wa)*24})`);
  sa($('tag'),'opacity',(.9*easeOut(seg(t,T_HINT,T_HINT+.6))*out).toFixed(3));
  const landed=t>=Z1;
  sa($('cam'),'opacity',landed?0:1);
  // sun pulse: repeats every 2.5s while waiting, as in the app
  // Tapping the sun arms it (the pulse stops and the line draws up out of the sun); the next swipe up unzips.
  // Leaving slide 2 either way (back up, or once the unzip has run) puts it back to pulsing.
  if(heroArmed&&(t<T_PULSE-.2||t>=T_DRAG+.8)) heroArmed=false;
  const waiting=t>=T_PULSE&&t<T_SEAM&&!heroArmed;
  [['ring',0],['ring2',.6]].forEach(([id,off])=>{const p=((a-off)%2.5+2.5)%2.5/.9;const on=waiting&&p<=1&&!reduce;set($(id),{opacity:on?(.7*(1-p)).toFixed(3):0,r:(70+60*easeOut(p)).toFixed(1)});});
  const tp=(a-tapAt)/.5; set($('tapring'),{opacity:tp>=0&&tp<=1?(.9*(1-tp)).toFixed(3):0,r:(46+50*easeOut(clamp(tp))).toFixed(1)});
  $('sunhit').style.display=(landed&&t<T_SEAM)?'':'none';
  // once armed, the line is already drawn, so the scroll's own seam doesn't redraw it from nothing
  const hk=heroArmed?(reduce?1:easeOut((clock-heroArmAt)/.5)):0;
  const sg=Math.max(easeOut(seg(t,T_SEAM,T_SEAM+.5)),hk), top=lerp(875,520,sg);
  for(const id of ['seamGlow','seamCore']) set($(id),{y:top.toFixed(1),height:Math.max(0,875-top).toFixed(1)});
  sa($('seam'),'opacity',(Math.max(clamp(seg(t,T_SEAM,T_SEAM+.15)),heroArmed?1:0)*(1-clamp(seg(t,T_DRAG+.3,T_DRAG+.8)))).toFixed(3));
  const sp=easeSoft(seg(t,T_DRAG+.1,T_DRAG_END+.2)), tx=Math.max(620,vb.w/2+340);
  const closed=landed&&sp<=0.001; sa($('whole'),'opacity',closed?1:0); sa($('halves'),'opacity',landed&&!closed?1:0);
  sa($('hl'),'transform',`translate(${(-tx*sp).toFixed(1)},0) rotate(${(-7*sp).toFixed(2)} 240 820)`);
  sa($('hr'),'transform',`translate(${(tx*sp).toFixed(1)},0) rotate(${(7*sp).toFixed(2)} 840 820)`);
  sa($('video'),'opacity',sp>0.001?1:0);   // hidden until the curtains part, so nothing peeks round the icon's edges
  const ex=easeSoft(seg(t,T_EXPAND,T_EXPAND_END));
  set($('vrect'),{x:lerp(240,xb.x,ex),y:lerp(520,xb.y,ex),width:lerp(600,xb.w,ex),height:lerp(600,xb.h,ex),rx:lerp(135,0,ex)});
  sa($('caption'),'opacity',easeOut(seg(t,T_EXPAND_END-.3,T_EXPAND_END+.3)).toFixed(3));
}
// scroll position -> timeline time (the build plays by itself on load)
const MAP=[[0,1.8],[.26,Z1],[.40,Z1+2.4],[.43,T_SEAM],[.50,T_DRAG],[.92,T_EXPAND_END+.3],[1,T_EXPAND_END+.3]];
function scrollT(p){for(let i=1;i<MAP.length;i++){if(p<=MAP[i][0]){const[a0,t0]=MAP[i-1],[a1,t1]=MAP[i];return lerp(t0,t1,(p-a0)/(a1-a0));}}return MAP[MAP.length-1][1];}
// the hero's two big glides (dashboard -> icon, and the unzip): slow and soft, so they feel unhurried
const UNZIP_GLIDE=4.2;
// Once the sun is tapped, the line is already drawn, so the swipe skips the part of the scroll that only
// draws it (slide 2 up to T_DRAG: nothing on screen changes there) and starts at speed, easing out:
// the icon unzips the moment you swipe, and the bokeh still settles slowly.
const easeOutSine=x=>Math.sin(Math.PI*clamp(x)/2);
const heroAt=p=>hero.offsetTop+(hero.offsetHeight-innerHeight)*p;
const openHero=()=>{$('sunhit').blur();goTo(heroAt(1),UNZIP_GLIDE,easeOutSine);scrollAnim.y0=Math.max(scrollY,heroAt(.50));animDir=1;};
// Tap the sun: the line appears. Then a swipe up (touch, trackpad, wheel or arrow key: the normal next stop)
// unzips. With a mouse you can also drag up from the sun; with the keyboard, Enter again opens it.
const armHero=()=>{if(heroArmed)return;heroArmed=true;heroArmAt=tapAt=clock;};
$('sunhit').addEventListener('click',armHero);
$('sunhit').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();heroArmed?openHero():armHero();}});
{let my=null;
  $('sunhit').addEventListener('pointerdown',e=>{my=e.pointerType==='mouse'?e.clientY:null;});
  addEventListener('pointermove',e=>{if(my!==null&&heroArmed&&my-e.clientY>24){my=null;if(!scrollAnim)openHero();}});
  addEventListener('pointerup',()=>{my=null;});}

/* ---------- FEED ---------- */
const rnd=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const posts=[
 {ago:'4 years ago',when:'August 2022 · Sydney',sky:['#FFC46B','#F28F66'],draw:`<circle cx="195" cy="470" r="74" fill="#FFF2D4"/><rect y="470" width="390" height="140" fill="#7A3559"/>
  ${[[492,300,0],[514,200,-.8],[536,330,-1.6],[562,240,-2.4],[588,180,-.4]].map(([y,w,d])=>`<rect class="rip" style="animation-delay:${d}s" x="${195-w/2}" y="${y}" width="${w}" height="4" rx="2" fill="#FFF2D4"/>`).join('')}
  ${[[480,60],[500,44],[522,30]].map(([y,w],k)=>`<rect class="rip" style="animation-duration:2.2s;animation-delay:${-k*.5}s" x="${195-w/2}" y="${y}" width="${w}" height="5" rx="2.5" fill="#FFF8EA"/>`).join('')}
  <polygon points="0,600 390,570 390,844 0,844" fill="#F2E8D6"/><g fill="#1E1C26"><rect x="120" y="560" width="22" height="50" rx="10"/><circle cx="131" cy="548" r="11"/><rect x="152" y="578" width="16" height="32" rx="7"/><circle cx="160" cy="569" r="8"/></g>
  <g class="bird"><g stroke="#2C2033" stroke-width="3" fill="none" stroke-linecap="round"><path class="wl" d="M0 0q8-9 16 0"/><path class="wr" d="M16 0q8-9 16 0"/></g></g>
  <g class="bird" style="animation-delay:-3.5s;animation-duration:11s"><g transform="translate(30,-40) scale(.7)"><g stroke="#2C2033" stroke-width="3" fill="none" stroke-linecap="round"><path class="wl" style="animation-duration:.6s" d="M0 0q8-9 16 0"/><path class="wr" style="animation-duration:.6s" d="M16 0q8-9 16 0"/></g></g></g>`},
 {ago:'2 years ago',when:'January 2024 · Whistler',sky:['#B8A9D6','#F2E8D6'],draw:`<polygon points="0,470 120,380 230,450 390,350 390,844 0,844" fill="#E6DDEE"/><polygon points="0,430 390,690 390,844 0,844" fill="#FFFFFF"/>
  <g class="ride"><rect x="-28" y="-4" width="56" height="8" rx="4" fill="#7A3559" transform="rotate(33.7)"/><path d="M-14 -30 L14 -26" stroke="#1E1C26" stroke-width="5" stroke-linecap="round"/><rect x="-9" y="-46" width="18" height="44" rx="8" fill="#1E1C26"/><circle cx="0" cy="-56" r="11" fill="#1E1C26"/><path d="M-11 -60 a11 11 0 0 1 22 0z" fill="#F28F66"/></g>
  <g fill="#fff">${rnd(28,k=>`<circle class="flake" style="animation-duration:${5+(k%5)*1.3}s;animation-delay:${-((k*1.7)%8).toFixed(1)}s" cx="${(k*61)%390}" cy="0" r="${2+k%3}" opacity="${.6+(k%4)*.1}"/>`)}</g>`},
 {ago:'6 years ago',when:'March 2020 · London',sky:['#E39A86','#C8735F'],draw:`<path d="M0 150 Q60 190 120 150 T240 150 T390 150" stroke="#F2E8D6" stroke-width="3" fill="none"/><g fill="#FFC46B">${[30,90,150,210,270,330].map(x=>`<polygon points="${x},162 ${x+30},162 ${x+15},196"/>`).join('')}</g>
  <g class="kid"><g class="lean" fill="#1E1C26"><path d="M180 580 V515 q0-52 64-58 h152 q64 6 64 58 V580 z"/><rect x="298" y="410" width="44" height="60" rx="14"/><circle cx="320" cy="378" r="52"/><polygon points="292,336 348,336 320,262" fill="#FFC46B"/><circle cx="320" cy="262" r="8" fill="#FFF2D4"/></g></g>
  <rect y="560" width="390" height="284" fill="#7A3559"/><rect x="110" y="470" width="170" height="90" rx="10" fill="#F2E8D6"/><rect x="110" y="500" width="170" height="10" fill="#F28F66"/>
  <g fill="#FFF2D4">${[150,195,240].map(x=>`<rect x="${x-4}" y="430" width="8" height="40" rx="3"/>`).join('')}</g>
  <g class="flames">${[150,195,240].map((x,k)=>`<ellipse class="fl" style="animation-delay:${-k*.17}s" cx="${x}" cy="418" rx="7" ry="12" fill="#FFC46B"/>`).join('')}</g>
  <g class="smoke" fill="none" stroke="#F2E8D6" stroke-width="3" stroke-linecap="round" opacity="0">${[150,195,240].map(x=>`<path d="M${x} 412 q-6 -10 0 -20 q6 -10 0 -20"/>`).join('')}</g>
  <g class="breath" stroke="#FFF8EA" stroke-width="3" stroke-linecap="round" opacity="0"><path d="M236 386h-30M240 400h-38M236 414h-30"/></g>`},
 {ago:'1 year ago',when:'July 2025 · Lake Como',sky:['#1D2350','#E39A86'],draw:`<g fill="#FFF6E6">${rnd(22,k=>`<circle class="twk" style="animation-duration:${1.6+(k%5)*.7}s;animation-delay:${-((k*.9)%4).toFixed(1)}s" cx="${(k*83+20)%390}" cy="${40+(k*137)%340}" r="${1+(k%3)*.7}"/>`)}</g>
  <path d="M300 150 A34 34 0 1 0 320 212 A28 28 0 1 1 300 150 Z" fill="#FFF0D8"/>
  <g class="shoot"><path d="M0 0 L-90 -45" stroke="#FFF6E6" stroke-width="2" stroke-linecap="round" opacity=".5"/><path d="M0 0 L-34 -17" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle r="3" fill="#fff"/></g>
  <polygon points="0,500 90,440 170,480 260,420 390,470 390,520 0,520" fill="#2C2033"/><rect y="520" width="390" height="324" fill="#3B2A47"/>
  ${[[560,240,0],[590,160,-1.2],[625,280,-2.1]].map(([y,w,d])=>`<rect class="rip" style="animation-delay:${d}s" x="${195-w/2}" y="${y}" width="${w}" height="3" rx="1.5" fill="#FFF2D4"/>`).join('')}
  <polygon points="150,844 240,844 210,600 180,600" fill="#251B30"/><g fill="#1E1C26"><rect x="182" y="560" width="20" height="44" rx="9"/><circle cx="192" cy="549" r="10"/></g>`}
];
const icon={heart:'<path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3.4 5 6.9 5c2 0 3.6 1.1 5.1 3 1.5-1.9 3.1-3 5.1-3 3.5 0 5.7 3.6 4.4 6.8C19.5 16.4 12 21 12 21z" fill="#fff"/>',note:'<path d="M4 5h16v11H9l-5 4z" fill="#fff"/>',send:'<path d="M3 11.5 21 3l-6.5 18-3-7.5z" fill="#fff"/>'};
$('strip').innerHTML=posts.map((p,i)=>`<div class="post" style="top:${i*100}%">
<svg class="scene sc" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky[0]}"/><stop offset="1" stop-color="${p.sky[1]}"/></linearGradient></defs><rect width="390" height="844" fill="url(#g${i})"/>${p.draw}<rect y="600" width="390" height="244" fill="url(#shade)"/></svg>
<div class="cap"><b>Your archive</b><strong>${p.ago}</strong>${p.when}</div>
<div class="rail"><div class="me"></div>${['heart','note','send'].map(k=>`<svg viewBox="0 0 24 24">${icon[k]}</svg>`).join('')}</div></div>`).join('')+
`<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient></defs></svg>`;
const feed=$('feed'), steps=[...$('feedSteps').children], dots=[...$('feedDots').children];
let lastStep=-1;
// The birthday post's story (kid walks in, blows out the candles) starts from the beginning each
// time its post slides into view, instead of looping in the background. Leaving posts keep
// playing until they've slid out (the strip's .75s transition), so nothing jumps on screen.
const postEls=[...$('strip').querySelectorAll('.post')];
function playPost(st){
  postEls.forEach((el,k)=>{
    clearTimeout(el.stopTimer);
    if(k===st){el.classList.remove('play');void el.getBoundingClientRect();el.classList.add('play');}
    else if(el.classList.contains('play')) el.stopTimer=setTimeout(()=>el.classList.remove('play'),800);
  });
}
function feedFrame(){
  const st=Math.min(steps.length-1,Math.floor(progressAt(feed,aimY())*steps.length));
  if(st!==lastStep){$('strip').style.transform=`translateY(${-st*100}%)`;steps.forEach((s,k)=>s.classList.toggle('on',k===st));dots.forEach((d,k)=>d.classList.toggle('on',k===st));playPost(st);lastStep=st;}
}

/* ---------- ISOMETRIC helpers ---------- */
const P=(U,x,y,z)=>[((x-y)*U*.866).toFixed(1),((x+y)*U*.5-z*U).toFixed(1)].join(',');
function box(U,x,y,z,w,d,h){
  return `<polygon class="t" points="${P(U,x,y,z+h)} ${P(U,x+w,y,z+h)} ${P(U,x+w,y+d,z+h)} ${P(U,x,y+d,z+h)}"/>`+
   `<polygon class="l" points="${P(U,x,y+d,z)} ${P(U,x+w,y+d,z)} ${P(U,x+w,y+d,z+h)} ${P(U,x,y+d,z+h)}"/>`+
   `<polygon class="r" points="${P(U,x+w,y,z)} ${P(U,x+w,y+d,z)} ${P(U,x+w,y+d,z+h)} ${P(U,x+w,y,z+h)}"/>`;
}

/* ---------- TOWER ---------- */
const U=32, ring=[[0,0],[1,0],[2,0],[3,0],[3,1],[3,2],[3,3],[2,3],[1,3],[0,3],[0,2],[0,1]];
const items=[];
[[1,1],[2,1],[1,2],[2,2]].forEach(([x,y])=>items.push({x,y,z:0,h:12.5,cls:'core'}));
for(let k=0;k<24;k++){const[x,y]=ring[k%12];items.push({x,y,z:k*.5,h:.5,cls:'slab',k});}
items.sort((a,b)=>(a.x+a.y)-(b.x+b.y)||a.z-b.z);
$('tower').innerHTML=`<defs><filter id="glow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="6"/></filter></defs>`+
 `<g class="core">${box(U,-.3,-.3,-.7,4.6,4.6,.7)}</g>`+
 items.map(it=>`<g class="${it.cls}"${it.k!=null?` id="s${it.k}"`:''}>${box(U,it.x,it.y,it.z,1,1,it.h)}</g>`).join('')+
 `<g id="topSun" opacity="0"><circle cx="0" cy="${(4*U*.5-12.5*U+0).toFixed(1)}" r="34" fill="#FFC46B" filter="url(#glow)"/><circle cx="0" cy="${(4*U*.5-12.5*U).toFixed(1)}" r="18" fill="#FFF2D4"/></g>`;
const token=document.createElementNS(NS,'g');
token.innerHTML=`<circle r="14" fill="#FFC46B" opacity=".5" filter="url(#glow)"/><circle r="7" fill="#FFF2D4"/>`;
let lastLit=-1;
function towerFrame(){
  const p=progress($('finite')), n=Math.round(p*24);
  if(n!==lastLit){
    for(let k=0;k<24;k++) $('s'+k).classList.toggle('lit',k<n);
    $('count').firstChild.nodeValue=n;
    if(n>0){const[x,y]=ring[(n-1)%12];const z=(n-1)*.5+.5;const[sx,sy]=P(U,x+.5,y+.5,z).split(',').map(Number);sa(token,'transform',`translate(${sx},${sy-8})`);$('s'+(n-1)).appendChild(token);token.style.display='';}
    else token.style.display='none';
    sa($('topSun'),'opacity',n>=24?1:0);
    $('count').lastChild.textContent=n>=24?"of 24. That’s today’s feed.":'of 24';
    lastLit=n;
  }
}

/* ---------- TIMESAKE card interaction ---------- */
const ts=$('ts');
let tsState='sealed', armAt=-9, tsProg=0, tsEx=0, drag=null, anim=null;
function tsDraw(a){
  const pul=tsState==='sealed'&&!reduce;
  const p=((a%2.5)+2.5)%2.5/.9;
  set($('tsRing'),{opacity:pul&&p<=1?(.7*(1-p)).toFixed(3):0,r:(70+60*easeOut(p)).toFixed(1)});
  const sg=tsState==='sealed'?0:easeOut((a-armAt)/.5), top=lerp(875,520,sg);
  for(const id of ['tsSeamG','tsSeamC']) set($(id),{y:top.toFixed(1),height:Math.max(0,875-top).toFixed(1)});
  // Opening plays the very same unzip and expand as slide 2 (that slide's timeline, run against the clock),
  // whatever the speed of the swipe that started it.
  let sp=ease(tsProg), ex=ease(tsEx), capO=easeOut((tsEx-.6)/.4);
  if(tsState==='opening'){
    const t=scrollT(.5+.5*easeOutSine((a-tsOpenStart)/(reduce?.35:UNZIP_GLIDE)));
    sp=easeSoft(seg(t,T_DRAG+.1,T_DRAG_END+.2)); ex=easeSoft(seg(t,T_EXPAND,T_EXPAND_END)); capO=easeOut(seg(t,T_EXPAND_END-.3,T_EXPAND_END+.3));
    if(t>=T_EXPAND_END+.3) tsOpened();
  }
  sa($('tsSeam'),'opacity',tsState==='sealed'?0:(1-clamp(sp*2.5)).toFixed(3));
  const tp=(a-armAt)/.5; set($('tsTap'),{opacity:tp>=0&&tp<=1?(.9*(1-tp)).toFixed(3):0,r:(46+50*easeOut(clamp(tp))).toFixed(1)});
  const tsOpen=sp>0.001||ex>0;
  sa($('tsBehind'),'opacity',tsOpen?1:0); sa($('tsWhole'),'opacity',tsOpen?0:1);
  for(const id of ['tsl','tsr']) sa($(id),'opacity',tsOpen?1:0);
  sa($('tsl'),'transform',`translate(${-620*sp},0) rotate(${-7*sp} 240 820)`);
  sa($('tsr'),'transform',`translate(${620*sp},0) rotate(${7*sp} 840 820)`);
  set($('trect'),{x:lerp(240,200,ex),y:lerp(520,480,ex),width:lerp(600,680,ex),height:lerp(600,680,ex),rx:lerp(135,36,ex)});
  sa($('tsCap'),'opacity',capO.toFixed(3));
  tsPhotoDraw(a);
}
/* Egypt picture: once open, the taller figure raises a camera, the flash fires, the camera comes down.
   Driven from the loop (not CSS keyframes), like the bokeh, so Safari animates it. */
let openAt=0;
const PHOTO_EVERY=6.5;
function tsPhotoDraw(a){
  const u=(tsState==='open'&&!reduce)?(a-openAt-.6)%PHOTO_EVERY:-1;   // seconds into this photo
  const up=u>=0?ease(seg(u,0,.6))*(1-ease(seg(u,2.5,3.1))):0;
  const hx=lerp(334,344,up), hy=lerp(940,886,up);                       // hand: by the side → in front of the face
  set($('tsArm'),{x2:hx.toFixed(1),y2:hy.toFixed(1)});
  const cx=hx+2, cy=hy-9;
  set($('tsCam'),{transform:`translate(${cx.toFixed(1)},${cy.toFixed(1)})`,opacity:clamp(up*4).toFixed(3)});
  const f=u>=1.7?seg(u,1.7,2.05):1;                                     // the flash
  set($('tsFlash'),{cx:(cx+20).toFixed(1),cy:(cy-5).toFixed(1),r:(10+80*easeOut(f)).toFixed(1),opacity:f<1?(1-f).toFixed(3):0});
  sa($('tsWash'),'opacity',u>=1.7?(.4*(1-easeOut(seg(u,1.7,2.2)))).toFixed(3):0);
}
const hint=t=>$('tsHint').textContent=t;
function arm(){if(tsState!=='sealed')return;tsState='armed';armAt=clock;ts.classList.add('armed');hint('Now swipe up along the line');}
function tween(from,to,dur,fn,done){const t0=performance.now();anim={step(now){const k=clamp((now-t0)/dur);fn(lerp(from,to,ease(k)));if(k>=1){anim=null;done&&done();}}};}
let tsOpenStart=0;
function finish(){if(tsState!=='armed')return;tsState='opening';tsOpenStart=clock;}
function tsOpened(){tsState='open';tsProg=tsEx=1;openAt=clock;ts.classList.remove('armed');hint('July 2014. Twelve years ago.');$('tsReset').hidden=false;$('tsAuto').hidden=true;}
const svgY=e=>{const pt=ts.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(ts.getScreenCTM().inverse()).y;};
const svgX=e=>{const pt=ts.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(ts.getScreenCTM().inverse()).x;};
$('tsSun').addEventListener('click',()=>arm());
// A swipe up along the line (40 units, about 20px) starts the unzip; it doesn't follow the finger.
ts.addEventListener('pointerdown',e=>{if(tsState!=='armed'||Math.abs(svgX(e)-540)>140)return;drag={y0:svgY(e)};ts.setPointerCapture(e.pointerId);});
ts.addEventListener('pointermove',e=>{if(drag&&drag.y0-svgY(e)>40){drag=null;finish();}});
ts.addEventListener('pointerup',()=>{drag=null;});
$('tsAuto').addEventListener('click',()=>{if(tsState==='sealed')arm();setTimeout(finish,reduce?0:600);});
$('tsReset').addEventListener('click',()=>{tsState='sealed';tsProg=0;tsEx=0;$('tsReset').hidden=true;$('tsAuto').hidden=false;hint('Tap the sun');});

/* ---------- INNER CIRCLE islands ---------- */
const U2=22;
const people=[['You',0,70],['Mum',150,10],['Dad',-150,10],['Gran',90,-75],['Sam',-90,-75]].map(([n,sx,sy])=>{const a=sx/(.866*U2),b=sy/(.5*U2);return{n,x:(a+b)/2,y:(b-a)/2};}).sort((a,b)=>(a.x+a.y)-(b.x+b.y));
const roofTop=1.9;
const pt=(x,y,z)=>P(U2,x,y,z).split(',').map(Number);
let isl=`<defs><filter id="glow2" x="-2" y="-2" width="5" height="5"><feGaussianBlur stdDeviation="5"/></filter></defs><path id="trail" fill="none" stroke="#FFF2D4" stroke-width="2" stroke-dasharray="1 0" pathLength="1" opacity=".55"/>`;
people.forEach(p=>{
  const x0=p.x-1,y0=p.y-1, [ax,ay]=pt(p.x,p.y,roofTop+.8), me=p.n==='You';
  isl+=`<g class="slab${me?' lit':''}">${box(U2,x0,y0,-.6,2,2,.6)}</g>`+
   `<g class="core">${box(U2,p.x-.45,p.y-.45,0,.9,.9,1.1)}</g>`+
   `<polygon fill="#B5566A" points="${P(U2,p.x-.5,p.y+.5,1.1)} ${P(U2,p.x+.5,p.y+.5,1.1)} ${ax},${ay}"/>`+
   `<polygon fill="#7A3559" points="${P(U2,p.x+.5,p.y-.5,1.1)} ${P(U2,p.x+.5,p.y+.5,1.1)} ${ax},${ay}"/>`;
  const[lx,ly]=pt(p.x+1,p.y+1,-.6);
  isl+=`<text x="${lx}" y="${ly+22}" text-anchor="middle" font-family="Inter" font-weight="600" font-size="13" fill="#F2E8D6">${p.n}</text>`;
});
isl+=`<g id="drop"><circle r="16" fill="#FFC46B" filter="url(#glow2)"/><rect x="-7" y="-10" width="14" height="20" rx="3" fill="#FFF2D4"/></g>`+
 `<g id="banner" opacity="0"><rect x="-110" y="134" width="220" height="38" rx="19" fill="#1E1C26" opacity=".9"/><text x="0" y="158" text-anchor="middle" font-family="Inter" font-size="14" fill="#F2E8D6">Mum dropped you a video</text></g>`;
$('isles').innerHTML=isl;
const byName=n=>people.find(p=>p.n===n);
function arcPath(A,B){const pts=[];for(let i=0;i<=40;i++){const u=i/40;pts.push(pt(lerp(A.x,B.x,u),lerp(A.y,B.y,u),roofTop+1.2+4.5*Math.sin(Math.PI*u)));}return pts;}
const legs=[[byName('Mum'),byName('You')],[byName('You'),byName('Dad')]].map(([A,B])=>({pts:arcPath(A,B)}));
// The drops play in time, one per stop (like the feed), not scrubbed by scroll: Mum to You as the slide
// arrives, You to Dad on the next scroll. Coming back the other way shows the finished drop straight away.
const LEG_DUR=1.4;
let cStage=-2, cAt=0, lastCK='';
function circleFrame(){
  const b=lay($('circle')), y=glideY??scrollY, p=progressAt($('circle'),aimY());
  const k=y<b.top-innerHeight*.3?-1:p<.5?0:1;   // -1 until the slide is mostly on screen
  if(k!==cStage){cAt=(k>cStage&&!reduce)?clock:-1e9;cStage=k;}
  const t=clock-cAt, u=k<0?0:ease(clamp(t/LEG_DUR)), leg=legs[Math.max(0,k)];
  const banner=k===0?clamp((t-LEG_DUR)/.3):k===1?1-clamp(t/.3):0;
  const key=k+'|'+u+'|'+banner;
  if(key===lastCK)return; lastCK=key;
  const trail=$('trail'); sa(trail,'d','M'+leg.pts.map(q=>q.join(',')).join(' L')); sa(trail,'stroke-dasharray',`${u} 1`);
  const q=leg.pts[Math.round(u*40)];
  sa($('drop'),'transform',`translate(${q[0]},${q[1]})`);
  sa($('drop'),'opacity',(u>0&&u<1)?1:0);
  sa($('banner'),'opacity',banner);
}

/* ---------- PROMISES ---------- */
const sunGlyph=`<svg viewBox="0 0 34 34"><circle cx="17" cy="20" r="11" fill="#FFC46B"/><rect y="20" width="34" height="14" fill="#3A3049"/><rect x="2" y="20" width="30" height="2" rx="1" fill="#F2E8D6"/></svg>`;
$('promises').innerHTML=[
 ['No Timesake servers','Your videos, faces and places are read on your iPhone. A video only leaves your iPhone when you drop it to your Inner Circle, through your own iCloud.'],
 ['No ads, no tracking','No data collection, nothing to sell you, and nobody else’s content slipped in.'],
 ['A feed that ends','24 moments a day, then it stops. No required streaks, no endless doom scrolling, no swiping addiction.'],
 ['Only your own life','No strangers, no unwanted algorithmic content, no noise. Every post is a moment you lived. Every post gives your memories new life.']
].map(([h,t])=>`<div>${sunGlyph}<h3>${h}</h3><p>${t}</p></div>`).join('');

/* ---------- CTA road ---------- */
const cs=$('ctaStars'); cs.innerHTML=Array.from({length:40},(_,i)=>`<circle cx="${(i*373)%1440}" cy="${(i*197)%560}" r="${1+(i%3)*.6}" opacity="${.3+(i%4)*.15}"/>`).join('');
const cd=$('ctaDash'); for(let i=0;i<6;i++) cd.appendChild(document.createElementNS(NS,'rect'));
// an occasional shooting star: one every 8s, from a different spot each time (kept near the middle so phones see it too)
const ctaShoot=document.createElementNS(NS,'g'); sa(ctaShoot,'opacity',0);
ctaShoot.innerHTML=`<path d="M0 0 L-150 -75" stroke="#FFF6E6" stroke-width="2" stroke-linecap="round" opacity=".5"/><path d="M0 0 L-56 -28" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle r="3.5" fill="#fff"/>`;
cs.after(ctaShoot);
// (the top ~170 units of this sky sit above the screen at the final stop, so they start lower)
const shotFrom=[[600,240],[980,220],[260,270],[1060,300],[420,320]];
function ctaFrame(a){[...cd.children].forEach((d,i)=>{const s=((i/6)+a*.25)%1;const y=700+200*s*s,w=3+16*s*s,h=4+40*s*s*s+10*s;set(d,{x:720-w/2,y,width:w,height:h,rx:w/2,opacity:clamp(s*6).toFixed(3)});});
  const n=Math.floor((a-3)/8), u=((a-3)%8)/.9;
  if(reduce||a<3||u>1){sa(ctaShoot,'opacity',0);return;}
  const[x0,y0]=shotFrom[n%shotFrom.length], k=u*u;
  sa(ctaShoot,'transform',`translate(${(x0+380*k).toFixed(1)},${(y0+190*k).toFixed(1)})`);
  sa(ctaShoot,'opacity',Math.min(clamp(u/.12),1-clamp((u-.5)/.5)).toFixed(3));
}


/* ---------- stepped scrolling: every gesture glides to the next stop ---------- */
let scrollAnim=null;
function goTo(y,d,fn){scrollAnim={fn:fn||ease,y0:scrollY,y1:Math.max(0,Math.min(y,document.documentElement.scrollHeight-innerHeight)),t0:performance.now(),dur:(reduce?.35:d)*1000};}
function stops(){
  const vh=innerHeight,max=document.documentElement.scrollHeight-vh,out=[];
  const pinned=(el,ps)=>{const top=el.offsetTop,len=el.offsetHeight-vh;ps.forEach(([p,d,fn,back])=>out.push({y:top+len*p,d,fn,back}));};
  const flow=el=>{const top=el.offsetTop,h=el.offsetHeight;if(h<=vh)out.push({y:top-(vh-h)/2,d:1.1});else{for(let y=top;y<top+h-vh-40;y+=vh*.8)out.push({y,d:1});out.push({y:top+h-vh,d:1});}};
  pinned(hero,[[0,1],[.40,UNZIP_GLIDE,easeSoft,2.4],[1,UNZIP_GLIDE,easeSoft,2.6]]);
  pinned(feed,[[.125,1.2],[.375,.9],[.625,.9],[.875,.9]]);
  pinned($('finite'),[[0,1.1],[1,3.2]]);
  flow($('timesake'));
  pinned($('circle'),[[0,1.1],[1,1.1]]);
  flow($('promise'));
  out.push({y:max,d:1.4});
  return out.map(o=>({y:Math.round(Math.max(0,Math.min(max,o.y))),d:o.d,fn:o.fn,back:o.back})).sort((a,b)=>a.y-b.y).filter((o,i,a)=>!i||o.y-a[i-1].y>30);
}
function step(dir){
  const st=stops(),cur=scrollY;
  const here=st.reduce((b,o)=>Math.abs(o.y-cur)<Math.abs(b.y-cur)?o:b,st[0]);
  const target=dir>0?st.find(o=>o.y>cur+4):[...st].reverse().find(o=>o.y<cur-4);
  if(target&&dir>0&&heroArmed&&Math.abs(target.y-heroAt(1))<2){openHero();return;}   // tapped sun: unzip straight away
  if(target){goTo(target.y,dir>0?target.d:(here.back||here.d),dir>0?target.fn:undefined);animDir=dir;}
}
let lastWheel=0,lastAbs=0,gDir=0,animDir=0,consumed=false,ty=null;
addEventListener('wheel',e=>{
  if(e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
  e.preventDefault();
  const now=performance.now(),gap=now-lastWheel,d=Math.sign(e.deltaY),m=Math.abs(e.deltaY);
  lastWheel=now;
  if(m<1)return;
  // a new gesture: a pause, a change of direction, or a sudden surge (fresh flick during fading momentum)
  const fresh=gap>200||d!==gDir||(m>lastAbs*2&&m>15);
  lastAbs=m;
  if(scrollAnim){if(d!==animDir){step(d);gDir=d;consumed=true;}return;}   // reverse mid-glide
  if(consumed&&!fresh)return;
  step(d);gDir=d;consumed=true;
},{passive:false});
addEventListener('touchstart',e=>{ty=(e.touches.length===1&&!e.target.closest('#ts.armed'))?e.touches[0].clientY:null;},{passive:true});
// The glide starts as soon as the finger has moved 24px (not when it lifts), so the page answers the
// swipe straight away. Still one stop per gesture; a reverse swipe mid-glide turns it around.
addEventListener('touchmove',e=>{if(ty===null)return;e.preventDefault();const dy=ty-e.touches[0].clientY,d=dy>0?1:-1;
  if(Math.abs(dy)>24){ty=null;if(!scrollAnim||d!==animDir)step(d);}},{passive:false});
addEventListener('touchend',()=>{ty=null;},{passive:true});
addEventListener('keydown',e=>{
  if(e.target.closest('input,textarea,select'))return;
  let d=0;const k=e.key;
  if(k==='ArrowDown'||k==='PageDown'||(k===' '&&!e.shiftKey))d=1;
  if(k==='ArrowUp'||k==='PageUp'||(k===' '&&e.shiftKey))d=-1;
  if(k==='Home'){e.preventDefault();goTo(0,1.6);return;}
  if(k==='End'){e.preventDefault();goTo(1e7,1.6);return;}
  if(!d||(k===' '&&e.target.closest('button,a,[role=button]')))return;
  e.preventDefault();if(!scrollAnim)step(d);
});
document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
  const id=a.getAttribute('href').slice(1),st=stops();if(!id)return;e.preventDefault();
  goTo(id==='hero'?0:id==='cta'?st[st.length-1].y:$(id).offsetTop,1.6);
}));

/* bokeh drift behind the hook line */
// Each circle is drawn with a radial gradient shaped like a Gaussian blur (stdDeviation 30) instead of
// a live blur filter: the same soft look, but iPhone Safari doesn't have to re-blur the scene every frame.
const SIG=30, bok=[...document.querySelectorAll('#video .bk')].map((c,i)=>{
  const r=+c.getAttribute('r'), R=r+2*SIG, g=document.createElementNS(NS,'radialGradient');
  g.id='bkg'+i;
  g.innerHTML=[[-2,.98],[-1,.84],[0,.5],[1,.16],[2,0]].map(([k,o])=>`<stop offset="${Math.max(0,(r+k*SIG)/R).toFixed(3)}" stop-color="${c.getAttribute('fill')}" stop-opacity="${o}"/>`).join('');
  hsvg.querySelector('defs').appendChild(g); c.setAttribute('fill',`url(#bkg${i})`);
  return {c,x:+c.getAttribute('cx'),y:+c.getAttribute('cy'),r,ax:[160,-140,-180,150,120][i],ay:[-120,110,-90,-140,130][i],px:[9,7,11,10,8][i],py:[12,9,8,13,10][i],ph:i*1.9};});
function bokehFrame(a){for(const b of bok){const sx=Math.sin(a*2*Math.PI/b.px+b.ph),sy=Math.sin(a*2*Math.PI/b.py+b.ph*1.3);
  set(b.c,{cx:(b.x+b.ax*sx).toFixed(1),cy:(b.y+b.ay*sy).toFixed(1),r:(b.r*(1+.18*Math.sin(a*.7+b.ph))+2*SIG).toFixed(1),opacity:(.75+.25*Math.sin(a*.9+b.ph*2)).toFixed(3)});}}
/* ---------- phone layouts ---------- */
const narrow=matchMedia('(max-width:820px)');
function fitPhoneLayouts(){
  // Feed: the phone keeps its usual size. If its bottom would sit behind the address bar, it's nudged
  // up into the space under the text; it only shrinks if there's no room at all (very small phones).
  const wrap=document.querySelector('#feed .phoneWrap'), phone=wrap.firstElementChild;
  wrap.style.transform=''; phone.style.height=''; phone.style.width='';
  if(narrow.matches){
    const limit=feed.querySelector('.stage').getBoundingClientRect().bottom-16;
    const textBottom=$('feedSteps').getBoundingClientRect().top+Math.max(...steps.map(s=>s.offsetHeight))+12;
    let r=phone.getBoundingClientRect();
    if(r.height>limit-textBottom){phone.style.width='auto';phone.style.height=(limit-textBottom)+'px';r=phone.getBoundingClientRect();}
    if(r.bottom>limit) wrap.style.transform=`translateY(${-(r.bottom-limit)}px)`;
  }
  // The step dots run vertically, level with the middle of the phone: on a phone, centred in the gap
  // to its left; on wider screens, centred in the gap between the text and the phone.
  const dots=$('feedDots'); dots.style.left=dots.style.top='';
  {
    const st=feed.querySelector('.stage').getBoundingClientRect(), pr=phone.getBoundingClientRect(), dr=dots.getBoundingClientRect();
    const from=narrow.matches?st.left:$('feedSteps').getBoundingClientRect().right;
    dots.style.left=Math.round((from+pr.left)/2-st.left-dr.width/2)+'px';
    dots.style.top=Math.round(pr.top-st.top+pr.height/2-dr.height/2)+'px';
  }
  // Timesake card: as large as fits on screen under its text, up to the usual 360px.
  const w=ts.parentNode; w.style.maxWidth='';
  if(narrow.matches){
    const rest=$('timesake').offsetHeight-ts.getBoundingClientRect().height;   // everything in the section except the card
    w.style.maxWidth=Math.max(140,Math.min(360,innerHeight-rest))+'px';
  }
  relayout();
}
fitPhoneLayouts();
addEventListener('resize',fitPhoneLayouts); addEventListener('load',fitPhoneLayouts); document.fonts.ready.then(fitPhoneLayouts);

/* ---------- beta sign-up ---------- */
// Sends the form to Formspree in the background and thanks the visitor in place. Without JavaScript the
// form still posts normally (Formspree shows its own thank-you page).
{const f=$('beta'),note=$('betaNote');
  f.addEventListener('submit',async e=>{
    e.preventDefault();const b=f.querySelector('button');b.disabled=true;b.textContent='Sending…';
    try{
      const r=await fetch(f.action,{method:'POST',body:new FormData(f),headers:{Accept:'application/json'}});
      if(!r.ok)throw 0;
      const name=f.elements.name.value.trim().split(/\s+/)[0], done=document.createElement('p');
      done.id='betaDone';done.textContent=`Thanks, ${name}! You’re on the list.`;
      f.replaceWith(done);note.textContent='Your TestFlight invite will arrive by email.';
    }catch{b.disabled=false;b.textContent='Join the beta';
      note.innerHTML='That didn’t send. Please try again, or email <a href="mailto:support@timesakeapp.com">support@timesakeapp.com</a>.';}
  });
}

/* ---------- loop ---------- */
let edgeBg=null, coverV=null; const promise=$('promise');
let clock=0, t0=performance.now(), autoT=reduce?1.8:0;
layoutHero();
addEventListener('resize',()=>{relayout();layoutHero();});
addEventListener('load',relayout); document.fonts.ready.then(relayout);
addEventListener('scroll',pinStages,{passive:true});   // native scrolling (scrollbar, find in page)
function frame(now){
  clock=(now-t0)/1000;
  glideY=null;
  if(scrollAnim){const k=clamp((now-scrollAnim.t0)/scrollAnim.dur),y=lerp(scrollAnim.y0,scrollAnim.y1,scrollAnim.fn(k));scrollTo(0,y);if(Math.abs(scrollY-y)<1.5)glideY=y;if(k>=1)scrollAnim=null;}
  pinStages();
  if(autoT<1.8) autoT=Math.min(1.8,clock);
  const a=reduce?0:clock;
  if(near(hero)){   // scenes that are off-screen aren't redrawn
    const p=progress(hero), st=scrollT(p);
    const t=autoT<1.8&&p<.005?autoT:Math.max(st,autoT<1.8?st:1.8);
    heroFrame(t,a);
    if(t>T_DRAG) bokehFrame(a);
    $('cue').style.opacity=(autoT>=1.6&&p<.03)?1:0;
    $('cue2').style.opacity=p>.95?1:0;   // on the bokeh page, once the hook line has settled
  }
  // iPhone Safari fills the area above the page's top and below its end with the page background: cream at
  // the very top (the car's ceiling), the footer's navy at the very end, dusk everywhere else.
  {const b=lay(hero),c=scrollY<4?'#F2E8D6':scrollY>L.max-4?'#1A1626':'';if(c!==edgeBg){edgeBg=c;document.body.style.backgroundColor=c;}}
  // Phones: a dusk strip below the promises hides the final slide's sky (behind the address bar) until you
  // swipe on; it fades out over the first 150px of the glide.
  if(narrow.matches&&near(promise)){const v=clamp(1-(scrollY-lay(promise).top)/150).toFixed(2);if(v!==coverV){coverV=v;promise.style.setProperty('--cover',v);}}
  feed.classList.toggle('off',!near(feed));
  feedFrame(); towerFrame();
  if(near($('circle'))) circleFrame();
  if(near($('cta'))) ctaFrame(a);
  if(anim) anim.step(now);
  if(near($('timesake'))) tsDraw(clock);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
}

/* No pinch or double-tap zoom on iPhone and iPad (Christian's request, 1 Dec 2026). Safari ignores
   user-scalable=no, so pinches are stopped here: Safari's own gesture events, plus any two-finger touch. */
for(const ev of ['gesturestart','gesturechange','gestureend']) document.addEventListener(ev,e=>e.preventDefault(),{passive:false});
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault();},{passive:false});
// No double tap: a second tap within 350ms is ignored (except in the form's text boxes).
{let lastTap=0;document.addEventListener('touchend',e=>{const now=e.timeStamp;if(now-lastTap<350&&!e.target.closest?.('input,textarea,select'))e.preventDefault();lastTap=now;},{passive:false});}
