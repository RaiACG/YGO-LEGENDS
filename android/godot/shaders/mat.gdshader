// One player's half of the table: a slab of dark metal with a chamfered gold edge, engraved lines that carry light in
// the player's colour, and a crest under the Monster Zones.
shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never;

uniform vec3 tint : source_color = vec3(0.2, 0.6, 1.0);
uniform vec2 size = vec2(12.6, 4.5);
uniform float active = 0.0; // 1 while it is this player's turn

float line(float d, float width) {
	float w = fwidth(d);
	return smoothstep(width + w, width, abs(d));
}

float chamfer(vec2 p, vec2 h, float cut) {
	return max(max(p.x - h.x, p.y - h.y), (p.x + p.y - h.x - h.y + cut) * 0.7071);
}

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void fragment() {
	vec2 at = (UV - 0.5) * size;
	vec2 p = abs(at);
	vec2 h = size * 0.5;
	// The outer corners are cut; the inner edge meets the other half.
	float outer = step(0.5, UV.y);
	float d = chamfer(p, h, 0.75 * outer);
	if (d > 0.0) discard;
	float brushed = 0.9 + 0.2 * hash(vec2(floor(at.y * 70.0), floor(at.x * 1.5)));
	vec3 color = mix(vec3(0.022, 0.028, 0.046), vec3(0.05, 0.062, 0.1), UV.y) * brushed;
	color += tint * 0.09 * exp(-length(at * vec2(0.35, 0.8)));
	// Light from above lies across the metal as a soft, broad sheen.
	color += vec3(0.05, 0.06, 0.08) * exp(-pow((at.x * 0.5 + at.y) * 0.45, 2.0));
	// Circuit-like engraving with light running through it.
	vec2 g = at * 1.35;
	vec2 cell = floor(g);
	vec2 f = fract(g) - 0.5;
	float way = step(0.5, hash(cell));
	float trace = line(mix(f.x + f.y, f.x - f.y, way) * 0.7071, 0.006);
	float run = pow(0.5 + 0.5 * sin((at.x + at.y * 0.6) * 1.4 - TIME * 1.6), 8.0);
	color += tint * trace * (0.04 + 0.45 * run * (0.3 + 0.7 * active));
	// The crest: two rings and a star.
	vec2 c = at - vec2(0.0, -size.y * 0.02);
	float r = length(c);
	float a = atan(c.y, c.x);
	float star = abs(cos(a * 4.0)) * 0.5 + 0.5;
	float crest = line(r - 1.95, 0.012) + line(r - 1.8, 0.005) + line(r - 1.55 * star, 0.008) * step(r, 1.8);
	color += tint * crest * 0.36;
	// Gold edge, lit from above.
	float rim = mix(max(p.x - h.x, -h.y), d, outer);
	float edge = smoothstep(-0.13, -0.11, rim);
	vec3 gold = mix(vec3(0.24, 0.15, 0.05), vec3(1.0, 0.8, 0.42), 0.5 + 0.5 * sin((at.x - at.y) * 0.7 + 1.0)) * 0.8;
	color = mix(color, gold, edge * 0.85);
	color += tint * line(rim + 0.2, 0.012) * (0.45 + 0.75 * active);
	// A band of light along the border between the halves.
	color += tint * exp(-(at.y + h.y) * 9.0) * (0.25 + 0.5 * active);
	ALBEDO = color;
	ALPHA = 0.9 * smoothstep(0.0, -fwidth(d), d);
}
