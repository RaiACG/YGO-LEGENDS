// Dark smoke that curls out from under a set card (Card3D.shroud) and creeps over its edges.
shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_back;

#include "res://shaders/finish.gdshaderinc"

uniform vec2 inner = vec2(0.6); // the card's size as a share of the quad's
uniform float shroud = 0.0;

const vec2 CARD = vec2(1.0, 1.4576);
const float REACH = 0.42; // how far the smoke drifts, in card widths
const float CREEP = 0.13; // how far it covers the card
const vec3 DEEP = vec3(0.01, 0.003, 0.02);
const vec3 LIT = vec3(0.42, 0.16, 0.72);

float billows(vec2 at) {
	return smooth_noise(at) * 0.55 + smooth_noise(at * 2.1 + 3.7) * 0.3 + smooth_noise(at * 4.3 + 9.1) * 0.15;
}

void fragment() {
	vec2 at = (UV - 0.5) / inner * CARD;
	float time = TIME * 0.55 + phase;
	// Slow whirls bend the smoke into curls.
	vec2 bend = vec2(billows(at * 2.4 + vec2(time * 0.5, 0.0)), billows(at * 2.4 + vec2(5.2, time * 0.42))) - 0.5;
	vec2 out_by = abs(at) - CARD * 0.5;
	float far = length(max(out_by, vec2(0.0))) + min(max(out_by.x, out_by.y), 0.0);
	float thick = billows(at * 3.0 + bend * 3.2 - vec2(0.0, time * 0.7));
	// Wisps: thin bright folds where the noise passes its middle.
	float fold = 1.0 - smoothstep(0.0, 0.1, abs(thick - 0.5 + bend.x * 0.35));
	float outside = 1.0 - smoothstep(0.0, REACH * (0.45 + thick * 1.1), far + bend.y * 0.12);
	float within = smoothstep(-CREEP * (0.5 + thick), 0.0, far);
	float cover = outside * within * smoothstep(0.24, 0.62, thick + 0.12);
	ALBEDO = mix(DEEP, LIT, fold * 0.7 * smoothstep(-0.04, 0.12, far));
	ALPHA = clamp(cover * 0.94, 0.0, 1.0) * shroud;
}
