/**
 * The site's environment: a corridor of overgrown arched doorways with light at the far end,
 * drawn by one fragment shader. Scrolling moves the camera forward through the arches.
 *
 * - One full-screen triangle, no libraries.
 * - Rendered below device resolution (the image is soft by design) and capped at ~45 fps.
 * - Paused when no section that shows the scene is on screen, or the tab is hidden.
 * - Reduced motion: one still frame, redrawn only on resize.
 * - No WebGL: the canvas stays hidden and the CSS fallback behind it remains.
 * - Starts after the first paint and compiles without blocking, showing the CSS fallback until
 *   the first frame is ready.
 */

const VERTEX = /* glsl */ `
attribute vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const FRAGMENT = /* glsl */ `
precision highp float;

uniform vec2 uRes;
uniform float uTime;
uniform float uTravel;
uniform vec2 uPointer;

const vec3 LIGHT = vec3(0.97, 0.93, 0.79);
const vec3 MIST = vec3(0.36, 0.40, 0.27);
const vec3 DUSK = vec3(0.06, 0.09, 0.06);
const vec3 WALL = vec3(0.016, 0.03, 0.022);
const vec3 LIME = vec3(0.85, 0.95, 0.29);

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = m * p;
    a *= 0.5;
  }
  return v;
}

