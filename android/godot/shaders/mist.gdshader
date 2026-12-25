// Mist that drifts over the island's floor and gathers towards its edge, in soft drawn layers.
shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never, shadows_disabled;

uniform float size = 15.0;
uniform vec3 color : source_color = vec3(0.62, 0.5, 1.0);

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
	vec2 cell = floor(p);
	vec2 f = smoothstep(0.0, 1.0, fract(p));
	return mix(mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x), mix(hash(cell + vec2(0.0, 1.0)), hash(cell + 1.0), f.x), f.y);
}

void fragment() {
	vec2 at = (UV - 0.5) * size * 2.0;
	float far = length(at);
	vec2 drift = vec2(TIME * 0.12, TIME * 0.05);
	float body = noise(at * 0.35 + drift) * 0.6 + noise(at * 0.8 - drift * 1.4) * 0.4;
	float near_edge = smoothstep(8.0, 14.0, far) * smoothstep(size, size - 2.0, far);
	ALBEDO = color;
	ALPHA = smoothstep(0.42, 0.75, body) * near_edge * 0.3;
}
