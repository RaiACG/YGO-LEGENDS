// Slow rays of light behind the winner's title.
shader_type canvas_item;
render_mode blend_add;

uniform vec4 tint : source_color = vec4(1.0, 0.8, 0.4, 1.0);

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float r = length(p);
	float angle = atan(p.y, p.x);
	float rays = 0.5 + 0.5 * sin(angle * 14.0 + TIME * 0.5);
	rays *= 0.5 + 0.5 * sin(angle * 9.0 - TIME * 0.8);
	COLOR = vec4(tint.rgb * (rays * 0.8 + exp(-r * 5.0)), COLOR.a * tint.a * smoothstep(1.0, 0.0, r) * 0.7);
}
