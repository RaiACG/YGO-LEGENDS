// The lit stage behind a duelist or relic: light from above, a glow at the feet and slow slanted beams.
shader_type canvas_item;

#include "res://shaders/framed.gdshaderinc"

uniform vec4 tint : source_color = vec4(0.3, 0.72, 1.0, 1.0);

varying vec2 at;

void vertex() {
	at = VERTEX;
}

void fragment() {
	vec2 p = UV - vec2(0.5, 0.45);
	float glow = exp(-dot(p, p) * 5.0);
	float beam = smoothstep(0.35, 1.0, sin((UV.x + UV.y * 0.55) * 11.0 + TIME * 0.25) * 0.5 + 0.5);
	vec3 color = mix(vec3(0.02, 0.03, 0.07), tint.rgb * 0.62, glow);
	color += tint.rgb * beam * 0.1;
	color += tint.rgb * smoothstep(0.75, 1.0, UV.y) * 0.25;
	COLOR = vec4(color, COLOR.a * framed(at));
}
