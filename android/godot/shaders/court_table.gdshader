// The Veiled Court's table: polished marble with gold mouldings, one colour for each half. The gold of the player whose
// turn it is shines, and each half cracks as its player loses Life Points; new cracks glow.
shader_type spatial;

#include "res://shaders/wave.gdshaderinc"

uniform sampler2D table : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D table_normal : hint_normal, filter_linear_mipmap_anisotropic;
uniform sampler2D table_surface : filter_linear_mipmap_anisotropic; // shade in hollows, roughness, metal
uniform sampler2D table_cracks : filter_linear_mipmap_anisotropic; // cracks, how late they show
uniform vec3 near_color : source_color;
uniform vec3 far_color : source_color;
uniform vec2 active = vec2(0.0); // of the near and the far half
uniform vec2 damage = vec2(0.0);
uniform float heat = 0.12;
uniform float flare = 0.0;

const vec3 GOLD = vec3(0.96, 0.46, 0.12);
const vec2 RAIL = vec2(0.957, 0.94); // where the moulding along the edge begins

varying float face;
varying vec2 spot; // on the table
varying float depth; // below the table's top

void vertex() {
	face = step(0.5, NORMAL.y);
	depth = -VERTEX.y;
	spot = VERTEX.xz;
}

void fragment() {
	float far_half = smoothstep(0.501, 0.499, UV.y);
	vec3 surface = texture(table_surface, UV).rgb;
	vec2 crack = texture(table_cracks, UV).rg;
	float hurt = mix(damage.x, damage.y, far_half);
	// Cracks open first where they come early, and grow wider.
	float open = smoothstep(crack.g * 0.8 - 0.05, crack.g * 0.8 + 0.12, hurt * 0.95) * step(0.001, hurt);
	float split = smoothstep(0.08, 0.35, crack.r) * open;
	// The sides: two golden bars around dark stone.
	float bar = smoothstep(0.045, 0.035, min(abs(depth - 0.06), abs(depth - 0.78)));
	float gold = mix(bar, surface.b, face);
	vec3 side = mix(vec3(0.03, 0.045, 0.1), GOLD, bar);
	ALBEDO = mix(side, texture(table, UV).rgb * mix(1.0, 0.06, split), face);
	NORMAL_MAP = mix(vec3(0.5, 0.5, 1.0), texture(table_normal, UV).rgb, face);
	NORMAL_MAP_DEPTH = 1.0;
	AO = mix(1.0, surface.r, face);
	AO_LIGHT_AFFECT = 0.5;
	ROUGHNESS = mix(0.4, surface.g, face);
	METALLIC = gold * 0.85;
	// The marble may not mirror so much of the sky that its colour is lost.
	SPECULAR = mix(0.18, 0.5, gold);
	vec3 tint = mix(near_color, far_color, far_half);
	float turn = mix(active.x, active.y, far_half);
	float wave = 0.75 + 0.25 * sin(TIME * 1.6 + UV.x * 14.0);
	// The moulding along the edge stays plain gold.
	vec2 rim = abs(UV - 0.5) * 2.0;
	float inner = step(rim.x, RAIL.x) * step(rim.y, RAIL.y) * face;
	ALBEDO *= mix(vec3(1.0), tint * 1.5, gold * turn * inner * 0.75);
	EMISSION = GOLD * gold * 0.05 * (1.0 - turn * inner);
	EMISSION += tint * gold * turn * wave * inner * (0.3 + flare * 0.8);
	EMISSION += wave_color * gold * wave_there(spot) * 3.2;
	EMISSION += mix(tint, vec3(1.0), 0.35) * 1.7 * split * face * heat;
}
