// A material on its way into a gate: the card, which turns into light in the gate's colour.
shader_type canvas_item;

uniform vec4 tint : source_color = vec4(1.0);
uniform float light = 0.0; // 0: the card, 1: nothing but light
uniform float wind = 0.0; // how far its middle has turned ahead of its edge, as two monsters melt into one
uniform vec2 room = vec2(0.6); // the card's size as a share of the picture; around it lies its glow

const float CORNER = 0.035;
const float ASPECT = 1.46;

void fragment() {
	vec2 from = UV - 0.5;
	float twist = wind * max(0.5 - length(from), 0.0);
	vec2 at = vec2(from.x * cos(twist) - from.y * sin(twist), from.x * sin(twist) + from.y * cos(twist)) / room;
	vec2 off = (abs(at) - 0.5) * vec2(1.0, ASPECT) + CORNER;
	float away = length(max(off, vec2(0.0))) + min(max(off.x, off.y), 0.0) - CORNER;
	float inside = smoothstep(0.008, -0.008, away);
	vec3 card = texture(TEXTURE, clamp(at + 0.5, vec2(0.0), vec2(1.0))).rgb;
	vec3 color = mix(card, mix(tint.rgb, vec3(1.0), 0.8) * 1.3, light);
	float halo = pow(clamp(1.0 - max(away, 0.0) / 0.33, 0.0, 1.0), 3.0) * (0.45 + 0.55 * light);
	COLOR = vec4(mix(mix(tint.rgb, vec3(1.0), 0.25 * light), color, inside), max(inside, halo)) * vec4(1.0, 1.0, 1.0, COLOR.a);
}
