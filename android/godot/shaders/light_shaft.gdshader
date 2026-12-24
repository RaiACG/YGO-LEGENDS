// Dusty light falling from a window.
shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled;

uniform vec4 tint : source_color = vec4(0.4, 0.6, 1.0, 1.0);

void fragment() {
	float edge = smoothstep(0.0, 0.45, UV.x) * smoothstep(1.0, 0.55, UV.x);
	float fall = pow(1.0 - UV.y, 1.5);
	float drift = 0.75 + 0.25 * sin(UV.x * 17.0 + TIME * 0.3) * sin(UV.x * 7.0 - TIME * 0.17);
	ALBEDO = tint.rgb;
	ALPHA = edge * fall * drift * tint.a;
}
