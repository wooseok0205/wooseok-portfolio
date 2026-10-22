import { useEffect, useRef } from 'react'

const vertexSource = `
attribute vec2 aPosition;
varying vec2 vUV;
void main() {
  vUV = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`

const fragmentSource = `
precision highp float;
uniform sampler2D uImage;
uniform vec4 uLayer;
uniform float uReferenceHeight;
uniform float uTime;
uniform vec4 uRipples[8];
uniform vec2 uDirections[8];
varying vec2 vUV;
void main() {
  // Every layer samples one shared hero-space displacement field.
  vec2 point = uLayer.xy + vUV * uLayer.zw;
  vec2 displacement = vec2(0.0);
  for (int i = 0; i < 8; i++) {
    vec4 ripple = uRipples[i];
    float age = max(0.0, uTime - ripple.z);
    float fade = smoothstep(0.0, 0.07, age) * (1.0 - smoothstep(0.4, 1.7, age));
    vec2 delta = (point - ripple.xy) / uReferenceHeight;
    float distance = length(delta);
    float radius = (0.025 + age * 0.16) * 1.4;
    float ring = exp(-pow((distance - radius) / (0.052 * 1.4), 2.0));
    float locality = 1.0 - smoothstep(0.22 * 1.4, 0.34 * 1.4, distance);
    float wave = sin((distance - radius) * (92.0 / 1.4)) * ring;
    vec2 radial = delta / max(distance, 0.001);
    vec2 wakeDelta = delta + uDirections[i] * age * 0.035;
    float wake = exp(-dot(wakeDelta, wakeDelta) * (210.0 / 1.96)) * exp(-age * 3.5);
    displacement += (radial * wave * 1.85 + uDirections[i] * wake * 0.49)
      * ripple.w * fade * locality;
  }
  vec2 uv = vUV + clamp(displacement, vec2(-3.8), vec2(3.8)) / uLayer.zw;
  vec4 color = texture2D(uImage, clamp(uv, vec2(0.0), vec2(1.0)));
  float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  gl_FragColor = color * inside;
}`

type Surface = {
  element: HTMLElement
  canvas: HTMLCanvasElement
  gl: WebGLRenderingContext
  program: WebGLProgram
  texture: WebGLTexture
  uniforms: { time: WebGLUniformLocation | null; ripples: WebGLUniformLocation | null; directions: WebGLUniformLocation | null; layer: WebGLUniformLocation | null; height: WebGLUniformLocation | null }
  release: () => void
  bounds: { left: number; bottom: number; width: number; height: number }
  key: 'portrait' | 'wooseok' | 'jin'
}

