// The dome of light that swells over a monster as it lands: a thin shell, brightest where it is seen from the side. That
// of a Link Monster is made of six-sided cells which go out one after the other.
shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled;

uniform vec4 tint : source_color = vec4(1.0);
uniform float age = 0.0;
uniform bool cells = false;

const vec2 CELL = vec2(1.0, 1.7320508);
const vec2 CELL_COUNT = vec2(26.0, 15.588457); // around the dome and from its top to its bottom, in cells

// The light of a net of six-sided cells.
float net(vec2 uv) {
	vec2 at = uv * CELL_COUNT;
	vec2 one = mod(at, CELL) - CELL * 0.5;
	vec2 other = mod(at + CELL * 0.5, CELL) - CELL * 0.5;
	vec2 inside = dot(one, one) < dot(other, other) ? one : other;
	vec2 ident = at - inside;
	float chance = fract(sin(dot(ident, vec2(12.99, 78.23))) * 43758.5);
	float edge = 0.5 - max(abs(inside.x), dot(abs(inside), vec2(0.5, 0.8660254)));
	float lit = smoothstep(chance * 0.6 + 0.3, chance * 0.6 + 0.1, age);
	return (smoothstep(0.07, 0.02, edge) * 0.8 + step(0.72, chance) * 0.45) * lit;
}

void fragment() {
	float side = 1.0 - abs(dot(normalize(NORMAL), normalize(VIEW)));
	float bands = 0.75 + 0.25 * sin(UV.y * 60.0 - age * 24.0);
	float fade = pow(1.0 - age, 1.5);
	float light = (pow(side, 5.0) * 1.3 + pow(side, 1.6) * 0.3 * bands + 0.05) * fade;
	if (cells) {
		light += net(UV) * (0.3 + 0.7 * side) * sqrt(1.0 - age);
	}
	ALBEDO = mix(tint.rgb * 1.5, vec3(1.7), pow(side, 7.0) * fade * 0.6);
	ALPHA = clamp(light, 0.0, 1.0) * tint.a;
}
