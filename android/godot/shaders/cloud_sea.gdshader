// The sea of clouds far below the Celestial Sanctum. It has height: the eye goes down through it in steps, so that near
// tops slide over what lies deeper. The moon lights the tops, the gaps sink into the night, and all of it fades to haze.
shader_type spatial;
render_mode unshaded, shadows_disabled, fog_disabled;

uniform sampler2D mist : filter_linear_mipmap, repeat_enable; // clouds, veils
uniform vec3 haze : source_color = vec3(0.55, 0.32, 0.72);
uniform float shade = 0.27; // the board shall stay the brightest thing in sight

const int STEPS = 7;
const float HIDDEN = 0.03; // nothing below is seen any more
const float THICK = 13.0; // world units from the highest tops to the ground of the gaps
const float SPAN = 105.0; // world units that the largest shapes repeat after
const vec2 TO_MOON = vec2(-1.6, -2.2);
const vec3 LIT = vec3(1.0, 0.62, 0.95);
const vec3 BODY = vec3(0.2, 0.09, 0.55);
const vec3 UNDERSIDE = vec3(0.03, 0.02, 0.16);
const vec3 NIGHT = vec3(0.015, 0.015, 0.09);

varying vec2 at;

// How high the clouds stand at a place, from 0 to 1.
float height(vec2 spot) {
	float drift = TIME * 0.0011;
	float broad = texture(mist, spot / SPAN + drift).r;
	float lumps = texture(mist, spot / SPAN * 3.3 - drift * 1.7).r;
	float wisps = texture(mist, spot / SPAN * 9.0 + drift * 2.5).r;
	return broad * 0.6 + lumps * 0.28 + wisps * 0.12;
}

void vertex() {
	at = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz;
}

void fragment() {
	vec3 eye = (INV_VIEW_MATRIX * vec4(VIEW, 0.0)).xyz;
	vec2 slide = -eye.xz / max(eye.y, 0.2) * THICK / float(STEPS);
	vec3 color = vec3(0.0);
	float seen = 1.0;
	for (int i = 0; i < STEPS; i++) {
		float level = 1.0 - (float(i) + 0.5) / float(STEPS);
		vec2 spot = at + slide * float(i);
		float stands = height(spot);
		float cover = smoothstep(0.0, 0.16, stands - (0.4 + level * 0.42));
		if (cover <= 0.0) {
			continue;
		}
		float toward = clamp((stands - height(spot + TO_MOON)) * 8.0 + 0.2, 0.0, 1.0);
		vec3 cloud = mix(UNDERSIDE, BODY, level) + LIT * toward * (0.15 + level * level * 0.95);
		color += seen * cover * cloud;
		seen *= 1.0 - cover;
		if (seen < HIDDEN) {
			break;
		}
	}
	color += seen * NIGHT;
	ALBEDO = mix(color * shade, haze * shade, smoothstep(60.0, 200.0, length(at)));
}
