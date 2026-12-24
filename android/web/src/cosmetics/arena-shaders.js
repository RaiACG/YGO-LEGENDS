// GLSL (WebGL 2) for the Omega look's 3D duel arenas (arena-scene.js): the night city (towers, wet street,
// traffic lights), the cathedral, and the glow passes. Every colour is linear light; COMPOSITE tone-maps it for the screen.

// Uniforms and helpers of every pass that draws the world.
const WORLD = `#version 300 es
precision highp float;
uniform mat4 u_view;
uniform vec3 u_eye;
uniform float u_time;
uniform vec3 u_accent;   // light of the player whose turn it is
uniform vec4 u_waves[4]; // shockwaves: start z, radius, strength, 1 when it hits you
const float SPAN = 320.0; // the city repeats after this many units
const vec3 HAZE = vec3(0.005, 0.012, 0.034);
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wrapZ(float z) { return mod(z - u_eye.z + SPAN * 0.5, SPAN) - SPAN * 0.5 + u_eye.z; }
vec3 waveLight(vec2 p) {
  vec3 light = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    float ring = abs(length(p - vec2(0.0, u_waves[i].x)) - u_waves[i].y);
    light += mix(vec3(0.0, 0.9, 1.0), vec3(1.0, 0.10, 0.16), u_waves[i].w)
      * u_waves[i].z * 0.55 * exp(-ring * ring * 0.35);
  }
  return light;
}
vec3 haze(vec3 color, vec3 world) {
  float amount = 1.0 - exp(-pow(distance(world, u_eye) * 0.0085, 2.0));
  return mix(color, HAZE + u_accent * 0.018, amount);
}
`;

// Instanced boxes. a_place: x, z, seed; a_size: width, height, depth. u_mirror -1 draws the street's reflection.
export const TOWER_VERTEX = `${WORLD}
layout(location = 0) in vec3 a_corner;
layout(location = 1) in vec3 a_normal;
layout(location = 2) in vec3 a_place;
layout(location = 3) in vec3 a_size;
uniform float u_mirror;
out vec3 v_world;
out vec3 v_local;
flat out vec3 v_normal;
flat out vec3 v_size;
flat out float v_seed;
void main() {
  vec3 size = a_size;
  float z = wrapZ(a_place.y);
  // Low roofs around the board, tall towers further out.
  float plaza = smoothstep(14.0, 70.0, length(vec2(a_place.x, z)));
  size.y *= 0.14 + 0.86 * plaza;
  v_local = a_corner * size;
  v_world = v_local + vec3(a_place.x, 0.0, z);
  v_normal = a_normal;
  v_size = size;
  v_seed = a_place.z;
  gl_Position = u_view * vec4(v_world * vec3(1.0, u_mirror, 1.0), 1.0);
}`;

