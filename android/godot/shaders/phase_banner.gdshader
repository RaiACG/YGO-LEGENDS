// The slanted band behind a phase or a turn: glass in the duelist's colour with bright edges and light running over it.
shader_type canvas_item;

uniform vec4 tint : source_color = vec4(0.2, 0.4, 1.0, 1.0);
uniform vec2 size = vec2(951.0, 60.0);
uniform float open = 1.0; // how far it has shot over the display
uniform float gone = 0.0; // how far its beginning has followed
uniform float mirrored = 0.0;

const float LEAN = 0.55;
const float SOFT = 0.16; // the length of its fading ends, as a share of the display

float hash(float n) {
	return fract(sin(n * 91.7) * 4375.5);
}

void fragment() {
	vec2 at = vec2(mix(UV.x, 1.0 - UV.x, mirrored), UV.y);
	float along = at.x + (at.y - 0.5) * LEAN * size.y / size.x * mix(1.0, -1.0, mirrored);
	float reach = open * (1.0 + SOFT);
	float left = gone * (1.0 + SOFT);
	float there = smoothstep(reach, reach - SOFT, along) * smoothstep(left - SOFT, left, along);
	// Fainter towards the display's edges.
	there *= mix(0.72, 1.0, smoothstep(0.0, 0.3, UV.x) * smoothstep(1.0, 0.7, UV.x));
	vec3 deep = tint.rgb * tint.rgb * 0.42;
	vec3 color = mix(deep, tint.rgb * 0.75, pow(1.0 - at.y, 1.4));
	float row = floor(at.y * 14.0);
	float run = fract(along * 0.7 - TIME * (0.6 + 1.6 * hash(row)) + hash(row + 5.0));
	color += tint.rgb * smoothstep(0.8, 1.0, run) * step(0.45, hash(row + 2.0)) * 0.4;
	float edge = min(at.y, 1.0 - at.y) * size.y;
	color += mix(tint.rgb, vec3(1.0), 0.65) * smoothstep(2.6, 0.8, edge);
	color += vec3(1.0) * exp(-abs(along - reach + SOFT * 0.5) * 26.0) * step(open, 0.99);
	COLOR = vec4(color, there * 0.93);
}
