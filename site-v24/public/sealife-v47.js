(()=>{
 let root=null,resize=null,entrances=null;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 function size(){const stage=root?.querySelector('.sea47-stage');if(stage?.isConnected)stage.style.setProperty('--sea-scale',String(stage.clientWidth/1920))}
 function mount(next){
  if(root===next){size();return}
  resize?.disconnect();entrances?.disconnect();root=next;size();
  resize=new ResizeObserver(size);resize.observe(root);
  if(!reduced.matches){
   root.classList.add('sea47-ready');
   entrances=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){e.target.classList.add('is-shown');entrances.unobserve(e.target)}},{threshold:0,rootMargin:'0px 0px -3% 0px'});
   root.querySelectorAll('.sea47-enter').forEach(n=>entrances.observe(n));
  }
 }
 addEventListener('resize',size);
 reduced.addEventListener('change',()=>{if(reduced.matches)root?.classList.remove('sea47-ready')});
 window.sealifePortfolioV47={mount};
})();
