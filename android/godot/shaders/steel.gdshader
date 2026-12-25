// Polished steel for the links of a chain. Its reflections are a drawn studio (a dark floor, a bright strip above, a cool
// one from the side), so it shines without any light in the scene. UV.x runs around a link, from the middle of one end:
// the ends lie in the shadow of the links they hold. A link that carries the chain's power glows (`heat`, per link).
shader_type spatial;
render_mode unshaded, cull_back;

uniform vec4 tint : source_color = vec4(1.0, 0.6, 0.2, 1.0);

const vec3 DARK = vec3(0.035, 0.04, 0.055);
const vec3 STEEL = vec3(0.36, 0.39, 0.45);
const vec3 BRIGHT = vec3(1.0, 1.02, 1.06);
const vec3 COOL = vec3(0.3, 0.42, 0.62);

varying float heat;

void vertex() {
	heat = INSTANCE_CUSTOM.x;
}

float strip(float at, float middle, float width, float soft) {
	return smoothstep(width + soft, width, abs(at - middle));
}

void fragment() {
	vec3 normal = normalize(NORMAL);
	vec3 seen = reflect(-VIEW, normal);
	float facing = clamp(dot(normal, VIEW), 0.0, 1.0);
	// The room as the steel mirrors it, from below to above.
	vec3 color = mix(DARK, STEEL, smoothstep(-0.35, 0.55, seen.y));
	color = mix(color, DARK * 2.0, strip(seen.y, -0.05, 0.1, 0.14) * 0.75);
	color = mix(color, BRIGHT, strip(seen.y + seen.x * 0.25, 0.62, 0.1, 0.09));
	color += COOL * strip(seen.x, -0.8, 0.08, 0.14) * 0.8;
	color += STEEL * strip(seen.y, -0.72, 0.07, 0.12) * 0.7;
	// The edge of the wire turns away into a thin dark outline.
	color *= mix(0.22, 1.0, smoothstep(0.08, 0.5, facing));
	float end = min(abs(fract(UV.x * 2.0 + 0.5) - 0.5) * 2.0, 1.0);
	color *= mix(0.42, 1.0, smoothstep(0.0, 0.42, end));
	ALBEDO = mix(color, tint.rgb * (0.9 + 1.8 * facing * facing), clamp(heat, 0.0, 1.0));
}
