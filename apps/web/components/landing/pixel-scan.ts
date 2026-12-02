// Adapted from Pixel scan by Arlan Marat (https://design.how/vault/pixel-scan), MIT.
// The shader is theirs, unchanged in spirit; here it draws the landing's wordmark in place, glyph by glyph,
// takes its ink from the theme, and sleeps once the scan and the pointer's wake have settled.

const TRAIL = 24;
const TRAIL_LIFE = 1.1;
const TRAIL_STEP_PX = 3;
const ENTRANCE_SECONDS = 2.6;
const BAND_WIDTH = 0.2;
const MODE = 3; // diagonal
const SPOT_RADIUS = 0.2;
const HOVER_EASE = 0.22;
const LIVE_EASE = 0.35;
type RGB = [number, number, number];
/** The shimmer's two ends and its base, per ground: pastels glow on dark, but vanish on white, so light borrows the slash's blue and the cursor's pink */
const TONES: Record<"dark" | "light", { a: RGB; b: RGB; base: RGB }> = {
  dark: { a: [0.4, 0.75, 1.0], b: [1.0, 0.45, 0.8], base: [0.85, 0.8, 1.0] },
  light: {
    a: [0.15, 0.34, 0.96],
    b: [0.88, 0.28, 0.56],
    base: [0.45, 0.4, 0.9],
  },
};
// the canvas only hugs the word, so the skill's own cap stays affordable beside the fur scene
const DPR_CAP = 1.5;
/** Where the band stops. The skill sweeps to 1, which clears its centred card; the wordmark reaches the canvas corners, so the band travels on until the last corner cell has gone dark. */
const SWEEP_END = 1.3;

