// A stained-glass window, lit from behind.
shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled;

#include "res://shaders/glass.gdshaderinc"

uniform float seed = 0.0;
uniform float strength = 1.0;
uniform vec2 cells = vec2(7.0, 18.0);

void fragment() {
	vec3 color = stained_glass(vec2(UV.x, 1.0 - UV.y), cells, seed, TIME);
	if (color == vec3(0.0)) discard;
	ALBEDO = color * strength * 1.25;
}
