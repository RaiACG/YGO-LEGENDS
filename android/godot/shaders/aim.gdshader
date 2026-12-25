// The line of light from an attacking monster to its target: arrowheads that run along it, between two thin rails.
shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled;

uniform vec4 tint : source_color = vec4(0.3, 0.8, 1.0, 1.0);
uniform float span = 4.0; // its length, by its width
uniform float reach = 1.0; // how much of it has shot out
uniform float seen = 1.0;

const float PACE = 3.4; // arrowheads that pass in a second
const float SPACING = 0.62; // between them, by the line's width

void fragment() {
	float along = UV.x * span;
	float side = abs(UV.y - 0.5) * 2.0;
	// Each arrowhead is thickest in its middle and ends in points, as if drawn with a brush.
	float run = fract((along + side * 0.42) / SPACING - TIME * PACE);
	float thick = 0.52 * (1.0 - side * 0.75);
	float arrow = smoothstep(0.0, 0.05, run) * smoothstep(thick + 0.05, thick, run) * smoothstep(0.78, 0.72, side);
	float rail = smoothstep(0.045, 0.015, abs(side - 0.86)) * 0.6;
	float halo = pow(1.0 - side, 1.5) * 0.35;
	float tip = exp(-pow((UV.x - reach) * span * 1.6, 2.0));
	float ends = smoothstep(0.0, 0.08, UV.x) * smoothstep(reach + 0.01, reach - 0.02, UV.x);
	ALBEDO = mix(tint.rgb * 1.7, vec3(2.2), arrow * 0.25 + tip * 0.6);
	ALPHA = clamp(max(max(arrow, rail), halo) * ends + tip * halo * 2.0, 0.0, 1.0) * tint.a * seen;
}
