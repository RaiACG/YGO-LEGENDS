// The sky over the temple: the last light over the horizon behind the table, night and stars above.
shader_type spatial;
render_mode unshaded, cull_front, depth_draw_never, shadows_disabled, fog_disabled;

uniform vec3 night : source_color = vec3(0.03, 0.05, 0.16);
uniform vec3 violet : source_color = vec3(0.26, 0.13, 0.32);
uniform vec3 ember : source_color = vec3(1.0, 0.48, 0.18);
uniform float strength = 1.0;

varying vec3 way;

float hash(vec3 p) {
	return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
}

void vertex() {
	way = normalize(VERTEX);
}

void fragment() {
	vec3 to = normalize(way);
	float ahead = 0.5 - 0.5 * to.z;
	float high = max(to.y, 0.0);
	vec3 color = mix(violet, night, smoothstep(0.05, 0.6, high));
	color = mix(color, ember, exp(-high * 8.0) * ahead * ahead * 0.85);
	// The sun has just gone; its glow stands in the middle of the horizon.
	color += ember * exp(-length(to.xy * vec2(1.6, 2.6)) * 3.2) * step(to.z, 0.0) * 0.9;
	vec3 cell = floor(to * 90.0);
	float star = step(0.992, hash(cell)) * smoothstep(0.35, 0.05, length(fract(to * 90.0) - 0.5));
	color += star * smoothstep(0.15, 0.5, high) * (0.6 + 0.4 * sin(TIME * 2.0 + hash(cell + 1.0) * 40.0));
	ALBEDO = color * strength;
}
