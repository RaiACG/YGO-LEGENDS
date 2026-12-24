// The band behind a summoned ace: speed lines in its colour.
shader_type canvas_item;

uniform vec4 tint : source_color = vec4(0.2, 0.5, 1.0, 1.0);
uniform float open = 1.0;

float noise(float x) {
	return fract(sin(x * 91.7) * 4375.5);
}

void fragment() {
	float y = (UV.y - 0.5) * 2.0;
	float band = smoothstep(open, open - 0.03, abs(y));
	float row = floor(UV.y * 90.0);
	float speed = 1.5 + 3.0 * noise(row);
	float streak = smoothstep(0.72, 1.0, fract(UV.x * 0.6 - TIME * speed + noise(row + 7.0))) * step(0.55, noise(row + 3.0));
	vec3 color = mix(vec3(0.02, 0.03, 0.12), tint.rgb, 0.12 + 0.3 * (1.0 - abs(y))) + tint.rgb * streak * 1.5;
	color += vec3(1.0) * smoothstep(0.035, 0.0, abs(abs(y) - open + 0.03)) * 0.8;
	COLOR = vec4(color, band * 0.94);
}
