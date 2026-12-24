// The Omega look's live duel arenas, drawn with WebGL 2 behind the board: a night city seen from above, and a cathedral
// with light falling through stained glass. vector-backgrounds.js shows one in place of a video; juice.js sends it a
// shockwave for each hit and Summon, and the light follows whose turn it is. The one canvas is kept and reused, since a
// browser allows only a few WebGL contexts. When frames take too long the arena lowers its own sharpness, then holds
// still.
import {
  BLUR_FRAGMENT,
  BRIGHT_FRAGMENT,
  COMPOSITE_FRAGMENT,
  FULL_VERTEX,
  HALL_FRAGMENT,
  STREET_FRAGMENT,
  STREET_VERTEX,
  TOWER_FRAGMENT,
  TOWER_VERTEX,
  TRAFFIC_FRAGMENT,
  TRAFFIC_VERTEX,
  WINDOW_FRAGMENT,
} from "./arena-shaders.js";

// Scene ids, as vector-backgrounds.js knows them.
export const ARENAS = ["arena-cathedral", "arena-city"];
const CITY = "arena-city";

const SPAN = 320; // same as SPAN in arena-shaders.js
const BLOCK = 16; // street grid, as in STREET_FRAGMENT
const HAZE = [0.005, 0.012, 0.034]; // the far distance, as in WORLD there
const LOTS = SPAN / BLOCK;
const CARS = 1600;
const SAMPLES = 4;
const WAVES = 4;
const WAVE_SPEED = 62;
const WAVE_LIFE = 1.8; // seconds
const OWN_SIDE_Z = 14; // where a player's waves start: yours near the camera, the opponent's far from it
const ACCENTS = [
  [0.0, 0.55, 0.75],
  [0.75, 0.06, 0.12],
];
// Sharpness steps, as parts of the screen's own pixels, and the frame time (ms) that asks for the next one.
const SHARPNESS = [1, 0.75, 0.55, 0.4];
const SLOW_FRAME = 21;
const FRAMES_PER_CHECK = 45;
// A device this slow at the lowest step gets a still picture.
const HOPELESS_FRAME = 90;

// How bright and how far out of focus each arena is, so the cards stay the sharpest thing on the screen.
const CITY_LOOK = { exposure: 0.42, blur: 0.9 };
const HALL_LOOK = { exposure: 0.85, blur: 0.25 };
const WINDOW_SIZE = [512, 1536];

let arena = null,
  failed = false;

// Small deterministic random numbers, so the city is the same every time.
function randomFrom(seed) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}

// Column-major 4x4 helpers.
const multiply = (a, b) => {
  const out = new Float32Array(16);
  for (let column = 0; column < 4; column++)
    for (let row = 0; row < 4; row++)
      for (let k = 0; k < 4; k++)
        out[column * 4 + row] += a[k * 4 + row] * b[column * 4 + k];
  return out;
};
const perspective = (fov, aspect, near, far) => {
  const f = 1 / Math.tan(fov / 2),
    depth = 1 / (near - far);
  // prettier-ignore
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (near + far) * depth, -1, 0, 0, 2 * near * far * depth, 0];
};
const normalize = (v) => {
  const length = Math.hypot(...v);
  return v.map((n) => n / length);
};
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lookAt = (eye, target) => {
  const back = normalize(eye.map((n, i) => n - target[i])),
    right = normalize(cross([0, 1, 0], back)),
    up = cross(back, right);
  // prettier-ignore
  return [right[0], up[0], back[0], 0, right[1], up[1], back[1], 0, right[2], up[2], back[2], 0,
    -dot(right, eye), -dot(up, eye), -dot(back, eye), 1];
};

// A linked program with its uniform locations by name.
function program(gl, vertex, fragment) {
  const id = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw new Error(`Arena shader: ${gl.getShaderInfoLog(shader)}`);
    gl.attachShader(id, shader);
  }
  gl.linkProgram(id);
  if (!gl.getProgramParameter(id, gl.LINK_STATUS))
    throw new Error(`Arena program: ${gl.getProgramInfoLog(id)}`);
  const at = {};
  for (let i = 0; i < gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS); i++) {
    const name = gl.getActiveUniform(id, i).name.replace("[0]", "");
    at[name] = gl.getUniformLocation(id, name);
  }
  return { id, at };
}

