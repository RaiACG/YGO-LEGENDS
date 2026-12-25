// The island's floor: polished tiles that fan out in rings around a great magic circle, inlaid with gold. Light runs
// through the circle in the colour of the player whose turn it is.
shader_type spatial;

uniform float size = 15.0;
uniform vec3 pale : source_color = vec3(0.24, 0.27, 0.6);
uniform vec3 dark : source_color = vec3(0.08, 0.1, 0.32);
uniform vec3 gold : source_color = vec3(1.0, 0.74, 0.34);
uniform vec3 tint : source_color = vec3(0.3, 0.6, 1.0);
uniform float flare = 0.0;

float line(float d, float width) {
	float w = fwidth(d);
	return smoothstep(width + w, width, abs(d));
}

void fragment() {
	vec2 at = (UV - 0.5) * size * 2.0;
	float far = length(at);
	if (far > size) discard;
	float turn = atan(at.y, at.x);
	// Rings of tiles, every other one shifted by half a tile.
	float ring = floor(far / 1.55);
	float count = max(floor(ring * 5.0), 4.0);
	float along = (turn / TAU + 0.5) * count + 0.5 * mod(ring, 2.0);
	float joint = max(line(fract(far / 1.55) - 0.5 - 0.485, 0.012), line((abs(fract(along) - 0.5) - 0.5) * TAU * far / count, 0.02));
	float check = mod(floor(along) + ring, 2.0);
	vec3 stone = mix(dark, pale, 0.35 + 0.3 * check) * (1.35 - 1.0 * smoothstep(5.0, size, far));
	// The table stands in its own soft shadow.
	vec2 beside = max(abs(at) - vec2(6.2, 4.5), vec2(0.0));
	stone *= mix(0.4, 1.0, smoothstep(0.0, 1.8, length(beside)));
	// The circle: golden bands, a star with twelve points, and marks between them.
	float bands = max(max(line(far - 8.6, 0.05), line(far - 8.3, 0.02)), max(line(far - 11.4, 0.07), line(far - 11.0, 0.02)));
	float marks = line(sin(turn * 36.0) * far * 0.06, 0.02) * step(8.75, far) * step(far, 9.15);
	float points = 8.8 + 2.1 * abs(abs(fract(turn / TAU * 12.0) - 0.5) * 2.0 - 0.0);
	float star = line((far - points) * 0.62, 0.03);
	float inlay = max(max(bands, marks), star);
	float run = pow(0.5 + 0.5 * sin(turn * 3.0 - TIME * 0.9), 4.0);
	ALBEDO = mix(stone * (1.0 - 0.45 * joint), gold, inlay);
	METALLIC = 0.0;
	ROUGHNESS = mix(0.22, 0.3, inlay);
	SPECULAR = 0.5;
	EMISSION = gold * inlay * 0.22 + tint * inlay * (0.04 + 0.8 * run + flare);
}