// Signed distance to an arched opening that runs down past the floor. Negative inside.
float archSd(vec2 p, float halfWidth, float spring) {
  float circ = length(p - vec2(0.0, spring)) - halfWidth;
  vec2 d = vec2(abs(p.x) - halfWidth, p.y - spring);
  float box = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
  return min(box, circ);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = (frag - 0.5 * uRes) / uRes.y;
  // Narrow screens: pull the corridor in so the arches still frame the view.
  float narrow = clamp((0.9 - uRes.x / uRes.y) * 1.4, 0.0, 0.6);
  uv *= 1.0 + narrow;

  vec2 vp = vec2(0.08 - uPointer.x * 0.025, 0.1 - uPointer.y * 0.018);
  vec2 q = uv - vp;
  float r = length(q * vec2(0.75, 1.0));

  // Far light.
  vec3 col = mix(LIGHT * 1.15, MIST, smoothstep(0.0, 0.3, r));
  col = mix(col, DUSK, smoothstep(0.22, 0.95, r));

  // Light shafts.
  float ang = atan(q.y, q.x);
  float shafts = fbm(vec2(ang * 5.0, uTime * 0.035));
  col += LIGHT * 0.16 * smoothstep(0.48, 0.82, shafts) * (1.0 - smoothstep(0.05, 0.95, r));

  // Floor: a worn path, scrolling with travel.
  const float EYE = 0.55;
  const float FOCAL = 0.9;
  if (q.y < -0.002) {
    float z = EYE * FOCAL / -q.y;
    float wx = q.x * z / FOCAL;
    float wz = z + uTravel * 1.1;
    float stone = fbm(vec2(wx * 2.2, wz * 1.4));
    float moss = fbm(vec2(wx * 5.0 + 3.0, wz * 3.0));
    float path = 1.0 - smoothstep(0.18, 0.5, abs(wx));
    vec3 floorCol = mix(vec3(0.05, 0.08, 0.05), vec3(0.15, 0.17, 0.12), stone * path);
    floorCol = mix(floorCol, vec3(0.08, 0.16, 0.07), smoothstep(0.55, 0.75, moss) * (1.0 - path * 0.6));
    float sheen = exp(-abs(wx) * 3.5) * exp(-z * 0.22);
    floorCol += LIGHT * sheen * 0.22;
    float floorFog = smoothstep(0.6, 7.5, z);
    col = mix(floorCol, col, floorFog);
  }

  // Doorways, far to near.
  const int N = 8;
  float ft = fract(uTravel);
  float base = floor(uTravel);
  for (int k = 0; k < N; k++) {
    float i = float(N - 1 - k);
    float z = (i + 1.0 - ft) * 0.95 + 0.12;
    float s = FOCAL / z;
    vec2 p = q / s;
    float seed = mod(base + i, 53.0);

    float sd = archSd(p, 0.66, 0.38);

    vec2 fp = p * 3.4 + vec2(seed * 7.13, seed * 3.71);
    float sway = uTime * 0.05;
    float n = fbm(fp + vec2(sin(sway + seed) * 0.4, sway * 0.3));
    float n2 = fbm(fp * 2.6 + vec2(-sway, seed));
    float near = smoothstep(0.05, -0.55, p.y);
    float high = smoothstep(0.55, 1.05, p.y);
    float reach = 0.05
      + 0.24 * near * (0.45 + 0.9 * hash(vec2(seed, 1.7)))
      + 0.22 * high * hash(vec2(seed, 2.3))
      + 0.08 * hash(vec2(seed, 5.1));
    float leafy = noise(fp * 7.0 + vec2(0.0, sway)) - 0.5;
    float edge = sd + reach * (n * 1.5 + n2 * 0.55 - 0.42) * 1.7 + leafy * 0.07 * (0.4 + reach * 3.0);

    float px = 1.0 / (uRes.y * s);
    float solid = smoothstep(-px, px, edge);

    float fog = smoothstep(1.2, 8.5, z);
    float inside = smoothstep(0.0, 0.05, -sd);
    vec3 leaf = mix(vec3(0.012, 0.035, 0.018), vec3(0.06, 0.11, 0.045), smoothstep(0.35, 0.8, n2));
    leaf += vec3(0.07, 0.09, 0.03) * smoothstep(0.7, 0.92, fbm(fp * 6.0));
    vec3 wall = WALL * (0.8 + 0.5 * fbm(p * 9.0));
    vec3 lc = mix(wall, leaf, inside);

    float glow = 1.0 - smoothstep(0.0, 1.1, r);
    // Small blossoms catching the light on the foliage.
    float bloom = step(0.9, noise(fp * 13.0 + seed)) * inside * (1.0 - fog) * smoothstep(0.0, 0.25, edge);
    lc = mix(lc, mix(vec3(0.93, 0.86, 0.62), LIME, step(0.5, hash(floor(fp * 13.0)))), bloom * (0.35 + 0.65 * glow));
    lc += vec3(0.70, 0.74, 0.46) * exp(-max(edge, 0.0) * 30.0) * glow * 0.45 * (1.0 - fog);

    float led = 1.0 - smoothstep(0.0, 0.004 + px * 1.5, abs(sd - 0.045));
    led *= step(0.5, mod(seed, 2.0)) * (1.0 - inside) * smoothstep(-0.4, 0.2, p.y);
    lc += LIME * led * 0.9 * (1.0 - fog * 0.8);

    lc = mix(lc, mix(MIST * 0.8, col, 0.25), fog * 0.85);

    float fade = smoothstep(0.12, 0.5, z) * (1.0 - smoothstep(6.4, 7.6, z));
    col = mix(col, lc, solid * fade);
  }

  // Dust in the light.
  vec2 mp = frag / uRes.y * 16.0 + vec2(uTime * 0.05, -uTime * 0.18);
  vec2 cell = floor(mp);
  vec2 f = fract(mp) - 0.5;
  float h = hash(cell);
  vec2 off = vec2(hash(cell + 3.1), hash(cell + 7.7)) - 0.5;
  float mote = smoothstep(0.07, 0.0, length(f - off * 0.7)) * step(0.86, h);
  mote *= 0.55 + 0.45 * sin(uTime * 1.3 + h * 40.0);
  col += LIGHT * mote * 0.3 * (1.0 - smoothstep(0.05, 0.85, r));

  // Vignette and a gentle curve.
  float vig = smoothstep(1.35, 0.2, length(uv * vec2(0.8, 1.05)));
  col *= mix(0.4, 1.0, vig);
  col = 1.0 - exp(-col * 1.45);
  col = pow(col, vec3(1.08, 1.0, 1.12));

  gl_FragColor = vec4(col, 1.0);
}
`;

interface SceneHandle {
  stop: () => void;
}

const createShader = (gl: WebGLRenderingContext, type: number, source: string) => {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
};

/** Resolves on the task after the next frame, so the page has painted once before heavy work. */
const afterFirstPaint = () =>
  new Promise<void>((resolve) => {
    window.requestAnimationFrame(() => window.setTimeout(resolve, 0));
  });

/**
 * Waits for the program to finish linking without blocking the page. Reading LINK_STATUS straight
 * after linkProgram stalls the main thread until the GPU has compiled the shader (about 0.8 s on
 * an integrated laptop GPU), so where KHR_parallel_shader_compile exists we poll its completion
 * flag instead. Without it, the blocking read at least happens after the first paint.
 */
const waitForLink = async (gl: WebGLRenderingContext, program: WebGLProgram) => {
  const parallel = gl.getExtension("KHR_parallel_shader_compile") as {
    COMPLETION_STATUS_KHR: number;
  } | null;
  await afterFirstPaint();
  if (parallel) {
    while (
      !gl.isContextLost() &&
      !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)
    ) {
      await new Promise((resolve) => window.setTimeout(resolve, 40));
    }
  }
  return !gl.isContextLost() && Boolean(gl.getProgramParameter(program, gl.LINK_STATUS));
};

export const startScene = async (canvas: HTMLCanvasElement): Promise<SceneHandle | null> => {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "low-power",
    preserveDrawingBuffer: false,
  });
  if (!gl) return null;
  // Enable the extension before compiling so the driver can compile off the main thread.
  gl.getExtension("KHR_parallel_shader_compile");

  const vertex = createShader(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = createShader(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);

  if (!(await waitForLink(gl, program))) {
    if (gl.isContextLost()) return null;
    for (const shader of [vertex, fragment]) {
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.warn("Scene shader failed to compile:", gl.getShaderInfoLog(shader));
      }
    }
    console.warn("Scene program failed to link:", gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "aPosition");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(program, "uRes");
  const uTime = gl.getUniformLocation(program, "uTime");
  const uTravel = gl.getUniformLocation(program, "uTravel");
  const uPointer = gl.getUniformLocation(program, "uPointer");

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const smallScreen = window.matchMedia("(max-width: 48rem)");
  const finePointer = window.matchMedia("(pointer: fine)");

  let width = 0;
  let height = 0;
  let frame = 0;
  let lastDraw = 0;
  let elapsed = 0;
  let travel = 0;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let onScreen = true;
  let running = false;

  const resize = () => {
    const scale = smallScreen.matches ? 0.5 : 0.72;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5) * scale;
    const nextWidth = Math.max(1, Math.round(Math.min(window.innerWidth * ratio, 1400)));
    const nextHeight = Math.max(
      1,
      Math.round(nextWidth * (window.innerHeight / Math.max(window.innerWidth, 1))),
    );
    if (nextWidth === width && nextHeight === height) return;
    width = nextWidth;
    height = nextHeight;
    canvas.width = width;
    canvas.height = height;
    gl.viewport(0, 0, width, height);
  };

  const targetTravel = () => {
    const scrollTravel = window.scrollY / Math.max(window.innerHeight, 1);
    return scrollTravel * 0.7 + (reducedMotion.matches ? 0 : elapsed * 0.025);
  };

  const draw = () => {
    gl.uniform2f(uRes, width, height);
    gl.uniform1f(uTime, elapsed);
    gl.uniform1f(uTravel, travel);
    gl.uniform2f(uPointer, pointer.x, pointer.y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const tick = (now: number) => {
    frame = 0;
    if (!running) return;
    frame = window.requestAnimationFrame(tick);
    const delta = lastDraw ? now - lastDraw : 16;
    if (delta < 1000 / 46) return;
    lastDraw = now;
    elapsed += Math.min(delta, 100) / 1000;
    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;
    travel += (targetTravel() - travel) * 0.08;
    draw();
  };

  const start = () => {
    if (running || reducedMotion.matches || !onScreen || document.hidden) return;
    running = true;
    lastDraw = 0;
    frame = window.requestAnimationFrame(tick);
  };

  const pause = () => {
    running = false;
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
  };

  const renderStill = () => {
    resize();
    travel = targetTravel();
    draw();
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!finePointer.matches) return;
    pointer.tx = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = (event.clientY / window.innerHeight) * 2 - 1;
  };

  const onResize = () => {
    resize();
    if (!running) draw();
  };

  const onMotionChange = () => {
    if (reducedMotion.matches) {
      pause();
      renderStill();
    } else {
      start();
    }
  };

  const onVisibility = () => (document.hidden ? pause() : start());

  const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-scene-visible]"));
  const visible = new Set<Element>();
  const observer =
    sections.length > 0
      ? new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) visible.add(entry.target);
            else visible.delete(entry.target);
          });
          onScreen = visible.size > 0;
          if (onScreen) start();
          else pause();
        })
      : null;
  sections.forEach((section) => observer?.observe(section));

  window.addEventListener("resize", onResize, { passive: true });
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("visibilitychange", onVisibility);
  reducedMotion.addEventListener("change", onMotionChange);

  renderStill();
  canvas.dataset.state = "ready";
  start();

  return {
    stop: () => {
      pause();
      observer?.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibility);
      reducedMotion.removeEventListener("change", onMotionChange);
    },
  };
};

const canvas = document.querySelector<HTMLCanvasElement>("[data-scene]");
if (canvas) {
  void startScene(canvas).then((handle) => {
    if (!handle) canvas.dataset.state = "unavailable";
  });
}
