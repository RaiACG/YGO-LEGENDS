// The seal a monster is summoned from, lying on its zone (age 0 to 1).
shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled;

#include "res://shaders/circle.gdshaderinc"

uniform vec4 tint : source_color = vec4(1.0);
uniform float points = 3.0;
uniform float age = 0.0;

void fragment() {
	vec2 p = (UV * 2.0 - 1.0) / mix(0.3, 1.0, 1.0 - pow(1.0 - min(age * 3.0, 1.0), 3.0));
	float light = seal(p, points, TIME * 2.0 + age * 5.0);
	light += exp(-dot(p, p) * 4.0) * 0.35;
	float shown = smoothstep(0.0, 0.15, age) * smoothstep(1.0, 0.75, age);
	ALBEDO = mix(tint.rgb, vec3(1.0), clamp(light - 0.9, 0.0, 0.6)) * 2.2;
	ALPHA = clamp(light, 0.0, 1.0) * shown * tint.a;
}
