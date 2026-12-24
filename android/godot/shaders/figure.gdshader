// A monster that stands over its card. It breathes, its foot melts into the card, and in Defense Position it is blue and
// half see-through. `shown` lets it rise out of the card. Without the depth test the card does not cut its feet off.
shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never, depth_test_disabled, shadows_disabled;

uniform sampler2D picture : source_color, filter_linear_mipmap, repeat_disable;
uniform float phase = 0.0;
uniform float shown = 0.0;
uniform float guard = 0.0;

const vec3 GUARD_LIGHT = vec3(0.35, 0.65, 1.0);

void fragment() {
	vec2 at = UV;
	at.x += sin(TIME * 1.7 + phase + UV.y * 3.0) * 0.012 * (1.0 - UV.y);
	at.y = 1.0 - (1.0 - at.y) * (1.0 - 0.018 * sin(TIME * 1.9 + phase));
	vec4 art = texture(picture, clamp(at, 0.004, 0.996));
	vec2 border = smoothstep(vec2(1.0), vec2(0.9), abs(UV * 2.0 - 1.0));
	float shape = art.a * border.x * smoothstep(0.0, 0.05, UV.y) * smoothstep(1.0, 0.94, UV.y);
	float from_below = 1.0 - UV.y;
	float line = exp(-abs(from_below - shown * 1.1) * 26.0) * step(shown, 0.999);
	vec3 color = mix(art.rgb, vec3(dot(art.rgb, vec3(0.3, 0.6, 0.1))) * GUARD_LIGHT * 1.6, guard * 0.6);
	ALBEDO = color * 1.05 + vec3(0.7, 0.85, 1.0) * line * 1.5;
	ALPHA = shape * smoothstep(shown * 1.1 + 0.02, shown * 1.1 - 0.02, from_below) * mix(1.0, 0.72, guard);
}