// A vertex array of float attributes. buffers: [values, sizes per attribute, instanced].
function vertices(gl, buffers) {
  const array = gl.createVertexArray();
  gl.bindVertexArray(array);
  let location = 0;
  for (const [values, sizes, instanced] of buffers) {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.STATIC_DRAW);
    const stride = sizes.reduce((sum, size) => sum + size, 0) * 4;
    let offset = 0;
    for (const size of sizes) {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, offset);
      if (instanced) gl.vertexAttribDivisor(location, 1);
      offset += size * 4;
      location++;
    }
  }
  gl.bindVertexArray(null);
  return array;
}

// Position and normal of a unit box standing on the ground (no underside): 30 vertices.
function boxCorners() {
  const corners = [];
  const face = (normal, a, b, c, d) => {
    for (const corner of [a, b, c, a, c, d]) corners.push(...corner, ...normal);
  };
  const l = -0.5,
    r = 0.5;
  face([0, 1, 0], [l, 1, l], [l, 1, r], [r, 1, r], [r, 1, l]);
  face([0, 0, 1], [l, 0, r], [r, 0, r], [r, 1, r], [l, 1, r]);
  face([0, 0, -1], [r, 0, l], [l, 0, l], [l, 1, l], [r, 1, l]);
  face([1, 0, 0], [r, 0, r], [r, 0, l], [r, 1, l], [r, 1, r]);
  face([-1, 0, 0], [l, 0, l], [l, 0, r], [l, 1, r], [l, 1, l]);
  return corners;
}

// Every tower as x, z, seed, width, height, depth: four on a block between the streets, some with a narrower top.
function towers() {
  const random = randomFrom(20261224),
    list = [];
  for (let column = 0; column < LOTS; column++)
    for (let row = 0; row < LOTS; row++)
      for (let lot = 0; lot < 4; lot++) {
        const x = (column + 0.5 - LOTS / 2) * BLOCK + (lot % 2 ? 3 : -3),
          z = (row + 0.5 - LOTS / 2) * BLOCK + (lot > 1 ? 3 : -3),
          seed = random(),
          width = 3.6 + random() * 1.9,
          depth = 3.6 + random() * 1.9,
          height = 5 + random() ** 3 * 44;
        list.push(x, z, seed, width, height, depth);
        if (random() > 0.45)
          list.push(x, z, seed, width * 0.6, height * 1.22, depth * 0.6);
      }
  return list;
}

// Every car as lane, start, speed, height, drives-along-z: on the streets, and some flying in the air above them.
function cars() {
  const random = randomFrom(77),
    list = [];
  for (let i = 0; i < CARS; i++) {
    const flying = i % 7 === 0,
      direction = random() < 0.5 ? -1 : 1,
      street = (Math.floor(random() * LOTS) - LOTS / 2) * BLOCK;
    list.push(
      street + direction * 0.8,
      random() * SPAN,
      direction * (flying ? 16 + random() * 14 : 5 + random() * 7),
      flying ? 9 + random() * 16 : 0.35,
      i % 2,
    );
  }
  return list;
}

