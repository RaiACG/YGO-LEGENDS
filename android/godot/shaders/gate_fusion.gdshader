// The gate of a Fusion Summon: two currents, one of violet light and one of fire, wind into each other ever faster.
shader_type canvas_item;

#include "res://shaders/gate.gdshaderinc"

const vec3 VIOLET = vec3(0.42, 0.12, 1.0);
const vec3 FIRE = vec3(1.0, 0.2, 0.05);

void fragment() {
	vec2 p = gate_place(UV);
	float far = length(p);
	float pull = age * age * 7.0 + age * 3.0;
	float turn = atan(p.y, p.x) / TAU;
	float deep = log(far + 0.03);
	// Along the arms the clouds are stretched, and they run inwards.
	float winding = turn + deep * 0.42 + pull * 0.24;
	vec2 at = vec2(winding * 2.0, deep * 0.55 + pull * 0.35);
	float body = cloud(at) * 0.6 + cloud(at * vec2(2.0, 2.7) + 0.4) * 0.4;
	float threads = cloud(vec2(winding * 5.0, deep * 0.35 + pull * 0.6));
	float arm = sin(winding * TAU * 2.0 + (body - 0.5) * 2.4);
	vec3 tint = mix(VIOLET, FIRE, smoothstep(-0.35, 0.35, arm));
	float edge = 1.0 - smoothstep(0.0, 0.55, abs(arm));
	float light = pow(smoothstep(0.3, 0.8, body), 1.6) * 1.5 + pow(smoothstep(0.5, 0.85, threads), 2.0) * 1.8;
	vec3 color = tint * (0.05 + light) * smoothstep(2.3, 0.25, far);
	// Where the currents meet, sparks fly.
	color += mix(tint, vec3(1.0, 0.8, 0.7), 0.6) * edge * pow(smoothstep(0.45, 0.8, threads), 3.0) * 2.2;
	color += (stars(p, 3.0, 90.0) + stars(p * 1.3, 4.0, 47.0)) * mix(tint, vec3(1.0), 0.6) * 1.6;
	float core = mix(0.06, 0.3, age * age);
	color += mix(FIRE, VIOLET, 0.35) * glow(far, core) * 0.45 + vec3(1.0, 0.92, 0.85) * exp(-pow(far / core, 2.0) * 1.4) * 1.6;
	COLOR = gate_picture(color, UV, vec3(1.0, 0.75, 0.6));
}
