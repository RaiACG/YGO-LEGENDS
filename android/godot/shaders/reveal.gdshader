// The stage of a summoned ace: its own artwork, out of focus, behind lines of speed in its colour. For a monster that does
// not come out of its card, the artwork itself stands before it in a slanted pane with edges of light.
shader_type canvas_item;

uniform sampler2D picture : source_color, filter_linear_mipmap;
uniform vec4 window = vec4(0.0, 0.0, 1.0, 1.0); // of the artwork on the picture
uniform vec2 size = vec2(951.0, 669.0);
uniform vec4 tint : source_color = vec4(0.4, 0.7, 1.0, 1.0);
uniform float age = 0.0; // 0 to 1 over the whole scene
uniform float open = 1.0;
uniform float pane = 1.0; // 0: no pane, the monster stands there itself
uniform vec2 edges = vec2(0.06, 0.6); // of the pane, along the display's longer side
uniform float lean = 0.16;
uniform float mirrored = 0.0; // 1: the opponent's comes from the right

const float BLUR = 0.045;
const int TAPS = 12;

float hash(float n) {
	return fract(sin(n * 91.7) * 4375.5);
}

vec3 art(vec2 at, float detail) {
	return textureLod(picture, window.xy + clamp(at, vec2(0.01), vec2(0.99)) * window.zw, detail).rgb;
}

vec3 blurred(vec2 at) {
	vec3 sum = vec3(0.0);
	for (int i = 0; i < TAPS; i++) {
		float turn = float(i) * 2.4;
		sum += art(at + vec2(cos(turn), sin(turn)) * BLUR * sqrt((float(i) + 0.5) / float(TAPS)), 3.0);
	}
	return sum / float(TAPS);
}

void fragment() {
	bool tall = size.y > size.x;
	vec2 at = vec2(mix(UV.x, 1.0 - UV.x, mirrored), UV.y);
	float along = tall ? at.y + (at.x - 0.5) * lean : at.x + (at.y - 0.5) * lean;
	float across = tall ? at.x : at.y;
	// The backdrop drifts against the pane.
	vec2 wide = (UV - 0.5) * size / max(size.x, size.y);
	vec3 color = blurred(wide * mix(0.78, 0.7, age) + vec2(0.5, 0.42)) * 0.62;
	color = mix(color, tint.rgb * dot(color, vec3(0.4, 0.5, 0.2)) * 1.5, 0.4);
	// Lines of speed, slanted like the pane.
	float row = floor((tall ? UV.x + UV.y * lean : UV.y - UV.x * lean * 0.4) * 110.0);
	float run = fract((tall ? UV.y : at.x) * 0.45 - age * (1.2 + 2.2 * hash(row)) + hash(row + 7.0));
	float streak = smoothstep(0.72, 1.0, run) * step(0.62, hash(row + 3.0));
	color += mix(tint.rgb, vec3(1.0), 0.35) * streak * 0.6;
	color *= 0.55 + 0.55 * smoothstep(0.95, 0.3, length(UV - 0.5));
	if (pane > 0.0) {
		float middle = (edges.x + edges.y) * 0.5;
		vec2 centre = tall ? vec2(0.5, middle) : vec2(mix(middle, 1.0 - middle, mirrored), 0.5);
		float side = tall ? max(size.x, (edges.y - edges.x + lean) * size.y) : max(size.y, (edges.y - edges.x + lean) * size.x);
		vec2 on_art = (UV - centre) * size / side * mix(0.98, 0.9, age) + 0.5;
		float inside = smoothstep(-0.0015, 0.0015, along - edges.x) * smoothstep(-0.0015, 0.0015, edges.y - along);
		// Its shadow falls on the backdrop.
		float beside = max(edges.x - along, along - edges.y);
		color *= mix(1.0, 0.35, exp(-max(beside, 0.0) * 22.0));
		vec3 sharp = art(on_art, 0.0) * 1.06;
		float glint = exp(-pow((along - mix(-0.4, 1.5, age * 1.6) + across * 0.3) * 14.0, 2.0));
		color = mix(color, sharp + glint * 0.35, inside);
		float rim = min(abs(along - edges.x), abs(along - edges.y));
		color += mix(tint.rgb, vec3(1.0), 0.75) * (smoothstep(0.0042, 0.0022, rim) + 0.45 * exp(-rim * 60.0) + 0.0);
		float second = min(abs(along - edges.x + 0.014), abs(along - edges.y - 0.014));
		color += tint.rgb * smoothstep(0.0022, 0.0008, second);
	}
	// It opens like a blade that is drawn across the display, and closes the same way.
	float cut = abs(along - 0.5 + (across - 0.5) * 0.5) * 1.0;
	float seen = smoothstep(open * 1.1, open * 1.1 - 0.02, cut);
	color += mix(tint.rgb, vec3(1.0), 0.7) * exp(-abs(cut - open * 1.1) * 40.0) * step(open, 0.99) * 1.5;
	COLOR = vec4(color, seen);
}
