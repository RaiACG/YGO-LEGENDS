// What a blow leaves on the table for a while (age 0 to 1): a burnt star whose cracks glow and cool down.
shader_type spatial;
render_mode unshaded, blend_premul_alpha, cull_disabled, depth_draw_never, shadows_disabled;

#include "res://shaders/noise.gdshaderinc"

uniform vec4 tint : source_color = vec4(1.0, 0.5, 0.2, 1.0);
uniform float age = 0.0;
uniform float seed = 0.0;

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float far = length(p);
	vec2 way = p / max(far, 0.001);
	float rays = clouds(vec3(way * 3.4, seed));
	float burnt = smoothstep(0.35 + rays * 0.6, 0.05 + rays * 0.35, far);
	float vein = abs(clouds(vec3(p * 5.0, seed + 3.0)) - 0.5) * 2.0;
	float crack = smoothstep(0.085, 0.0, vein) * burnt;
	float heat = pow(1.0 - age, 2.0);
	float fade = smoothstep(1.0, 0.6, age);
	ALBEDO = tint.rgb * (crack * 2.6 + burnt * smoothstep(0.55, 0.0, far) * 0.5) * heat * tint.a;
	ALPHA = burnt * 0.72 * fade * tint.a;
}
