// The hall's floor: polished black stone that mirrors the stained-glass windows, with their coloured light falling
// across it.
shader_type spatial;
render_mode unshaded;

#include "res://shaders/glass.gdshaderinc"

uniform float wall = 13.0;
uniform float end_wall = 27.0;
uniform float glare = 0.0;
varying vec3 world;

void vertex() {
	world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

// The windows as seen along a ray from the floor: side walls, then the great window at the far end.
vec3 mirrored(vec3 from, vec3 ray) {
	float side = sign(ray.x) * wall;
	float to_side = (side - from.x) / (abs(ray.x) < 0.001 ? 0.001 : ray.x);
	float to_end = (-end_wall - from.z) / min(ray.z, -0.001);
	if (to_side < to_end) {
		vec3 hit = from + ray * to_side;
		float bay = floor((hit.z + end_wall) / 6.5);
		float along = fract((hit.z + end_wall) / 6.5);
		vec2 uv = vec2((along - 0.5) * 6.5 / 3.6 + 0.5, (hit.y - 1.5) / 13.0);
		return stained_glass(uv, vec2(7.0, 20.0), bay + sign(ray.x) * 9.0, TIME);
	}
	vec3 hit = from + ray * to_end;
	return stained_glass(vec2(hit.x / 9.0 + 0.5, (hit.y - 1.0) / 17.0), vec2(18.0, 27.0), 40.0, TIME);
}

void fragment() {
	vec2 p = world.xz;
	vec2 tile = floor(p / 2.6);
	vec2 inside = abs(fract(p / 2.6) - 0.5);
	float edge = max(inside.x, inside.y);
	float w = fwidth(p.x / 2.6) + 0.004;
	float seam = smoothstep(0.5 - w * 2.0, 0.5, edge);
	vec3 stone = vec3(0.012, 0.015, 0.027) * (0.75 + 0.6 * hash(tile));
	// Each tile lies a hair differently, which breaks the mirror image up like real stone.
	vec2 tilt = (vec2(hash(tile), hash(tile + 3.1)) - 0.5) * 0.05;
	vec3 view = normalize(world - CAMERA_POSITION_WORLD);
	vec3 ray = reflect(view, normalize(vec3(tilt.x, 1.0, tilt.y)));
	float shine = 0.16 + 0.84 * pow(1.0 - max(-view.y, 0.0), 3.0);
	vec3 image = mirrored(world, ray) * shine;
	// Light through the left windows, lying slanted over the stone.
	vec2 fall = vec2((p.y + p.x * 0.45 + end_wall) / 6.5, (p.x + 11.0) / 19.0);
	vec3 pool = stained_glass(vec2((fract(fall.x) - 0.5) * 1.7 + 0.5, fall.y), vec2(7.0, 11.0), floor(fall.x) + 3.0, TIME);
	pool *= smoothstep(1.0, 0.1, fall.y) * 0.26;
	ALBEDO = (stone + image * 0.75 + pool) * (1.0 - seam * 0.75) * (1.0 + glare);
	float away = length(p - vec2(0.0, -2.0));
	ALBEDO = mix(ALBEDO, vec3(0.012, 0.018, 0.045), smoothstep(12.0, 34.0, away));
}
