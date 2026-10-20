import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'

const asset = (name: string) => `${import.meta.env.BASE_URL}assets/${name}.png`
const links = [['home', 'Home'], ['projects', 'Projects'], ['gallery', 'Gallery'], ['contact', 'Let’s create']] as const
const projects = [
  { title: 'Faster Production', image: 'beauty', crop: true, category: '01 / VISUAL PRODUCTION', description: '기존 촬영을 넘어, 브랜드를 위한 고품질 비주얼을 빠르고 일관되게 제작합니다.' },
  { title: 'Human Art Direction', image: 'placeholder', category: '02 / ART DIRECTION', description: '브랜드의 철학을 시각적 언어로 풀어내는 아트 디렉션.' },
  { title: 'Brand Asset Consistency', image: 'placeholder', category: '03 / BRAND IDENTITY', description: '브랜드의 다양한 접점에서 하나의 일관된 인상을 만듭니다.' },
]
const gallery = [
  { title: 'Campaign Imagery', image: 'placeholder', category: '01 / CAMPAIGN' },
  { title: 'Product Visuals', image: 'placeholder', category: '02 / PRODUCT' },
  { title: 'Social Content', image: 'placeholder', category: '03 / SOCIAL' },
  { title: 'AI Video', image: 'placeholder', category: '04 / MOTION' },
]
type Preview = { title: string; image: string; category: string; description?: string }

function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return <span aria-hidden="true">{diagonal ? '↗' : '→'}</span>
}

