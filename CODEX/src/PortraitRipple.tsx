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
}

/** Three GPU surfaces, one pointer source, clock, ripple history and animation loop. */
export function PortraitRipple({ src }: { src: string }) {
  const imageRef = useRef<HTMLImageElement>(null)
  const imageCanvasRef = useRef<HTMLCanvasElement>(null)
  const wooseokCanvasRef = useRef<HTMLCanvasElement>(null)
  const jinCanvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const image = imageRef.current
    const hero = image?.parentElement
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
          surfaces.push({ element, canvas, gl, program, texture, release, uniforms: {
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
          for (const { gl, uniforms, element, canvas } of surfaces) {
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
            const padding = element === image ? 0 : 12
            const width = rect.width + padding * 2, height = rect.height + padding * 2
            const left = rect.left - parent.left - padding, top = rect.top - parent.top - padding
            canvas.style.left = `${left}px`; canvas.style.top = `${top}px`
            canvas.style.width = `${width}px`; canvas.style.height = `${height}px`
            const ratio = Math.min(devicePixelRatio || 1, 1.5, 1400 / Math.max(width, height, 1))
            canvas.width = Math.max(1, Math.round(width * ratio)); canvas.height = Math.max(1, Math.round(height * ratio))
            gl.viewport(0, 0, canvas.width, canvas.height)
            gl.uniform4f(uniforms.layer, left, parent.height - top - height, width, height)
            gl.uniform1f(uniforms.height, referenceHeight)
            gl.bindTexture(gl.TEXTURE_2D, texture)
            if (element === image) {
              gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
            } else {
              // Rasterize the real loaded typeface, tracking, line box and baseline once per resize.
              const text = document.createElement('canvas')
              text.width = canvas.width; text.height = canvas.height
              const context = text.getContext('2d')
              if (!context) throw new Error('Text texture unavailable')
              const style = getComputedStyle(element)
              context.scale(canvas.width / width, canvas.height / height)
              context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
              context.letterSpacing = style.letterSpacing
              context.fillStyle = style.color
              const metrics = context.measureText(element.textContent || '')
              const ascent = metrics.fontBoundingBoxAscent, descent = metrics.fontBoundingBoxDescent
              const baseline = padding + (parseFloat(style.lineHeight) - ascent - descent) / 2 + ascent
              context.fillText(element.textContent || '', padding, baseline)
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
    <img ref={imageRef} className="hero-portrait" src={src} alt="빨간 니트를 입고 고개를 돌린 여성의 패션 포트레이트" width="868" height="1024" fetchPriority="high" />
    <canvas ref={wooseokCanvasRef} className="hero-ripple" data-ripple-layer="wooseok" aria-hidden="true" />
    <canvas ref={imageCanvasRef} className="hero-ripple" data-ripple-layer="portrait" aria-hidden="true" />
    <canvas ref={jinCanvasRef} className="hero-ripple" data-ripple-layer="jin" aria-hidden="true" />
  </>
}