export const TOWER_FRAGMENT = `${WORLD}
in vec3 v_world;
in vec3 v_local;
flat in vec3 v_normal;
flat in vec3 v_size;
flat in float v_seed;
uniform float u_mirror;
out vec4 color;
const vec3 CYAN = vec3(0.05, 0.75, 1.0);
const vec3 AMBER = vec3(1.0, 0.52, 0.16);
const vec3 VIOLET = vec3(0.50, 0.22, 1.0);
void main() {
  bool roof = v_normal.y > 0.5;
  float across = abs(v_normal.x) > 0.5 ? v_local.z : v_local.x;
  float wide = abs(v_normal.x) > 0.5 ? v_size.z : v_size.x;
  vec3 neon = v_seed < 0.55 ? CYAN : v_seed < 0.8 ? VIOLET : AMBER;
  float facing = 0.5 + 0.5 * dot(v_normal, normalize(vec3(0.5, 0.7, 0.4)));
  vec3 lit = vec3(0.007, 0.011, 0.024) * (0.4 + facing);
  // Distance to the face's border, for the neon edge.
  vec2 face = roof ? v_local.xz : vec2(across, v_local.y - v_size.y * 0.5);
  vec2 half_ = roof ? v_size.xz * 0.5 : vec2(wide, v_size.y) * 0.5;
  vec2 rim = half_ - abs(face);
  float soft = max(fwidth(face.x) + fwidth(face.y), 0.001);
  if (roof) {
    float edge = 1.0 - smoothstep(0.10, 0.10 + soft, min(rim.x, rim.y));
    neon *= step(0.4, fract(v_seed * 29.3)) * 0.85 + 0.15;
    lit += neon * edge * 1.5;
    // A helipad ring or vents on the roof, so the city reads from above.
    float pad = abs(length(face) - min(half_.x, half_.y) * 0.5);
    lit += neon * (1.0 - smoothstep(0.06, 0.06 + soft, pad)) * step(0.62, fract(v_seed * 7.3)) * 0.9;
    vec2 vent = step(0.55, fract(face * 0.9 + v_seed));
    lit += vec3(0.014, 0.020, 0.034) * vent.x * vent.y;
  } else {
    // Windows: a lit pattern per cell; far away the cells blend into their average, so nothing flickers.
    vec2 cell = vec2(across * 1.5, v_local.y * 1.1);
    vec2 id = floor(cell);
    vec2 inside = fract(cell);
    float glass = step(0.18, inside.x) * step(inside.x, 0.82) * step(0.25, inside.y) * step(inside.y, 0.8);
    float roll = hash(id + v_seed * 91.0);
    float on = step(0.66, roll) * (0.75 + 0.25 * sin(u_time * 0.6 + roll * 90.0));
    vec3 warm = mix(vec3(0.35, 0.65, 1.0), AMBER, step(0.88, roll));
    float blend = smoothstep(0.4, 1.3, max(fwidth(cell.x), fwidth(cell.y)));
    lit += warm * mix(glass * on * 0.75, 0.11, blend);
    float strip = 1.0 - smoothstep(0.07, 0.07 + soft, rim.x);
    float climb = smoothstep(0.85, 1.0, sin(v_local.y * 0.35 - u_time * 1.6 + v_seed * 40.0));
    lit += neon * strip * (0.35 + 2.2 * climb) * step(0.45, fract(v_seed * 13.7));
    lit += u_accent * exp(-v_local.y * 0.5) * 0.22;
  }
  lit += waveLight(v_world.xz) * (roof ? 0.5 : 0.35 + 0.5 * facing);
  color = vec4(haze(lit, v_world), 1.0);
}`;

export const STREET_VERTEX = `${WORLD}
layout(location = 0) in vec2 a_corner;
out vec3 v_world;
void main() {
  v_world = vec3(a_corner.x * 260.0, 0.0, u_eye.z + a_corner.y * 260.0);
  gl_Position = u_view * vec4(v_world, 1.0);
}`;

// The wet street over the mirrored city: alpha is how much of the reflection it hides.
export const STREET_FRAGMENT = `${WORLD}
in vec3 v_world;
out vec4 color;
const float BLOCK = 16.0;
void main() {
  vec2 p = v_world.xz;
  vec2 lane = abs(fract(p / BLOCK + 0.5) - 0.5) * BLOCK;
  float road = 1.0 - smoothstep(1.7, 1.9, min(lane.x, lane.y));
  float soft = max(fwidth(p.x) + fwidth(p.y), 0.01);
  float kerb = 1.0 - smoothstep(0.05, 0.05 + soft, abs(min(lane.x, lane.y) - 1.9));
  float puddle = hash(floor(p * 0.5)) * 0.10;
  vec3 lit = mix(vec3(0.010, 0.014, 0.026), vec3(0.005, 0.008, 0.016), road);
  lit += (vec3(0.03, 0.35, 0.55) + u_accent * 0.4) * kerb * 0.6;
  lit += waveLight(p) * 0.9;
  float fresnel = pow(1.0 - clamp(normalize(u_eye - v_world).y, 0.0, 1.0), 2.0);
  color = vec4(haze(lit, v_world), clamp(0.80 - road * 0.18 - puddle - fresnel * 0.35, 0.3, 1.0));
}`;

