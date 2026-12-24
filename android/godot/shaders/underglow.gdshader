// The light the floating table throws around itself: the player's colour in front, the CPU's behind.
shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled;

uniform vec3 near : source_color = vec3(0.25, 0.6, 1.0);
uniform vec3 far : source_color = vec3(1.0, 0.28, 0.3);
uniform vec2 table = vec2(0.7, 0.7); // the table's share of this quad

void fragment() {
	vec2 p = abs(UV * 2.0 - 1.0);
	vec2 past = max(p - table, vec2(0.0)) / (1.0 - table);
	float glow = pow(max(1.0 - length(past), 0.0), 3.0);
	ALBEDO = mix(far, near, smoothstep(0.35, 0.65, UV.y)) * glow * 0.17;
}
