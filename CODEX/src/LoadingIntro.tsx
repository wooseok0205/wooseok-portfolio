import { useEffect } from 'react'
import { BrandLogo } from './BrandLogo'

type Props = { onComplete: () => void }

/** Stepped reveal / staggered panels / layered wipe, without moving the page below. */
export function LoadingIntro({ onComplete }: Props) {
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    // Animation events finish normally; this bounded fallback also handles interrupted animations.
    const fallback = window.setTimeout(onComplete, reduced.matches ? 500 : 2100)
    const blockScroll = (event: Event) => event.preventDefault()
    const changed = () => { if (reduced.matches) onComplete() }
    window.addEventListener('wheel', blockScroll, { passive: false })
    window.addEventListener('touchmove', blockScroll, { passive: false })
    reduced.addEventListener('change', changed)
    return () => {
      clearTimeout(fallback)
      window.removeEventListener('wheel', blockScroll)
      window.removeEventListener('touchmove', blockScroll)
      reduced.removeEventListener('change', changed)
    }
  }, [onComplete])

  return <div className="loading-intro" aria-hidden="true" onAnimationEnd={event => {
    const last = matchMedia('(max-width: 767px)').matches ? '3' : '5'
    if (event.animationName === 'intro-reduced-out' ||
      (event.animationName === 'intro-panel-lift' && (event.target as HTMLElement).dataset.introPanel === last)) onComplete()
  }}>
    <div className="loading-intro-panels">
      {Array.from({ length: 6 }, (_, index) => <span key={index} data-intro-panel={index} style={{ '--panel': index } as React.CSSProperties} />)}
    </div>
    <div className="loading-intro-logo"><BrandLogo autoplay /></div>
    <p className="loading-intro-label">WOOSEOK JIN</p>
  </div>
}
