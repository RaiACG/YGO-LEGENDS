// The dome of light that swells over a monster as it lands: a thin shell, brightest where it is seen from the side.
shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled;

uniform vec4 tint : source_color = vec4(1.0);
uniform float age = 0.0;

void fragment() {
	float side = 1.0 - abs(dot(normalize(NORMAL), normalize(VIEW)));
	float bands = 0.75 + 0.25 * sin(UV.y * 60.0 - age * 24.0);
	float fade = pow(1.0 - age, 1.5);
	float light = (pow(side, 5.0) * 1.3 + pow(side, 1.6) * 0.3 * bands + 0.05) * fade;
	ALBEDO = mix(tint.rgb * 1.5, vec3(1.7), pow(side, 7.0) * fade * 0.6);
	ALPHA = clamp(light, 0.0, 1.0) * tint.a;
}
