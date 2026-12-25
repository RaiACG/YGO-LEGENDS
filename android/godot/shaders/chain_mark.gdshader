// The coin behind a chain link's number: dark glass with a turning rim of light.
shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never, depth_test_disabled, shadows_disabled;

uniform vec4 tint : source_color = vec4(0.35, 0.95, 1.0, 1.0);

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float far = length(p);
	float turn = atan(p.y, p.x) / TAU;
	float soft = fwidth(far) * 1.5;
	float disc = smoothstep(0.78, 0.78 - soft, far);
	float rim = smoothstep(0.07 + soft, 0.07, abs(far - 0.72));
	float marks = step(0.35, fract(turn * 12.0 + TIME * 0.35)) * smoothstep(0.03 + soft, 0.03, abs(far - 0.56));
	float halo = exp(-max(far - 0.78, 0.0) * 14.0) * step(0.78, far) * 0.5 * smoothstep(1.0, 0.9, far);
	ALBEDO = mix(vec3(0.01, 0.06, 0.12), tint.rgb * 1.3, clamp(rim + marks * 0.8 + halo * 2.0, 0.0, 1.0));
	ALPHA = max(disc * 0.88, max(rim * disc, halo));
}
