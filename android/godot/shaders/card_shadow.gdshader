// The shadow of a card: its shape laid flat on the table, further away and softer the higher the card is.
shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled, world_vertex_coords;

uniform vec2 inner = vec2(0.73, 0.8); // the card's share of this quad
uniform float darkness = 0.85;

const float TABLE = 0.012;
const float HIGHEST = 2.2; // from here on a card is no longer near the table
const vec2 AWAY = vec2(-0.3, 0.36); // where the light throws it, for each unit of height

varying float height;

void vertex() {
	height = max(VERTEX.y - TABLE, 0.0);
	VERTEX.xz += AWAY * (height + 0.2);
	VERTEX.y = TABLE;
}

void fragment() {
	vec2 beside = (abs(UV * 2.0 - 1.0) - inner) / (1.0 - inner);
	float soft = mix(0.35, 1.0, clamp(height, 0.0, 1.0));
	vec2 fall = 1.0 - smoothstep(-soft, soft, beside);
	ALBEDO = vec3(0.01, 0.0, 0.05);
	ALPHA = fall.x * fall.y * darkness * smoothstep(HIGHEST, 0.0, height);
}
