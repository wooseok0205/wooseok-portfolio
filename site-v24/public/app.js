document.documentElement.classList.add('js');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const initialIsHome=document.body.dataset.page==='home';
if(initialIsHome)document.body.classList.add('booting');else document.body.classList.add('loaded');

// Figma IN → IN2 → IN3 → IN4. Coordinates are relative to the original
// 400×173 prototype artboard; all four placements share this same animation.
const inFrames=[
 [[170,17,57,156,0],[247,17,57,156,0],[93,110,57,63,0],[93,110,57,9,0]],
 [[170,0,57,173,0],[93,0,57,173,0],[247,110,57,63,0],[247,110,57,9,0]],
 [[170,16,57,141,0],[93,16,57,141,-180],[247,110,57,47,-180],[247,148,57,9,-180]],
 [[170,16,57,141,0],[93,110,57,63,-180],[247,16,57,47,-180],[247,63,57,94,-180]]
];
const inCrop=[
 [[445.61,110.9,-168.42,-10.9],[445.61,110.9,-307.02,-10.9],[408.43,274.6,-25.42,-174.6]],
 [[445.61,100,-168.42,0],[445.61,100,-307.02,0],[408.43,274.6,-25.42,-174.6]],
 [[445.61,122.7,-168.42,-11.35],[445.61,122.7,-307.01,-11.35],[408.43,368.09,-25.42,-234.04]],
 [[445.61,122.7,-168.42,-11.35],[445.61,274.6,-307.01,0],[408.43,368.09,-25.42,-234.04]]
];
const logoControllers=[];
function cropKeyframes(a,b,spring=false){const steps=spring?40:1;return Array.from({length:steps+1},(_,i)=>{const offset=i/steps,progress=spring?(i===steps?1:springProgress(offset*.3953235745)):offset;return{...cropStyle(a.map((v,j)=>v+(b[j]-v)*progress)),offset}})}
function partStyle(v){return{left:(v[0]-93)+'px',top:(v[1]-17)+'px',width:v[2]+'px',height:v[3]+'px',transform:`rotate(${v[4]}deg)`}}
function cropStyle(v){return{width:v[0]+'%',height:v[1]+'%',left:v[2]+'%',top:v[3]+'%'}}
function springProgress(t){const r1=(-75+Math.sqrt(2425))/2,r2=(-75-Math.sqrt(2425))/2;return 1+(r2*Math.exp(r1*t)-r1*Math.exp(r2*t))/(r1-r2)}
function frameKeyframes(a,b,spring=false){const steps=spring?40:1;return Array.from({length:steps+1},(_,i)=>{const offset=i/steps;const progress=spring?(i===steps?1:springProgress(offset*.3953235745)):offset;return {...partStyle(a.map((value,j)=>value+(b[j]-value)*progress)),offset}})}
function initLogos(){
for(const logo of document.querySelectorAll('.site-surface [data-logo]')){
 if(logo.dataset.logoReady)continue;logo.dataset.logoReady='true';
 const stage=document.createElement('span');stage.className='logo-stage';const parts=[];logo.replaceChildren(stage);
 for(let i=0;i<4;i++){const part=document.createElement('span');part.className='logo-part'+(i===3?' logo-fill':'');if(i<3){const img=document.createElement('img');img.src=`/assets/in-logo-${i===1?'b':'a'}.png`;img.alt='';part.append(img)}stage.append(part);parts.push(part)}
 function setState(index){parts.forEach((part,i)=>{Object.assign(part.style,partStyle(inFrames[index][i]));if(i<3)Object.assign(part.firstChild.style,cropStyle(inCrop[index][i]))});logo.dataset.inState=String(index+1)}
 let running=false,hovered=false,cycles=0;
 async function transition(from,to,duration,easing,spring=false){const animations=[];parts.forEach((part,i)=>{animations.push(part.animate(frameKeyframes(inFrames[from][i],inFrames[to][i],spring),{duration,easing,fill:'forwards'}));if(i<3)animations.push(part.firstChild.animate(cropKeyframes(inCrop[from][i],inCrop[to][i],spring),{duration,easing,fill:'forwards'}))});await Promise.all(animations.map(a=>a.finished));setState(to);animations.forEach(a=>a.cancel())}
 async function run(){if(running||reducedMotion)return;running=true;try{do{await transition(0,1,395.3236,'linear',true);await new Promise(r=>setTimeout(r,4));await transition(1,2,160,'ease-out');await new Promise(r=>setTimeout(r,160));await transition(2,3,520,'linear');await new Promise(r=>setTimeout(r,300));setState(0);logo.dataset.inCycles=String(++cycles)}while(hovered)}finally{running=false}}
 const trigger=logo;trigger.addEventListener('pointerenter',()=>{hovered=true;run()});trigger.addEventListener('pointerleave',()=>hovered=false);trigger.addEventListener('pointercancel',()=>hovered=false);addEventListener('blur',()=>hovered=false);document.addEventListener('visibilitychange',()=>{if(document.hidden)hovered=false});(logo.closest('a,button')||logo).addEventListener('focus',run);setState(0);logoControllers.push({logo,stage});
}
}
initLogos();
let roundedTypeElements=[];const authoredTypeSizes=new WeakMap();
function roundTypography(){
 roundedTypeElements.forEach(el=>{const size=authoredTypeSizes.get(el);if(size)el.style.fontSize=size;else el.style.removeProperty('font-size')});
 roundedTypeElements=[...document.querySelectorAll('body,body *:not(script):not(style)')];
 roundedTypeElements.forEach(el=>{if(!authoredTypeSizes.has(el))authoredTypeSizes.set(el,el.style.fontSize)});
 const values=roundedTypeElements.map(el=>Math.max(8,Math.round(parseFloat(getComputedStyle(el).fontSize)/2)*2));
 roundedTypeElements.forEach((el,i)=>el.style.fontSize=values[i]+'px');
}
function scheduleHeaderBackdrop(){
 const header=document.querySelector('#header');
 // Apply in the same update as the navigation transform targets, without waiting.
 header.classList.toggle('blur-ready',innerWidth>767&&header.classList.contains('scrolled'));
}
function sizeHeaderBackdrop(){
 const header=document.querySelector('#header');
 if(innerWidth<=767)return;
 const bottom=Math.max(...[...document.querySelectorAll('.header .brand,.header .contact-area,.header .portfolio-label,.primary-nav>a:first-child')].map(el=>el.getBoundingClientRect().bottom));
 header.style.setProperty('--compact-header-height',Math.max(44,Math.ceil((bottom+12)/2)*2)+'px');
}
function layoutNavigation(){
 const nav=document.querySelector('.primary-nav'),scrolled=document.querySelector('#header').classList.contains('scrolled');
 const tablet=innerWidth>=768&&innerWidth<=1024;
 const unit=parseFloat(getComputedStyle(document.documentElement).fontSize),step=Math.max(24,36*unit),gap=tablet?16:22*unit;let x=0;
 nav.querySelectorAll('a').forEach((a,i)=>{a.style.setProperty('--nav-x',(tablet||scrolled)?x+'px':'0px');a.style.setProperty('--nav-y',(tablet||scrolled)?'0px':i*step+'px');x+=a.getBoundingClientRect().width+gap});
 document.querySelector('.discipline').style.setProperty('--nav-step',step+'px');
 sizeHeaderBackdrop();scheduleHeaderBackdrop();
}
function sizeAssets(){
 document.documentElement.style.fontSize=innerWidth>767?(document.documentElement.clientWidth/1920)+'px':'1px';
 const signature=document.querySelector('.site-surface .signature');if(signature)signature.style.setProperty('--signature-unit',(innerWidth<=767?signature.clientWidth/1760:parseFloat(getComputedStyle(document.documentElement).fontSize))+'px');
 for(let i=logoControllers.length-1;i>=0;i--)if(!logoControllers[i].logo.isConnected)logoControllers.splice(i,1);
 for(const {logo,stage} of logoControllers){const ratio=logo.getBoundingClientRect().width/211;stage.style.transform=`scale(${ratio})`;stage.style.top=(logo.dataset.logo==='header'&&innerWidth<=1024?0:logo.getBoundingClientRect().height-156*ratio)+'px'}
 document.querySelectorAll('.signature-mark,.mini-svg,.sound').forEach(w=>{const natural=w.classList.contains('signature-mark')?337.857:w.classList.contains('mini-svg')?16:36;w.style.setProperty('--asset-scale',parseFloat(getComputedStyle(w).width)/natural)});
 const soundImage=document.querySelector('.sound>img');
 const lineAsset=innerWidth>=768&&innerWidth<=1024?'/assets/nav-line.svg':'/assets/49899.svg';
 if(soundImage.getAttribute('src')!==lineAsset)soundImage.setAttribute('src',lineAsset);
 roundTypography();layoutNavigation();
}
sizeAssets();addEventListener('resize',sizeAssets);

