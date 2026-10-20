import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'

const asset = (name: string) => `${import.meta.env.BASE_URL}assets/web-frames/${name}.png`
const navigation = [['home', 'Home'], ['about', 'About'], ['projects', 'Selected Projects'], ['gallery', 'Image Gallery'], ['contact', 'Next Chapter']] as const
const projects = [
  { title: 'Brand Philosophy', image: 'project-philosophy', label: '01', alt: '푸른 하늘 아래 데님 모자를 쓴 여성의 여름 패션 포트레이트' },
  { title: 'Art & Logic', image: 'project-logic', label: '02', alt: '햇빛을 받아 반짝이는 푸른 바다의 물결' },
  { title: 'Lasting Connection', image: 'project-connection', label: '03', alt: '밝은 곡선 벽을 배경으로 천을 휘날리며 걸어가는 인물' },
]
const gallery = [
  { title: 'Campaign Imagery', image: 'gallery-campaign', label: '01 / CAMPAIGN', alt: '햇빛이 비쳐 섬세한 결이 드러나는 붉은 꽃잎', crop: true },
  { title: 'Visual Experiments', image: 'gallery-experiments', label: '02 / Visual Experiments', alt: '바닷가에서 빨간 모자와 흰 티셔츠를 입고 앉아 있는 여성', crop: false },
  { title: 'Editorial Visuals', image: 'gallery-editorial', label: '03 / Editorial', alt: '반짝이는 바다를 배경으로 흐릿하게 보이는 인물의 실루엣', crop: false },
  { title: 'OBJECTS', image: 'gallery-objects', label: '04 / OBJECTS', alt: '푸른 하늘 아래 베이지색 건축물과 물 위에 드리운 야자수 그림자', crop: false },
]
function AnimatedText({ text }: { text: string }) {
  return <span className="animated-text" aria-label={text}>{Array.from(text).map((letter, i) => <span aria-hidden="true" key={i} style={{ '--letter': i } as React.CSSProperties}>{letter === ' ' ? '\u00a0' : letter}</span>)}</span>
}
function RollingText({ text }: { text: string }) {
  return <span className="rolling-text"><span>{text}</span><span aria-hidden="true">{text}</span></span>
}
type Work = { title: string; image: string; label: string; alt: string; crop?: boolean }

