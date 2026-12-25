// What the gates of the Extra Deck's summons share (gate_*.gdshader): each fills the display with a place of its own that
// `age` leads from its opening (0) to the flash the monster comes out of (1).
uniform vec2 size = vec2(951.0, 669.0); // of the display
uniform float age = 0.0;
uniform float open = 1.0; // 0: nothing is seen yet
uniform vec2 centre = vec2(0.5); // where it opens
uniform sampler2D haze : repeat_enable, filter_linear_mipmap; // cloudy noise that repeats

const float FLASH = 0.86; // the age at which the light begins to take the whole display

float hash(float n) {
	return fract(sin(n * 91.345) * 47453.5453);
}

// Always from the full picture: where an angle jumps back to its start, a smaller one would show as a line.
float cloud(vec2 at) {
	return textureLod(haze, at, 0.0).r;
}

mat2 turned(float angle) {
	return mat2(vec2(cos(angle), sin(angle)), vec2(-sin(angle), cos(angle)));
}

// The place from the middle of the display, by its shorter side: -1 to 1.
vec2 gate_place(vec2 uv) {
	return (uv - 0.5) * size / min(size.x, size.y) * 2.0;
}

// How sharply light falls off around a line.
float glow(float away, float width) {
	return width / (abs(away) + width * 0.35);
}

// Single stars that stream out of the middle.
float stars(vec2 p, float speed, float count) {
	float turn = atan(p.y, p.x) / TAU * count;
	float ray = floor(turn);
	float far = fract(hash(ray) * 7.0 - age * speed * (0.6 + hash(ray + 3.0)) + 0.32 * log(length(p) + 0.02) * -1.0);
	float thin = exp(-pow((fract(turn) - 0.5) * 11.0, 2.0));
	return 0.65 * thin * smoothstep(0.86, 1.0, 1.0 - far) * smoothstep(0.05, 0.6, length(p));
}

// The picture as it is shown: opening from the monster's place, darker towards the corners, ending in light.
vec4 gate_picture(vec3 color, vec2 uv, vec3 light) {
	vec2 p = gate_place(uv);
	color *= smoothstep(2.6, 0.5, length(p));
	float burst = smoothstep(FLASH, 1.0, age);
	color += light * burst * 3.0 * exp(-length(p) * mix(3.5, 0.0, burst)) + vec3(burst * burst * burst);
	// Highlights bend towards white instead of being cut off.
	color = 1.0 - exp(-color * 1.25);
	float far = length((uv - centre) * size / min(size.x, size.y));
	float seen = smoothstep(open * 2.4, open * 2.4 - 0.35, far + 0.05 * cloud(uv * 2.0)) * step(0.001, open);
	return vec4(color, seen);
}
