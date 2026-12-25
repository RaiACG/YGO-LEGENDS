// The light that rises around a royal monster on the field, in the colours of its artwork.
shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_back;

#include "res://shaders/finish.gdshaderinc"

uniform sampler2D picture : source_color, filter_linear_mipmap;
uniform vec2 inner = vec2(0.7); // the card's size as a share of the quad's

const float REACH = 0.17; // how far the light reaches, in card widths

void fragment() {
	vec2 at = (UV - 0.5) / inner;
	vec2 out_by = (abs(at) - 0.5) * vec2(1.0, 1.4576);
	float far = length(max(out_by, vec2(0.0)));
	float time = TIME + phase;
	// Flames that climb towards the card's upper edge.
	float flame = smooth_noise(vec2(at.x * 7.0, at.y * 6.0 + time * 1.5)) * 0.6
			+ smooth_noise(vec2(at.x * 15.0 + 3.0, at.y * 11.0 + time * 2.6)) * 0.4;
	float reach = REACH * (0.45 + 0.9 * flame);
	float light = pow(clamp(1.0 - far / reach, 0.0, 1.0), 1.6) * (0.5 + 0.8 * flame);
	vec3 tint = scene_tint(picture);
	ALBEDO = mix(tint, vec3(1.0), 0.45 * light) * light * 1.1 * clamp(awake, 0.0, 1.0);
}
