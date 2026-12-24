// A floating crystal: dark inside, bright where its faces turn away from the eye. It bobs and turns by itself.
shader_type spatial;
render_mode unshaded, shadows_disabled;

uniform vec3 tint : source_color = vec3(0.35, 0.75, 1.0);
uniform float phase = 0.0;

void vertex() {
	float turn = TIME * 0.25 + phase;
	VERTEX.xz = mat2(vec2(cos(turn), sin(turn)), vec2(-sin(turn), cos(turn))) * VERTEX.xz;
	NORMAL.xz = mat2(vec2(cos(turn), sin(turn)), vec2(-sin(turn), cos(turn))) * NORMAL.xz;
	VERTEX.y += sin(TIME * 0.6 + phase * 3.0) * 0.25;
}

void fragment() {
	vec3 face = normalize(cross(dFdx(VERTEX), dFdy(VERTEX)));
	float edge = pow(1.0 - abs(dot(face, normalize(VIEW))), 1.6);
	float glint = pow(max(dot(reflect(-normalize(VIEW), face), normalize(vec3(0.4, 0.8, 0.5))), 0.0), 12.0);
	ALBEDO = tint * (0.07 + edge * 0.75) + vec3(1.0) * glint * 0.9;
}
