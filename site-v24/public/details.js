// Project work is displayed as finished images exported directly from Figma.
(()=>{
 let queued=false,viewer=null,current=null,lastTrigger=null,zoom=1,scale=1;
 function layout(){queued=false;document.querySelectorAll('.case-scale').forEach(wrapper=>{if(!wrapper.clientWidth)return;const ratio=wrapper.clientWidth/Number(wrapper.dataset.designWidth),design=wrapper.querySelector(':scope>.figma-design');if(!design)return;wrapper.style.height=Number(wrapper.dataset.designHeight)*ratio+'px';design.style.transform=`scale(${ratio})`});document.querySelectorAll('.case-fixed-layout').forEach(wrapper=>{const scene=wrapper.querySelector(':scope>.case-fixed-scene');if(!scene||!wrapper.clientWidth)return;const ratio=wrapper.clientWidth/1760;wrapper.style.height=Number(wrapper.dataset.fixedHeight)*ratio+'px';scene.style.transform=`scale(${ratio})`});if(viewer?.open)renderZoom(false)}
 function schedule(){if(!queued){queued=true;requestAnimationFrame(layout)}}
 function createViewer(){
  if(viewer)return;
  viewer=document.createElement('dialog');viewer.className='case-image-viewer';viewer.setAttribute('aria-labelledby','case-view-title');
  viewer.innerHTML='<div class="case-view-header"><h2 id="case-view-title">프로젝트 이미지</h2><button type="button" data-case-close aria-label="확대 이미지 닫기">닫기 ×</button></div><div class="case-view-controls" aria-label="이미지 확대 배율"><button type="button" data-case-zoom="out" aria-label="이미지 축소">−</button><output aria-live="polite">100%</output><button type="button" data-case-zoom="in" aria-label="이미지 확대">+</button><button type="button" data-case-zoom="fit">화면에 맞춤</button></div><div class="case-view-window" tabindex="0" aria-label="확대한 이미지, 스크롤하여 이동"><div class="case-view-stage"></div></div>';
  document.body.append(viewer);
  viewer.querySelector('[data-case-close]').addEventListener('click',()=>viewer.close());
  viewer.addEventListener('close',()=>{document.body.classList.remove('case-view-open');viewer.querySelector('.case-view-stage').replaceChildren();lastTrigger?.focus({preventScroll:true});current=null});
  viewer.addEventListener('click',e=>{const action=e.target.closest('[data-case-zoom]')?.dataset.caseZoom;if(!action)return;zoom=action==='fit'?1:Math.min(8,Math.max(1,zoom+(action==='in'?.5:-.5)));renderZoom(true)});
 }
 function renderZoom(center){
  if(!current)return;
  const pane=viewer.querySelector('.case-view-window'),stage=viewer.querySelector('.case-view-stage'),old=scale;
  const cx=(pane.scrollLeft+pane.clientWidth/2)/(old||1),cy=(pane.scrollTop+pane.clientHeight/2)/(old||1);
  scale=pane.clientWidth/current.width*zoom;stage.style.width=current.width*scale+'px';stage.style.height=current.height*scale+'px';
  stage.firstElementChild.style.width=stage.style.width;stage.firstElementChild.style.height='auto';
  viewer.querySelector('output').value=Math.round(zoom*100)+'%';viewer.querySelector('[data-case-zoom=out]').disabled=zoom<=1;viewer.querySelector('[data-case-zoom=in]').disabled=zoom>=8;
  if(center)pane.scrollTo(cx*scale-pane.clientWidth/2,cy*scale-pane.clientHeight/2);
 }
 document.addEventListener('click',e=>{
  const trigger=e.target.closest('[data-case-image]');if(!trigger)return;
  const source=trigger.querySelector('img');if(!source)return;
  createViewer();window.portfolio?.stopScroll();lastTrigger=trigger;zoom=1;
  current={width:Number(source.getAttribute('width')),height:Number(source.getAttribute('height'))};
  const image=source.cloneNode();image.removeAttribute('loading');image.removeAttribute('data-figma-node');image.className='case-view-image';
  viewer.querySelector('.case-view-stage').replaceChildren(image);viewer.querySelector('h2').textContent=source.alt;
  document.body.classList.add('case-view-open');viewer.showModal();renderZoom(false);viewer.querySelector('.case-view-window').scrollTo(0,0);
 });
 new ResizeObserver(schedule).observe(document.documentElement);
 const surface=document.querySelector('.site-surface');if(surface)new MutationObserver(schedule).observe(surface,{childList:true});
 layout();document.fonts.ready.then(schedule);
})();