// Cars as additive points on the street grid and in the air; a_car: lane, start, speed, height.
export const TRAFFIC_VERTEX = `${WORLD}
layout(location = 0) in vec4 a_car;
layout(location = 1) in float a_along; // 1: drives along z, 0: along x
uniform float u_pixels;
out vec3 v_light;
void main() {
  float travel = mod(a_car.y + u_time * a_car.z + 160.0, SPAN) - 160.0;
  vec3 world = a_along > 0.5
    ? vec3(a_car.x, a_car.w, wrapZ(travel))
    : vec3(travel, a_car.w, wrapZ(a_car.x));
  gl_Position = u_view * vec4(world, 1.0);
  gl_PointSize = clamp(u_pixels * 0.55 / gl_Position.w, 1.5, 26.0);
  float fade = exp(-pow(distance(world, u_eye) * 0.0085, 2.0));
  v_light = (a_car.w > 1.0 ? vec3(0.1, 0.9, 1.2) : a_car.z > 0.0 ? vec3(1.3, 1.1, 0.8) : vec3(1.5, 0.10, 0.08)) * fade;
}`;

export const TRAFFIC_FRAGMENT = `#version 300 es
precision highp float;
in vec3 v_light;
out vec4 color;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  color = vec4(v_light * pow(max(1.0 - d, 0.0), 2.0) * 1.6, 0.0);
}`;

// One triangle over the whole target.
export const FULL_VERTEX = `#version 300 es
layout(location = 0) in vec2 a_corner;
out vec2 v_uv;
void main() {
  v_uv = a_corner * 0.5 + 0.5;
  gl_Position = vec4(a_corner, 0.0, 1.0);
}`;

