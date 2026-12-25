// The shadow a chain throws on the card under it. It writes depth, so links that overlap do not darken it twice.
shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_always, cull_back, shadows_disabled;

uniform mat4 to_card; // from the world to the middle of the card
uniform vec2 half_card = vec2(1.0);

varying vec3 at;

void vertex() {
	at = (to_card * MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	if (any(greaterThan(abs(at.xy), half_card))) discard; // there is nothing to fall on
	ALBEDO = vec3(0.0, 0.0, 0.02);
	ALPHA = 0.5;
}
