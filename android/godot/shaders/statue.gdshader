// A statue of one stone: its painted picture keeps only its light and dark, and what is yellow in it becomes gold.
shader_type spatial;

uniform sampler2D skin : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D relief : hint_normal, filter_linear_mipmap_anisotropic;
uniform sampler2D shade : filter_linear_mipmap;
uniform vec3 stone : source_color = vec3(0.5, 0.4, 0.3);
uniform vec3 gold : source_color = vec3(1.0, 0.68, 0.25);

void fragment() {
	vec3 color = texture(skin, UV).rgb;
	float light = dot(color, vec3(0.3, 0.6, 0.1));
	float yellow = smoothstep(0.55, 0.8, (min(color.r, color.g * 1.5) - color.b) / max(color.r, 0.05)) * step(0.12, light);
	ALBEDO = mix(stone * (0.55 + 0.75 * sqrt(light)), gold * 0.75, yellow);
	NORMAL_MAP = texture(relief, UV).rgb;
	AO = texture(shade, UV2).r;
	AO_LIGHT_AFFECT = 0.7;
	METALLIC = yellow * 0.6;
	ROUGHNESS = mix(0.72, 0.35, yellow);
}
