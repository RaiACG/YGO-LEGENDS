// The gate of an Xyz Summon: a galaxy seen from the side turns around a black heart that draws the materials in, until it
// breaks open.
shader_type canvas_item;

#include "res://shaders/gate.gdshaderinc"

const vec3 GOLD = vec3(1.0, 0.66, 0.22);
const vec3 BLUE = vec3(0.16, 0.3, 1.0);
const float TILT = 2.3; // how flat the galaxy lies
const float LEAN = -0.32;

void fragment() {
	vec2 p = turned(LEAN) * gate_place(UV);
	vec2 disc = p * vec2(1.0, TILT);
	float far = length(disc);
	float pull = age * 1.5 + age * age * 4.0;
	float turn = atan(disc.y, disc.x) / TAU;
	float deep = log(far + 0.04);
	float winding = turn + deep * 0.3 + pull * 0.2;
	float dust = cloud(vec2(winding * 2.0, deep * 0.4 + pull * 0.12));
	float fine = cloud(vec2(winding * 6.0, deep * 0.9 + pull * 0.3) + 0.37);
	float arms = 0.5 + 0.5 * cos(winding * TAU * 2.0 + (dust - 0.5) * 3.0);
	float shape = pow(arms, 1.8) * smoothstep(2.4, 0.3, far) * smoothstep(0.12, 0.42, far);
	vec3 tint = mix(GOLD, BLUE, smoothstep(0.35, 1.5, far));
	vec3 color = vec3(0.012, 0.012, 0.045) + BLUE * 0.12 * cloud(UV * 1.3 + 0.2);
	color += tint * shape * (0.35 + 2.4 * pow(dust, 2.0) + 1.6 * pow(smoothstep(0.45, 0.85, fine), 2.0));
	// Points of light all over the arms and behind them.
	vec2 grid = turned(pull * 0.35) * disc * 26.0;
	float chance = hash(dot(floor(grid), vec2(1.0, 57.0)));
	float point = smoothstep(0.32, 0.0, length(fract(grid) - 0.5)) * step(0.86, chance);
	color += mix(tint, vec3(1.0), 0.6) * point * (0.3 + shape * 2.0) * (0.6 + 0.4 * sin(chance * 90.0 + age * 40.0));
	// The heart: black, with a ring of light around it.
	float heart = mix(0.2, 0.3, age);
	float round_far = length(p * vec2(1.0, 1.15));
	color *= smoothstep(heart * 0.75, heart * 1.15, round_far);
	color += mix(GOLD, vec3(1.0), 0.45) * glow(round_far - heart, 0.022) * 0.55;
	color += GOLD * exp(-abs(p.y) * 26.0) * exp(-abs(p.x) * 1.3) * smoothstep(heart * 0.9, heart * 1.1, round_far) * 0.9;
	// It breaks open: cracks of light run out of it.
	float broken = smoothstep(0.62, 0.95, age);
	float rays = pow(cloud(vec2(atan(p.y, p.x) / TAU * 4.0, 0.3)), 5.0) * 26.0;
	color += mix(GOLD, vec3(1.0), 0.5) * rays * broken * exp(-round_far * mix(3.0, 0.8, broken));
	color += stars(p, -2.0, 80.0) * mix(GOLD, vec3(1.0), 0.5) * 0.9;
	COLOR = gate_picture(color, UV, vec3(1.0, 0.85, 0.55));
}
