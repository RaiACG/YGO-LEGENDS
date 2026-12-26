// Dark smoke that curls out from under a set card (Card3D.shroud) and creeps over its edges. It has height: its layers
// slide over each other as the view moves, the upper ones catch a violet light.
shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_back, fog_disabled;

uniform sampler2D mist : filter_linear_mipmap, repeat_enable; // clouds, veils
uniform vec2 inner = vec2(0.6); // the card's size as a share of the quad's
uniform float shroud = 0.0;
uniform float phase = 0.0;

const vec2 CARD = vec2(1.0, 1.4576);
const int LAYERS = 4;
const float RISE = 0.05; // between two layers, in card widths
const float REACH = 0.4; // how far the smoke drifts
const float CREEP = 0.14; // how far it covers the card
const float GRAIN = 0.24; // the share of the mist picture on one card width
const vec3 DEEP = vec3(0.004, 0.0, 0.014);
const vec3 LIT = vec3(0.11, 0.025, 0.3);
const vec3 EMBER = vec3(0.4, 0.16, 0.9); // light that leaks from under the card

varying vec3 to_eye;

void vertex() {
	vec3 world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	to_eye = inverse(mat3(MODEL_MATRIX)) * (CAMERA_POSITION_WORLD - world);
}

void fragment() {
	vec2 flat_at = (UV - 0.5) / inner * CARD;
	vec2 slide = vec2(to_eye.x, -to_eye.y) / max(to_eye.z, 0.3) * RISE;
	float time = TIME * 0.016 + phase;
	vec3 color = vec3(0.0);
	float seen = 1.0;
	for (int i = LAYERS - 1; i >= 0; i--) {
		float level = float(i) / float(LAYERS - 1);
		vec2 at = flat_at + slide * float(i);
		vec2 out_by = abs(at) - CARD * 0.5;
		float far = length(max(out_by, vec2(0.0))) + min(max(out_by.x, out_by.y), 0.0);
		vec2 bend = texture(mist, at * GRAIN * 1.4 + vec2(time, -time * 0.7)).rg - 0.5;
		vec4 puff = texture(mist, at * GRAIN * 2.2 + bend * 0.22 + vec2(level * 0.37, time * 1.6 + level * 0.2));
		// The higher, the further out and the thinner.
		float ring = smoothstep(-CREEP - 0.06 * level, 0.03, far) * (1.0 - smoothstep(0.0, REACH * (0.35 + puff.r), far + level * 0.05));
		float cover = ring * smoothstep(0.08 + level * 0.25, 0.7 + level * 0.2, puff.r * 0.75 + puff.g * 0.35) * 0.95;
		vec3 light = mix(DEEP, LIT, puff.g * (0.35 + 0.65 * level)) + EMBER * exp(-abs(far) * 26.0) * (1.0 - level) * (0.4 + puff.g);
		color += seen * cover * light;
		seen *= 1.0 - cover;
	}
	float cover = 1.0 - seen;
	ALBEDO = color / max(cover, 0.001);
	ALPHA = cover * shroud;
}
