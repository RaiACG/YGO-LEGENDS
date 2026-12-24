// The great dial far below the table: the summoning seal, huge, slow and faint, with a glow at its heart.
shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled;

#include "res://shaders/circle.gdshaderinc"

uniform vec3 tint : source_color = vec3(0.35, 0.6, 1.0);
uniform vec3 gold : source_color = vec3(1.0, 0.72, 0.35);
uniform float strength = 1.0;

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float r = length(p);
	float outer = seal(p, 6.0, TIME * 0.06);
	float inner = seal(p * 1.9, 4.0, -TIME * 0.09);
	vec3 color = gold * outer * 0.2 + tint * inner * 0.16 + tint * exp(-r * r * 6.0) * 0.1;
	ALBEDO = color * strength;
	ALPHA = smoothstep(1.0, 0.9, r);
}
