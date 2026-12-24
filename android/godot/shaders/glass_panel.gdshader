// Frosted glass with two cut corners: what lies behind shows blurred, the rim glows and a gleam crosses now and then.
shader_type canvas_item;

uniform sampler2D screen : hint_screen_texture, filter_linear_mipmap, repeat_disable;
uniform vec2 size = vec2(200.0, 60.0);
uniform vec4 rim : source_color = vec4(0.35, 0.75, 1.0, 0.9);
uniform vec4 fill : source_color = vec4(0.03, 0.045, 0.085, 0.9);
uniform vec4 fill_end : source_color = vec4(0.05, 0.08, 0.15, 0.9);
uniform float cut = 10.0;
uniform float phase = 0.0;

const float BLUR = 3.4;
const float SEE_THROUGH = 0.42;

void fragment() {
	vec2 p = UV * size;
	vec2 q = size - p;
	float edge = min(min(p.x, p.y), min(q.x, q.y));
	edge = min(edge, (p.x + p.y - cut) * 0.7071);
	edge = min(edge, (q.x + q.y - cut) * 0.7071);
	vec3 behind = textureLod(screen, SCREEN_UV, BLUR).rgb;
	vec4 paint = mix(fill, fill_end, UV.y);
	vec3 color = mix(behind, paint.rgb, paint.a * (1.0 - SEE_THROUGH) + 0.12);
	// Light falls on the upper edge, and the rim shines into the glass.
	color += vec3(0.10, 0.13, 0.18) * exp(-p.y * 0.12);
	color += rim.rgb * exp(-edge * 0.22) * 0.32 * rim.a;
	float gleam = fract(TIME * 0.09 + phase) * 5.0 - 1.0;
	color += vec3(0.16, 0.2, 0.26) * smoothstep(0.1, 0.0, abs(UV.x + UV.y * 0.3 - gleam));
	color = mix(color, rim.rgb * 1.15, smoothstep(2.0, 1.0, edge) * rim.a);
	COLOR = vec4(color, COLOR.a * smoothstep(-0.5, 0.6, edge));
}
