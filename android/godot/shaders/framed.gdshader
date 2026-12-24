// A picture lying on a panel, cut to the panel's shape.
shader_type canvas_item;

#include "res://shaders/framed.gdshaderinc"

varying vec2 at;

void vertex() {
	at = VERTEX;
}

void fragment() {
	COLOR.a *= framed(at);
}