const FRAG = `
precision highp float;
uniform sampler2D src;
uniform vec2 resolution;
uniform float time;
uniform float enterTime;
uniform int mode;
uniform float width;
uniform vec3 accent;
uniform vec3 accent2;
uniform vec3 baseCol;
uniform vec2 mouse;
uniform float hover;
uniform float spot;
uniform vec4 poolBox;
#define TRAIL ${TRAIL}
uniform vec2 trail[TRAIL];
uniform float trailW[TRAIL];
#define W width
#define LAYERS 3.0

vec4 readTex(vec2 uv) {
  if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return vec4(0);
  return texture2D(src, uv);
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(4859., 3985.))) * 3984.); }
float sdBox(vec2 p, float r) { vec2 q = abs(p) - r; return min(length(q), max(q.y, q.x)); }

vec2 mp = vec2(0.);
vec2 tp[TRAIL];

vec2 pxToP(vec2 px) {
  vec2 q = (px / resolution) * 2. - 1.;
  q.y *= resolution.y / resolution.x;
  return q;
}

float toRangeT(vec2 p, float scale) {
  if (mode == 0) return p.x / (scale * 2.) + .5;
  if (mode == 1) return 1. - (p.y / (scale * 2.) + .5);
  if (mode == 2) return length(p) / scale;
  return dot(p, vec2(0.7071, 0.7071)) / (scale * 2.) + .5;
}

// One block at a lattice cell: a small box jittered off its point, masked to the glyph, lit by the band and the pool.
vec4 cell(vec2 p, vec2 pi, float scale, float t, float edge) {
  vec2 pc = pi + .5;
  vec2 uvc = pc / scale;
  uvc.y /= resolution.y / resolution.x;
  uvc = uvc * 0.5 + 0.5;
  if (uvc.x < 0. || uvc.x > 1. || uvc.y < 0. || uvc.y > 1.) return vec4(0);
  float alpha = smoothstep(.0, .1, texture2D(src, uvc).a);
  if (alpha <= 0.) return vec4(0);

  // The per-cell jitter is wider than the band, so neighbours light at different scan positions.
  float x = toRangeT(pi, scale);
  float n = hash(pi);
  float anim = 1. - smoothstep(0., W * 2., abs(x + n * W * 2.2 - t));

  // The pointer's pool, along its wake: a blob whose reach wobbles with angle and time.
  vec2 cellP = pc / scale;
  float spotA = 0.;
  // only cells inside the box around the live trail can be lit by it
  if (hover > 0.001 && cellP.x > poolBox.x && cellP.y > poolBox.y && cellP.x < poolBox.z && cellP.y < poolBox.w) {
    for (int i = 0; i < TRAIL; i++) {
      float w = trailW[i];
      if (w <= 0.) continue;
      vec2 rel = cellP - tp[i];
      float ang = atan(rel.y, rel.x);
      float reach = spot * 0.8 * (1. + 0.30 * sin(3. * ang + time * 1.6) + 0.16 * sin(5. * ang - time * 1.1 + 1.3));
      spotA = max(spotA, (1. - smoothstep(reach * 0.4, reach, length(rel))) * w);
    }
  }
  anim = max(anim, spotA * hover);

  // Each cell drifts between the two accents on its own phase.
  float tone = clamp(0.5 + 0.5 * sin(time * 2.0 + n * 6.2831) + 0.18 * sin(time * 3.7 + n * 12.566), 0., 1.);
  vec3 cellAccent = mix(accent, accent2, tone);
  vec4 color = vec4(mix(baseCol, cellAccent, anim), 1.) * anim;

  // A faint pull toward the pointer while it hovers.
  float pull = hover * (1. - smoothstep(0., spot * 1.4, length(cellP - mp)));
  vec2 bp = p - pc - normalize(mp - cellP + 1e-5) * pull * 0.18;

  float sd = sdBox(bp, .38);
  color *= mix(1., clamp(.3 / abs(sd), 0., 10.), edge * pow(anim, 9.));
  color += vec4(cellAccent, 1.) * anim * (1. - smoothstep(0., .55, abs(sd))) * 0.07;
  return color * alpha;
}

// The centre cell weighted four times and its four neighbours once.
vec4 cellsColor(vec2 p, float scale, float t) {
  vec2 pi = floor(p);
  vec2 d = vec2(0, 1);
  vec4 cc = cell(p, pi, scale, t, .2) * 4.;
  cc += cell(p, pi + d.xy, scale, t, .9);
  cc += cell(p, pi - d.xy, scale, t, .9);
  cc += cell(p, pi + d.yx, scale, t, .9);
  cc += cell(p, pi - d.yx, scale, t, .9);
  return cc / 8.;
}

vec4 draw(vec2 uv, vec2 p, float t, float scale) {
  vec4 c = readTex(uv);
  vec2 pi = floor(p * scale);
  float n = hash(pi);
  t = t * (1. + W * 4.) - W * 2.;
  c *= 1. - smoothstep(t - W, t, toRangeT(pi, scale) + n * W);
  c += cellsColor(p * scale, scale, t) * 1.1;
  return c;
}

void main() {
  vec2 uv = gl_FragCoord.xy / resolution;
  vec2 p = uv * 2. - 1.;
  p.y *= resolution.y / resolution.x;
  mp = pxToP(mouse);
  for (int i = 0; i < TRAIL; i++) tp[i] = pxToP(trail[i]);
  // the sweep runs past 1 so it clears the far corner of a canvas the word fills edge to edge
  float t = clamp(enterTime, 0., ${SWEEP_END.toFixed(2)});
  vec4 col = vec4(0.);
  for (float i = 0.; i < LAYERS; i++) col += draw(uv, p, t, abs(cos(i) * 11. + 32.));
  gl_FragColor = col / LAYERS * smoothstep(0., 0.01, t);
}
`;

const VERT = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

const U = [
  "src",
  "resolution",
  "time",
  "enterTime",
  "mode",
  "width",
  "accent",
  "accent2",
  "baseCol",
  "mouse",
  "hover",
  "spot",
  "trail",
  "trailW",
  "poolBox",
] as const;

/** Light ink means a dark ground. The theme's colour may be lab() or oklch(), so let a 1px canvas resolve it to sRGB. */
function isLightInk() {
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return false;
  ctx.fillStyle = getComputedStyle(document.body).color;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 128;
}

