// A card's artwork in a metal frame that darkens towards the names at its foot. `chosen` lights it up in gold.
shader_type canvas_item;

#include "res://shaders/metal.gdshaderinc"

uniform sampler2D picture : source_color, filter_linear_mipmap;
uniform vec4 window = vec4(0.0, 0.0, 1.0, 1.0);
uniform vec2 size = vec2(150.0, 150.0);
uniform vec4 tint : source_color = vec4(0.6, 0.75, 1.0, 1.0);
uniform float cut = 12.0;
uniform float chosen = 0.0;
uniform float foot = 0.45; // the share of the height the names need

void fragment() {
	vec2 p = UV * size;
	float edge = cut_edge(p, size, cut);
	// The artwork covers the frame, cropped at its longer side.
	vec2 cover = size / max(size.x, size.y);
	vec2 at = 0.5 + (UV - vec2(0.5, 0.42)) * cover * 0.98;
	at.y = clamp(at.y, 0.01, 0.99);
	vec3 color = texture(picture, window.xy + at * window.zw).rgb;
	color = mix(color, vec3(0.012, 0.018, 0.04), smoothstep(1.0 - foot, 1.0 - foot * 0.25, UV.y) * 0.95);
	color *= mix(0.78, 1.08, chosen);
	vec3 gold = vec3(1.0, 0.8, 0.4);
	color += gold * exp(-edge * 0.16) * chosen * 0.6;
	vec3 frame = metal(UV, mix(tint.rgb, gold, chosen)) * (1.0 + chosen * 0.5);
	color = mix(color, frame, smoothstep(2.4 + chosen, 1.5 + chosen, edge));
	COLOR = vec4(color, COLOR.a * smoothstep(-0.5, 0.6, edge));
}
