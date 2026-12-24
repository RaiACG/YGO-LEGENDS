// A line of light that shoots along its length, bends at right angles by `bend` and fades (age 0 to 1).
shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled;

uniform vec4 tint : source_color = vec4(1.0);
uniform float age = 0.0;
uniform float bend = 0.0;

void fragment() {
	// UV.x runs along the streak, from its start.
	float middle = 0.5 + bend * (smoothstep(0.42, 0.5, UV.x) - smoothstep(0.7, 0.78, UV.x));
	float off = abs(UV.y - middle);
	float head = min(age * 2.2, 1.0) * 1.1;
	float tail = smoothstep(0.35, 1.0, age) * 1.1;
	float span = smoothstep(head, head - 0.03, UV.x) * smoothstep(tail - 0.02, tail + 0.25, UV.x);
	float tip = exp(-pow((UV.x - head) * 16.0, 2.0)) * (1.0 - age);
	float line = smoothstep(0.035, 0.0, off) + exp(-off * 16.0) * 0.55;
	ALBEDO = mix(tint.rgb * 2.2, vec3(3.0), smoothstep(0.03, 0.0, off) * 0.7 + tip);
	ALPHA = clamp(line * (span + tip) * smoothstep(1.0, 0.94, UV.x) * smoothstep(0.5, 0.36, off), 0.0, 1.0) * tint.a;
}
