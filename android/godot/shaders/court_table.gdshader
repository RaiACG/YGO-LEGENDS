// The Veiled Court's table: polished midnight stone with gold inlay. The inlay of the player whose turn it is shines in their colour, and
// each half cracks as its player loses Life Points; new cracks glow.
shader_type spatial;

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

varying float face;
varying float depth; // below the table's top

void vertex() {
	face = step(0.5, NORMAL.y);
	depth = -VERTEX.y;
}

void fragment() {
	float far_half = smoothstep(0.51, 0.49, UV.y);
	vec3 surface = texture(table_surface, UV).rgb;
	vec2 crack = texture(table_cracks, UV).rg;
	float hurt = mix(damage.x, damage.y, far_half);
	// Cracks open first where they come early, and grow wider.
	float open = smoothstep(crack.g * 0.8 - 0.05, crack.g * 0.8 + 0.12, hurt * 0.95) * step(0.001, hurt);
	float split = smoothstep(0.08, 0.35, crack.r) * open;
	float gold = surface.b * face;
	// The sides: two golden lines around plain stone.
	float carved = smoothstep(0.03, 0.01, min(abs(depth - 0.2), abs(depth - 0.7)));
	vec3 side = mix(vec3(0.13, 0.14, 0.34), vec3(1.0, 0.72, 0.32), carved) * (1.0 - 0.5 * depth);
	ALBEDO = mix(side, texture(table, UV).rgb * mix(1.0, 0.06, split), face);
	NORMAL_MAP = mix(vec3(0.5, 0.5, 1.0), texture(table_normal, UV).rgb, face);
	NORMAL_MAP_DEPTH = 1.0;
	AO = mix(1.0, surface.r, face);
	AO_LIGHT_AFFECT = 0.7;
	ROUGHNESS = mix(0.8, surface.g, face);
	METALLIC = gold * 0.6;
	vec3 tint = mix(near_color, far_color, far_half);
	float turn = mix(active.x, active.y, far_half);
	float wave = 0.8 + 0.2 * sin(TIME * 1.6 + UV.x * 14.0);
	// Only the zones' own lines carry the light; the rail around the table stays gold.
	vec2 rim = abs(UV - 0.5);
	float inner = step(rim.x, 0.478) * step(rim.y, 0.47);
	ALBEDO *= mix(vec3(1.0), tint, gold * turn * inner);
	EMISSION = vec3(1.0, 0.66, 0.24) * gold * (1.0 - turn * inner) * 0.3;
	EMISSION += tint * gold * turn * wave * inner * (0.55 + flare);
	EMISSION += mix(tint, vec3(1.0), 0.35) * 1.7 * split * face * heat;
}
