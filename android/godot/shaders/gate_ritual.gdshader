// The gate of a Ritual Summon: a seal on dark ground, drawn in blue fire, whose flames close in on its middle.
shader_type canvas_item;

#include "res://shaders/gate.gdshaderinc"
#include "res://shaders/circle.gdshaderinc"

const vec3 BLUE = vec3(0.1, 0.34, 1.0);
const vec3 PALE = vec3(0.7, 0.88, 1.0);
const float HORIZON = -0.62;

void fragment() {
	vec2 p = gate_place(UV);
	// The ground, seen at a slant.
	float below = p.y - HORIZON;
	vec3 color = vec3(0.004, 0.008, 0.03);
	float smoke = cloud(vec2(p.x * 0.25 + age * 0.1, p.y * 0.3 + age * 0.35)) * cloud(vec2(p.x * 0.5, p.y * 0.55 + age * 0.6) + 0.5);
	color += BLUE * smoke * 0.75;
	if (below > 0.02) {
		vec2 ground = vec2(p.x / below, 1.0 / below) * 1.05 - vec2(0.0, 1.62);
		vec2 around = ground / vec2(0.98, 0.72);
		float drawn = smoothstep(0.0, 0.4, age);
		float turn = atan(around.y, around.x) / TAU + 0.5;
		float light = seal(around, 6.0, age * 1.6) * smoothstep(drawn, drawn - 0.06, turn);
		float stone = cloud(ground * 0.7) * 0.6 + cloud(ground * 2.1) * 0.4;
		float seen = smoothstep(0.02, 0.4, below);
		color += BLUE * (0.1 + 0.5 * exp(-abs(length(around) - 0.9) * 4.0) * drawn) * stone * seen;
		color += mix(BLUE, PALE, clamp(light - 0.5, 0.0, 1.0)) * light * seen * 1.6;
	}
	// Flames all around it, nearer ones larger.
	float reach = mix(1.0, 0.5, smoothstep(0.55, 0.9, age));
	for (float i = 0.0; i < 8.0; i++) {
		float turn = (i + 0.5) / 8.0 * TAU + age * 0.7;
		float near = 0.75 + 0.4 * sin(turn);
		vec2 foot = vec2(cos(turn) * 1.02 * reach, 0.24 + sin(turn) * 0.42 * reach);
		vec2 local = (p - foot) / near;
		float rise = -local.y;
		float tall = 0.62 * smoothstep(0.04 * i, 0.04 * i + 0.16, age) * (1.0 + smoothstep(0.6, 0.9, age));
		float lick = cloud(vec2(local.x * 0.9 + i * 0.37, local.y * 0.55 + age * 2.6));
		float share = rise / max(tall, 0.001);
		float wide = 0.13 * sqrt(clamp(share * 5.0 + 0.3, 0.0, 1.0)) * (1.0 - share);
		float body = smoothstep(0.0, 0.07, wide - abs(local.x + (lick - 0.5) * 0.34 * share)) * step(-0.05, rise) * step(share, 1.0);
		color += (BLUE * 1.5 + PALE * smoothstep(0.35, 0.9, body * (1.0 - share)) * 1.4) * body * (0.5 + lick);
		color += BLUE * exp(-length(local * vec2(1.0, 0.7)) * 5.0) * 0.5 * smoothstep(0.0, 0.2, tall);
	}
	// The light that rises from the middle of the seal.
	float pillar = smoothstep(0.5, 0.88, age);
	color += mix(BLUE, PALE, 0.6) * glow(p.x, 0.001 + 0.1 * pillar) * pillar * smoothstep(0.5, 0.1, p.y) * 0.7;
	color += stars(p - vec2(0.0, 0.2), 1.6, 50.0) * PALE * 0.9;
	COLOR = gate_picture(color, UV, vec3(0.65, 0.82, 1.0));
}
