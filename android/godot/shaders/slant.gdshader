// A picture cut to a slanted window, fading at its ends.
shader_type canvas_item;

#include "res://shaders/framed.gdshaderinc"

uniform float slant = 0.12;

varying vec2 at;

void vertex() {
	at = VERTEX;
}

void fragment() {
	float x = UV.x + (UV.y - 0.5) * slant;
	float edge = smoothstep(slant * 0.5, slant * 0.5 + 0.12, x) * smoothstep(1.0 - slant * 0.5, 0.88 - slant * 0.5, x);
	COLOR = texture(TEXTURE, UV) * vec4(vec3(1.08), edge * framed(at));
}