// The renderer: compiles everything once and draws into its own canvas.
class Arena {
  constructor() {
    this.canvas = document.createElement("canvas");
    this.canvas.className = "arena-canvas";
    const gl = this.canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      powerPreference: "high-performance",
    });
    if (!gl) throw new Error("WebGL 2 is not available");
    this.gl = gl;
    this.hdr = !!(
      gl.getExtension("EXT_color_buffer_float") ||
      gl.getExtension("EXT_color_buffer_half_float")
    );
    this.programs = {
      tower: program(gl, TOWER_VERTEX, TOWER_FRAGMENT),
      street: program(gl, STREET_VERTEX, STREET_FRAGMENT),
      traffic: program(gl, TRAFFIC_VERTEX, TRAFFIC_FRAGMENT),
      window: program(gl, FULL_VERTEX, WINDOW_FRAGMENT),
      hall: program(gl, FULL_VERTEX, HALL_FRAGMENT),
      bright: program(gl, FULL_VERTEX, BRIGHT_FRAGMENT),
      blur: program(gl, FULL_VERTEX, BLUR_FRAGMENT),
      composite: program(gl, FULL_VERTEX, COMPOSITE_FRAGMENT),
    };
    const placed = towers();
    this.towerCount = placed.length / 6;
    this.towerShape = vertices(gl, [
      [boxCorners(), [3, 3], false],
      [placed, [3, 3], true],
    ]);
    this.carShape = vertices(gl, [[cars(), [4, 1], false]]);
    this.fullShape = vertices(gl, [[[-1, -1, 3, -1, -1, 3], [2], false]]);
    this.streetShape = vertices(gl, [
      [[-1, -1, 1, -1, -1, 1, 1, 1], [2], false],
    ]);
    this.step = 0;
    this.time = 0;
    this.accent = [...ACCENTS[0]];
    this.turn = 0;
    this.waves = [];
    this.frame = 0;
    this.scene = CITY;
    this.targets = [];
    this.window = this.drawWindow();
    this.draw = this.draw.bind(this);
    this.canvas.addEventListener("webglcontextlost", () => {
      // iOS can take the graphics memory back; the stage's gradient stays, and the next screen starts a new arena.
      this.stop();
      this.canvas.remove();
      if (arena === this) arena = null;
    });
  }

  // The cathedral's window as a texture with smaller copies, which serve as its soft light.
  drawWindow() {
    const { gl } = this,
      [width, height] = WINDOW_SIZE,
      texture = gl.createTexture(),
      buffer = gl.createFramebuffer(),
      levels = Math.floor(Math.log2(height)) + 1;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA8, width, height);
    for (const [name, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, name, value);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    // prettier-ignore
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    this.pass("window", { buffer, width, height }, {});
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.deleteFramebuffer(buffer);
    return { texture };
  }

  // A colour texture with its framebuffer.
  target(width, height) {
    const { gl } = this,
      texture = gl.createTexture(),
      buffer = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, this.format, width, height);
    for (const [name, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, name, value);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      texture,
      0,
    );
    const made = { texture, buffer, width, height };
    this.targets.push(made);
    return made;
  }

  // Makes every buffer again when the canvas size or the sharpness step changed.
  resize() {
    const { gl, canvas } = this,
      scale = devicePixelRatio * SHARPNESS[this.step],
      width = Math.max(2, Math.round(canvas.clientWidth * scale)),
      height = Math.max(2, Math.round(canvas.clientHeight * scale));
    if (width === this.width && height === this.height) return;
    this.width = canvas.width = width;
    this.height = canvas.height = height;
    this.releaseTargets();
    this.format = this.hdr ? gl.RGBA16F : gl.RGBA8;
    this.smooth = gl.createFramebuffer();
    this.smoothColor = gl.createRenderbuffer();
    this.smoothDepth = gl.createRenderbuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.smooth);
    for (const [storage, format, attachment] of [
      [this.smoothColor, this.format, gl.COLOR_ATTACHMENT0],
      [this.smoothDepth, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT],
    ]) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, storage);
      gl.renderbufferStorageMultisample(
        gl.RENDERBUFFER,
        SAMPLES,
        format,
        width,
        height,
      );
      gl.framebufferRenderbuffer(
        gl.FRAMEBUFFER,
        attachment,
        gl.RENDERBUFFER,
        storage,
      );
    }
    if (
      this.hdr &&
      gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE
    ) {
      // Bright colours cannot be stored here: use ordinary ones.
      this.hdr = false;
      this.width = 0;
      this.resize();
      return;
    }
    const part = (divisor) =>
      this.target(
        Math.max(1, Math.round(width / divisor)),
        Math.max(1, Math.round(height / divisor)),
      );
    this.sharp = part(1);
    this.soft = [part(3), part(3)];
    this.glow = [part(4), part(4)];
    this.wideGlow = [part(12), part(12)];
  }

  releaseTargets() {
    const { gl } = this;
    for (const { texture, buffer } of this.targets) {
      gl.deleteTexture(texture);
      gl.deleteFramebuffer(buffer);
    }
    this.targets = [];
    if (this.smooth) {
      gl.deleteFramebuffer(this.smooth);
      gl.deleteRenderbuffer(this.smoothColor);
      gl.deleteRenderbuffer(this.smoothDepth);
      this.smooth = null;
    }
  }

  // Where the camera is now: hovering and slowly drifting above the plaza.
  camera() {
    const t = this.time,
      tall = this.height > this.width,
      eye = [Math.sin(t * 0.08) * 9, 60 + Math.sin(t * 0.13) * 3, 50],
      target = [Math.sin(t * 0.08) * 3, 0, -4],
      fov = (tall ? 66 : 52) * (Math.PI / 180);
    return {
      eye,
      view: multiply(
        perspective(fov, this.width / this.height, 0.5, 420),
        lookAt(eye, target),
      ),
    };
  }

  // Uses a world program and sets what they all share.
  world(name, camera) {
    const { gl } = this,
      { id, at } = this.programs[name];
    gl.useProgram(id);
    gl.uniformMatrix4fv(at.u_view, false, camera.view);
    gl.uniform3fv(at.u_eye, camera.eye);
    gl.uniform1f(at.u_time, this.time);
    gl.uniform3fv(at.u_accent, this.accent);
    gl.uniform4fv(at.u_waves, this.waveValues());
    return at;
  }

  waveValues() {
    const values = new Float32Array(WAVES * 4);
    this.waves.forEach((wave, index) =>
      values.set(
        [
          wave.z,
          wave.age * WAVE_SPEED,
          wave.power * (1 - wave.age / WAVE_LIFE) ** 2,
          wave.hostile ? 1 : 0,
        ],
        index * 4,
      ),
    );
    return values;
  }

  // One full-screen pass from `images` into `target` (null: the canvas).
  pass(name, target, images, set = () => {}) {
    const { gl } = this,
      { id, at } = this.programs[name];
    gl.bindFramebuffer(gl.FRAMEBUFFER, target?.buffer || null);
    gl.viewport(
      0,
      0,
      target?.width || this.width,
      target?.height || this.height,
    );
    gl.useProgram(id);
    Object.entries(images).forEach(([uniform, image], unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, image.texture);
      gl.uniform1i(at[uniform], unit);
    });
    set(at);
    gl.bindVertexArray(this.fullShape);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // Blurs `source` (the first of the pair, unless given) on both axes, leaving the result in the first.
  blur([image, spare], source = image) {
    const { gl } = this;
    this.pass("blur", spare, { u_image: source }, (at) =>
      gl.uniform2f(at.u_step, 1 / image.width, 0),
    );
    this.pass("blur", image, { u_image: spare }, (at) =>
      gl.uniform2f(at.u_step, 0, 1 / image.height),
    );
  }

  drawTowers(camera, mirror) {
    const { gl } = this;
    gl.uniform1f(this.world("tower", camera).u_mirror, mirror);
    gl.bindVertexArray(this.towerShape);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, this.towerCount);
  }

  // The city, smoothed and copied into this.sharp.
  renderCity() {
    const { gl, width, height } = this,
      camera = this.camera();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.smooth);
    gl.viewport(0, 0, width, height);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.clearColor(...HAZE, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    this.drawTowers(camera, -1);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    this.world("street", camera);
    gl.bindVertexArray(this.streetShape);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disable(gl.BLEND);
    this.drawTowers(camera, 1);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.depthMask(false);
    gl.uniform1f(this.world("traffic", camera).u_pixels, height);
    gl.bindVertexArray(this.carShape);
    gl.drawArrays(gl.POINTS, 0, CARS);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);

    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.smooth);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.sharp.buffer);
    // prettier-ignore
    gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  }

  // The cathedral, traced into this.sharp. A tall screen gets a narrower hall, so its windows stay in view.
  renderHall() {
    const { gl } = this,
      t = this.time,
      tall = this.height > this.width,
      eye = [Math.sin(t * 0.09) * 2.5, 33 + Math.sin(t * 0.13), 25],
      ahead = normalize([-eye[0] * 0.6, -eye[1], -30]),
      right = normalize(cross(ahead, [0, 1, 0])),
      lens = Math.tan((tall ? 36 : 30) * (Math.PI / 180));
    this.pass("hall", this.sharp, { u_window: this.window }, (at) => {
      gl.uniform3fv(at.u_eye, eye);
      gl.uniform3fv(at.u_ahead, ahead);
      gl.uniform3fv(at.u_right, right);
      gl.uniform3fv(at.u_up, cross(right, ahead));
      gl.uniform2f(at.u_lens, (lens * this.width) / this.height, lens);
      gl.uniform1f(at.u_wall, tall ? 15 : 24);
      gl.uniform1f(at.u_time, t);
      gl.uniform3fv(at.u_accent, this.accent);
      gl.uniform4fv(at.u_waves, this.waveValues());
    });
  }

  render() {
    this.resize();
    const { gl } = this,
      city = this.scene === CITY,
      look = city ? CITY_LOOK : HALL_LOOK;
    if (city) this.renderCity();
    else this.renderHall();
    this.blur(this.soft, this.sharp);
    this.blur(this.soft);
    this.pass("bright", this.glow[0], { u_image: this.sharp });
    this.blur(this.glow);
    this.pass("bright", this.wideGlow[0], { u_image: this.glow[0] });
    this.blur(this.wideGlow);
    this.blur(this.wideGlow);
    this.pass(
      "composite",
      null,
      {
        u_image: this.sharp,
        u_soft: this.soft[0],
        u_glow: this.glow[0],
        u_wideGlow: this.wideGlow[0],
      },
      (at) => {
        gl.uniform1f(at.u_exposure, look.exposure);
        gl.uniform1f(at.u_blur, look.blur);
      },
    );
  }

  // Moves time, light and waves on by `seconds`.
  advance(seconds) {
    this.time += seconds;
    const follow = 1 - Math.exp(-seconds * 2.5);
    ACCENTS[this.turn].forEach((value, index) => {
      this.accent[index] += (value - this.accent[index]) * follow;
    });
    for (const wave of this.waves) wave.age += seconds;
    this.waves = this.waves.filter((wave) => wave.age < WAVE_LIFE);
  }

  // Lowers the sharpness when frames are late; returns false when even the lowest is far too slow.
  keepsUp(elapsed) {
    this.slowest = [...(this.slowest || []), elapsed];
    if (this.slowest.length < FRAMES_PER_CHECK) return true;
    const middle = this.slowest.sort((a, b) => a - b)[FRAMES_PER_CHECK >> 1];
    this.slowest = [];
    if (middle < SLOW_FRAME) return true;
    if (this.step < SHARPNESS.length - 1) {
      this.step++;
      return true;
    }
    return middle < HOPELESS_FRAME;
  }

  draw(now) {
    this.frame = 0;
    if (!this.canvas.isConnected) return;
    const elapsed = this.last ? now - this.last : 0;
    this.last = now;
    this.advance(Math.min(elapsed, 100) / 1000);
    this.render();
    if (!elapsed || this.keepsUp(elapsed))
      this.frame = requestAnimationFrame(this.draw);
    else this.still = true;
  }

  start() {
    if (this.frame || this.still) return;
    this.last = 0;
    this.slowest = [];
    this.frame = requestAnimationFrame(this.draw);
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }
}

// Can this device draw the arenas? The first ask builds it; one failure is final for this visit.
export function arenaReady() {
  if (arena) return true;
  if (failed) return false;
  try {
    arena = new Arena();
  } catch (error) {
    failed = true;
    console.warn("The 3D arena is off:", error.message);
  }
  return !!arena;
}

// Puts an arena into a background stage; it moves while setArenaRunning(true).
export function showArena(stage, scene) {
  arena.scene = scene;
  stage.append(arena.canvas);
  arena.render();
}

export function setArenaRunning(running) {
  if (running) arena?.start();
  else arena?.stop();
}

// Whose turn it is: the arena's light turns cyan for you (0) and red for the opponent (1).
export function arenaTurn(player) {
  if (arena) arena.turn = player ? 1 : 0;
}

// A ring of light runs over the floor from a player's side. hostile: a hit on you, in red.
export function arenaWave(player, power, hostile = false) {
  if (!arena) return;
  arena.waves = [
    ...arena.waves.slice(1 - WAVES),
    { z: player ? -OWN_SIDE_Z : OWN_SIDE_Z, age: 0, power, hostile },
  ];
}
