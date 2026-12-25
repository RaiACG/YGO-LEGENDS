// A golden halo behind a statue's head: two rings, long and short rays between them, and a soft glow that breathes.
shader_type spatial;
render_mode unshaded, blend_premul_alpha, cull_disabled, depth_draw_never, shadows_disabled;

uniform vec3 gold : source_color = vec3(1.0, 0.7, 0.26);
uniform vec3 glow : source_color = vec3(1.0, 0.62, 0.9);
uniform float phase = 0.0;
uniform float flare = 0.0;

float line(float d, float width) {
	float w = fwidth(d);
	return smoothstep(width + w, width, abs(d));
}

void fragment() {
	vec2 at = UV * 2.0 - 1.0;
	float far = length(at);
	float turn = atan(at.y, at.x) / TAU;
	float ray = abs(fract(turn * 16.0) - 0.5) * 2.0;
	float reach = 0.7 + 0.24 * step(0.5, fract(turn * 8.0 + 0.25));
	// Rays taper to a point.
	float width = (1.0 - (far - 0.52) / (reach - 0.52)) * 0.42;
	float rays = smoothstep(1.0 - width - 0.06, 1.0 - width, ray) * step(0.52, far) * step(far, reach);
	float solid = max(max(line(far - 0.5, 0.035), line(far - 0.4, 0.012)), rays);
	float shine = 0.75 + 0.35 * sin(at.y * 5.0 + at.x * 3.0 + 1.0);
	float breath = 0.8 + 0.2 * sin(TIME * 0.9 + phase);
	float aura = exp(-abs(far - 0.5) * 7.0) * smoothstep(1.0, 0.7, far) * 0.34 * (breath + flare);
	ALBEDO = gold * shine * solid * (1.05 + flare) + glow * aura;
	ALPHA = solid;
}