function App() {
  const hero = useRef<HTMLElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const [menu, setMenu] = useState(false)
  const [dark, setDark] = useState(false)
  const [preview, setPreview] = useState<Preview | null>(null)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    const update = () => {
      frame = 0
      const y = window.scrollY
      setScrolled(y > 80)
      hero.current?.style.setProperty('--scroll', `${media.matches ? 0 : Math.min(y, hero.current.offsetHeight)}px`)
      document.querySelectorAll<HTMLElement>('[data-parallax]').forEach(el => {
        const rect = el.getBoundingClientRect()
        if (rect.bottom > -200 && rect.top < innerHeight + 200) el.style.setProperty('--image-shift', `${media.matches ? 0 : (innerHeight / 2 - rect.top - rect.height / 2) * .09}px`)
      })
    }
    const scroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    addEventListener('scroll', scroll, { passive: true })
    addEventListener('resize', scroll)
    media.addEventListener('change', update)
    return () => { removeEventListener('scroll', scroll); removeEventListener('resize', scroll); media.removeEventListener('change', update); cancelAnimationFrame(frame) }
  }, [])

  useEffect(() => {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target) }
    }), { threshold: .08 })
    document.querySelectorAll('.reveal').forEach(el => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!menu) return
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') { setMenu(false); menuButton.current?.focus() } }
    addEventListener('keydown', close)
    return () => removeEventListener('keydown', close)
  }, [menu])

  useEffect(() => {
    if (preview) { dialog.current?.showModal(); document.body.style.overflow = 'hidden' }
    else { dialog.current?.close(); document.body.style.overflow = '' }
    return () => { document.body.style.overflow = '' }
  }, [preview])

  return <div className={`site ${dark ? 'dark-theme' : ''}`}>
    <a className="skip-link" href="#projects">콘텐츠 바로가기</a>
    <header className={`navigation ${scrolled ? 'scrolled' : ''} ${menu ? 'is-open' : ''}`}>
      <div className="nav-pill flex items-center justify-between">
        <button className="nav-icon" aria-label={dark ? '밝은 테마로 전환' : '어두운 테마로 전환'} aria-pressed={dark} onClick={() => setDark(!dark)}>☼</button>
        <a href="#home" className="nav-brand" aria-label="Wooseok Jin, 처음으로" onClick={() => setMenu(false)}>PORTFOLIO</a>
        <button ref={menuButton} className="nav-icon menu-toggle" aria-label={menu ? '메뉴 닫기' : '메뉴 열기'} aria-expanded={menu} aria-controls="main-navigation" onClick={() => setMenu(!menu)}><span className="hamburger" aria-hidden="true"><i /><i /><i /></span></button>
      </div>
      <nav id="main-navigation" aria-label="주 메뉴" className="nav-menu" inert={!menu}>
        <p className="menu-label">NAVIGATION</p>
        {links.map(([id, text]) => <a key={id} href={`#${id}`} onClick={() => setMenu(false)}><span className="rolling-label"><span>{text}</span><span aria-hidden="true">{text}</span></span></a>)}
        <div className="menu-about"><p className="menu-label">VISUAL DESIGNER</p><p>WOOSEOK JIN.</p><span>BETWEEN ART &amp; LOGIC</span></div>
      </nav>
    </header>
    {menu && <button className="menu-dismiss" aria-label="메뉴 닫기" onClick={() => setMenu(false)} />}

    <main>
      <section id="home" ref={hero} className="hero relative overflow-hidden" aria-labelledby="hero-title" data-figma-node="7352:2540">
        <img className="hero-background" src={asset('hero')} alt="푸른 배경 앞 빨간 니트를 입은 인물의 패션 포트레이트" fetchPriority="high" width="1024" height="764" />
        <div className="hero-collage" aria-hidden="true">
          <img className="float-image float-one" src={asset('portrait')} alt="" />
          <img className="float-image float-two" src={asset('placeholder')} alt="" />
          <img className="float-image float-three" src={asset('collage')} alt="" />
          <img className="float-image float-four" src={asset('beauty')} alt="" />
          <img className="float-image float-five" src={asset('placeholder')} alt="" />
          <img className="float-image float-six" src={asset('editorial')} alt="" />
          <img className="float-image float-seven" src={asset('mumchit')} alt="" />
        </div>
        <div className="hero-copy absolute text-center text-white">
          <p className="hero-name">WOOSEOK JIN.</p>
          <h1 id="hero-title"><span className="line-mask"><span>BETWEEN</span></span><span className="line-mask"><span>ART &amp; LOGIC</span></span></h1>
          <p className="hero-tagline">Translating brand philosophy into visual language.</p>
        </div>
      </section>

      <section id="projects" className="section projects" aria-labelledby="projects-title" data-figma-node="7352:2558">
        <div className="section-top flex items-center justify-between gap-4"><p className="eyebrow">02 / SELECTED PROJECTS</p><span className="eyebrow">ART DIRECTION · BRAND VISUALS</span></div>
        <h2 id="projects-title" className="reveal"><span>Selected</span> Projects</h2>
        <p className="section-description reveal">기존 촬영을 넘어, 브랜드를 위한 고품질 비주얼을 빠르고 일관되게 제작합니다.</p>
        <div className="project-grid grid grid-cols-1 md:grid-cols-3">
          {projects.map(project => <button key={project.title} className="project-card text-left group reveal" onClick={() => setPreview(project)} aria-label={`${project.title} 프로젝트 보기`}>
            <div className="project-image overflow-hidden relative" data-parallax><img className={project.crop ? 'beauty-crop' : ''} src={asset(project.image)} alt={project.crop ? '피부와 빛의 디테일을 담은 뷰티 포트레이트' : `${project.title} 이미지 자리`} loading="lazy" /><span className="image-arrow"><Arrow diagonal /></span></div>
            <div className="card-caption flex items-center justify-between gap-2"><h3>{project.title}</h3><span className="card-index">0{projects.indexOf(project) + 1}</span></div>
          </button>)}
        </div>
      </section>

      <section id="gallery" className="section gallery" aria-labelledby="gallery-title" data-figma-node="7352:2572">
        <div className="section-top flex items-center justify-between gap-4"><p className="eyebrow">03 / IMAGE GALLERY</p><span className="eyebrow">A VISUAL EXPLORATION</span></div>
        <h2 id="gallery-title" className="reveal">Visual Gallery</h2>
        <p className="section-description reveal">캠페인 이미지 · 제품 비주얼 · 소셜 콘텐츠 · AI 영상</p>
        <div className="gallery-grid grid grid-cols-1 md:grid-cols-2">
          {[gallery.slice(0, 2), gallery.slice(2)].map((column, index) => <div className={`gallery-column ${index ? 'offset' : ''}`} key={index}>
            {column.map(item => <button className="gallery-card text-left group reveal" key={item.title} onClick={() => setPreview(item)} aria-label={`${item.title} 이미지 크게 보기`}>
              <div className="gallery-image relative overflow-hidden" data-parallax><img src={asset(item.image)} alt={`${item.title} 이미지 자리`} loading="lazy" /><span className="image-arrow"><Arrow diagonal /></span></div>
              <div className="card-caption flex items-center justify-between gap-4"><h3>{item.title}</h3><span className="gallery-category">{item.category}</span></div>
            </button>)}
          </div>)}
        </div>
      </section>

      <section id="contact" className="section cta" aria-labelledby="cta-title">
        <div className="section-top flex items-center justify-between gap-4"><p className="eyebrow">04 / NEXT CHAPTER</p><span className="eyebrow">WOOSEOK JIN.</span></div>
        <div className="cta-content">
          <p className="cta-kicker">From a thought to a visual.</p>
          <h2 id="cta-title" className="reveal">LET’S CREATE<br />WHAT’S NEXT.</h2>
          <p className="cta-description">브랜드의 다음 장면을 함께 만듭니다.</p>
          <a className="cta-button inline-flex items-center justify-between gap-12" href="#projects">작업 둘러보기 <Arrow diagonal /></a>
        </div>
        <div className="contact-film" aria-label="포트폴리오 이미지 모음"><div className="film-track">{[0, 1].map(copy => <div className="film-set" key={copy} aria-hidden={copy === 1}>{['portrait', 'editorial', 'hero', 'mumchit', 'collage'].map((name, i) => <img key={name} src={asset(name)} alt={copy === 0 ? `포트폴리오 비주얼 ${i + 1}` : ''} loading="lazy" />)}</div>)}</div></div>
        <footer className="footer flex flex-wrap items-center justify-between gap-5"><p>© {new Date().getFullYear()} WOOSEOK JIN.</p><p>BETWEEN ART &amp; LOGIC</p><a href="#home">BACK TO TOP ↑</a></footer>
      </section>
    </main>

    <dialog ref={dialog} className="lightbox" onCancel={() => setPreview(null)} onClose={() => setPreview(null)} onClick={event => { if (event.target === event.currentTarget) setPreview(null) }}>
      {preview && <div className="lightbox-content">
        <button className="lightbox-close" aria-label="확대 이미지 닫기" autoFocus onClick={() => setPreview(null)}>×</button>
        <img src={asset(preview.image)} alt={preview.image === 'placeholder' ? `${preview.title} 이미지 자리` : preview.title} />
        <div className="lightbox-caption"><p className="eyebrow">{preview.category}</p><h2>{preview.title}</h2>{preview.description && <p>{preview.description}</p>}</div>
      </div>}
    </dialog>
  </div>
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>)
