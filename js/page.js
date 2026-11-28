// Privacy and Support pages. iPhone Safari fills the area past the end of the page (behind its address
// bar) with the page's background colour, so at the bottom it becomes the footer's navy; dusk elsewhere.
{
  const edge=()=>{
    const atEnd=scrollY+innerHeight>=document.documentElement.scrollHeight-2;
    document.body.style.backgroundColor=atEnd?'#1A1626':'';
  };
  addEventListener('scroll',edge,{passive:true}); addEventListener('resize',edge); edge();
}
