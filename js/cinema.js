'use strict';
/* A self-contained visual system. No audio, catalog, network, or navigation changes. */
(() => {
  const doc=document.documentElement;
  const header=document.querySelector('.site-header');
  const scenes=Array.from(document.querySelectorAll('main .scene'));
  const gift=document.querySelector('#gift');
  if(!header||!scenes.length)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const desktop=matchMedia('(min-width:1024px) and (hover:hover) and (pointer:fine)');
  const progress=document.createElement('span');
  progress.className='cinema-progress';
  progress.setAttribute('aria-hidden','true');
  header.append(progress);
  for(const scene of scenes){
    const layer=document.createElement('div');
    layer.className='cinema-atmosphere';
    layer.setAttribute('aria-hidden','true');
    const art=scene.querySelector('.scene-art');
    if(art)art.after(layer);
  }
  if(gift){
    const layer=document.createElement('div');
    layer.className='cinema-atmosphere gift-atmosphere';
    layer.setAttribute('aria-hidden','true');
    gift.querySelector('.gift-scene')?.after(layer);
  }
  const near=new Set();
  const clamp=(a,min,max)=>Math.max(min,Math.min(a,max));
  let frame=0, lastProgress=-1, pointerX=0, pointerY=0;
  const entrance=scenes[0];
  function schedule(){
    if(!frame)frame=requestAnimationFrame(render);
  }
  function render(){
    frame=0;
    if(document.hidden)return;
    const viewport=innerHeight;
    const max=Math.max(1,doc.scrollHeight-viewport);
    const scroll=Math.max(0,window.scrollY||0);
    const percentage=clamp(scroll/max,0,1);
    if(Math.abs(percentage-lastProgress)>.0005){
      header.style.setProperty('--cinema-progress',percentage.toFixed(4));
      lastProgress=percentage;
    }
    doc.classList.toggle('cinema-scrolled',scroll>20);
    if(!desktop.matches||reduced.matches||doc.classList.contains('gift-mode'))return;
    // Read measurements first, then update only the nearby visual layers.
    const candidates=near.size?Array.from(near):scenes.slice(0,1);
    const updates=candidates.map(scene=>{
      const rect=scene.getBoundingClientRect();
      const center=rect.top+rect.height*.5;
      const relative=clamp((viewport*.5-center)/Math.max(rect.height,viewport),-1,1);
      return {scene,y:Math.round(relative*40),glow:(.68+.3*(1-Math.abs(relative))).toFixed(2)};
    });
    for(const {scene,y,glow} of updates){
      scene.style.setProperty('--scene-y',y+'px');
      scene.style.setProperty('--scene-glow',glow);
      if(scene===entrance){
        scene.style.setProperty('--scene-x',Math.round(pointerX*10)+'px');
        scene.style.setProperty('--scene-shift',Math.round(pointerY*8)+'px');
      }
    }
  }
  function resetMotion(){
    doc.classList.toggle('cinema-enabled',!reduced.matches);
    if(!desktop.matches||reduced.matches){
      for(const scene of scenes){
        ['--scene-x','--scene-y','--scene-shift','--scene-glow'].forEach(name=>scene.style.removeProperty(name));
      }
      pointerX=pointerY=0;
    }
    schedule();
  }
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        const scene=entry.target;
        if(entry.isIntersecting){near.add(scene);scene.classList.add('cinema-in-view');}
        else{near.delete(scene);scene.classList.remove('cinema-in-view');}
      }
      schedule();
    },{rootMargin:'12% 0px 12% 0px',threshold:0});
    scenes.forEach(scene=>observer.observe(scene));
  }else{
    scenes.forEach(scene=>near.add(scene));
  }
  entrance.addEventListener('pointermove',e=>{
    if(!desktop.matches||reduced.matches||e.pointerType!=='mouse')return;
    pointerX=(e.clientX/Math.max(1,innerWidth)-.5)*2;
    pointerY=(e.clientY/Math.max(1,innerHeight)-.5)*2;
    schedule();
  },{passive:true});
  entrance.addEventListener('pointerleave',()=>{pointerX=pointerY=0;schedule();},{passive:true});
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',resetMotion,{passive:true});
  window.addEventListener('load',schedule,{once:true});
  document.addEventListener('visibilitychange',schedule);
  document.querySelector('#enter-site')?.addEventListener('click',schedule);
  for(const query of [reduced,desktop]){
    if(query.addEventListener)query.addEventListener('change',resetMotion);
    else if(query.addListener)query.addListener(resetMotion);
  }
  resetMotion();
})();
