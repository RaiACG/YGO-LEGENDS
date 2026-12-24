// An expanding shock ring (age 0 to 1).
shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled;

uniform vec4 tint : source_color = vec4(1.0);
uniform float age = 0.0;

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float r = length(p);
	float at = 1.0 - pow(1.0 - age, 3.0);
	float ring = exp(-pow((r - at * 0.92) * mix(9.0, 26.0, age), 2.0));
	float rays = 0.7 + 0.3 * sin(atan(p.y, p.x) * 24.0);
	float core = exp(-r * r * 9.0) * pow(1.0 - age, 2.0) * 1.6;
	ALBEDO = tint.rgb * 2.4;
	ALPHA = clamp((ring * rays + core) * (1.0 - age) * step(r, 1.0), 0.0, 1.0) * tint.a;
}
