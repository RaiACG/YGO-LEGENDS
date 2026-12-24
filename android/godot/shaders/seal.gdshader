// The summoning seal as a flat ornament behind titles and activated cards.
shader_type canvas_item;
render_mode blend_add;

#include "res://shaders/circle.gdshaderinc"

uniform vec4 tint : source_color = vec4(0.4, 0.75, 1.0, 1.0);
uniform float points = 3.0;

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	COLOR = vec4(tint.rgb * seal(p, points, TIME * 0.8), COLOR.a * tint.a);
}