const observer=new IntersectionObserver(entries=>{for(const entry of entries)entry.target.classList.toggle('visible',entry.isIntersecting)},{threshold:.12});
// One duplicate group makes the last image join the first without a jump.
const galleryStripObserver=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries){
  if(isIntersecting)target.querySelectorAll('img[loading=lazy]').forEach(img=>img.loading='eager');
  target.classList.toggle('is-running',isIntersecting&&!document.hidden);
 }
},{threshold:0});
function initGalleryStrips(){
 galleryStripObserver.disconnect();
 for(const strip of document.querySelectorAll('.site-surface [data-gallery-strip]')){
  const track=strip.querySelector('.gallery-strip-track');
  if(!track.querySelector('[data-gallery-copy]')){
   const copy=track.firstElementChild.cloneNode(true);
   copy.dataset.galleryCopy='true';copy.setAttribute('aria-hidden','true');
   copy.querySelectorAll('button').forEach(button=>button.tabIndex=-1);
   track.append(copy);
   const toggle=strip.querySelector('.gallery-motion-toggle');
   toggle.addEventListener('click',()=>{
    const paused=strip.classList.toggle('is-paused');
    toggle.setAttribute('aria-pressed',String(paused));
    toggle.textContent=paused?'갤러리 자동 재생 시작하기':'갤러리 자동 재생 멈추기';
   });
  }
  galleryStripObserver.observe(strip);
 }
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)document.querySelectorAll('[data-gallery-strip]').forEach(el=>el.classList.remove('is-running'));
 else initGalleryStrips();
});
function initPageContent(){
 initLogos();observer.disconnect();initGalleryStrips();
 document.querySelectorAll('.site-surface .tags span').forEach((tag,i)=>tag.style.setProperty('--i',i));
 document.querySelectorAll('.site-surface .reveal,.site-surface .tags,.site-surface .signature').forEach(el=>observer.observe(el));
 sizeAssets();
}
initPageContent();
if(initialIsHome)startReferenceLoader(()=>{document.body.classList.remove('booting');document.body.classList.add('loaded');sizeAssets()});

