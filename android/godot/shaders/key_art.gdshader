// The scene behind the menus, over the whole display. A deck's monster stands large before its own artwork, blurred into
// a bright backdrop with slanted lights and speed lines; everything shifts at its own depth when the phone tilts.
// `change` wipes to the next monster. The pictures hold the artwork, their alpha the monster's outline.
shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never, shadows_disabled;

uniform sampler2D picture : source_color, filter_linear_mipmap, repeat_disable;
uniform sampler2D next : source_color, filter_linear_mipmap, repeat_disable;
// Where the monster stands on the display: middle and size, in shares of the display's height.
uniform vec3 spot = vec3(0.9, 0.5, 1.0);
// The player's own pictures: each fills the display, without a monster cut out of it.
uniform bool whole = false;
uniform float aspect = 1.4;
uniform float change = 0.0;
uniform vec2 lean = vec2(0.0);

const float BLUR = 4.0;
const float TINT_BLUR = 9.0;
const float WIPE_SLANT = 0.35;
// How much of a picture taller than the display is cut off above, of all that is cut off: faces are rather high up.
const float COVER_TOP = 0.2;

float hash(float n) {
	return fract(sin(n * 127.1) * 43758.5);
}

vec3 vivid(vec3 color, float amount) {
	return max(mix(vec3(dot(color, vec3(0.3, 0.59, 0.11))), color, amount), vec3(0.0));
}

// The artwork without its details; a few taps hide the texels of the small mipmap.
vec3 blurred(sampler2D from, vec2 at) {
	vec3 sum = vec3(0.0);
	for (int i = 0; i < 16; i++) {
		// A sunflower's spiral covers the disc evenly.
		float turn = float(i) * 2.4;
		vec2 off = vec2(cos(turn), sin(turn)) * sqrt(float(i) + 0.5) * 0.013;
		sum += textureLod(from, clamp(at + off, 0.02, 0.98), BLUR).rgb;
	}
	return sum / 16.0;
}

vec3 scene(sampler2D from, vec2 p) {
	vec2 away = p - spot.xy;
	float far = length(away);
	vec3 tint = vivid(textureLod(from, vec2(0.5), TINT_BLUR).rgb, 2.6);
	tint = tint / max(max(tint.r, max(tint.g, tint.b)), 0.01);
	vec2 wide = vec2(p.x / aspect, p.y);
	vec3 color = vivid(blurred(from, wide * 0.8 + 0.1 + lean * 0.02), 1.7) * 0.75 + tint * 0.1;
	// Slanted sheets of light drift behind the monster.
	float across = p.x + p.y * 0.32;
	for (int i = 0; i < 3; i++) {
		float n = float(i);
		float at = fract(across * (0.55 + n * 0.3) - TIME * (0.012 + n * 0.007) + n * 0.37 + lean.x * 0.04 * n);
		color += tint * smoothstep(0.0, 0.02, at) * smoothstep(0.34, 0.06, at) * 0.16;
	}
	// Speed lines shoot out from behind it.
	float turn = atan(away.y, away.x) * 26.0;
	float line = hash(floor(turn));
	float run = fract(far * 0.5 - TIME * (0.1 + line * 0.25) + line * 7.0);
	float thin = smoothstep(0.5, 0.1, abs(fract(turn) - 0.5) * (1.0 + 3.0 * line));
	color += mix(tint, vec3(1.0), 0.35) * thin * step(0.62, line) * smoothstep(0.75, 1.0, run) * smoothstep(0.25, 0.7, far) * 0.55;
	color += tint * exp(-far * far * 5.0) * 0.75;
	// The monster breathes, more at its head than at its feet, and stands before the rest.
	vec2 at = away / (spot.z * (1.0 + 0.01 * sin(TIME * 0.9)));
	at.x += sin(TIME * 0.8 + at.y * 2.0) * 0.006 * (0.5 - at.y);
	at += 0.5 + lean * 0.05;
	vec2 inside = clamp(at, 0.003, 0.997);
	vec2 rim = smoothstep(vec2(0.0), vec2(0.05), at) * smoothstep(vec2(1.0), vec2(0.95), at);
	float shape = texture(from, inside).a * rim.x * rim.y;
	vec2 shade_at = clamp(at + vec2(0.035, -0.03), 0.003, 0.997);
	color *= 1.0 - 0.6 * textureLod(from, shade_at, 4.0).a * rim.x * rim.y;
	vec3 body = texture(from, inside).rgb;
	body = vivid(body, 1.15);
	float light = shape - texture(from, clamp(at + vec2(-0.006, 0.008), 0.003, 0.997)).a;
	body += mix(tint, vec3(1.0), 0.5) * clamp(light, 0.0, 1.0) * 0.8;
	float sweep = fract(TIME * 0.07) * 4.0 - 1.0;
	body += body * smoothstep(0.12, 0.0, abs(at.x + at.y * 0.4 - sweep)) * 0.9;
	return mix(color, body, shape);
}

// The whole picture, as large as it takes to leave no edge free.
vec3 covering(sampler2D from, vec2 uv) {
	vec2 pixels = vec2(textureSize(from, 0));
	float slim = pixels.x / pixels.y / aspect;
	vec2 part = slim > 1.0 ? vec2(1.0 / slim, 1.0) : vec2(1.0, slim);
	part *= 0.97 + 0.01 * sin(TIME * 0.5);
	vec2 start = (1.0 - part) * vec2(0.5, COVER_TOP);
	return texture(from, clamp(start + uv * part + lean * 0.015, 0.0, 1.0)).rgb;
}

vec3 shown(sampler2D from, vec2 uv, vec2 p) {
	return whole ? covering(from, uv) : scene(from, p);
}

void fragment() {
	vec2 p = vec2(UV.x * aspect, UV.y);
	float front = change * (1.0 + WIPE_SLANT * 2.0) * 1.1 - 0.05 - (UV.x + UV.y * WIPE_SLANT);
	vec3 color = front > 0.0 && change > 0.0 ? shown(next, UV, p) : shown(picture, UV, p);
	color += vec3(0.9, 0.97, 1.0) * exp(-abs(front) * 34.0) * step(0.001, change) * 1.6;
	// The edges are darker, where bars and buttons stand.
	color *= 1.0 - 0.45 * smoothstep(0.32, 0.72, length(UV - 0.5));
	ALBEDO = color;
}
