// A current that shoots along its length (age 0 to 1): flames, water, a beam or darkness, by its settings.
shader_type spatial;
render_mode unshaded, blend_premul_alpha, cull_disabled, depth_draw_never, depth_test_disabled, shadows_disabled;

uniform vec4 tint : source_color = vec4(1.0);
uniform vec4 heart : source_color = vec4(1.0); // the colour of its middle
uniform float age = 0.0;
uniform float ragged = 0.3; // how much its edges are torn
uniform float wave = 0.0; // how far it swings to the sides
uniform float strands = 0.0; // 1: two currents wound around each other
uniform float dark = 0.0; // 1: it swallows the light behind it

const float ARRIVES = 0.35; // the age at which its head reaches the target
const float LEAVES = 0.55; // and at which its tail starts to follow

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
	vec2 cell = floor(p);
	vec2 f = smoothstep(0.0, 1.0, fract(p));
	return mix(mix(hash(cell), hash(cell + vec2(1, 0)), f.x), mix(hash(cell + vec2(0, 1)), hash(cell + vec2(1, 1)), f.x), f.y);
}

void fragment() {
	float x = UV.x;
	float y = UV.y * 2.0 - 1.0;
	float torn = noise(vec2(x * 9.0 - age * 26.0, y * 3.0)) * 0.6 + noise(vec2(x * 22.0 - age * 48.0, y * 7.0)) * 0.4;
	float swing = sin(x * 15.0 - age * 24.0) * wave * smoothstep(0.0, 0.15, x);
	float off = mix(abs(y - swing), min(abs(y - swing), abs(y + swing)), strands);
	float head = min(age / ARRIVES, 1.0) * 1.05;
	float tail = smoothstep(LEAVES, 1.0, age) * 1.1;
	float body = smoothstep(head, head - 0.1, x) * smoothstep(tail - 0.12, tail + 0.06, x);
	float thick = mix(0.3, 0.5, x) * mix(1.0, 0.45, strands) * mix(1.0, torn * 1.7, ragged) * mix(0.4, 1.0, body);
	float light = smoothstep(thick, 0.0, off) * body;
	float core = smoothstep(thick * 0.45, 0.0, off) * body;
	float ends = smoothstep(1.0, 0.8, abs(y)) * smoothstep(0.0, 0.03, x) * smoothstep(1.0, 0.95, x);
	vec3 color = tint.rgb * light * 1.9 + heart.rgb * core * mix(1.8, 0.0, dark);
	// The dark one has a black heart with a glowing rim.
	color *= mix(1.0, 1.0 - core, dark);
	ALBEDO = color * ends * tint.a;
	ALPHA = clamp(core * 1.3, 0.0, 1.0) * mix(0.25, 1.0, dark) * ends * tint.a;
}