// The reference uses Lenis-style wheel easing (lerp 0.1).
function heroLimit(){
  const hero=document.querySelector('main#top fluid-hero');
  return hero ? hero.parentElement.offsetHeight-hero.firstElementChild.offsetHeight+80 : 80;
}
function loadHero(){
  if(!document.querySelector('fluid-hero') || document.querySelector('script[src="/hero103.js"]'))return;
  const script=document.createElement('script');
  script.src='/hero103.js';
  document.head.append(script);
}
loadHero();
let targetScroll=scrollY,animatedScroll=scrollY,scrollFrame=0;
let lastHomeTick=0;
function animateScroll(now){
  let gain=.1;
  if(document.body.dataset.page==='home'){
    const dt=now-lastHomeTick;
    lastHomeTick=now;
    gain=1-Math.exp(-(dt>65?16.67:dt)/158.2);
  }
  animatedScroll+=(targetScroll-animatedScroll)*gain;if(Math.abs(targetScroll-animatedScroll)<.5){animatedScroll=targetScroll;scrollTo(0,animatedScroll);scrollFrame=0;return}scrollTo(0,animatedScroll);scrollFrame=requestAnimationFrame(animateScroll)}
function goTo(y){clearStops();targetScroll=Math.max(0,Math.min(y,document.documentElement.scrollHeight-innerHeight));if(reducedMotion){scrollTo(0,targetScroll);return}animatedScroll=scrollY;if(!scrollFrame)scrollFrame=requestAnimationFrame(animateScroll)}
// Discard the overshoot and inertia of the gesture that reached a title.
let wheelStop=null,lastWheel=-Infinity,lastDelta=0,wheelStopFalling=false,keyStop=null,touchStop=null;
// Shared pixel boundaries prevent a fractional viewport from exposing the next card.
function sceneStops(hero){
  const h=hero.firstElementChild.offsetHeight;
  const lastHero=hero.offsetHeight-h;
  const end=hero.parentElement.offsetHeight-h;
  const music=Math.round(lastHero+2.7*h);
  return [1.24,3.42,4.9].map(v=>Math.round(lastHero*v/6.15))
    .concat(lastHero,Math.round((lastHero+music)/2),music,end);
}
function readingStop(y){
  const hero=document.querySelector('main#top fluid-hero');
  if(!hero||document.body.dataset.page!=='home')return null;
  const top=Math.round(hero.parentElement.getBoundingClientRect().top+scrollY);
  for(const offset of sceneStops(hero)){
    const stop=top+offset;
    if(y<stop-1)return stop;
  }
  return null;
}
function clearStops(){wheelStop=keyStop=touchStop=null;lastWheel=-Infinity;lastDelta=0;wheelStopFalling=false}
function ignoresInput(event){
  return document.body.classList.contains('routing')||event.ctrlKey||document.querySelector('dialog[open]')||
    document.body.classList.contains('booting')||document.querySelector('.mobile-menu.open')||
    event.target.closest?.('input,textarea,select,[contenteditable=true]');
}
addEventListener('wheel',event=>{
  if(ignoresInput(event)||!event.deltaY)return;
  const fine=matchMedia('(pointer:fine)').matches;
  const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?innerHeight:1);
  const elapsed=event.timeStamp-lastWheel;
  const previous=lastDelta;
  lastWheel=event.timeStamp;
  lastDelta=delta;
  touchStop=keyStop=null;
  if(delta<0&&wheelStop!==null){
    // Reverse from the visible position, not a pending easing target.
    wheelStop=null;
    targetScroll=animatedScroll=scrollY;
  }
  if(wheelStop!==null){
    const stale=!scrollFrame&&Math.abs(scrollY-wheelStop)>2;
    // WheelEvent has no reliable gesture-end marker. A fading trackpad
    // tail is different from a new push, even with no idle gap.
    const decaying=delta<previous*.94;
    const restarted=delta>=Math.max(4,previous*1.45,previous+2)
      && (wheelStopFalling||elapsed>=45);
    const distinctTick=event.deltaMode!==0||
      (delta>=32&&Math.abs(previous-delta)<.01&&elapsed>=35);
    const fresh=elapsed>=165||(elapsed>=85&&(!decaying||delta>=12))||restarted||distinctTick;
    if(!stale&&!fresh){
      if(decaying)wheelStopFalling=true;
      event.preventDefault();
      return;
    }
    // Keep the running interpolator. Only the new input extends its target.
    wheelStop=null;
  }
  const base=scrollFrame?targetScroll:scrollY;
  let next=base+delta;
  const stop=delta>0?readingStop(base):null;
  if(stop!==null&&next>=stop-1){
    wheelStopFalling=elapsed<85&&delta<previous*.94;
    next=wheelStop=stop;
  }else if(reducedMotion||!fine)return;
  event.preventDefault();
  if(!scrollFrame)animatedScroll=scrollY;
  targetScroll=Math.max(0,Math.min(next,document.documentElement.scrollHeight-innerHeight));
  if(reducedMotion||!fine)scrollTo(0,targetScroll);
  else if(!scrollFrame)scrollFrame=requestAnimationFrame(animateScroll);
},{passive:false});
// Leave native touch panning intact; clamp the fling until a new touch.
let touchStartY=0;
addEventListener('touchstart',event=>{
  touchStartY=event.touches[0].clientY;
  clearStops();
  if(!ignoresInput(event)&&event.touches.length===1)touchStop=readingStop(scrollY);
},{passive:true});
addEventListener('touchmove',event=>{
  if(touchStop!==null&&scrollY>=touchStop-1&&event.touches.length===1){
    if(event.touches[0].clientY<touchStartY&&event.cancelable)event.preventDefault();
  }
},{passive:false});
addEventListener('scroll',()=>{
  if(touchStop!==null&&scrollY>touchStop)scrollTo(0,touchStop);
},{passive:true});
addEventListener('pointerdown',clearStops,{passive:true});
addEventListener('resize',clearStops);
addEventListener('keydown',event=>{
  if(ignoresInput(event)||event.altKey||event.metaKey||event.defaultPrevented)return;
  if(!event.repeat)clearStops();
  if(!['ArrowDown','PageDown',' '].includes(event.key)||event.shiftKey||event.target.closest?.('button,a'))return;
  if(keyStop!==null){event.preventDefault();return}
  const stop=readingStop(scrollY);
  if(stop===null)return;
  const next=scrollY+(event.key==='ArrowDown'?40:innerHeight*.88);
  if(next>=stop-1)keyStop=stop;
  event.preventDefault();
  scrollTo(0,Math.min(stop,next));
});
addEventListener('scroll',()=>{const header=document.querySelector('#header'),next=scrollY>heroLimit();if(header.classList.contains('scrolled')!==next){header.classList.toggle('scrolled',next);layoutNavigation();}if(!scrollFrame)targetScroll=animatedScroll=scrollY},{passive:true});
addEventListener('keydown',e=>{if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key)){cancelAnimationFrame(scrollFrame);scrollFrame=0;targetScroll=animatedScroll=scrollY}});
document.addEventListener('click',event=>{const a=event.target.closest('a[href^="#"]');if(!a||a.closest('.page-snapshot'))return;const href=a.getAttribute('href');if(href.length<2)return;const el=document.getElementById(decodeURIComponent(href.slice(1)));if(!el)return;event.preventDefault();closeMenu();const offset=innerWidth<=767?88:document.querySelector('#header').getBoundingClientRect().height+16;goTo(el.id==='top'?0:el.getBoundingClientRect().top+scrollY-offset);history.replaceState({...history.state},'',href)});
const menuButton=document.querySelector('.menu-button'),menu=document.querySelector('.mobile-menu');
function closeMenu(){menu.classList.remove('open');menu.inert=true;menuButton.setAttribute('aria-expanded','false');menuButton.setAttribute('aria-label','메뉴 열기');document.body.style.overflow=''}
menuButton.addEventListener('click',()=>{const open=!menu.classList.contains('open');if(!open){closeMenu();return}menu.classList.add('open');menu.inert=false;menuButton.setAttribute('aria-expanded','true');menuButton.setAttribute('aria-label','메뉴 닫기');document.body.style.overflow='hidden'});
addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
matchMedia('(min-width:768px)').addEventListener('change',e=>{if(e.matches)closeMenu()});

