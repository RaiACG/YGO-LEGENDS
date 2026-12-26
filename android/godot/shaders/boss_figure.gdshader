// A boss on their stage (boss_entrance.gd): a black shape with a burning edge until `lit` shows them.
shader_type canvas_item;

uniform float lit = 0.0;
uniform float flash = 0.0;
uniform float foot = 1.0; // where the figure ends: many pictures leave their lowest part empty

const vec3 SHAPE = vec3(0.015, 0.0, 0.02);
const vec3 EDGE = vec3(1.0, 0.24, 0.16);
const vec2 LIGHT_FROM = vec2(0.012, -0.012);
const float SWALLOWED = 0.72; // from this share of the figure down the smoke swallows them
const vec2 SIDES = vec2(0.015, 0.2); // how far in the picture's sides fade, at the top and at the foot, where coats are cut

void fragment() {
	vec4 color = texture(TEXTURE, UV);
	// The edge is where a step towards the light leaves the figure.
	float left = texture(TEXTURE, UV + LIGHT_FROM * vec2(-1.0, 1.0)).a;
	float right = texture(TEXTURE, UV + LIGHT_FROM).a;
	float rim = color.a * (1.0 - min(left, right));
	vec3 shown = mix(SHAPE, color.rgb, lit) + EDGE * rim * mix(1.5, 0.55, lit);
	shown = mix(shown, vec3(1.0, 0.92, 0.95), flash * 0.85);
	float down = UV.y / foot;
	float side = min(UV.x, 1.0 - UV.x) / mix(SIDES.x, SIDES.y, down * down);
	float fade = (1.0 - smoothstep(SWALLOWED, 0.98, down)) * smoothstep(0.0, 1.0, side);
	COLOR = vec4(shown, color.a * fade * COLOR.a);
}
