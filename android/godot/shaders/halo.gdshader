// The soft light around a lantern; it always faces the camera and breathes.
shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled;

uniform vec3 tint : source_color = vec3(0.35, 0.62, 1.0);
uniform float strength = 0.4;

void vertex() {
	mat4 turned = mat4(INV_VIEW_MATRIX[0], INV_VIEW_MATRIX[1], INV_VIEW_MATRIX[2], MODEL_MATRIX[3]);
	MODELVIEW_MATRIX = VIEW_MATRIX * turned;
}

void fragment() {
	float far = length(UV - 0.5) * 2.0;
	float light = exp(-far * 4.0) * smoothstep(1.0, 0.6, far);
	ALBEDO = tint * light * strength * (0.85 + 0.15 * sin(TIME * 1.7));
}