const audio=document.querySelector('#ambient'),sound=document.querySelector('.sound');
const musicVolume=0.07147945722348126,fadeDuration=2400;
let musicFade=0,musicStarting=false,musicMutedByUser=false;
audio.volume=0;
function syncMusicButton(){
 const playing=!audio.paused;
 sound.setAttribute('aria-pressed',String(playing));
 sound.setAttribute('aria-label',playing?'배경 음악 끄기':'배경 음악 켜기');
}
function fadeInMusic(){
 cancelAnimationFrame(musicFade);
 const started=performance.now(),initial=audio.volume;
 function tick(now){
  const progress=Math.max(0,Math.min(1,(now-started)/fadeDuration));
  audio.volume=initial+(musicVolume-initial)*progress;
  if(progress<1&&!audio.paused)musicFade=requestAnimationFrame(tick);
 }
 musicFade=requestAnimationFrame(tick);
}
async function startMusic(){
 if(musicMutedByUser||musicStarting||!audio.paused)return;
 musicStarting=true;
 audio.volume=0;
 try{
  await audio.play();
  if(musicMutedByUser){audio.pause();return}
  fadeInMusic();
 }catch{
  // Audible autoplay may require a trusted click, touch, or key press.
  syncMusicButton();
 }finally{musicStarting=false}
}
audio.addEventListener('play',syncMusicButton);
audio.addEventListener('pause',syncMusicButton);
sound.addEventListener('click',()=>{
 if(!audio.paused||musicStarting){
  musicMutedByUser=true;
  cancelAnimationFrame(musicFade);
  audio.pause();
  audio.volume=0;
  syncMusicButton();
 }else{
  musicMutedByUser=false;
  startMusic();
 }
});
function unlockMusic(event){
 if(!event.isTrusted||event.target.closest?.('.sound')||musicMutedByUser)return;
 if(event.type==='keydown'&&(event.repeat||['Shift','Control','Alt','Meta','Escape'].includes(event.key)))return;
 startMusic();
}
// Start in the trusted gesture handler; no sound-button click is required.
addEventListener('pointerdown',event=>{if(event.pointerType==='mouse')unlockMusic(event)},{capture:true,passive:true});
addEventListener('pointerup',event=>{if(event.pointerType!=='mouse')unlockMusic(event)},{capture:true,passive:true});
// Wheel/swipe may be accepted when autoplay is already permitted. They do not
// create user activation in every browser, so the click/touch fallback remains.
let lastScrollMusicAttempt=-Infinity;
function unlockMusicOnScroll(event){
 if(!event.isTrusted||musicMutedByUser||musicStarting||!audio.paused||document.body.classList.contains('booting'))return;
 // Smooth-scroll frames also emit scroll events; only retry these after an
 // actual activating gesture, never because code scrolled the page on load.
 if(event.type==='scroll'&&!navigator.userActivation?.hasBeenActive&&!scrollFrame)return;
 const now=performance.now();
 if(now-lastScrollMusicAttempt<2000)return;
 lastScrollMusicAttempt=now;
 startMusic();
}
['wheel','touchmove','scroll'].forEach(event=>addEventListener(event,unlockMusicOnScroll,{passive:true,capture:true}));
// Retry after clicks, touch releases, or keyboard actions if still blocked.
addEventListener('click',unlockMusic,{capture:true});
addEventListener('touchend',unlockMusic,{capture:true,passive:true});
addEventListener('keydown',unlockMusic,{capture:true});
if(document.body.dataset.page!=='home')startMusic();
const hoverAudio=new Audio('/assets/hover.wav');hoverAudio.volume=.04;
document.addEventListener('pointerover',event=>{const el=event.target.closest('a,button');if(el&&!el.contains(event.relatedTarget)&&!audio.paused){hoverAudio.currentTime=0;hoverAudio.play().catch(()=>{})}});

