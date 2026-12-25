// Two blades of light that swing together and clash (age 0 to 1): a monster is struck.
shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, depth_test_disabled, shadows_disabled;

uniform vec4 tint : source_color = vec4(1.0);
uniform float age = 0.0;

const float CLASH = 0.24; // the age at which they meet
const float LEAN = 0.72; // of each blade, once they have

// How far `p` is from a sword that stands upright, its point above.
float sword(vec2 p) {
	float side = abs(p.x);
	float blade = max(side - 0.085 * min(1.0, (0.78 - p.y) * 3.0), max(p.y - 0.78, -0.34 - p.y));
	float guard = max(side - 0.24 + 0.5 * abs(p.y + 0.36), abs(p.y + 0.36) - 0.055);
	float grip = max(side - 0.045, abs(p.y + 0.53) - 0.15);
	float knob = length(p - vec2(0.0, -0.71)) - 0.075;
	return min(min(blade, guard), min(grip, knob));
}

// How far `p` is from the line along the middle of that sword's blade.
float middle_line(vec2 p) {
	return abs(p.x) + step(0.7, p.y) + step(p.y, -0.3);
}

vec2 turned(vec2 p, float angle) {
	return vec2(p.x * cos(angle) - p.y * sin(angle), p.x * sin(angle) + p.y * cos(angle));
}

void fragment() {
	vec2 p = (UV - 0.5) * vec2(2.4, -2.4);
	float swing = 1.0 - smoothstep(0.0, CLASH, age);
	float angle = LEAN + swing * swing * 1.5;
	vec2 left = turned(p, angle);
	vec2 right = turned(p, -angle);
	float away = min(sword(left), sword(right));
	float soft = fwidth(away);
	float body = smoothstep(soft, -soft, away);
	// The line along the middle of each blade stays dark, as in a drawing.
	float ridge = min(middle_line(left), middle_line(right));
	body *= mix(0.45, 1.0, smoothstep(0.008, 0.022, ridge));
	float after = max(age - CLASH, 0.0) / (1.0 - CLASH);
	float spark = step(CLASH, age) * exp(-length(p - vec2(0.0, 0.12)) * 5.0) * pow(1.0 - after, 3.0);
	float halo = exp(-max(away, 0.0) * 11.0) * 0.55;
	ALBEDO = mix(tint.rgb * 1.6, vec3(1.9), max(body, spark));
	ALPHA = clamp(max(body, halo) + spark * 1.6, 0.0, 1.0) * smoothstep(0.0, 0.1, age) * smoothstep(1.0, 0.6, age) * tint.a;
}
