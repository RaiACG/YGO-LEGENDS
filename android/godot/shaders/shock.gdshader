// A wave of pressure (age 0 to 1): a ball without a colour of its own that bends what is seen through its rim.
shader_type spatial;
render_mode unshaded, cull_back, depth_draw_never, shadows_disabled;

uniform sampler2D screen : hint_screen_texture, filter_linear_mipmap, repeat_disable;
uniform vec4 tint : source_color = vec4(1.0);
uniform float age = 0.0;

const float BEND = 0.075;

void fragment() {
	float facing = clamp(dot(normalize(NORMAL), normalize(VIEW)), 0.0, 1.0);
	float rim = smoothstep(0.75, 0.3, facing) * smoothstep(0.0, 0.18, facing);
	float power = 1.0 - age;
	vec2 bent = SCREEN_UV - normalize(NORMAL).xy * vec2(1.0, -1.0) * rim * BEND * power;
	ALBEDO = textureLod(screen, bent, 0.0).rgb + tint.rgb * rim * power * power * 0.45;
	ALPHA = smoothstep(0.0, 0.2, rim);
}
