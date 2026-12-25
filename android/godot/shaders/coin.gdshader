// The coin that decides who begins: a duelist's picture pressed into each side, inside a gold rim with a milled edge.
shader_type spatial;
render_mode unshaded, shadows_disabled, fog_disabled;

uniform sampler2D near : source_color, filter_linear_mipmap_anisotropic; // the player's side, which lies on top
uniform sampler2D far : source_color, filter_linear_mipmap_anisotropic;
uniform vec4 near_window = vec4(0.0, 0.0, 1.0, 1.0);
uniform vec4 far_window = vec4(0.0, 0.0, 1.0, 1.0);
uniform float radius = 1.0;
uniform float flash = 0.0;

const vec3 BLUE = vec3(0.12, 0.5, 1.0);
const vec3 RED = vec3(1.0, 0.16, 0.2);
const float FACE = 0.8; // of the picture's rim, as a share of the coin
const float RIDGES = 90.0;

varying vec3 spot; // on the coin, 1 at its edge
varying vec3 way;

void vertex() {
	spot = VERTEX / radius;
	way = NORMAL;
}

// Gold as it looks when it faces a bright sky and a dark ground.
vec3 gold(vec3 normal) {
	float light = 0.5 + 0.5 * dot(normal, normalize(vec3(-0.35, 0.8, 0.45)));
	vec3 color = mix(vec3(0.16, 0.06, 0.015), vec3(0.72, 0.42, 0.11), smoothstep(0.2, 0.9, light));
	return color + vec3(1.0, 0.92, 0.7) * pow(light, 14.0) * 0.9;
}

void fragment() {
	float away = length(spot.xz);
	bool top = way.y > 0.0;
	if (abs(way.y) < 0.5) {
		float turn = atan(spot.z, spot.x) / TAU * RIDGES;
		ALBEDO = gold(normalize(NORMAL)) * (0.55 + 0.45 * abs(sin(turn * PI)));
	} else {
		vec2 at = vec2(spot.x, top ? spot.z : -spot.z);
		vec4 window = top ? near_window : far_window;
		vec2 inside = window.xy + (at / FACE * 0.5 + 0.5) * window.zw;
		vec4 art = top ? texture(near, inside) : texture(far, inside);
		vec3 tint = top ? BLUE : RED;
		// The rim bulges, so that it catches the light on one side.
		float bulge = (away - (1.0 + FACE) * 0.5) / (1.0 - FACE) * 2.0;
		vec3 flat_way = normalize(NORMAL);
		vec3 outward = normalize(TANGENT * at.x + BINORMAL * at.y + 0.0001);
		vec3 rim = gold(normalize(flat_way + outward * bulge * 1.1));
		float sheen = exp(-pow((at.x + at.y - (flat_way.y + flat_way.x) * 3.0) * 2.2, 2.0));
		vec3 stage = tint * (0.55 - 0.4 * away);
		vec3 face = mix(stage, art.rgb, art.a);
		face = mix(face, face * vec3(1.15, 1.0, 0.75), 0.4) * (0.7 + 0.4 * max(flat_way.z, 0.0)) + sheen * 0.22;
		float groove = smoothstep(0.03, 0.0, abs(away - FACE));
		vec3 color = mix(face, rim, smoothstep(FACE - 0.01, FACE + 0.01, away));
		ALBEDO = mix(color, tint * 1.6, groove);
	}
	ALBEDO = mix(ALBEDO, vec3(1.6), flash);
}
