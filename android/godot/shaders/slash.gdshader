// The cut of an attack: a curved blade of light that sweeps across (age 0 to 1).
shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, depth_test_disabled, shadows_disabled;

uniform vec4 tint : source_color = vec4(1.0);
uniform float age = 0.0;

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float curve = p.y - 0.28 * (p.x * p.x - 0.35);
	float head = mix(-1.1, 1.3, 1.0 - pow(1.0 - min(age * 2.2, 1.0), 2.0));
	float tail = mix(-1.3, 1.3, smoothstep(0.25, 1.0, age));
	float span = smoothstep(head, head - 0.12, p.x) * smoothstep(tail - 0.05, tail + 0.5, p.x);
	float thin = max(1.0 - p.x * p.x, 0.0) * 0.16 * (1.0 - age * 0.6) + 0.001;
	float core = smoothstep(thin * 0.45, 0.0, abs(curve));
	float glow = exp(-abs(curve) / thin * 1.3);
	ALBEDO = mix(tint.rgb * 2.0, vec3(3.0), core);
	ALPHA = clamp((core + glow) * span * step(abs(p.x), 1.0), 0.0, 1.0);
}