const projectSlides=[['81e0c.png','YouTube Music — UI/UX Redesign'],['40012.png','Lasting Connection'],['4826b.png','Lasting Connection'],['7e37f.png','Image Gallery']];
const gallerySlides=[["/assets/gallery-v44/01-field.jpg","바람이 부는 들판에 선 인물"],["/assets/gallery-v44/02-editorial.png","에디토리얼 인물 사진"],["/assets/gallery-v44/03-red-cap.png","붉은 모자를 쓴 인물"],["/assets/gallery-v44/04-water.png","햇빛에 반짝이는 물가의 인물"],["/assets/gallery-v44/05-blue-cap.png","푸른 모자를 쓴 인물"],["/assets/gallery-v44/06-shadow.png","밝은 벽에 드리운 야자수 그림자"],["/assets/gallery-v44/07-fashion.png","패션 비주얼 스터디"]];
const dialog=document.querySelector('.lightbox');let slides=projectSlides,slide=0,previousFocus;
function renderSlide(){dialog.querySelector('.preview-image img').src=slides[slide][0].startsWith('/')?slides[slide][0]:`/assets/${slides[slide][0]}`;dialog.querySelector('.preview-image img').alt=slides[slide][1];dialog.querySelector('#preview-title').textContent=slides[slide][1];dialog.querySelector('.preview-count').textContent=`${String(slide+1).padStart(2,'0')} / ${String(slides.length).padStart(2,'0')}`}
function openPreview(list,index,trigger){cancelAnimationFrame(scrollFrame);scrollFrame=0;slides=list;slide=index;previousFocus=trigger;renderSlide();dialog.showModal();document.body.style.overflow='hidden'}
document.addEventListener('click',event=>{const el=event.target.closest('[data-preview-src],[data-project],[data-gallery]');if(!el||el.closest('.page-snapshot'))return;if(el.dataset.previewSrc)openPreview([[el.dataset.previewSrc,el.dataset.previewTitle]],0,el);else if(el.hasAttribute('data-project'))openPreview(projectSlides,Number(el.dataset.project),el);else openPreview(gallerySlides,Number(el.dataset.gallery),el)});
function step(n){slide=(slide+n+slides.length)%slides.length;renderSlide()}
dialog.querySelector('.preview-prev').addEventListener('click',()=>step(-1));dialog.querySelector('.preview-next').addEventListener('click',()=>step(1));dialog.querySelector('.preview-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>{document.body.style.overflow='';previousFocus?.focus({preventScroll:true});targetScroll=animatedScroll=scrollY});dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)});
let touchStart=0;dialog.addEventListener('touchstart',e=>touchStart=e.changedTouches[0].screenX,{passive:true});dialog.addEventListener('touchend',e=>{const delta=e.changedTouches[0].screenX-touchStart;if(Math.abs(delta)>60)step(delta<0?1:-1)},{passive:true});

document.addEventListener('submit',event=>{const form=event.target;if(!form.matches('.contact-form,.contact-page-form'))return;event.preventDefault();const data=new FormData(form),email=data.get('email')||'',name=data.get('name')||'',message=data.get('message')||'';const subject=encodeURIComponent('Portfolio — Let’s start a conversation');const body=encodeURIComponent('안녕하세요, 진우석님.\n\n이름: '+name+'\n회신 이메일: '+email+'\n\n문의 내용:\n'+message);location.href='mailto:tata3891@naver.com?subject='+subject+'&body='+body;form.querySelector('.form-status').textContent='메일 앱에서 내용을 확인한 뒤 전송해 주세요.'});

window.portfolio={sceneStops,goTo,mount(){clearStops();loadHero();cancelAnimationFrame(scrollFrame);scrollFrame=0;targetScroll=animatedScroll=scrollY;document.querySelector('#header').classList.toggle('scrolled',scrollY>heroLimit());initPageContent();layoutNavigation()},closeMenu,stopScroll(){cancelAnimationFrame(scrollFrame);scrollFrame=0;targetScroll=animatedScroll=scrollY}};

// Load the new case runtime only when the Dadok detail is mounted.
(()=>{function dadokMount(){const root=document.querySelector('.dadok-case');if(!root)return;if(window.dadokPortfolio){window.dadokPortfolio.mount(root);return}if(!document.querySelector('script[data-dadok-runtime]')){const script=document.createElement('script');script.src='/dadok-v46.js';script.dataset.dadokRuntime='true';script.onload=()=>{const current=document.querySelector('.dadok-case');if(current)window.dadokPortfolio.mount(current)};document.head.append(script)}}const mount=window.portfolio.mount;window.portfolio.mount=function(...args){const value=mount.apply(this,args);dadokMount();return value};dadokMount()})();

(()=>{function seaMount(){const root=document.querySelector('.sealife-case-v47');if(!root)return;if(window.sealifePortfolioV47){window.sealifePortfolioV47.mount(root);return}if(!document.querySelector('script[data-sea47-runtime]')){const s=document.createElement('script');s.src='/sealife-v47.js';s.dataset.sea47Runtime='true';s.onload=()=>{const current=document.querySelector('.sealife-case-v47');if(current)window.sealifePortfolioV47.mount(current)};document.head.append(s)}}const mount=window.portfolio.mount;window.portfolio.mount=function(...args){const value=mount.apply(this,args);seaMount();return value};seaMount()})();

(()=>{function youtubeMount(){const root=document.querySelector(".youtube-case-v49");if(!root)return;if(!document.querySelector('link[href="/youtube-v51.css"]')){const css=document.createElement("link");css.rel="stylesheet";css.href="/youtube-v51.css";document.head.append(css)}if(window.youtubePortfolioV49){window.youtubePortfolioV49.mount(root);return}if(!document.querySelector("script[data-youtube49-runtime]")){const s=document.createElement("script");s.src="/youtube-v51.js";s.dataset.youtube49Runtime="true";s.onload=()=>{const current=document.querySelector(".youtube-case-v49");if(current)window.youtubePortfolioV49.mount(current)};document.head.append(s)}}const mount=window.portfolio.mount;window.portfolio.mount=function(...args){const result=mount.apply(this,args);youtubeMount();return result};youtubeMount()})();

(()=>{function hoverMount(){if(!document.querySelector('main[data-home-revision] .project.dadok,main.projects-list-v50 .project50-card.dadok'))return;if(window.dadokHoverV52){window.dadokHoverV52.mount();return}if(!document.querySelector('script[data-dadok-hover52]')){const s=document.createElement('script');s.src='/dadok-hover-v80.js';s.dataset.dadokHover52='true';s.onload=()=>window.dadokHoverV52.mount();document.head.append(s)}}const mount=window.portfolio.mount;window.portfolio.mount=function(...args){const result=mount.apply(this,args);if(window.dadokHoverV52)window.dadokHoverV52.mount();else hoverMount();return result};hoverMount()})();

// Shared Contributions upgrades both direct loads and client-side navigation.
(()=>{const script=document.createElement('script');script.src='/contributions-v53.js';document.head.append(script)})();
