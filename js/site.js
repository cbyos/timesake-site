{
const NS='http://www.w3.org/2000/svg';
const $=id=>document.getElementById(id);
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;};
const easeOut=x=>{x=clamp(x);return 1-Math.pow(1-x,3);};
const backOut=x=>{x=clamp(x);const c1=1.4,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2);};
const seg=(t,a,b)=>(t-a)/(b-a);
const lerp=(a,b,k)=>a+(b-a)*k;
const set=(el,o)=>{for(const k in o)el.setAttribute(k,o[k]);};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const progress=el=>{const r=el.getBoundingClientRect();return clamp(-r.top/Math.max(1,el.offsetHeight-innerHeight));};

/* ---------- HERO: port of setT from timesake-welcome.html ---------- */
const hero=$('hero'), hsvg=$('heroSvg');
const starData=[[120,560,3,1.0],[960,520,2.5,1.1],[210,860,2.5,1.2],[880,900,3,1.3],[700,830,2,1.4],[360,950,2,1.5],[1000,1010,2,1.6],[80,1040,2,1.7],[300,1080,1.8,1.8],[640,1010,1.6,1.9]];
const stars=$('stars'); starData.forEach(()=>stars.appendChild(document.createElementNS(NS,'circle')));
const dashes=$('dashes'), ND=6; for(let i=0;i<ND;i++) dashes.appendChild(document.createElementNS(NS,'rect'));
const mdashes=$('mdashes'), MD=5; for(let i=0;i<MD;i++) mdashes.appendChild(document.createElementNS(NS,'rect'));
const CROP={x:380,y:350,w:320}, TILE={x:240,y:520,w:600};
const Z0=1.9, Z1=3.9;
const T_COPY=Z1-0.2, T_HINT=Z1+0.9, T_PULSE=Z1+1.2, T_SEAM=Z1+2.7, T_DRAG=Z1+3.3, T_DRAG_END=Z1+4.3, T_EXPAND=Z1+4.2, T_EXPAND_END=Z1+5.2;
let vb={x:0,y:0,w:1080,h:1920};
function layoutHero(){
  const a=innerWidth/innerHeight;
  const w=Math.max(1080,1920*a), h=Math.max(1920,1080/a);
  vb={x:540-w/2,y:960-h/2,w,h};
  hsvg.setAttribute('viewBox',`${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  for(const id of ['bgR','surround','maskBg','vbgR']) set($(id),{x:vb.x,y:vb.y,width:vb.w,height:vb.h});
  set($('hole'),{x:vb.x,y:vb.y,width:vb.w,height:vb.h});
}
function fadeMove(id,t,a,b,dx,dy,fn){const k=(fn||easeOut)(seg(t,a,b));const el=$(id);el.setAttribute('opacity',clamp(seg(t,a,a+(b-a)*.6)).toFixed(3));el.setAttribute('transform',`translate(${(1-k)*dx},${(1-k)*dy})`);}
let tapAt=-9;
function heroFrame(t,a){
  fadeMove('pillarL',t,0,.55,-260,0); fadeMove('pillarR',t,0,.55,260,0);
  fadeMove('dash',t,.15,.70,0,380); fadeMove('head',t,.25,.80,0,-420);
  fadeMove('sky',t,.35,.95,0,0); fadeMove('ground',t,.55,1.05,0,90);
  {const k=easeOut(seg(t,.70,1.25)),r=$('road');r.setAttribute('opacity',clamp(seg(t,.70,.95)).toFixed(3));r.setAttribute('transform',`translate(0,1560) scale(1,${(0.2+0.8*k).toFixed(4)}) translate(0,-1560)`);}
  fadeMove('mirror',t,.85,1.55,0,-520,backOut);
  [...stars.children].forEach((c,i)=>{const[x,y,r,st]=starData[i];const al=easeOut(seg(t,st,st+.5));const tw=.75+.25*Math.sin(a*5+i*1.7);set(c,{cx:x,cy:y,r,opacity:(al*tw*.85).toFixed(3)});});
  $('moon').setAttribute('opacity',(.9*easeOut(seg(t,1.2,1.9))).toFixed(3));
  const da=clamp(seg(t,1.0,1.4));
  [...dashes.children].forEach((d,i)=>{const s=((i/ND)+a*.32)%1;const y=1180+330*s*s,w=3+13*s*s,h=6+70*s*s*s+18*s;set(d,{x:540-w/2,y,width:w,height:h,rx:w/2,opacity:(clamp(s*6)*da).toFixed(3)});});
  const k=ease(seg(t,Z0,Z1));
  const ma=clamp(seg(t,1.3,1.6))*(1-clamp(seg(t,Z1-.6,Z1)));
  [...mdashes.children].forEach((d,i)=>{const s=(((i/MD)-a*.38)%1+1)%1;const y=539.3+150*s*s,w=2+9*s*s,h=3+30*s*s*s+8*s;set(d,{x:540-w/2,y,width:w,height:h,rx:w/2,opacity:(.55*clamp(s*5)*ma).toFixed(3)});});
  $('glare').setAttribute('transform',`translate(${-320+1250*easeOut(seg(t,1.5,2.4))},0)`);
  $('sun').setAttribute('cy',(539.3+46*(1-ease(seg(t,Z0-.2,Z1)))).toFixed(2));
  const s=Math.exp(lerp(0,Math.log(TILE.w/CROP.w),k));
  const cx=lerp(540,CROP.x+CROP.w/2,k), cy=lerp(960,CROP.y+CROP.w/2,k), py=lerp(960,TILE.y+TILE.w/2,k);
  $('cam').setAttribute('transform',`translate(540,${py}) scale(${s}) translate(${-cx},${-cy})`);
  if(t>=Z1) set($('holeR'),{width:0,height:0}); else set($('holeR'),{x:lerp(vb.x,TILE.x,k),y:lerp(vb.y,TILE.y,k),width:lerp(vb.w,TILE.w,k),height:lerp(vb.h,TILE.w,k),rx:lerp(0,135,k)});
  const out=1-easeOut(seg(t,T_DRAG,T_DRAG+.4));
  const wa=easeOut(seg(t,T_COPY,T_COPY+.7));
  $('word').setAttribute('opacity',(wa*out).toFixed(3)); $('word').setAttribute('transform',`translate(0,${(1-wa)*24})`);
  $('tag').setAttribute('opacity',(.9*easeOut(seg(t,T_HINT,T_HINT+.6))*out).toFixed(3));
  const landed=t>=Z1;
  $('cam').setAttribute('opacity',landed?0:1);
  // sun pulse: repeats every 2.5s while waiting, as in the app
  const waiting=t>=T_PULSE&&t<T_SEAM;
  [['ring',0],['ring2',.6]].forEach(([id,off])=>{const p=((a-off)%2.5+2.5)%2.5/.9;const on=waiting&&p<=1&&!reduce;set($(id),{opacity:on?(.7*(1-p)).toFixed(3):0,r:(70+60*easeOut(p)).toFixed(1)});});
  const tp=(a-tapAt)/.5; set($('tapring'),{opacity:tp>=0&&tp<=1?(.9*(1-tp)).toFixed(3):0,r:(46+50*easeOut(clamp(tp))).toFixed(1)});
  $('sunhit').style.display=(landed&&t<T_SEAM)?'':'none';
  const sg=easeOut(seg(t,T_SEAM,T_SEAM+.5)), top=lerp(875,520,sg);
  for(const id of ['seamGlow','seamCore']) set($(id),{y:top.toFixed(1),height:Math.max(0,875-top).toFixed(1)});
  $('seam').setAttribute('opacity',(clamp(seg(t,T_SEAM,T_SEAM+.15))*(1-clamp(seg(t,T_DRAG+.3,T_DRAG+.8)))).toFixed(3));
  const sp=ease(seg(t,T_DRAG+.1,T_DRAG_END+.2)), tx=Math.max(620,vb.w/2+340);
  const closed=landed&&sp<=0.001; $('whole').setAttribute('opacity',closed?1:0); $('halves').setAttribute('opacity',landed&&!closed?1:0);
  $('hl').setAttribute('transform',`translate(${(-tx*sp).toFixed(1)},0) rotate(${(-7*sp).toFixed(2)} 240 820)`);
  $('hr').setAttribute('transform',`translate(${(tx*sp).toFixed(1)},0) rotate(${(7*sp).toFixed(2)} 840 820)`);
  $('video').setAttribute('opacity',sp>0.001?1:0);   // hidden until the curtains part, so nothing peeks round the icon's edges
  const ex=ease(seg(t,T_EXPAND,T_EXPAND_END));
  set($('vrect'),{x:lerp(240,vb.x,ex),y:lerp(520,vb.y,ex),width:lerp(600,vb.w,ex),height:lerp(600,vb.h,ex),rx:lerp(135,0,ex)});
  $('caption').setAttribute('opacity',easeOut(seg(t,T_EXPAND_END-.3,T_EXPAND_END+.3)).toFixed(3));
}
// scroll position -> timeline time (the build plays by itself on load)
const MAP=[[0,1.8],[.26,Z1],[.40,Z1+2.4],[.43,T_SEAM],[.50,T_DRAG],[.92,T_EXPAND_END+.3],[1,T_EXPAND_END+.3]];
function scrollT(p){for(let i=1;i<MAP.length;i++){if(p<=MAP[i][0]){const[a0,t0]=MAP[i-1],[a1,t1]=MAP[i];return lerp(t0,t1,(p-a0)/(a1-a0));}}return MAP[MAP.length-1][1];}
const openHero=()=>{tapAt=clock;$('sunhit').blur();goTo(hero.offsetTop+hero.offsetHeight-innerHeight,2.6);};
$('sunhit').addEventListener('click',openHero);
$('sunhit').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openHero();}});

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
  const st=Math.min(steps.length-1,Math.floor(progress(feed)*steps.length));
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
    if(n>0){const[x,y]=ring[(n-1)%12];const z=(n-1)*.5+.5;const[sx,sy]=P(U,x+.5,y+.5,z).split(',').map(Number);token.setAttribute('transform',`translate(${sx},${sy-8})`);$('s'+(n-1)).appendChild(token);token.style.display='';}
    else token.style.display='none';
    $('topSun').setAttribute('opacity',n>=24?1:0);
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
  $('tsSeam').setAttribute('opacity',tsState==='sealed'?0:(1-clamp(tsProg*2.5)).toFixed(3));
  const tp=(a-armAt)/.5; set($('tsTap'),{opacity:tp>=0&&tp<=1?(.9*(1-tp)).toFixed(3):0,r:(46+50*easeOut(clamp(tp))).toFixed(1)});
  const sp=ease(tsProg);
  const tsOpen=tsProg>0.001||tsEx>0;
  $('tsBehind').setAttribute('opacity',tsOpen?1:0); $('tsWhole').setAttribute('opacity',tsOpen?0:1);
  for(const id of ['tsl','tsr']) $(id).setAttribute('opacity',tsOpen?1:0);
  $('tsl').setAttribute('transform',`translate(${-620*sp},0) rotate(${-7*sp} 240 820)`);
  $('tsr').setAttribute('transform',`translate(${620*sp},0) rotate(${7*sp} 840 820)`);
  const ex=ease(tsEx);
  set($('trect'),{x:lerp(240,200,ex),y:lerp(520,480,ex),width:lerp(600,680,ex),height:lerp(600,680,ex),rx:lerp(135,36,ex)});
  $('tsCap').setAttribute('opacity',easeOut((tsEx-.6)/.4).toFixed(3));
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
  $('tsWash').setAttribute('opacity',u>=1.7?(.4*(1-easeOut(seg(u,1.7,2.2)))).toFixed(3):0);
}
const hint=t=>$('tsHint').textContent=t;
function arm(){if(tsState!=='sealed')return;tsState='armed';armAt=clock;ts.classList.add('armed');hint('Now swipe up along the line');}
function tween(from,to,dur,fn,done){const t0=performance.now();anim={step(now){const k=clamp((now-t0)/dur);fn(lerp(from,to,ease(k)));if(k>=1){anim=null;done&&done();}}};}
function finish(){tsState='opening';tween(tsProg,1,450,v=>tsProg=v,()=>tween(0,1,1000,v=>tsEx=v,()=>{tsState='open';openAt=clock;ts.classList.remove('armed');hint('July 2014. Twelve years ago.');$('tsReset').hidden=false;$('tsAuto').hidden=true;}));}
const svgY=e=>{const pt=ts.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(ts.getScreenCTM().inverse()).y;};
const svgX=e=>{const pt=ts.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(ts.getScreenCTM().inverse()).x;};
$('tsSun').addEventListener('click',()=>arm());
ts.addEventListener('pointerdown',e=>{if(tsState!=='armed'||Math.abs(svgX(e)-540)>140)return;drag={y0:svgY(e),t0:performance.now(),y:svgY(e)};ts.setPointerCapture(e.pointerId);});
ts.addEventListener('pointermove',e=>{if(!drag)return;drag.y=svgY(e);tsProg=clamp((drag.y0-drag.y)/425);});
ts.addEventListener('pointerup',()=>{if(!drag)return;const v=(drag.y0-drag.y)/(performance.now()-drag.t0);drag=null;if(tsProg>.4||v>1.2)finish();else tween(tsProg,0,350,x=>tsProg=x);});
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
const legs=[[byName('Mum'),byName('You'),.08,.5],[byName('You'),byName('Sam'),.6,.92]].map(([A,B,s,e])=>({pts:arcPath(A,B),s,e}));
function circleFrame(){
  const p=progress($('circle'));
  const leg=p<.55?legs[0]:legs[1], u=ease(seg(p,leg.s,leg.e));
  const d='M'+leg.pts.map(q=>q.join(',')).join(' L');
  const trail=$('trail'); trail.setAttribute('d',d); trail.setAttribute('stroke-dasharray',`${u} 1`);
  const q=leg.pts[Math.round(u*40)];
  $('drop').setAttribute('transform',`translate(${q[0]},${q[1]})`);
  $('drop').setAttribute('opacity',(u>0&&u<1)?1:0);
  $('banner').setAttribute('opacity',clamp(seg(p,.5,.54))*(1-clamp(seg(p,.6,.64))));
}

/* ---------- PROMISES ---------- */
const sunGlyph=`<svg viewBox="0 0 34 34"><circle cx="17" cy="20" r="11" fill="#FFC46B"/><rect y="20" width="34" height="14" fill="#3A3049"/><rect x="2" y="20" width="30" height="2" rx="1" fill="#F2E8D6"/></svg>`;
$('promises').innerHTML=[
 ['No Timesake servers','Your videos, faces and places are read on your iPhone. A video only leaves your iPhone when you drop it to your Inner Circle, through your own iCloud.'],
 ['No ads, no tracking','No data collection, nothing to sell you, and nobody else’s content slipped in.'],
 ['A feed that ends','24 moments a day, then it stops. No required streaks, no endless doom scrolling, no swiping addiction.'],
 ['Only your own life','No strangers, no unwanted algorithmic content, no noise. Every post is a moment you lived.']
].map(([h,t])=>`<div>${sunGlyph}<h3>${h}</h3><p>${t}</p></div>`).join('');

/* ---------- CTA road ---------- */
const cs=$('ctaStars'); cs.innerHTML=Array.from({length:40},(_,i)=>`<circle cx="${(i*373)%1440}" cy="${(i*197)%560}" r="${1+(i%3)*.6}" opacity="${.3+(i%4)*.15}"/>`).join('');
const cd=$('ctaDash'); for(let i=0;i<6;i++) cd.appendChild(document.createElementNS(NS,'rect'));
// an occasional shooting star: one every 8s, from a different spot each time (kept near the middle so phones see it too)
const ctaShoot=document.createElementNS(NS,'g'); ctaShoot.setAttribute('opacity',0);
ctaShoot.innerHTML=`<path d="M0 0 L-150 -75" stroke="#FFF6E6" stroke-width="2" stroke-linecap="round" opacity=".5"/><path d="M0 0 L-56 -28" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle r="3.5" fill="#fff"/>`;
cs.after(ctaShoot);
// (the top ~170 units of this sky sit above the screen at the final stop, so they start lower)
const shotFrom=[[600,240],[980,220],[260,270],[1060,300],[420,320]];
function ctaFrame(a){[...cd.children].forEach((d,i)=>{const s=((i/6)+a*.25)%1;const y=700+200*s*s,w=3+16*s*s,h=4+40*s*s*s+10*s;set(d,{x:720-w/2,y,width:w,height:h,rx:w/2,opacity:clamp(s*6).toFixed(3)});});
  const n=Math.floor((a-3)/8), u=((a-3)%8)/.9;
  if(reduce||a<3||u>1){ctaShoot.setAttribute('opacity',0);return;}
  const[x0,y0]=shotFrom[n%shotFrom.length], k=u*u;
  ctaShoot.setAttribute('transform',`translate(${(x0+380*k).toFixed(1)},${(y0+190*k).toFixed(1)})`);
  ctaShoot.setAttribute('opacity',Math.min(clamp(u/.12),1-clamp((u-.5)/.5)).toFixed(3));
}


/* ---------- stepped scrolling: every gesture glides to the next stop ---------- */
let scrollAnim=null;
function goTo(y,d){scrollAnim={y0:scrollY,y1:Math.max(0,Math.min(y,document.documentElement.scrollHeight-innerHeight)),t0:performance.now(),dur:(reduce?.35:d)*1000};}
function stops(){
  const vh=innerHeight,max=document.documentElement.scrollHeight-vh,out=[];
  const pinned=(el,ps)=>{const top=el.offsetTop,len=el.offsetHeight-vh;ps.forEach(([p,d])=>out.push({y:top+len*p,d}));};
  const flow=el=>{const top=el.offsetTop,h=el.offsetHeight;if(h<=vh)out.push({y:top-(vh-h)/2,d:1.1});else{for(let y=top;y<top+h-vh-40;y+=vh*.8)out.push({y,d:1});out.push({y:top+h-vh,d:1});}};
  pinned(hero,[[0,1],[.40,2.4],[1,2.6]]);
  pinned(feed,[[.125,1.2],[.375,.9],[.625,.9],[.875,.9]]);
  pinned($('finite'),[[0,1.1],[1,3.2]]);
  flow($('timesake'));
  pinned($('circle'),[[0,1.1],[.55,2],[1,2]]);
  flow($('promise'));
  out.push({y:max,d:1.4});
  return out.map(o=>({y:Math.round(Math.max(0,Math.min(max,o.y))),d:o.d})).sort((a,b)=>a.y-b.y).filter((o,i,a)=>!i||o.y-a[i-1].y>30);
}
function step(dir){
  const st=stops(),cur=scrollY;
  const here=st.reduce((b,o)=>Math.abs(o.y-cur)<Math.abs(b.y-cur)?o:b,st[0]);
  const target=dir>0?st.find(o=>o.y>cur+4):[...st].reverse().find(o=>o.y<cur-4);
  if(target){goTo(target.y,dir>0?target.d:here.d);animDir=dir;}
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
addEventListener('touchmove',e=>{if(ty!==null)e.preventDefault();},{passive:false});
addEventListener('touchend',e=>{if(ty===null)return;const dy=ty-e.changedTouches[0].clientY,d=dy>0?1:-1;ty=null;if(Math.abs(dy)>24&&(!scrollAnim||d!==animDir))step(d);},{passive:true});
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
const bok=[...document.querySelectorAll('#video .bk')].map((c,i)=>({c,x:+c.getAttribute('cx'),y:+c.getAttribute('cy'),r:+c.getAttribute('r'),ax:[160,-140,-180,150,120][i],ay:[-120,110,-90,-140,130][i],px:[9,7,11,10,8][i],py:[12,9,8,13,10][i],ph:i*1.9}));
function bokehFrame(a){for(const b of bok){const sx=Math.sin(a*2*Math.PI/b.px+b.ph),sy=Math.sin(a*2*Math.PI/b.py+b.ph*1.3);
  set(b.c,{cx:(b.x+b.ax*sx).toFixed(1),cy:(b.y+b.ay*sy).toFixed(1),r:(b.r*(1+.18*Math.sin(a*.7+b.ph))).toFixed(1),opacity:(.75+.25*Math.sin(a*.9+b.ph*2)).toFixed(3)});}}
/* ---------- loop ---------- */
let clock=0, t0=performance.now(), autoT=reduce?1.8:0;
layoutHero(); addEventListener('resize',layoutHero);
function frame(now){
  clock=(now-t0)/1000;
  if(scrollAnim){const k=clamp((now-scrollAnim.t0)/scrollAnim.dur);scrollTo(0,lerp(scrollAnim.y0,scrollAnim.y1,ease(k)));if(k>=1)scrollAnim=null;}
  if(autoT<1.8) autoT=Math.min(1.8,clock);
  const p=progress(hero), st=scrollT(p);
  const t=autoT<1.8&&p<.005?autoT:Math.max(st,autoT<1.8?st:1.8);
  const a=reduce?0:clock;
  heroFrame(t,a);
  if(t>T_DRAG) bokehFrame(a);
  $('cue').style.opacity=(autoT>=1.6&&p<.03)?1:0;
  $('cue2').style.opacity=p>.95?1:0;   // on the bokeh page, once the hook line has settled
  feedFrame(); towerFrame(); circleFrame(); ctaFrame(a);
  if(anim) anim.step(now);
  tsDraw(clock);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
}