function SectionHeader({ number, label, aside }: { number: string; label: string; aside: string }) {
  return <div className="section-header"><p>{number} / {label}</p><p>{aside}</p></div>
}
function WorkCard({ item, variant, onOpen }: { item: Work; variant: 'project' | 'gallery'; onOpen: (item: Work) => void }) {
  return <button className={`work-card reveal ${variant}-card`} onClick={() => onOpen(item)} aria-label={`${item.title} 이미지 크게 보기`}>
    <div className={`work-image ${item.crop ? 'campaign-crop' : ''}`}>
      <img src={asset(item.image)} alt={item.alt} loading="lazy" decoding="async" />
      <span className="view-image" aria-hidden="true">↗</span>
    </div>
    <div className="work-caption"><h3><RollingText text={item.title} /></h3><span>{item.label}</span></div>
  </button>
}
function App() {
  const [dark, setDark] = useState(false)
  const [menu, setMenu] = useState(false)
  const [preview, setPreview] = useState<Work | null>(null)
  const menuPanel = useRef<HTMLDivElement>(null)
  const navigationRef = useRef<HTMLElement>(null)
  const lightbox = useRef<HTMLDialogElement>(null)
  const hero = useRef<HTMLElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target) }
    }), { threshold: .12 })
    document.querySelectorAll('.reveal, .animated-text, .about-copy').forEach(el => observer.observe(el))
    let frame = 0
    const images = [...document.querySelectorAll<HTMLElement>('.gallery-card .work-image')]
    const update = () => {
      frame = 0
      const height = hero.current?.offsetHeight || 1
      const progress = Math.min(window.scrollY / height, 1)
      hero.current?.style.setProperty('--parallax', `${reduced.matches ? 0 : progress * height * .22}px`)
      hero.current?.style.setProperty('--copy-parallax', `${reduced.matches ? 0 : progress * height * -.18}px`)
      hero.current?.style.setProperty('--copy-opacity', `${reduced.matches ? 1 : Math.max(0, 1 - progress * 1.5)}`)
      images.forEach(el => {
        const rect = el.getBoundingClientRect()
        const offset = reduced.matches ? 0 : Math.max(-35, Math.min(35, (innerHeight / 2 - rect.top - rect.height / 2) * .055))
        el.style.setProperty('--image-drift', `${offset}px`)
      })
    }
    const scroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    addEventListener('scroll', scroll, { passive: true })
    addEventListener('resize', scroll)
    reduced.addEventListener('change', update)
    return () => { observer.disconnect(); removeEventListener('scroll', scroll); removeEventListener('resize', scroll); reduced.removeEventListener('change', update); cancelAnimationFrame(frame) }
  }, [])

  useEffect(() => {
    const element = hero.current
    if (!element) return
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const pointer = matchMedia('(hover: hover) and (pointer: fine)')
    let targetX = 0, targetY = 0, currentX = 0, currentY = 0
    let frame = 0, lastTime = 0
    const animate = (time: number) => {
      const blend = 1 - Math.exp(-Math.min(time - (lastTime || time - 16), 64) / 130)
      lastTime = time
      currentX += (targetX - currentX) * blend
      currentY += (targetY - currentY) * blend
      const settled = Math.abs(targetX - currentX) + Math.abs(targetY - currentY) < .02
      if (settled) { currentX = targetX; currentY = targetY }
      element.style.setProperty('--pointer-x', `${currentX.toFixed(3)}px`)
      element.style.setProperty('--pointer-y', `${currentY.toFixed(3)}px`)
      frame = settled ? 0 : requestAnimationFrame(animate)
      if (settled) lastTime = 0
    }
    const start = () => { if (!frame) frame = requestAnimationFrame(animate) }
    const move = (event: PointerEvent) => {
      if (motion.matches || !pointer.matches || event.pointerType !== 'mouse') return
      const rect = element.getBoundingClientRect()
      targetX = (Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)) * 2 - 1) * 14
      targetY = (Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)) * 2 - 1) * 10
      start()
    }
    const leave = () => { targetX = 0; targetY = 0; start() }
    const reset = () => {
      cancelAnimationFrame(frame)
      frame = 0; lastTime = 0
      targetX = targetY = currentX = currentY = 0
      element.style.setProperty('--pointer-x', '0px')
      element.style.setProperty('--pointer-y', '0px')
    }
    element.addEventListener('pointermove', move, { passive: true })
    element.addEventListener('pointerleave', leave)
    window.addEventListener('blur', leave)
    window.addEventListener('resize', reset)
    motion.addEventListener('change', reset)
    pointer.addEventListener('change', reset)
    return () => {
      reset()
      element.removeEventListener('pointermove', move)
      element.removeEventListener('pointerleave', leave)
      window.removeEventListener('blur', leave)
      window.removeEventListener('resize', reset)
      motion.removeEventListener('change', reset)
      pointer.removeEventListener('change', reset)
    }
  }, [])

  useEffect(() => {
    if (!menu) return
    menuPanel.current?.querySelector<HTMLAnchorElement>('a')?.focus({ preventScroll: true })
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setMenu(false); trigger.current?.focus() }
    }
    const outside = (event: PointerEvent) => {
      if (!navigationRef.current?.contains(event.target as Node)) setMenu(false)
    }
    document.addEventListener('keydown', keydown)
    document.addEventListener('pointerdown', outside)
    return () => { document.removeEventListener('keydown', keydown); document.removeEventListener('pointerdown', outside) }
  }, [menu])
  useEffect(() => {
    if (preview) lightbox.current?.showModal()
    else lightbox.current?.close()
  }, [preview])
  useEffect(() => {
    document.body.style.overflow = preview ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [preview])

  const closeMenu = () => { setMenu(false); trigger.current?.focus() }
  const reloadHome = () => {
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
    document.documentElement.style.scrollBehavior = 'auto'
    window.scrollTo(0, 0)
    window.location.reload()
  }
  return <div className={`site ${dark ? 'dark-theme' : ''}`}>
    <a className="skip-link" href="#about">본문 바로가기</a>
    <button className="site-logo" onClick={reloadHome} aria-label="홈페이지 새로고침" title="홈페이지 새로고침">JIN</button>
    <header ref={navigationRef} className={`navigation ${menu ? 'menu-open' : ''}`}>
      <div className="navigation-bar">
      <button className="nav-icon theme-toggle" onClick={() => setDark(!dark)} aria-label={dark ? '밝은 테마로 전환' : '어두운 테마로 전환'} aria-pressed={dark}>{dark ? <img className="moon-icon" src={`${import.meta.env.BASE_URL}assets/icons/moon.svg`} width="64" height="56" alt="" aria-hidden="true" /> : <span aria-hidden="true">☼</span>}</button>
      <a className="nav-brand" href="#home" aria-label="Wooseok Jin, 처음으로">PORTFOLIO</a>
      <button ref={trigger} className="nav-icon menu-toggle" onClick={() => setMenu(!menu)} aria-label={menu ? '메뉴 닫기' : '메뉴 열기'} aria-controls="navigation-panel" aria-expanded={menu}><span /><span /><span /></button>
      </div>
      <div id="navigation-panel" ref={menuPanel} className="navigation-panel" inert={!menu} aria-hidden={!menu}>
        <p>NAVIGATION</p><nav aria-label="주 메뉴">{navigation.map(([id, title]) => <a key={id} href={`#${id}`} onClick={closeMenu}><RollingText text={title.toUpperCase()} /></a>)}</nav>
        <p className="menu-signature">WOOSEOK JIN.<br /><small>BETWEEN ART &amp; LOGIC</small></p>
      </div>
    </header>
    <main>
      <section id="home" ref={hero} className="hero" aria-labelledby="hero-title" data-figma-node="7361:258">
        <p className="hero-side-name hero-wooseok">WOOSEOK</p>
        <p className="hero-side-name hero-jin">JIN</p>
        <img className="hero-portrait" src={asset('hero-figma-v3')} alt="빨간 니트를 입고 고개를 돌린 여성의 패션 포트레이트" width="868" height="1024" fetchPriority="high" />
        <div className="hero-copy"><h1 id="hero-title"><AnimatedText text="BETWEEN" /><br /><AnimatedText text="ART & LOGIC" /></h1><p className="hero-tagline reveal">Translating brand philosophy into visual language.</p></div>
        <div className="hero-meta hero-meta-left"><p>01 / PORTFOLIO<br /><br />2026</p></div>
        <div className="hero-meta hero-meta-right"><p>PRODUCT · BX DESIGN</p></div>
      </section>
      <section id="about" className="section about" aria-labelledby="about-title" data-figma-node="7387:295">
        <SectionHeader number="02" label="PROFILE" aside="BX DESIGNER / WOOSEOK JIN" />
        <h2 id="about-title"><AnimatedText text="About" /></h2>
        <p className="about-copy">브랜드가 가진 아이디어, 철학과 사용자의 경험 사이에서,<br className="desktop-break" /> 감각과 논리를 연결하여 오래 지속되는 브랜드를 제작하며, 사람과 브랜드 사이에 연결을 구성하는 데 중점을 둡니다.</p>
      </section>
      <section id="projects" className="section projects" aria-labelledby="projects-title" data-figma-node="7355:275">
        <SectionHeader number="03" label="SELECTED PROJECTS" aside="BRAND THINKING · EXPERIENCE · VISUAL LANGUAGE" />
        <h2 id="projects-title"><AnimatedText text="Selected Projects" /></h2>
        <p className="section-description reveal">브랜드의 본질을 발견하고, 경험과 비주얼로 확장한 작업을 담았습니다.</p>
        <div className="project-grid">{projects.map(item => <WorkCard key={item.image} item={item} variant="project" onOpen={setPreview} />)}</div>
      </section>
      <section id="gallery" className="section gallery" aria-labelledby="gallery-title" data-figma-node="7355:289">
        <SectionHeader number="04" label="IMAGE GALLERY" aside="A VISUAL EXPLORATION" />
        <h2 id="gallery-title"><AnimatedText text="Image Gallery" /></h2>
        <p className="section-description reveal">브랜드의 분위기와 감각을 이미지, 오브젝트, 빛과 움직임으로 탐구합니다.</p>
        <div className="gallery-grid">{[gallery.slice(0, 2), gallery.slice(2)].map((column, index) => <div key={index} className={`gallery-column ${index ? 'offset' : ''}`}>{column.map(item => <WorkCard key={item.image} item={item} variant="gallery" onOpen={setPreview} />)}</div>)}</div>
      </section>
      <section id="contact" className="section cta" aria-labelledby="cta-title" data-figma-node="7355:328">
        <SectionHeader number="05" label="NEXT CHAPTER" aside="WOOSEOK JIN." />
        <div className="cta-content"><p className="cta-kicker">From thought to experience.</p><h2 id="cta-title"><AnimatedText text="LET’S SHAPE" /><br /><AnimatedText text="WHAT COMES NEXT." /></h2><p className="cta-description">브랜드의 철학을 경험으로 이어갑니다.</p><a className="cta-button" href="#projects"><RollingText text="작업 둘러보기" /> <span className="cta-arrow" aria-hidden="true">↗</span></a></div>
        <div className="contact-film" aria-hidden="true"><div className="film-track">{[0,1].map(copy => <div className="film-set" key={copy}>{[...projects, gallery[0], gallery[3]].map(item => <img key={item.image} src={asset(item.image)} alt="" loading="lazy" />)}</div>)}</div></div>
        <footer><p>© 2026 WOOSEOK JIN.</p><p>BETWEEN ART &amp; LOGIC</p><a href="#home">BACK TO TOP ↑</a></footer>
      </section>
    </main>
    <dialog ref={lightbox} className="lightbox" aria-labelledby="lightbox-title" onCancel={() => setPreview(null)} onClose={() => setPreview(null)} onClick={e => { if (e.target === e.currentTarget) setPreview(null) }}>
      {preview && <div className="lightbox-panel"><button className="close-button" onClick={() => setPreview(null)} aria-label="확대 이미지 닫기" autoFocus>×</button><img src={asset(preview.image)} alt={preview.alt} /><div className="lightbox-caption"><p>{preview.label}</p><h2 id="lightbox-title">{preview.title}</h2></div></div>}
    </dialog>
  </div>
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>)