// One stained-glass window, drawn once into a texture: a pointed arch with a rose above coloured panes. Alpha is 0 on
// the stone around it.
export const WINDOW_FRAGMENT = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 color;
vec2 hash2(vec2 p) {
  return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
}
vec3 pane(float pick) {
  return pick < 0.22 ? vec3(1.0, 0.62, 0.16)
    : pick < 0.42 ? vec3(0.10, 0.62, 1.0)
    : pick < 0.58 ? vec3(0.95, 0.12, 0.20)
    : pick < 0.72 ? vec3(0.12, 0.85, 0.52)
    : pick < 0.84 ? vec3(0.55, 0.22, 1.0)
    : vec3(1.0, 0.93, 0.78);
}
void main() {
  // Units: the window is 1 wide and 3 high.
  vec2 p = vec2(v_uv.x - 0.5, v_uv.y * 3.0);
  const float SPRING = 2.15;
  float x = abs(p.x);
  float arch = p.y < SPRING ? 0.42 - x : 0.84 - length(vec2(x + 0.42, p.y - SPRING));
  arch = min(arch, p.y - 0.08);
  vec2 mirrored = vec2(x, p.y); // both halves carry the same panes
  vec2 cell = mirrored * vec2(7.0, 5.0);
  float first = 9.0, second = 9.0, pick = 0.0;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
    vec2 id = floor(cell) + vec2(i, j);
    vec2 spot = hash2(id);
    float d = length(id + spot - cell);
    if (d < first) { second = first; first = d; pick = spot.x * 0.6 + spot.y * 0.4; }
    else second = min(second, d);
  }
  float lead = smoothstep(0.05, 0.12, second - first);
  vec3 glass = pane(fract(pick * 3.7));
  vec2 centre = p - vec2(0.0, SPRING + 0.02);
  float radius = length(centre);
  if (radius < 0.33) {
    float petal = atan(centre.y, centre.x) * 8.0 / 6.28318;
    glass = pane(fract(floor(petal) * 0.5 + (radius > 0.18 ? 0.05 : 0.3)));
    lead = smoothstep(0.03, 0.09, abs(fract(petal) - 0.5) * -2.0 + 1.0) * smoothstep(0.008, 0.02, abs(radius - 0.18));
  }
  lead *= smoothstep(0.012, 0.028, abs(radius - 0.33));
  lead *= smoothstep(0.012, 0.03, abs(x - 0.0) + step(SPRING - 0.33, p.y));
  float inside = smoothstep(0.0, 0.012, arch);
  float glow = 0.75 + 0.35 * sin(p.y * 2.1 + 0.8);
  color = vec4(glass * lead * inside * glow * smoothstep(0.0, 0.035, arch), inside);
}`;

// The cathedral, traced per pixel: a polished floor between two leaning walls of windows, with light falling through
// them. u_window is the texture above.
export const HALL_FRAGMENT = `${WORLD}
in vec2 v_uv;
uniform sampler2D u_window;
uniform vec3 u_right;
uniform vec3 u_up;
uniform vec3 u_ahead;
uniform vec2 u_lens; // tangent of half the view, across and up
uniform float u_wall; // from the middle of the hall to a wall's foot
out vec4 color;
const float LEAN = 0.62;    // how far a wall leans out per unit of height
const float BAY = 12.0;     // one window and its column
const float SILL = 2.0;
const float TALL = 27.0;
const int SHAFT_STEPS = 14;
// The light of the wall on side s where it is hit at height y and depth z; lod softens it.
vec4 windowAt(float y, float z, float lod) {
  float along = z / BAY;
  vec2 uv = vec2(fract(along) * 1.28 - 0.14, (y - SILL) / TALL);
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
  float shimmer = 0.85 + 0.15 * sin(u_time * 0.5 + floor(along) * 2.4);
  return textureLod(u_window, uv, lod) * shimmer;
}
// Window light arriving at a point in the hall, from both sides.
vec3 lightAt(vec3 p, float lod) {
  vec3 sum = vec3(0.0);
  for (float s = -1.0; s <= 1.0; s += 2.0) {
    // Follow the slanting light back to the wall.
    float reach = (u_wall + LEAN * p.y - s * p.x) / (1.0 - LEAN * 0.55);
    sum += windowAt(p.y + reach * 0.55, p.z + reach * 0.16, lod).rgb * exp(-reach * 0.035);
  }
  return sum;
}
vec3 wallColor(vec3 p, float lod) {
  vec4 glass = windowAt(p.y, p.z, lod);
  float bay = abs(fract(p.z / BAY) - 0.5);
  float column = smoothstep(0.455, 0.47, bay);
  vec3 stone = vec3(0.012, 0.014, 0.024) + vec3(0.020, 0.022, 0.034) * column;
  stone += u_accent * 0.05 * exp(-p.y * 0.25);
  float line = 1.0 - smoothstep(0.0, 0.004, abs(bay - 0.455));
  stone += vec3(0.75, 0.52, 0.20) * line * 0.22;
  return mix(stone, glass.rgb * 0.95, glass.a);
}
// Where a ray meets the walls: distance, or a huge number.
float wallHit(vec3 from, vec3 ray) {
  float best = 1e5;
  for (float s = -1.0; s <= 1.0; s += 2.0) {
    float t = (s * (u_wall + LEAN * from.y) - from.x) / (ray.x - s * LEAN * ray.y);
    if (t > 0.01 && t < best && from.y + ray.y * t > -0.01) best = t;
  }
  return best;
}
void main() {
  vec2 screen = (v_uv * 2.0 - 1.0) * u_lens;
  vec3 ray = normalize(u_ahead + u_right * screen.x + u_up * screen.y);
  float wall = wallHit(u_eye, ray);
  float ground = ray.y < -0.0001 ? -u_eye.y / ray.y : 1e5;
  float far = min(min(wall, ground), 220.0);
  vec3 p = u_eye + ray * far;
  vec3 lit = vec3(0.0);
  if (ground < wall) {
    // Polished tiles with inlaid lines, the light patches from the windows, and a soft mirror of the walls.
    vec2 tile = abs(fract(p.xz / 4.0) - 0.5) * 4.0;
    float soft = max(fwidth(p.x) + fwidth(p.z), 0.01);
    float joint = 1.0 - smoothstep(0.02, 0.02 + soft, min(2.0 - tile.x, 2.0 - tile.y));
    float inlay = 1.0 - smoothstep(0.10, 0.10 + soft, abs(abs(p.x) - u_wall * 0.86));
    float ringed = length(p.xz);
    float rings = 1.0 - smoothstep(0.06, 0.06 + soft, min(abs(ringed - 9.0), abs(ringed - 9.7)));
    lit = vec3(0.010, 0.012, 0.021) * (0.8 + 0.4 * hash(floor(p.xz / 4.0)));
    lit += vec3(0.018, 0.020, 0.032) * joint;
    lit += vec3(0.80, 0.55, 0.22) * (inlay * 0.35 + rings * 0.14);
    lit += lightAt(p, 5.5) * 0.09;
    vec3 bounce = ray * vec3(1.0, -1.0, 1.0);
    float up = wallHit(p, bounce);
    if (up < 1e4) lit += wallColor(p + bounce * up, 3.5) * (0.025 + 0.45 * pow(1.0 + ray.y, 3.0));
    lit += waveLight(p.xz) * 0.30;
  } else {
    // The wall is hit once per side; the seam at its foot stays dark.
    lit = wallColor(p, 0.0) * smoothstep(0.0, 1.2, p.y);
    lit += waveLight(p.xz) * 0.10;
  }
  lit = mix(vec3(0.004, 0.006, 0.014), lit, exp(-pow(far * 0.011, 2.0)));
  // Shafts of coloured light in the air, softened by a different start for each pixel.
  float start = hash(gl_FragCoord.xy);
  vec3 air = vec3(0.0);
  for (int i = 0; i < SHAFT_STEPS; i++)
    air += lightAt(u_eye + ray * far * (float(i) + start) / float(SHAFT_STEPS), 5.0);
  lit += air / float(SHAFT_STEPS) * min(far, 90.0) * 0.0045;
  // Dust drifting in the light.
  vec2 speck = v_uv * vec2(38.0, 54.0) + vec2(sin(u_time * 0.12), -u_time * 0.35);
  vec2 spot = vec2(hash(floor(speck)), hash(floor(speck) + 9.0)) * 0.6 + 0.2;
  float dust = 1.0 - smoothstep(0.0, 0.05, length(fract(speck) - spot));
  lit += (air / float(SHAFT_STEPS) + 0.02) * dust * step(0.72, hash(floor(speck) + 4.0)) * 1.6;
  color = vec4(lit, 1.0);
}`;

// Glow: keep the bright parts, blur them on two axes, add them back.
export const BRIGHT_FRAGMENT = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_image;
out vec4 color;
void main() {
  vec3 c = texture(u_image, v_uv).rgb;
  float level = max(c.r, max(c.g, c.b));
  color = vec4(min(c * smoothstep(0.22, 0.75, level), 6.0), 1.0);
}`;

