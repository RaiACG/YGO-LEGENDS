// Everything solid in an arena, shaded like an anime illustration: light falls in soft-edged steps, shadows are coloured
// instead of black, metal and marble carry one clean highlight, and a bright rim draws the silhouette.
shader_type spatial;

uniform vec3 color : source_color = vec3(0.8);
uniform vec3 shadow_color : source_color = vec3(0.28, 0.27, 0.66);
uniform vec3 rim_color : source_color = vec3(0.75, 0.6, 1.0);
uniform sampler2D relief : hint_normal, filter_linear_mipmap_anisotropic;
uniform sampler2D shade : hint_default_white, filter_linear_mipmap_anisotropic;
uniform float relief_depth = 1.0;
uniform float glow = 0.0; // of its own colour, for golden trim
uniform float rim_strength = 0.3;
uniform float gloss = 48.0;
uniform float shine_strength = 0.22;

varying float hollow;

void fragment() {
	hollow = smoothstep(0.25, 0.95, texture(shade, UV).r);
	// Lighter above than below, as if the sky lit it from over its head.
	float sky = (INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).y * 0.5 + 0.5;
	ALBEDO = mix(color * shadow_color, color, hollow) * mix(0.8, 1.1, sky);
	NORMAL_MAP = texture(relief, UV).rgb;
	NORMAL_MAP_DEPTH = relief_depth;
	ROUGHNESS = 0.45;
	float edge = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	EMISSION = rim_color * smoothstep(0.35, 0.6, edge) * rim_strength * hollow + color * glow;
}

void light() {
	float turned = dot(NORMAL, LIGHT) * 0.5 + 0.5;
	// Two steps: into the light, and into its brightest part.
	float lit = smoothstep(0.5, 0.56, turned) * 0.75 + smoothstep(0.76, 0.84, turned) * 0.25;
	DIFFUSE_LIGHT += lit * ATTENUATION * LIGHT_COLOR / PI;
	float shine = pow(max(dot(NORMAL, normalize(LIGHT + VIEW)), 0.0), gloss);
	SPECULAR_LIGHT += smoothstep(0.4, 0.5, shine) * ATTENUATION * LIGHT_COLOR * hollow * shine_strength;
}
