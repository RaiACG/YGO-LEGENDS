// A shaft of light that falls through the air and slowly breathes.
shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled;

uniform vec3 color : source_color = vec3(1.0, 0.8, 0.95);
uniform float phase = 0.0;

void fragment() {
	float across = 1.0 - abs(UV.x * 2.0 - 1.0);
	float along = smoothstep(0.0, 0.25, UV.y) * smoothstep(1.0, 0.45, UV.y);
	float stripes = 0.65 + 0.35 * sin(UV.x * 23.0 + phase * 5.0 + TIME * 0.25);
	ALBEDO = color * across * across * along * stripes * (0.16 + 0.05 * sin(TIME * 0.6 + phase));
}
