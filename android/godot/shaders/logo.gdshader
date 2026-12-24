// Gold lettering: a metal gradient from top to bottom and a gleam that crosses it.
shader_type canvas_item;

uniform vec2 size = vec2(400.0, 80.0);
varying vec2 place;

void vertex() {
	place = VERTEX / size;
}

void fragment() {
	float y = place.y;
	vec3 gold = mix(vec3(1.0, 0.97, 0.82), vec3(0.98, 0.72, 0.26), smoothstep(0.2, 0.52, y));
	gold = mix(gold, vec3(0.55, 0.28, 0.06), smoothstep(0.52, 0.56, y));
	gold = mix(gold, vec3(1.0, 0.82, 0.42), smoothstep(0.56, 0.85, y));
	float sweep = fract(TIME * 0.16) * 3.0 - 1.0;
	gold += vec3(0.9) * smoothstep(0.07, 0.0, abs(place.x + y * 0.12 - sweep));
	COLOR = vec4(gold, texture(TEXTURE, UV).a * COLOR.a);
}
