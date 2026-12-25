// A card is destroyed: a white burst with a torn edge runs over the table and breaks up into lightning.
shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled;

uniform vec4 tint : source_color = vec4(1.0);
uniform float age = 0.0;
uniform float seed = 0.0;
uniform float white = 1.0; // how white the burst is; without, it keeps its colour

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
	vec2 cell = floor(p);
	vec2 f = smoothstep(0.0, 1.0, fract(p));
	return mix(mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x), mix(hash(cell + vec2(0.0, 1.0)), hash(cell + 1.0), f.x), f.y);
}

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float far = length(p);
	vec2 way = p / max(far, 0.001);
	float torn = noise(way * 4.0 + seed) * 0.6 + noise(way * 11.0 + seed + age * 5.0) * 0.4;
	float run = 1.0 - pow(1.0 - age, 3.0);
	float edge = run * 0.86 + (torn - 0.5) * 0.24;
	// The burst is full at first and hollows out from its middle.
	float hollow = smoothstep(0.12, 0.6, age) * edge;
	float body = smoothstep(edge, edge - 0.06, far) * smoothstep(hollow - 0.22, hollow, far);
	float bolt = exp(-abs(far - edge + 0.03) * mix(26.0, 90.0, age)) * smoothstep(0.35, 0.62, noise(way * 7.0 + seed + floor(age * 12.0)));
	float fade = 1.0 - smoothstep(0.35, 1.0, age);
	float glow = exp(-far * 3.0) * (1.0 - age);
	ALBEDO = mix(tint.rgb * 1.6, vec3(2.0), clamp(body * white + bolt, 0.0, 1.0));
	ALPHA = clamp((body * fade * (1.0 - age * 0.7) + bolt * (1.0 - age) * 1.4 + glow * 0.6), 0.0, 1.0) * smoothstep(1.0, 0.9, far) * tint.a;
}
