"use client";

import { useCallback, useEffect, useRef } from "react";

const VERT = `#version 300 es
in vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAG = `#version 300 es
precision highp float;

uniform vec2 u_resolution;
uniform float u_time;
uniform float u_intensity;

out vec4 outColor;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.52;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = m * p;
    a *= 0.5;
  }
  return v;
}

/* М’які «пальці» каустики: добуток синусів з шумовим зсувом */
float causticLayer(vec2 uv, float t, float scale, vec2 drift) {
  vec2 p = uv * scale + drift;
  float n1 = fbm(p * 0.35 + t * 0.08);
  float n2 = fbm(p.yx * 0.38 - t * 0.06 + 4.2);
  float wobble = (n1 - 0.5) * 2.2 + (n2 - 0.5) * 1.8;
  float s1 = sin(p.x * 14.0 + wobble * 6.0 + t * 1.1);
  float s2 = sin(p.y * 12.0 - wobble * 5.0 - t * 0.95);
  float s3 = sin((p.x + p.y) * 9.0 + t * 0.7 + n2 * 4.0);
  float c = abs(s1 * s2 * 0.55 + s3 * 0.25);
  return pow(clamp(c, 0.0, 1.0), 1.8);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = frag / u_resolution;
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 p = (uv * 2.0 - 1.0);
  p.x *= aspect;

  float t = u_time;

  vec2 warp = vec2(
    fbm(p * 1.8 + t * 0.12) - 0.5,
    fbm(p * 1.7 - t * 0.1 + vec2(3.1, 7.2)) - 0.5
  ) * 0.55;
  vec2 q = p + warp * 1.6;

  float c1 = causticLayer(q, t, 2.4, vec2(t * 0.04, -t * 0.03));
  float c2 = causticLayer(q * 1.15 + vec2(1.7, -0.9), t * 0.85, 3.8, vec2(-t * 0.025, t * 0.035));
  float c3 = causticLayer(q * 0.9 + vec2(-2.1, 1.3), t * 1.1, 6.2, vec2(t * 0.018, t * 0.022));

  float fine = fbm(q * 12.0 + t * 0.25);
  float shimmer = pow(fine, 4.0) * 0.35;

  float raw = c1 * 0.5 + c2 * 0.32 + c3 * 0.22 + shimmer;
  raw = pow(clamp(raw, 0.0, 1.0), 1.15);

  vec3 deepAqua = vec3(0.25, 0.72, 0.88);
  vec3 paleSun = vec3(0.75, 0.92, 0.98);
  vec3 tint = mix(deepAqua, paleSun, raw * 0.65);

  float alpha = raw * u_intensity;
  vec3 rgb = tint * alpha * 1.15;
  outColor = vec4(rgb, alpha);
}
`;

function compile(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, source);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.warn("[UnderwaterCaustics] shader:", gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

function createProgram(gl: WebGL2RenderingContext): WebGLProgram | null {
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.bindAttribLocation(prog, 0, "a_position");
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn("[UnderwaterCaustics] program:", gl.getProgramInfoLog(prog));
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

type Props = {
  className?: string;
  /** Множник непрозорості каустик (0–1). */
  intensity?: number;
};

export function UnderwaterCaustics({ className, intensity = 0.42 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const startRef = useRef<number>(0);
  const reducedMotionRef = useRef(false);
  const intensityRef = useRef(intensity);
  intensityRef.current = intensity;

  const setup = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      powerPreference: "low-power",
    });
    if (!gl) return;

    const program = createProgram(gl);
    if (!program) return;

    const uRes = gl.getUniformLocation(program, "u_resolution");
    const uTime = gl.getUniformLocation(program, "u_time");
    const uIntensity = gl.getUniformLocation(program, "u_intensity");

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const onCtxLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(rafRef.current);
    };
    const onCtxRestored = () => {
      startRef.current = performance.now();
      resize();
      loop();
    };

    canvas.addEventListener("webglcontextlost", onCtxLost);
    canvas.addEventListener("webglcontextrestored", onCtxRestored);

    startRef.current = performance.now();

    const loop = () => {
      const reduced = reducedMotionRef.current;
      const t =
        (performance.now() - startRef.current) * 0.001 * (reduced ? 0.08 : 1);

      gl.useProgram(program);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, t);
      gl.uniform1f(
        uIntensity,
        intensityRef.current * (reduced ? 0.65 : 1),
      );

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      rafRef.current = requestAnimationFrame(loop);
    };

    resize();
    window.addEventListener("resize", resize);
    loop();

    return () => {
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("webglcontextlost", onCtxLost);
      canvas.removeEventListener("webglcontextrestored", onCtxRestored);
      cancelAnimationFrame(rafRef.current);
      gl.deleteProgram(program);
      gl.deleteBuffer(buf);
    };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const applyMotion = () => {
      reducedMotionRef.current = mq.matches;
    };
    applyMotion();
    mq.addEventListener("change", applyMotion);
    const cleanup = setup();
    return () => {
      mq.removeEventListener("change", applyMotion);
      cleanup?.();
    };
  }, [setup]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      aria-hidden
    />
  );
}
