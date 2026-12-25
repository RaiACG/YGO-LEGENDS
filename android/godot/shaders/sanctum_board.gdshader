// The Celestial Sanctum's drawn surfaces: dark enamel with inlaid gold and engraved light. The lines of light breathe and
// take the colour of the player whose turn it is; on the board each half cracks as its player loses Life Points.
shader_type spatial;
render_mode cull_disabled;

#include "res://shaders/wave.gdshaderinc"

uniform sampler2D picture : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D parts : filter_linear_mipmap_anisotropic; // gold, light, sunken floor
uniform sampler2D relief : hint_normal, filter_linear_mipmap_anisotropic;
uniform sampler2D cracks : hint_default_black, filter_linear_mipmap_anisotropic; // cracks, how late they show
uniform vec3 near_color : source_color;
uniform vec3 far_color : source_color;
uniform vec2 active = vec2(0.0); // of the near and the far half
uniform vec2 damage = vec2(0.0);
uniform float heat = 0.12;
uniform float flare = 0.0;
uniform float glow = 0.5; // of the engraved lines
uniform float shade = 1.0; // of the enamel; the gold keeps its light
uniform float foot_shade = 0.0; // 1 where the surface sinks into darkness at its foot
uniform bool cut_out = false; // the picture is see-through in places

const vec3 SIDE = vec3(0.035, 0.025, 0.12); // the plain enamel of a plate's sides
const vec3 SHEEN = vec3(0.4, 0.26, 0.9);
const vec3 MOONLIGHT = vec3(0.42, 0.5, 1.0);

varying vec2 spot; // on the table

void vertex() {
	spot = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz;
}

void fragment() {
	vec4 drawn = texture(picture, UV);
	vec3 part = texture(parts, UV).rgb * COLOR.r;
	vec2 crack = texture(cracks, UV).rg * COLOR.r;
	drawn.rgb = mix(SIDE, drawn.rgb, COLOR.r);
	float far_half = smoothstep(0.02, -0.02, spot.y);
	float hurt = mix(damage.x, damage.y, far_half);
	// Cracks open first where they come early, and grow wider.
	float open = smoothstep(crack.g * 0.8 - 0.05, crack.g * 0.8 + 0.12, hurt * 0.95) * step(0.001, hurt);
	float split = smoothstep(0.08, 0.35, crack.r) * open;
	if (cut_out) {
		ALPHA = drawn.a;
		ALPHA_SCISSOR_THRESHOLD = 0.5;
	}
	float depth = mix(1.0, mix(0.22, 1.0, smoothstep(0.05, 0.62, UV.y)), foot_shade);
	ALBEDO = drawn.rgb * depth * mix(shade, 1.0, part.r) * mix(1.0, 0.1, split);
	NORMAL_MAP = mix(vec3(0.5, 0.5, 1.0), texture(relief, UV).rgb, COLOR.r);
	METALLIC = part.r * 0.7;
	// Enamel may not mirror so much of the light that its colour is lost.
	ROUGHNESS = mix(0.6, 0.38, part.r);
	SPECULAR = 0.1;
	// Enamel catches the violet of the sky where it turns away from the eye.
	float edge = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	vec3 side = mix(near_color, far_color, far_half);
	float turn = mix(active.x, active.y, far_half);
	float breath = 0.75 + 0.25 * sin(TIME * 1.3 + spot.x * 0.6 + spot.y * 0.4);
	EMISSION = mix(MOONLIGHT, side, turn * 0.75) * part.g * breath * (glow + turn * 0.2 + flare);
	EMISSION += SHEEN * edge * (1.0 - part.r) * depth * 0.35;
	EMISSION += wave_color * (part.r * 0.5 + part.g) * wave_there(spot) * 2.6;
	EMISSION += mix(side, vec3(1.0), 0.35) * 1.7 * split * heat;
}
