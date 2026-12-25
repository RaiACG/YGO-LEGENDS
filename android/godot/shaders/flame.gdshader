// A flame that always faces the camera: rising noise inside the shape of a drop.
shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled;

uniform float phase = 0.0;
uniform vec3 color : source_color = vec3(1.0, 0.3, 0.1);

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
	vec2 cell = floor(p);
	vec2 f = smoothstep(0.0, 1.0, fract(p));
	return mix(mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x), mix(hash(cell + vec2(0.0, 1.0)), hash(cell + 1.0), f.x), f.y);
}

void vertex() {
	mat4 turned = mat4(INV_VIEW_MATRIX[0], INV_VIEW_MATRIX[1], INV_VIEW_MATRIX[2], MODEL_MATRIX[3]);
	MODELVIEW_MATRIX = VIEW_MATRIX * turned;
}

void fragment() {
	vec2 at = vec2(UV.x - 0.5, 1.0 - UV.y);
	float time = TIME * 1.9 + phase;
	float rise = noise(vec2(UV.x * 5.0 + phase, at.y * 3.2 - time)) * 0.65 + noise(vec2(UV.x * 11.0, at.y * 7.0 - time * 1.8)) * 0.35;
	at.x += (rise - 0.5) * 0.34 * at.y;
	float width = 0.34 * sqrt(clamp(at.y * 5.0, 0.0, 1.0)) * pow(1.0 - at.y, 0.75);
	float body = smoothstep(0.0, 0.16, width - abs(at.x) - rise * 0.1 * (0.4 + at.y));
	// Two clear tones, like drawn fire: a bright heart in a deep outer flame.
	float heart = smoothstep(0.45, 0.6, body * (1.0 - at.y * 0.9));
	vec3 fire = mix(color, mix(color, vec3(1.0), 0.75) * 1.5, heart);
	float halo = exp(-length((UV - vec2(0.5, 0.72)) * vec2(1.0, 1.2)) * 7.0) * smoothstep(0.5, 0.3, abs(UV.x - 0.5));
	ALBEDO = fire * body * (1.0 - at.y * 0.5) + color * halo * 0.35;
}
