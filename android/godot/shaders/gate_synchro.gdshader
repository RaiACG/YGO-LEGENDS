// The gate of a Synchro Summon: a flight through rings of green light, one for each Level of the Tuner, towards the stars
// that line up and become a beam.
shader_type canvas_item;

#include "res://shaders/gate.gdshaderinc"

uniform float count = 4.0; // the rings
uniform float stars_shown = 6.0;

const vec3 GREEN = vec3(0.12, 1.0, 0.42);
const vec3 DEEP = vec3(0.0, 0.16, 0.2);
const float FIRST_RING = 1.2; // how far away the first ring is, and the gap to the next
const float RING_GAP = 0.75;
const float FLIGHT = 6.5; // how far the view flies

float star(vec2 p, float radius) {
	// Five points.
	float angle = mod(atan(p.x, -p.y) + PI / 5.0, TAU / 5.0) - PI / 5.0;
	float edge = length(p) * cos(angle) + abs(length(p) * sin(angle)) * 0.95;
	return smoothstep(radius, radius * 0.9, edge) + 0.4 * exp(-max(edge - radius, 0.0) / radius * 3.5);
}

void fragment() {
	vec2 p = gate_place(UV);
	float far = length(p);
	float flight = age * age * FLIGHT;
	// The walls of the tunnel are clouds that rush by.
	float turn = atan(p.y, p.x) / TAU;
	float deep = 0.5 / (far + 0.05);
	float wall = cloud(vec2(turn * 3.0 + age * 0.2, deep * 0.35 + flight * 0.35));
	float fine = cloud(vec2(turn * 8.0, deep * 0.12 + flight * 0.5));
	vec3 color = DEEP * (0.35 + 1.6 * wall * smoothstep(0.1, 1.2, far));
	color += GREEN * pow(smoothstep(0.5, 0.86, fine), 3.0) * smoothstep(0.15, 1.1, far) * 0.9;
	for (float i = 0.0; i < count; i++) {
		float away = FIRST_RING + i * RING_GAP - flight * 0.8;
		if (away < 0.12) {
			continue;
		}
		float radius = 0.78 / away;
		float near = smoothstep(4.5, 0.8, away) * smoothstep(0.12, 0.35, away);
		float wide = 0.012 / away;
		float shine = 0.75 + 0.45 * sin(turn * TAU * 3.0 + age * 14.0 + i * 1.7);
		color += GREEN * (glow(far - radius, wide) * 0.55 + smoothstep(wide * 2.6, wide * 1.4, abs(far - radius))) * near * shine;
		color += vec3(0.75, 1.0, 0.85) * smoothstep(wide, wide * 0.4, abs(far - radius)) * near * shine;
		// A finer ring inside it, set with marks.
		float inner = radius * 0.88;
		color += GREEN * smoothstep(wide, 0.0, abs(far - inner)) * near * step(0.35, fract(turn * 24.0 + age * 2.0)) * 0.7;
	}
	// The Levels, one behind the other, drawn together into one line.
	float gather = smoothstep(0.15, 0.6, age);
	for (float i = 0.0; i < stars_shown; i++) {
		float step_wide = min(0.3, 1.5 / stars_shown);
		vec2 at = vec2((i - (stars_shown - 1.0) * 0.5) * step_wide * (1.0 - gather * 0.75), sin(i * 2.4 + age * 6.0) * 0.12 * (1.0 - gather));
		vec2 spot = turned(age * 2.0 + i) * (p - at);
		color += mix(vec3(1.0, 0.78, 0.25), vec3(0.8, 1.0, 0.85), gather) * star(spot, 0.055 * (1.0 + age)) * smoothstep(0.0, 0.12, age) * 1.3;
	}
	// The beam.
	float beam = smoothstep(0.55, 0.85, age);
	color += mix(GREEN, vec3(1.0), 0.6) * glow(p.y, 0.001 + 0.05 * beam) * beam * 0.9 + GREEN * glow(p.x, 0.001 + 0.02 * beam) * beam * 0.35;
	color += stars(p, 3.5, 120.0) * mix(GREEN, vec3(1.0), 0.6) * 1.4;
	COLOR = gate_picture(color, UV, vec3(0.6, 1.0, 0.75));
}
