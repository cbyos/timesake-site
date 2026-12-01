// Privacy and Support pages. iPhone Safari fills the area past the end of the page (behind its address
// bar) with the page's background colour, so at the bottom it becomes the footer's navy; dusk elsewhere.
{
  const edge=()=>{
    const atEnd=scrollY+innerHeight>=document.documentElement.scrollHeight-2;
    document.body.style.backgroundColor=atEnd?'#1A1626':'';
  };
  addEventListener('scroll',edge,{passive:true}); addEventListener('resize',edge); edge();
}

/* No pinch or double-tap zoom on iPhone and iPad (Christian's request, 1 Dec 2026). Safari ignores
   user-scalable=no, so pinches are stopped here: Safari's own gesture events, plus any two-finger touch. */
for(const ev of ['gesturestart','gesturechange','gestureend']) document.addEventListener(ev,e=>e.preventDefault(),{passive:false});
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault();},{passive:false});
// No double tap: a second tap within 350ms is ignored (except in the form's text boxes).
{let lastTap=0;document.addEventListener('touchend',e=>{const now=e.timeStamp;if(now-lastTap<350&&!e.target.closest?.('input,textarea,select'))e.preventDefault();lastTap=now;},{passive:false});}
