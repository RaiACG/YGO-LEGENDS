// The star behind the arena: a white core with a breathing corona and long thin rays. Always faces the camera.
shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, shadows_disabled, cull_disabled;

uniform vec3 tint : source_color = vec3(0.3, 0.62, 1.0);
uniform float strength = 1.0;

void vertex() {
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(INV_VIEW_MATRIX[0], INV_VIEW_MATRIX[1], INV_VIEW_MATRIX[2], MODEL_MATRIX[3]);
}

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float r = length(p);
	float angle = atan(p.y, p.x);
	float rays = pow(0.5 + 0.5 * sin(angle * 7.0 + TIME * 0.12) * sin(angle * 5.0 - TIME * 0.2), 3.0);
	float fade = smoothstep(1.0, 0.2, r);
	float corona = exp(-r * 7.0) * (0.9 + 0.1 * sin(TIME * 0.8)) + rays * exp(-r * 3.4) * 0.45;
	float flare = exp(-abs(p.y) * 110.0) * exp(-abs(p.x) * 3.0) * 0.7;
	float core = smoothstep(0.075, 0.03, r);
	ALBEDO = tint * (corona * 1.7 + flare) + vec3(1.0) * (core * 1.6 + exp(-r * 22.0));
	ALPHA = fade * strength;
}
