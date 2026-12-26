// The lock on a card that an effect picks: four brackets that close in on the card inside a turning, broken ring.
shader_type canvas_item;

uniform vec2 size = vec2(200.0); // of the whole picture, in points
uniform vec2 card = vec2(30.0, 45.0); // half the card's size, in points
uniform vec4 tint : source_color = vec4(1.0, 0.38, 0.42, 1.0);
uniform float closed = 1.0; // 0: still wide open, 1: around the card

const float LINE = 1.7;
const float ARM = 0.42; // a bracket's arm, as a share of the card's half width
const float GAP = 5.0; // between the card and its brackets

float stroke(float away, float width) {
	return smoothstep(width + 0.8, width - 0.4, away) + exp(-max(away - width, 0.0) * 0.32) * 0.4;
}

void fragment() {
	vec2 p = (UV - 0.5) * size;
	float open = 1.0 - closed;
	vec2 corner = card + GAP + open * card.x * 1.6;
	vec2 q = abs(p);
	float arm = card.x * ARM;
	// The nearer arm of this quarter's bracket.
	float across = length(vec2(q.x - clamp(q.x, corner.x - arm, corner.x), q.y - corner.y));
	float down = length(vec2(q.x - corner.x, q.y - clamp(q.y, corner.y - arm, corner.y)));
	float light = stroke(min(across, down), LINE);

	float radius = length(card) + GAP * 2.5 + open * card.x * 2.0;
	float turn = atan(p.y, p.x) / TAU + TIME * 0.12 + open * 0.3;
	float dashes = smoothstep(0.3, 0.33, abs(fract(turn * 3.0) - 0.5) * 2.0);
	float ticks = step(0.5, fract(turn * 48.0));
	float ring = abs(length(p) - radius);
	light += stroke(ring, 1.0) * dashes * 0.8 + stroke(abs(ring - 5.0), 1.6) * ticks * 0.25;
	COLOR = vec4(mix(tint.rgb, vec3(1.0), clamp(light - 0.75, 0.0, 0.7)), clamp(light, 0.0, 1.0) * smoothstep(0.0, 0.4, closed));
}
