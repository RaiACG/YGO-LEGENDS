// Gun's win (relics_dec24b, user 2026-12-24): when the relic wins the Duel, its green screen clip plays over the field,
// keyed out, with its sound 15 dB down, before the usual victory. Imported by mobile.js (completeDuel).
// Performance: the key is a WebGL shader drawing one textured quad per video frame (no pixel work on the CPU), and the
// canvas exists only while the clip plays. Without WebGL, or with Reduce Motion, the clip is skipped.
import { assetURL } from "../core/startup-assets.js";

const GUN_WIN_REASON = 0x70; // relics_dec24b.GUN_WIN_REASON
const CLIP = "assets/effects/gun-win.mp4";
const CLIP_GAIN = 10 ** (-15 / 20); // -15 dB
const MAX_MS = 15000; // the clip never holds the duel longer than this
// The green key: how far green must stand above red and blue before a pixel starts (KEY_LOW) and ends (KEY_HIGH) clear.
const KEY_LOW = 0.08,
  KEY_HIGH = 0.22;

// true for a win by Gun's Duel.Win (engine.js snapshot.finished)
export const isGunWin = (result) =>
  Number(result?.reason) === GUN_WIN_REASON && Number(result?.player) === 0;

const VERTEX = `attribute vec2 p; varying vec2 v;
void main(){ v=vec2((p.x+1.0)*0.5,(1.0-p.y)*0.5); gl_Position=vec4(p,0.0,1.0); }`;
const FRAGMENT = `precision mediump float; uniform sampler2D t; varying vec2 v;
void main(){ vec4 c=texture2D(t,v); float rb=max(c.r,c.b); float a=1.0-smoothstep(${KEY_LOW},${KEY_HIGH},c.g-rb);
 c.g=min(c.g,rb+0.05); gl_FragColor=vec4(c.rgb*a,a); }`;

// A WebGL program that draws a video frame with its green keyed out, or null when WebGL is not there.
function keyer(canvas) {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true });
  if (!gl) return null;
  const shader = (type, source) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return s;
  };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW,
  );
  const at = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [name, value] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, name, value);
  return (video) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}

// Plays the clip over the page and resolves when it ends (or fails). volume() is the Sound Effects setting, 0 to 1.
export async function playGunWin(volume = () => 1) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = document.createElement("canvas");
  canvas.className = "gun-win";
  canvas.setAttribute("aria-hidden", "true");
  const draw = keyer(canvas);
  if (!draw) return;
  const video = document.createElement("video");
  video.playsInline = true;
  video.preload = "auto";
  video.src = assetURL(CLIP);
  video.volume = Math.max(0, Math.min(1, Number(volume()) || 0)) * CLIP_GAIN;
  document.body.append(canvas);
  let timer = 0,
    frame = 0;
  try {
    await new Promise((resolve) => {
      const done = () => resolve();
      timer = setTimeout(done, MAX_MS);
      video.addEventListener("ended", done, { once: true });
      video.addEventListener("error", done, { once: true });
      video.addEventListener(
        "loadedmetadata",
        () => {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        },
        { once: true },
      );
      const paint = () => {
        if (video.readyState >= 2) draw(video);
        frame = video.requestVideoFrameCallback
          ? video.requestVideoFrameCallback(paint)
          : requestAnimationFrame(paint);
      };
      // A blocked autoplay with sound still plays the picture muted.
      video
        .play()
        .catch(() => {
          video.muted = true;
          return video.play();
        })
        .then(paint, done);
    });
  } finally {
    clearTimeout(timer);
    if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(frame);
    cancelAnimationFrame(frame);
    video.pause();
    video.removeAttribute("src");
    video.load();
    canvas.remove();
  }
}
