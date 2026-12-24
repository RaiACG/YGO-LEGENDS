// A monster that rises over its card (age 0 to 1): a phantom of its artwork or, when the picture holds its outline, the
// monster itself.
shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never, depth_test_disabled, shadows_disabled;

uniform sampler2D picture : source_color, filter_linear_mipmap;
uniform vec4 window = vec4(0.0, 0.0, 1.0, 1.0);
uniform vec4 tint : source_color = vec4(1.0);
uniform float age = 0.0;
uniform float outlined = 0.0;

void fragment() {
	vec2 at = UV;
	at.x += sin(UV.y * 26.0 + TIME * 7.0) * 0.006 * (1.0 + age * 3.0);
	at.x = mix(at.x, UV.x + sin(TIME * 2.0 + UV.y * 3.0) * 0.008 * (1.0 - UV.y), outlined);
	vec4 found = texture(picture, window.xy + clamp(at, vec2(0.01), vec2(0.99)) * window.zw);
	vec3 art = found.rgb;
	vec2 p = UV * 2.0 - 1.0;
	float edge = smoothstep(1.0, 0.45, length(p * vec2(1.0, 0.96)));
	vec2 border = smoothstep(vec2(1.0), vec2(0.88), abs(p));
	edge = mix(edge, found.a * border.x * border.y, outlined);
	float lines = 1.0 - 0.1 * (1.0 - outlined) * (1.0 - sin(UV.y * 260.0 - TIME * 20.0));
	// Revealed from the card upwards by a bright line, then it burns away the same way.
	float front = age * 3.2;
	float from_below = 1.0 - UV.y;
	float shown = smoothstep(front, front - 0.12, from_below) * smoothstep(1.0, 0.7, age);
	float line = exp(-abs(from_below - front) * 24.0);
	ALBEDO = art * lines * mix(1.25, 1.05, outlined) + tint.rgb * (0.12 * (1.0 - outlined) + line * 2.0);
	ALPHA = clamp(edge * (shown * 0.92 + line * 0.8), 0.0, 1.0);
}
