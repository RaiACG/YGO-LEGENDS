// A shaft of light that falls from the sky past the board: soft at its sides and ends, with slow streaks and dust in it.
shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled;

uniform sampler2D mist : filter_linear_mipmap, repeat_enable;
uniform vec4 tint : source_color = vec4(1.0);
uniform float phase = 0.0;

void fragment() {
	float side = abs(UV.x * 2.0 - 1.0);
	float soft = pow(1.0 - smoothstep(0.0, 1.0, side), 1.5);
	float ends = smoothstep(0.0, 0.25, UV.y) * smoothstep(1.0, 0.45, UV.y);
	float streaks = texture(mist, vec2(UV.x * 0.55 + phase + TIME * 0.004, UV.y * 0.05 + TIME * 0.003)).r;
	float breath = 0.75 + 0.25 * sin(TIME * 0.35 + phase * 9.0);
	ALBEDO = tint.rgb;
	ALPHA = soft * ends * (0.35 + streaks) * breath * tint.a;
}
