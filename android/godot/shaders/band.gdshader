// A giant metal ring of the armillary: gold edges, a dark face and engraved marks that carry light around it.
shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled;

uniform vec3 light : source_color = vec3(0.35, 0.75, 1.0);
uniform float marks = 72.0;
uniform float strength = 1.0;

void fragment() {
	float across = abs(UV.y * 2.0 - 1.0);
	float along = UV.x * marks;
	float cell = floor(along);
	float pick = fract(sin(cell * 91.7) * 4375.5);
	vec3 view_way = normalize(VIEW);
	float shine = pow(1.0 - abs(dot(normalize(NORMAL), view_way)), 2.0);
	float glint = pow(0.5 + 0.5 * sin(UV.x * TAU * 3.0 + dot(view_way, vec3(3.0, 5.0, 0.0))), 6.0);
	vec3 gold = mix(vec3(0.2, 0.11, 0.03), vec3(1.0, 0.74, 0.36), clamp(shine * 0.6 + glint * 0.7, 0.0, 1.0));
	vec3 color = mix(vec3(0.02, 0.028, 0.055), gold, smoothstep(0.66, 0.74, across));
	color += gold * 0.12;
	float mark = smoothstep(0.42, 0.3, abs(fract(along) - 0.5) * (2.0 + pick * 5.0)) * step(across, 0.2 + pick * 0.35);
	float run = pow(0.5 + 0.5 * sin(UV.x * TAU * 2.0 - TIME * 0.7), 3.0);
	color += light * mark * (0.35 + 1.7 * run) * strength;
	ALBEDO = color;
}
