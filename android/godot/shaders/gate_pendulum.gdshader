// The gate of a Pendulum Summon: a crystal swings between two columns of light, one for each Pendulum Scale, and draws a
// ring in the sky that lets the monsters fall through.
shader_type canvas_item;

#include "res://shaders/gate.gdshaderinc"

const vec3 BLUE = vec3(0.12, 0.42, 1.0);
const vec3 RED = vec3(1.0, 0.16, 0.2);
const vec3 GREEN = vec3(0.3, 1.0, 0.75);
const vec2 PIVOT = vec2(0.0, -1.25);
const float CORD = 1.5;
const float SWING = 0.52; // the widest angle
const float SWINGS = 2.5; // half swings in the whole scene
const int TRAIL = 7;

vec2 bob(float when) {
	float angle = SWING * cos(when * PI * SWINGS);
	return PIVOT + vec2(sin(angle), cos(angle)) * CORD;
}

void fragment() {
	vec2 p = gate_place(UV);
	float wide = max(size.x, size.y) / min(size.x, size.y);
	float beside = size.x > size.y ? wide * 0.66 : 0.68;
	// A night sky with slow light in it.
	vec3 color = mix(vec3(0.02, 0.015, 0.09), vec3(0.05, 0.03, 0.2), UV.y);
	vec3 side_tint = mix(BLUE, RED, smoothstep(-0.7, 0.7, p.x));
	float veil = cloud(vec2(p.x * 0.5 + age * 0.12, p.y * 0.05 + age * 0.2)) * cloud(vec2(p.x * 0.3, p.y * 0.2 - age * 0.3) + 0.4);
	color += side_tint * smoothstep(0.1, 0.6, veil) * 0.45;
	vec2 grid = p * 22.0 + vec2(0.0, age * -1.5);
	float chance = hash(dot(floor(grid), vec2(1.0, 57.0)));
	color += vec3(0.8, 0.85, 1.0) * smoothstep(0.25, 0.0, length(fract(grid) - 0.5 - 0.3 * vec2(sin(chance * 900.0), cos(chance * 700.0)))) * step(0.9, chance) * (0.5 + 0.5 * sin(chance * 80.0 + age * 25.0));
	// The two columns.
	for (float i = -1.0; i < 2.0; i += 2.0) {
		vec3 tint = i < 0.0 ? BLUE : RED;
		float off = p.x - i * beside;
		float grown = smoothstep(0.02, 0.22, age);
		float body = smoothstep(0.24 * grown + 0.001, 0.0, abs(off));
		float flow = cloud(vec2(off * 1.6, p.y * 0.22 + age * 1.6));
		color += tint * body * (0.5 + 2.4 * flow * flow) * grown + tint * glow(abs(off) - 0.24 * grown, 0.008) * 0.6 * grown;
	}
	// The ring in the sky that the crystal's light draws.
	vec2 sky = (p - vec2(0.0, -0.46)) * vec2(1.0, 2.1);
	float around = atan(sky.y, sky.x) / TAU + 0.5;
	float drawn = smoothstep(0.2, 0.62, age) * 1.06;
	float ring = length(sky) - 0.62;
	float marks = step(0.45, fract(around * 40.0 + age * 3.0)) * smoothstep(0.035, 0.02, abs(ring + 0.09));
	float there = smoothstep(drawn, drawn - 0.03, around);
	// Until the ring closes, its beginning fades in, or a line would show there.
	there *= mix(smoothstep(0.0, 0.03, around), 1.0, smoothstep(0.95, 1.06, drawn));
	vec3 ring_tint = mix(GREEN, vec3(1.0), 0.35);
	color += ring_tint * (glow(ring, 0.012) * 0.6 + marks * 0.8) * there;
	color += GREEN * smoothstep(0.0, -0.6, ring) * smoothstep(0.55, 0.8, age) * (0.6 + 0.8 * cloud(sky * 0.5 + age));
	// The crystal with its trail.
	for (int i = TRAIL; i >= 0; i--) {
		vec2 at = bob(age - float(i) * 0.012);
		vec2 way = normalize(at - PIVOT);
		vec2 local = p - at;
		vec2 own = vec2(dot(local, vec2(way.y, -way.x)), dot(local, way));
		float shape = abs(own.x) / 0.11 + abs(own.y) / (own.y > 0.0 ? 0.3 : 0.15) - 1.0;
		float body = smoothstep(0.05, -0.05, shape);
		float fade = pow(1.0 - float(i) / float(TRAIL + 1), 2.0);
		color += mix(GREEN, vec3(1.0), 0.3) * exp(-max(shape, 0.0) * 1.6) * fade * 0.3;
		if (i == 0) {
			// Its facets.
			float facet = own.x > 0.0 ? 0.65 : 1.0;
			facet *= own.y > 0.0 ? 0.9 : 1.25;
			color = mix(color, mix(vec3(0.05, 0.9, 0.8), vec3(1.6, 1.9, 1.8), facet * facet * 0.7), body);
			float cord = abs(own.x) + step(-0.08, own.y) * 9.0;
			color += ring_tint * (smoothstep(0.008, 0.002, cord) + 0.15 * exp(-cord * 40.0)) * 0.9;
		}
	}
	// Lights fall through the ring.
	for (float i = 0.0; i < 5.0; i++) {
		float when = 0.6 + i * 0.045;
		float fallen = clamp((age - when) / 0.2, 0.0, 1.0);
		vec2 from = vec2((i - 2.0) * 0.16, -0.46);
		vec2 to = vec2((i - 2.0) * 0.55, 1.4);
		vec2 way = normalize(to - from);
		vec2 local = p - mix(from, to, fallen * fallen);
		float behind = dot(local, -way);
		float off = abs(dot(local, vec2(way.y, -way.x)));
		float tail = step(0.0, behind) * exp(-behind * 2.6) * exp(-off * 34.0) + exp(-length(local) * 16.0);
		color += mix(GREEN, vec3(1.0), 0.55) * tail * step(when, age) * smoothstep(-0.52, -0.4, p.y) * 1.8;
	}
	COLOR = gate_picture(color, UV, vec3(0.7, 1.0, 0.92));
}