export const BLUR_FRAGMENT = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_image;
uniform vec2 u_step;
out vec4 color;
void main() {
  vec3 sum = texture(u_image, v_uv).rgb * 0.227;
  sum += (texture(u_image, v_uv + u_step * 1.385).rgb + texture(u_image, v_uv - u_step * 1.385).rgb) * 0.316;
  sum += (texture(u_image, v_uv + u_step * 3.231).rgb + texture(u_image, v_uv - u_step * 3.231).rgb) * 0.0703;
  color = vec4(sum, 1.0);
}`;

export const COMPOSITE_FRAGMENT = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_image;
uniform sampler2D u_glow;
uniform sampler2D u_wideGlow;
uniform sampler2D u_soft;
uniform float u_blur; // how far out of focus: 0 sharp, 1 soft
uniform float u_exposure;
out vec4 color;
void main() {
  vec3 c = mix(texture(u_image, v_uv).rgb, texture(u_soft, v_uv).rgb, u_blur);
  c += texture(u_glow, v_uv).rgb * 0.75 + texture(u_wideGlow, v_uv).rgb * 0.9;
  c *= u_exposure * (1.0 - 0.55 * pow(length(v_uv - 0.5) * 1.25, 2.4));
  c = clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0);
  c = pow(c, vec3(1.0 / 2.2));
  // A grain below one step of colour hides banding in the dark sky.
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  color = vec4(c, 1.0);
}`;