/**
 * The wordmark's glyphs, drawn where the page laid them out. Each glyph is an inline-block whose
 * box is one line-height tall, so its baseline sits half the leading below the box's top plus the ascent.
 */
function rasterise(
  word: HTMLElement,
  box: DOMRect,
  dpr: number,
): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(box.width * dpr));
  c.height = Math.max(1, Math.round(box.height * dpr));
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  ctx.scale(dpr, dpr);
  const style = getComputedStyle(word);
  ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  ctx.fillStyle = getComputedStyle(document.body).color;
  ctx.textBaseline = "alphabetic";
  for (const glyph of word.querySelectorAll<HTMLElement>("[data-glyph]")) {
    const ch = glyph.textContent ?? "";
    const r = glyph.getBoundingClientRect();
    const m = ctx.measureText(ch);
    const ascent = m.fontBoundingBoxAscent;
    const descent = m.fontBoundingBoxDescent;
    const baseline =
      r.top - box.top + (r.height - (ascent + descent)) / 2 + ascent;
    ctx.fillText(ch, r.left - box.left, baseline);
  }
  return c;
}

export class PixelScan {
  readonly ok: boolean;
  private gl: WebGLRenderingContext | null;
  private program: WebGLProgram | null = null;
  private buffer: WebGLBuffer | null = null;
  private texture: WebGLTexture | null = null;
  private loc = {} as Record<(typeof U)[number], WebGLUniformLocation | null>;

  private dpr = 1;
  private raf = 0;
  /** allowed to run: on screen, tab visible, motion allowed */
  private awake = false;
  private running = false;
  private last = 0;
  private time = 0;
  private entrance = 0;

  private hoverTarget = 0;
  private hover = 0;
  private liveOn = false;
  private targetX = -1e4;
  private targetY = -1e4;
  private liveX = -1e4;
  private liveY = -1e4;
  private lastPx = 0;
  private lastPy = 0;
  private head = 1;
  private trail = new Float32Array(TRAIL * 2).fill(-1e4);
  private trailW = new Float32Array(TRAIL);
  private born = new Float64Array(TRAIL).fill(-1e9);

