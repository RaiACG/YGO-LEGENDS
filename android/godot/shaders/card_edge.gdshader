// The cut edge of a card: pale paper in the arena's light, with fine lines where cards lie on each other.
shader_type spatial;
render_mode cull_back;

const vec3 PAPER = vec3(0.86, 0.82, 0.78);
const float LINES = 150.0; // to a unit of height

varying float up;

void vertex() {
	up = VERTEX.z;
}

void fragment() {
	ALBEDO = PAPER * (0.8 + 0.2 * step(0.35, fract(up * LINES)));
	ROUGHNESS = 0.9;
	SPECULAR = 0.1;
}