/** Three GPU surfaces, one pointer source, clock, ripple history and animation loop. */
export function PortraitRipple({ src }: { src: string }) {
  const imageRef = useRef<HTMLImageElement>(null)
  const imageCanvasRef = useRef<HTMLCanvasElement>(null)
  const wooseokCanvasRef = useRef<HTMLCanvasElement>(null)
  const jinCanvasRef = useRef<HTMLCanvasElement>(null)

  const offsets = useRef({ portrait: 0, wooseok: 0, jin: 0 })

  useEffect(() => {
    const hero = imageRef.current?.closest<HTMLElement>('.hero')
    if (!hero) return
    const keys = ['portrait', 'wooseok', 'jin'] as const
    const wrappers = keys.map(key => hero.querySelector<HTMLElement>(`[data-parallax-layer="${key}"]`)!)
    const enabled = matchMedia('(min-width: 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
    let frame = 0, previous = 0, target = 0, changedAt = 0, direction = 1
    let history: { time: number; value: number }[] = []
    const write = (key: typeof keys[number], index: number, value: number) => {
      offsets.current[key] = value
      wrappers[index].style.setProperty('--scroll-y', `${value.toFixed(3)}px`)
    }
    const sample = (time: number) => {
      for (let i = history.length - 1; i >= 0; i--) {
        if (history[i].time <= time) {
          const next = history[i + 1]
          if (!next) return history[i].value
          const mix = (time - history[i].time) / Math.max(1, next.time - history[i].time)
          return history[i].value + (next.value - history[i].value) * mix
        }
      }
      return history[0]?.value ?? target
    }
    const animate = (time: number) => {
      frame = 0
      const dt = Math.min(time - (previous || time - 16), 64)
      previous = time
      history.push({ time, value: target })
      while (history.length > 2 && history[1].time < time - 400) history.shift()
      let settled = time - changedAt > 150
      keys.forEach((key, index) => {
        // Reverse the short stagger when returning upward.
        const delay = (direction > 0 ? index : 2 - index) * 70
        const goal = sample(time - delay)
        const current = offsets.current[key]
        const value = current + (goal - current) * (1 - Math.exp(-dt / 150))
        if (Math.abs(target - value) > .015) settled = false
        write(key, index, value)
      })
      if (settled) { keys.forEach((key, index) => write(key, index, target)); previous = 0 }
      else frame = requestAnimationFrame(animate)
    }
    const update = () => {
      if (!enabled.matches) {
        cancelAnimationFrame(frame); frame = 0; previous = 0; target = 0; history = []
        keys.forEach((key, index) => write(key, index, 0))
        return
      }
      const start = Number(hero.dataset.stackStart || 0)
      const progress = Math.max(0, Math.min(1, (window.scrollY - start) / Math.max(1, hero.offsetHeight)))
      const next = progress * 50
      if (Math.abs(next - target) > .001) {
        direction = next > target ? 1 : -1
        changedAt = performance.now()
        if (!history.length) history = [{ time: changedAt - 200, value: target }]
        history.push({ time: changedAt, value: target }, { time: changedAt, value: next })
        target = next
      }
      if (!frame && !document.hidden) frame = requestAnimationFrame(animate)
    }
    const visibility = () => {
      if (document.hidden) { cancelAnimationFrame(frame); frame = 0; previous = 0 }
      else update()
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    enabled.addEventListener('change', update)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', update); window.removeEventListener('resize', update)
      enabled.removeEventListener('change', update)
      document.removeEventListener('visibilitychange', visibility)
      keys.forEach((key, index) => write(key, index, 0))
    }
  }, [])

  useEffect(() => {
    const image = imageRef.current
    const hero = image?.closest<HTMLElement>('.hero')
    const wooseok = hero?.querySelector<HTMLElement>('.hero-wooseok')
    const jin = hero?.querySelector<HTMLElement>('.hero-jin')
    const imageCanvas = imageCanvasRef.current, wooseokCanvas = wooseokCanvasRef.current, jinCanvas = jinCanvasRef.current
    if (!image || !hero || !wooseok || !jin || !imageCanvas || !wooseokCanvas || !jinCanvas) return
    const pairs = [[wooseok, wooseokCanvas], [image, imageCanvas], [jin, jinCanvas]] as const
    const eligible = matchMedia('(min-width: 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
    let disposeRenderer: (() => void) | undefined
    let mounted = true, fontsReady = false
    const status = (value: string) => pairs.forEach(([, canvas]) => { canvas.dataset.rippleStatus = value })

    const configure = () => {
      disposeRenderer?.(); disposeRenderer = undefined
      status('disabled')
      if (!eligible.matches || !fontsReady || !image.complete || !image.naturalWidth) return
      const surfaces: Surface[] = []
      const releases: (() => void)[] = []
      try {
        for (const [element, canvas] of pairs) {
          const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false })
          if (!gl || gl.isContextLost()) throw new Error('WebGL unavailable')
          const shaders: WebGLShader[] = []
          const program = gl.createProgram(), buffer = gl.createBuffer(), texture = gl.createTexture()
          const release = () => {
            gl.deleteTexture(texture); gl.deleteBuffer(buffer); gl.deleteProgram(program)
            shaders.forEach(shader => gl.deleteShader(shader))
          }
          releases.push(release)
          if (!program || !buffer || !texture) throw new Error('GPU resources unavailable')
          const compile = (type: number, source: string) => {
            const shader = gl.createShader(type)
            if (!shader) throw new Error('Shader unavailable')
            shaders.push(shader); gl.shaderSource(shader, source); gl.compileShader(shader)
            if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error('Shader compilation failed')
            return shader
          }
          gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource))
          gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource))
          gl.linkProgram(program)
          if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Shader linking failed')
          gl.useProgram(program)
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
          const position = gl.getAttribLocation(program, 'aPosition')
          gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture)
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
          gl.uniform1i(gl.getUniformLocation(program, 'uImage'), 0)
          surfaces.push({ element, canvas, gl, program, texture, release,
            key: canvas.dataset.rippleLayer as Surface['key'], bounds: { left: 0, bottom: 0, width: 1, height: 1 }, uniforms: {
            time: gl.getUniformLocation(program, 'uTime'), ripples: gl.getUniformLocation(program, 'uRipples[0]'),
            directions: gl.getUniformLocation(program, 'uDirections[0]'), layer: gl.getUniformLocation(program, 'uLayer'), height: gl.getUniformLocation(program, 'uReferenceHeight'),
          } })
        }
        const ripples = new Float32Array(32), directions = new Float32Array(16)
        let frame = 0, slot = 0, lastEmission = -Infinity, lastInput = -Infinity
        let previousX = 0, previousY = 0, hasPrevious = false, visible = true
        const origin = performance.now()
        const time = () => (performance.now() - origin) / 1000
        const hide = () => {
          cancelAnimationFrame(frame); frame = 0; hasPrevious = false
          ripples.fill(0); directions.fill(0)
          surfaces.forEach(({ element, canvas }) => { element.classList.remove('ripple-active'); canvas.classList.remove('ripple-active') })
        }
        const draw = () => {
          frame = 0
          const now = time()
          if (!visible || document.hidden || now - lastInput > 1.75 || surfaces.some(s => s.gl.isContextLost())) { hide(); return }
          for (const { gl, uniforms, element, canvas, bounds, key } of surfaces) {
            // The shader samples the current visual location after the outer wrapper moves.
            gl.uniform4f(uniforms.layer, bounds.left, bounds.bottom - offsets.current[key], bounds.width, bounds.height)
            gl.uniform1f(uniforms.time, now)
            gl.uniform4fv(uniforms.ripples, ripples); gl.uniform2fv(uniforms.directions, directions)
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
            element.classList.add('ripple-active'); canvas.classList.add('ripple-active')
          }
          frame = requestAnimationFrame(draw)
        }
        const measure = () => {
          hide()
          const parent = hero.getBoundingClientRect(), referenceHeight = image.getBoundingClientRect().height
          for (const surface of surfaces) {
            const { element, canvas, gl, texture, uniforms } = surface
            const rect = element.getBoundingClientRect()
            const padding = { left: 0, right: 0, top: 0, bottom: 0 }
            let text: HTMLCanvasElement | undefined
            let context: CanvasRenderingContext2D | null = null
            let baseline = 0
            const style = getComputedStyle(element)
            const applyTextStyle = (target: CanvasRenderingContext2D) => {
              target.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
              target.letterSpacing = style.letterSpacing
              target.fillStyle = style.color
            }
            if (element !== image) {
              text = document.createElement('canvas')
              context = text.getContext('2d')
              if (!context) throw new Error('Text texture unavailable')
              applyTextStyle(context)
              const metrics = context.measureText(element.textContent || '')
              const ascent = metrics.fontBoundingBoxAscent, descent = metrics.fontBoundingBoxDescent
              baseline = (parseFloat(style.lineHeight) - ascent - descent) / 2 + ascent
              // Tracking can make the logical box narrower than the final glyph's ink.
              // Include actual ink overhang on all sides, plus the 3.8px displacement
              // limit and an extra antialiasing/filter guard. The DOM text never moves.
              const guard = Math.ceil(3.8) + 20
              padding.left = Math.ceil(Math.max(0, metrics.actualBoundingBoxLeft)) + guard
              padding.right = Math.ceil(Math.max(0, metrics.actualBoundingBoxRight - rect.width)) + guard
              padding.top = Math.ceil(Math.max(0, metrics.actualBoundingBoxAscent - baseline)) + guard
              padding.bottom = Math.ceil(Math.max(0, baseline + metrics.actualBoundingBoxDescent - rect.height)) + guard
            }
            const width = rect.width + padding.left + padding.right
            const height = rect.height + padding.top + padding.bottom
            const left = rect.left - parent.left - padding.left
            const top = rect.top - parent.top - padding.top - offsets.current[surface.key]
            surface.bounds = { left, bottom: parent.height - top - height, width, height }
            canvas.style.left = `${left}px`; canvas.style.top = `${top}px`
            canvas.style.width = `${width}px`; canvas.style.height = `${height}px`
            // Keep the existing photo budget, but retain native Retina resolution for text.
            const ratio = element === image
              ? Math.min(devicePixelRatio || 1, 1.5, 1400 / Math.max(width, height, 1))
              : Math.min(devicePixelRatio || 1, 3, 4096 / Math.max(width, height, 1), gl.getParameter(gl.MAX_TEXTURE_SIZE) / Math.max(width, height, 1))
            canvas.width = Math.max(1, Math.ceil(width * ratio)); canvas.height = Math.max(1, Math.ceil(height * ratio))
            canvas.dataset.ripplePadding = `${padding.left},${padding.top},${padding.right},${padding.bottom}`
            canvas.dataset.ripplePixelRatio = `${ratio}`
            gl.viewport(0, 0, canvas.width, canvas.height)
            gl.uniform4f(uniforms.layer, left, surface.bounds.bottom - offsets.current[surface.key], width, height)
            gl.uniform1f(uniforms.height, referenceHeight)
            gl.bindTexture(gl.TEXTURE_2D, texture)
            if (element === image) {
              gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
            } else if (text && context) {
              text.width = canvas.width; text.height = canvas.height
              context.scale(canvas.width / width, canvas.height / height)
              applyTextStyle(context)
              context.fillText(element.textContent || '', padding.left, padding.top + baseline)
              gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, text)
            }
          }
        }
        const move = (event: PointerEvent) => {
          if (event.pointerType !== 'mouse' || !visible || document.hidden) return
          // Preserve the original arrival animations before enabling the shared surfaces.
          if ([wooseok, jin].some(element => element.getAnimations().some(animation => animation.playState === 'running'))) return
          const rect = hero.getBoundingClientRect()
          const x = event.clientX - rect.left, y = rect.bottom - event.clientY
          const now = time(), dx = hasPrevious ? x - previousX : 0, dy = hasPrevious ? y - previousY : 0
          const distance = Math.hypot(dx, dy)
          if (!hasPrevious) { previousX = x; previousY = y; hasPrevious = true; return }
          if (distance < 2 || now - lastEmission < .032) return
          const i = slot * 4
          ripples[i] = x; ripples[i + 1] = y; ripples[i + 2] = now; ripples[i + 3] = Math.min(1, .3 + distance / 55)
          directions[slot * 2] = dx / distance; directions[slot * 2 + 1] = dy / distance
          slot = (slot + 1) % 8
          previousX = x; previousY = y; lastInput = now; lastEmission = now
          if (!frame) frame = requestAnimationFrame(draw)
        }
        const leave = () => { hasPrevious = false }
        const visibility = () => { if (document.hidden) hide() }
        const observer = new ResizeObserver(measure)
        pairs.forEach(([element]) => observer.observe(element))
        const intersection = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; if (!visible) hide() })
        intersection.observe(hero)
        hero.addEventListener('pointermove', move, { passive: true }); hero.addEventListener('pointerleave', leave)
        wooseok.addEventListener('animationend', measure); jin.addEventListener('animationend', measure)
        window.addEventListener('blur', hide); window.addEventListener('resize', measure)
        document.addEventListener('visibilitychange', visibility)
        measure(); status('ready')
        disposeRenderer = () => {
          hide(); observer.disconnect(); intersection.disconnect()
          hero.removeEventListener('pointermove', move); hero.removeEventListener('pointerleave', leave)
          wooseok.removeEventListener('animationend', measure); jin.removeEventListener('animationend', measure)
          window.removeEventListener('blur', hide); window.removeEventListener('resize', measure)
          document.removeEventListener('visibilitychange', visibility)
          releases.forEach(release => release())
        }
      } catch {
        surfaces.forEach(({ element, canvas }) => { element.classList.remove('ripple-active'); canvas.classList.remove('ripple-active') })
        releases.forEach(release => release()); status('fallback')
      }
    }
    const lost = (event: Event) => { event.preventDefault(); disposeRenderer?.(); disposeRenderer = undefined; status('fallback') }
    image.addEventListener('load', configure); eligible.addEventListener('change', configure)
    pairs.forEach(([, canvas]) => { canvas.addEventListener('webglcontextlost', lost); canvas.addEventListener('webglcontextrestored', configure) })
    document.fonts.ready.then(() => { if (mounted) { fontsReady = true; configure() } })
    configure()
    return () => {
      mounted = false; disposeRenderer?.()
      image.removeEventListener('load', configure); eligible.removeEventListener('change', configure)
      pairs.forEach(([, canvas]) => { canvas.removeEventListener('webglcontextlost', lost); canvas.removeEventListener('webglcontextrestored', configure) })
    }
  }, [src])

  return <>
    <div className="hero-parallax-layer" data-parallax-layer="wooseok">
      <p className="hero-side-name hero-wooseok">WOOSEOK</p>
      <canvas ref={wooseokCanvasRef} className="hero-ripple" data-ripple-layer="wooseok" aria-hidden="true" />
    </div>
    <div className="hero-parallax-layer" data-parallax-layer="portrait">
      <img ref={imageRef} className="hero-portrait" src={src} alt="빨간 니트를 입고 고개를 돌린 여성의 패션 포트레이트" width="868" height="1024" fetchPriority="high" />
      <canvas ref={imageCanvasRef} className="hero-ripple" data-ripple-layer="portrait" aria-hidden="true" />
    </div>
    <div className="hero-parallax-layer" data-parallax-layer="jin">
      <p className="hero-side-name hero-jin">JIN</p>
      <canvas ref={jinCanvasRef} className="hero-ripple" data-ripple-layer="jin" aria-hidden="true" />
    </div>
  </>
}
