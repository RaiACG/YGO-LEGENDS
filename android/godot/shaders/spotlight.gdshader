// Darkness over the whole table but for the card that acts and those it picks, which stay in the light.
shader_type canvas_item;

uniform vec2 size = vec2(951.0, 669.0);
uniform vec4 spot = vec4(400.0, 300.0, 60.0, 90.0); // the card's middle and half its size, in pixels
const int MOST_TARGETS = 6;
uniform vec4 targets[MOST_TARGETS]; // like spot
uniform int target_count = 0;
uniform vec4 tint : source_color = vec4(0.4, 0.8, 1.0, 1.0);
uniform float dark = 0.6;

// How far a place is from a card: negative inside it.
float distance_to(vec2 at, vec4 card) {
	vec2 off = abs(at - card.xy) - card.zw;
	return length(max(off, vec2(0.0))) + min(max(off.x, off.y), 0.0);
}

void fragment() {
	float away = distance_to(UV * size, spot);
	float reach = max(spot.z, 1.0);
	float shade = dark * smoothstep(0.0, reach * 0.5, away);
	for (int i = 0; i < target_count; i++) {
		shade *= smoothstep(0.0, reach * 0.5, distance_to(UV * size, targets[i]));
	}
	// The card's own light falls on the darkness around it.
	float halo = exp(-max(away, 0.0) / reach * 2.4) * smoothstep(-1.0, 3.0, away) * dark;
	vec3 color = mix(vec3(0.0, 0.004, 0.02), tint.rgb, clamp(halo * 1.4, 0.0, 1.0));
	COLOR = vec4(color, max(shade, halo * 0.75));
}
