// A column of light (age 0 to 1) that shoots up and thins out.
shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled;

uniform vec4 tint : source_color = vec4(1.0);
uniform float age = 0.0;

void fragment() {
	float x = abs(UV.x * 2.0 - 1.0);
	float width = mix(0.9, 0.05, age * age);
	float beam = smoothstep(width, 0.0, x);
	float core = smoothstep(width * 0.35, 0.0, x);
	float streaks = 0.7 + 0.3 * sin(UV.x * 60.0 + TIME * 9.0) * sin(UV.y * 9.0 + TIME * 22.0);
	float rise = smoothstep(0.0, 0.25, age + UV.y - 0.35);
	ALBEDO = mix(tint.rgb * 1.8, vec3(2.6), core);
	ALPHA = clamp(beam * streaks * rise * pow(UV.y, 0.7) * (1.0 - age), 0.0, 1.0) * tint.a;
}
