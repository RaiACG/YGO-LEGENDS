// The Veiled Court's terrace: old paving, moss that creeps out of its joints, puddles that mirror the sky, and a golden
// circle let into the stone. Light runs through the circle in the colour of the player whose turn it is.
shader_type spatial;

#include "res://shaders/wave.gdshaderinc"

uniform sampler2D paving : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D paving_normal : hint_normal, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D paving_surface : repeat_enable, filter_linear_mipmap_anisotropic; // shade in hollows, roughness, metal
uniform sampler2D moss : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D clouds : repeat_enable, filter_linear_mipmap; // slow noise
uniform float size = 15.0;
uniform vec3 gold : source_color = vec3(1.0, 0.72, 0.36);
uniform vec3 tint : source_color = vec3(0.3, 0.6, 1.0);
uniform float flare = 0.0;

const float PAVING_SPAN = 5.2; // world units that a picture covers
const float MOSS_SPAN = 3.1;

float line(float d, float width) {
	float w = fwidth(d);
	return smoothstep(width + w, width, abs(d));
}

void fragment() {
	vec2 at = (UV - 0.5) * size * 2.0;
	float far = length(at);
	float turn = atan(at.y, at.x);
	float worn = texture(clouds, at / 23.0).r;
	float fine = texture(clouds, at / 6.0 + 0.3).r;
	// The edge has crumbled.
	if (far > size - 1.1 * smoothstep(0.35, 0.8, fine)) discard;
	vec3 stone = texture(paving, at / PAVING_SPAN).rgb;
	vec3 surface = texture(paving_surface, at / PAVING_SPAN).rgb;
	// Moss: first in the joints, whole patches where the stone is oldest and towards the edge.
	float age = smoothstep(0.42, 0.75, worn) + 0.55 * smoothstep(9.0, size, far) - 0.12;
	float green = smoothstep(0.35, 0.75, age + (1.0 - surface.r) * 1.2 - 0.35 * fine);
	vec3 growth = texture(moss, at / MOSS_SPAN).rgb;
	// The circle, worn away where moss lies over it.
	float bands = max(max(line(far - 8.7, 0.07), line(far - 8.4, 0.02)), max(line(far - 11.4, 0.09), line(far - 11.05, 0.02)));
	float points = 8.9 + 2.1 * abs(fract(turn / TAU * 12.0) - 0.5) * 2.0;
	float inlay = max(bands, line((far - points) * 0.62, 0.035)) * (1.0 - green);
	// Water stands in the hollows.
	float wet = smoothstep(0.56, 0.62, texture(clouds, at / 15.0 + 0.61).r) * (1.0 - green) * (1.0 - inlay);
	// The table stands in its own soft shadow.
	vec2 beside = max(abs(at) - vec2(6.2, 4.5), vec2(0.0));
	float shadow = mix(0.25, 1.0, smoothstep(0.0, 2.4, length(beside)));
	vec3 color = mix(stone * 0.62, growth * vec3(0.42, 0.6, 0.42), green);
	color = mix(color, gold * mix(0.55, 0.9, fine), inlay);
	ALBEDO = color * shadow * mix(1.0, 0.45, wet);
	NORMAL_MAP = mix(texture(paving_normal, at / PAVING_SPAN).rgb, vec3(0.5, 0.5, 1.0), max(wet * 0.92, inlay * 0.7));
	NORMAL_MAP_DEPTH = 1.3;
	AO = surface.r * shadow;
	AO_LIGHT_AFFECT = 0.4;
	METALLIC = inlay * 0.6;
	ROUGHNESS = mix(mix(surface.g, 0.95, green), mix(0.55, 0.12, wet), max(wet, inlay));
	float run = pow(0.5 + 0.5 * sin(turn * 3.0 - TIME * 0.9), 4.0);
	EMISSION = tint * inlay * (0.03 + 0.55 * run + flare);
	EMISSION += wave_color * inlay * wave_there(at) * 3.0;
}
