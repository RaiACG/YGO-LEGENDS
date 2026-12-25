// A card drawn flat, with its finish (finish.gdshaderinc). It turns a little by itself and with the phone.
shader_type canvas_item;

#include "res://shaders/finish.gdshaderinc"

uniform vec2 lean = vec2(0.0);

void fragment() {
	vec2 drift = vec2(sin(TIME * 0.8 + phase), cos(TIME * 0.63 + phase)) * 0.55;
	COLOR = vec4(finished(TEXTURE, UV, lean + drift, TIME), COLOR.a);
}