  constructor(
    /** the laid-out wordmark, with a `data-glyph` span per character */
    private word: HTMLElement,
    private canvas: HTMLCanvasElement,
    /** where the pointer is read from */
    private surface: HTMLElement,
    private still: boolean,
    /** Called if the GL context is lost, so the page can show the plain letters instead */
    private lost?: () => void,
  ) {
    this.gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
    });
    canvas.addEventListener("webglcontextlost", this.onLost);
    this.ok = !!this.gl && this.build();
    if (!this.ok) return;
    if (still) this.entrance = ENTRANCE_SECONDS;
    this.layout();
    surface.addEventListener("pointerenter", this.onEnter);
    surface.addEventListener("pointerleave", this.onLeave);
    surface.addEventListener("pointermove", this.onMove);
  }

  private build(): boolean {
    const gl = this.gl;
    if (!gl) return false;
    const compile = (type: number, source: string) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      return s;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    const program = gl.createProgram();
    if (!vs || !fs || !program) return false;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return false;
    }
    this.program = program;
    // biome-ignore lint/correctness/useHookAtTopLevel: WebGL, not a React hook
    gl.useProgram(program);
    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    const pos = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
    for (const name of U)
      this.loc[name] = gl.getUniformLocation(
        program,
        name === "trail" || name === "trailW" ? `${name}[0]` : name,
      );
    gl.uniform1i(this.loc.src, 0);
    gl.uniform1i(this.loc.mode, MODE);
    gl.uniform1f(this.loc.width, BAND_WIDTH);
    gl.uniform1f(this.loc.spot, SPOT_RADIUS);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(
      gl.SRC_ALPHA,
      gl.ONE_MINUS_SRC_ALPHA,
      gl.ONE,
      gl.ONE_MINUS_SRC_ALPHA,
    );
    this.texture = gl.createTexture();
    return true;
  }

  /** Re-measure the wordmark and redraw its glyph texture: on resize, a font swap or a theme change */
  layout() {
    const gl = this.gl;
    if (!gl) return;
    const word = this.word.getBoundingClientRect();
    const host = this.surface.getBoundingClientRect();
    const size = Number.parseFloat(getComputedStyle(this.word).fontSize) || 100;
    // the canvas hugs the word, with room for the p's descender and the pool around the edges
    const pad = size * 0.12;
    const box = new DOMRect(
      word.left - pad,
      word.top - pad,
      word.width + pad * 2,
      word.height + size * 0.32 + pad,
    );
    Object.assign(this.canvas.style, {
      left: `${box.left - host.left}px`,
      top: `${box.top - host.top}px`,
      width: `${box.width}px`,
      height: `${box.height}px`,
    });
    this.dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    this.canvas.width = Math.max(1, Math.round(box.width * this.dpr));
    this.canvas.height = Math.max(1, Math.round(box.height * this.dpr));
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.loc.resolution, this.canvas.width, this.canvas.height);
    const tone = TONES[isLightInk() ? "dark" : "light"];
    gl.uniform3fv(this.loc.accent, tone.a);
    gl.uniform3fv(this.loc.accent2, tone.b);
    gl.uniform3fv(this.loc.baseCol, tone.base);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      rasterise(this.word, box, this.dpr),
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (!this.running) this.draw(this.progress());
  }

  private progress(): number {
    if (this.entrance >= ENTRANCE_SECONDS) return SWEEP_END;
    const x = this.entrance / ENTRANCE_SECONDS;
    return (1 - (1 - x) * (1 - x)) * SWEEP_END;
  }

  private draw(enter: number) {
    const gl = this.gl;
    if (!gl) return;
    gl.uniform1f(this.loc.time, this.time);
    gl.uniform1f(this.loc.enterTime, enter);
    gl.uniform1f(this.loc.hover, this.hover);
    gl.uniform2f(this.loc.mouse, this.liveX, this.liveY);
    gl.uniform2fv(this.loc.trail, this.trail);
    gl.uniform1fv(this.loc.trailW, this.trailW);
    const box = this.poolBox();
    gl.uniform4f(this.loc.poolBox, box[0], box[1], box[2], box[3]);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  private local(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * this.dpr,
      y: (r.height - (e.clientY - r.top)) * this.dpr,
    };
  }
  private onEnter = (e: PointerEvent) => {
    if (this.still) return;
    this.hoverTarget = 1;
    this.liveOn = true;
    const l = this.local(e);
    this.targetX = this.liveX = this.lastPx = l.x;
    this.targetY = this.liveY = this.lastPy = l.y;
    this.wake();
  };
  private onLeave = () => {
    this.hoverTarget = 0;
    this.liveOn = false;
  };
  private onMove = (e: PointerEvent) => {
    if (this.still) return;
    const l = this.local(e);
    this.targetX = l.x;
    this.targetY = l.y;
    if (!this.liveOn) this.onEnter(e);
    this.wake();
  };
  private onLost = () => {
    this.stop();
    this.gl = null;
    this.lost?.();
  };

  /**
   * The live part of the pointer's pool as a box in the shader's p-space (x across -1..1, y scaled by the
   * aspect), grown by the pool's widest reach. With no live trail point it comes back inside out
   * (min +9, max -9), so it contains nothing.
   */
  private poolBox(): [number, number, number, number] {
    const w = this.canvas.width;
    const h = this.canvas.height;
    const reach = SPOT_RADIUS * 0.8 * 1.5;
    let x0 = 9;
    let y0 = 9;
    let x1 = -9;
    let y1 = -9;
    for (let i = 0; i < TRAIL; i++) {
      // the target, not the eased value: a fresh wake starts at hover 0 and must not fall straight back asleep
      if (
        (this.trailW[i] ?? 0) * Math.max(this.hover, this.hoverTarget) <=
        0.002
      )
        continue;
      const x = ((this.trail[i * 2] ?? 0) / w) * 2 - 1;
      const y = (((this.trail[i * 2 + 1] ?? 0) / h) * 2 - 1) * (h / w);
      x0 = Math.min(x0, x - reach);
      y0 = Math.min(y0, y - reach);
      x1 = Math.max(x1, x + reach);
      y1 = Math.max(y1, y + reach);
    }
    return [x0, y0, x1, y1];
  }

  /**
   * Nothing left to animate: the scan is done and no live part of the pointer's pool reaches the word.
   * The pool can be live while the pointer rests far from the letters; it lights nothing there, so the frame
   * would not change and the shader can sleep until the pointer moves again.
   */
  private settled() {
    if (this.entrance < ENTRANCE_SECONDS) return false;
    // the pool trails the pointer by an easing: after a quick jump onto the word it hasn't arrived yet
    if (
      this.liveOn &&
      Math.hypot(this.targetX - this.liveX, this.targetY - this.liveY) > 1
    )
      return false;
    const [x0, y0, x1, y1] = this.poolBox();
    const aspect = this.canvas.height / this.canvas.width;
    return x1 < -1 || x0 > 1 || y1 < -aspect || y0 > aspect;
  }

  private tick = (now: number) => {
    if (!this.running) return;
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0;
    const frames = dt * 60;
    const prev = this.last || now;
    this.last = now;
    this.time += dt;
    this.entrance += dt;
    this.hover +=
      (this.hoverTarget - this.hover) * (1 - (1 - HOVER_EASE) ** frames);
    const follow = 1 - (1 - LIVE_EASE) ** frames;
    this.liveX += (this.targetX - this.liveX) * follow;
    this.liveY += (this.targetY - this.liveY) * follow;

    if (this.liveOn) {
      const step = TRAIL_STEP_PX * this.dpr;
      let moved = Math.hypot(
        this.liveX - this.lastPx,
        this.liveY - this.lastPy,
      );
      const total = moved;
      for (let placed = 0; moved >= step && placed < 4; placed++) {
        const f = step / moved;
        this.lastPx += (this.liveX - this.lastPx) * f;
        this.lastPy += (this.liveY - this.lastPy) * f;
        this.head = this.head + 1 >= TRAIL ? 1 : this.head + 1;
        this.trail[this.head * 2] = this.lastPx;
        this.trail[this.head * 2 + 1] = this.lastPy;
        this.born[this.head] =
          prev + (now - prev) * (total > 0 ? 1 - moved / total : 1);
        moved = Math.hypot(this.liveX - this.lastPx, this.liveY - this.lastPy);
      }
    }
    this.trail[0] = this.liveX;
    this.trail[1] = this.liveY;
    this.trailW[0] = this.liveOn ? 1 : 0;
    for (let i = 1; i < TRAIL; i++) {
      const d = Math.max(
        0,
        Math.min(1, 1 - (now - (this.born[i] ?? 0)) / 1000 / TRAIL_LIFE),
      );
      this.trailW[i] = d * d * (3 - 2 * d);
    }
    this.draw(this.progress());
    if (this.settled()) {
      // the last frame stays on the canvas; the next pointer move wakes it
      this.running = false;
      this.raf = 0;
      return;
    }
    this.raf = requestAnimationFrame(this.tick);
  };

  private wake() {
    if (!this.awake || this.running || !this.gl) return;
    this.running = true;
    this.last = 0;
    this.raf = requestAnimationFrame(this.tick);
  }

  /** On screen with a visible tab: runs until settled */
  start() {
    this.awake = true;
    this.wake();
  }

  stop() {
    this.awake = false;
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  destroy() {
    this.stop();
    this.surface.removeEventListener("pointerenter", this.onEnter);
    this.surface.removeEventListener("pointerleave", this.onLeave);
    this.surface.removeEventListener("pointermove", this.onMove);
    this.canvas.removeEventListener("webglcontextlost", this.onLost);
    const gl = this.gl;
    if (gl) {
      gl.deleteProgram(this.program);
      gl.deleteBuffer(this.buffer);
      gl.deleteTexture(this.texture);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
    this.gl = null;
  }
}
