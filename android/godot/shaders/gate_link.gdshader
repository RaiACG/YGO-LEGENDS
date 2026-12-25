// The gate of a Link Summon: a frame with eight arrows at the end of a shaft of circuits. The monster's own arrows light
// up one after the other as its materials reach them.
shader_type canvas_item;

#include "res://shaders/gate.gdshaderinc"

uniform int arrows = 0; // the engine's bits: 1 2 4 below, 8 and 32 beside, 64 128 256 above

const vec3 BLUE = vec3(0.05, 0.4, 1.0);
const vec3 RED = vec3(1.0, 0.2, 0.04);
const float SPREAD = 0.62; // how far the arrows are from the middle
// Bit and direction of every arrow, around the frame.
const int BITS[8] = {128, 256, 32, 4, 2, 1, 8, 64};

float box(vec2 p, vec2 half_size) {
	vec2 off = abs(p) - half_size;
	return length(max(off, vec2(0.0))) + min(max(off.x, off.y), 0.0);
}

void fragment() {
	vec2 p = gate_place(UV);
	float swell = mix(0.72, 1.12, smoothstep(0.0, 0.8, age)) + smoothstep(FLASH - 0.1, 1.0, age) * 2.5;
	vec2 g = turned(0.35 * (1.0 - smoothstep(0.0, 0.45, age))) * p / swell;
	float square = max(abs(p.x), abs(p.y));
	// The shaft: four walls of circuits that rush by.
	float deep = 0.6 / (square + 0.04);
	float across = (abs(p.x) > abs(p.y) ? p.y : p.x) / (square + 0.001);
	float run = deep + age * 5.0;
	vec2 cell = vec2(across * 5.0, run * 3.0);
	float chance = hash(dot(floor(cell), vec2(13.0, 71.0)));
	vec2 inside = fract(cell);
	float path = chance > 0.5 ? abs(inside.x - 0.5) : abs(inside.y - 0.5);
	float line = smoothstep(0.07, 0.02, path) * step(0.25, fract(chance * 7.0));
	float node = smoothstep(0.17, 0.1, length(inside - 0.5)) * step(0.72, chance);
	float near = smoothstep(0.12, 1.3, square);
	vec3 color = vec3(0.0, 0.012, 0.04) + BLUE * 0.1 * near;
	color += BLUE * (line * 0.75 + node * 1.5) * near * (0.4 + 0.9 * pow(0.5 + 0.5 * sin(run * 1.6 - age * 22.0 + chance * 4.0), 2.0));
	// The frame: two square rings, the inner one turned.
	float outer = box(g, vec2(0.46));
	float inner = box(turned(PI / 4.0) * g, vec2(0.25));
	color *= smoothstep(-0.02, 0.12, outer) * 0.8 + 0.2;
	color += BLUE * glow(outer, 0.01) * 0.5 + vec3(0.7, 0.9, 1.0) * smoothstep(0.014, 0.006, abs(outer));
	color += BLUE * smoothstep(0.05, 0.0, abs(outer + 0.05)) * step(0.4, fract((g.x + g.y) * 9.0 + age * 3.0)) * 0.7;
	color += BLUE * glow(inner, 0.008) * 0.45 + vec3(0.6, 0.85, 1.0) * smoothstep(0.01, 0.003, abs(inner));
	float order = 0.0;
	for (int i = 0; i < 8; i++) {
		vec2 way = turned(float(i) * PI / 4.0) * vec2(0.0, -1.0);
		float reach = i % 2 == 0 ? SPREAD : SPREAD * 1.24;
		vec2 local = g - way * reach;
		float along = dot(local, way);
		float side = abs(dot(local, vec2(-way.y, way.x)));
		// A broad triangle that points away from the middle.
		float shape = max(side * 0.62 + along * 0.8 - 0.06, -along - 0.05);
		bool own = (arrows & BITS[i]) != 0;
		float when = 0.24 + order * 0.07;
		float lit = own ? smoothstep(when, when + 0.05, age) : 0.0;
		order += own ? 1.0 : 0.0;
		vec3 tint = mix(BLUE * 0.35, RED, lit);
		color += tint * smoothstep(0.006, -0.006, shape) * mix(0.7, 2.6, lit);
		color += mix(BLUE, RED, lit) * glow(max(shape, 0.0), 0.006) * mix(0.12, 0.5, lit);
		// Each arrow answers with a flash as it is reached.
		float flash = lit * exp(-(age - when) * 16.0);
		color += vec3(1.0, 0.7, 0.4) * flash * exp(-length(local) * 7.0) * 3.0;
	}
	// Light wells up in the middle once all arrows are lit.
	float full = smoothstep(0.55, 0.9, age);
	color += mix(BLUE, vec3(1.0), 0.55) * exp(-max(box(g, vec2(0.2)), 0.0) * 6.0) * full * 1.6;
	color += stars(p, 4.0, 70.0) * vec3(0.5, 0.8, 1.0) * 1.2;
	COLOR = gate_picture(color, UV, vec3(0.6, 0.85, 1.0));
}
