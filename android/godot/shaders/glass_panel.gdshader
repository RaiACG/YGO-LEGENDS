// A panel: dark glass with two cut corners, a thin line around it and a bright bar at its near side. `solid` turns it into
// the bright face of a main button, over which light runs.
shader_type canvas_item;

#include "res://shaders/metal.gdshaderinc"

uniform sampler2D screen : hint_screen_texture, filter_linear_mipmap, repeat_disable;
uniform vec2 size = vec2(200.0, 60.0);
uniform vec4 rim : source_color = vec4(0.35, 0.75, 1.0, 0.9);
uniform vec4 fill : source_color = vec4(0.03, 0.045, 0.085, 0.9);
uniform vec4 fill_end : source_color = vec4(0.05, 0.08, 0.15, 0.9);
uniform float cut = 10.0;
uniform float phase = 0.0;
uniform float solid = 0.0;

const float BLUR = 3.4;
const float SEE_THROUGH = 0.3;
const float BAR = 3.0;

void fragment() {
	vec2 p = UV * size;
	float edge = cut_edge(p, size, cut);
	vec3 behind = textureLod(screen, SCREEN_UV, BLUR).rgb;
	vec4 paint = mix(fill, fill_end, UV.y);
	vec3 color = mix(behind, paint.rgb, paint.a * (1.0 - SEE_THROUGH) + 0.16);
	color += rim.rgb * exp(-p.x * 0.03) * 0.1 * rim.a;
	float gleam = fract(TIME * 0.09 + phase) * 5.0 - 1.0;
	float passing = smoothstep(0.1, 0.0, abs(UV.x + UV.y * 0.3 - gleam));
	color += vec3(0.1, 0.13, 0.18) * passing;
	color = mix(color, rim.rgb, smoothstep(BAR + 0.6, BAR - 0.4, p.x) * rim.a);
	color = mix(color, mix(rim.rgb, vec3(1.0), 0.1), smoothstep(1.7, 0.9, edge) * rim.a * 0.65);
	if (solid > 0.0) {
		vec3 face = mix(mix(rim.rgb, vec3(1.0, 1.0, 0.75), 0.4), rim.rgb * vec3(1.0, 0.72, 0.42), smoothstep(0.1, 0.95, UV.y));
		float stripe = fract((p.x + p.y * 0.4) / 40.0 - TIME * 0.35);
		face += vec3(0.07, 0.06, 0.02) * smoothstep(0.5, 0.54, stripe);
		face += vec3(0.8, 0.75, 0.5) * passing;
		face = mix(face, vec3(1.0, 0.98, 0.85), smoothstep(2.6, 1.6, edge));
		color = mix(color, face, solid);
	}
	COLOR = vec4(color, COLOR.a * smoothstep(-0.5, 0.6, edge));
}
