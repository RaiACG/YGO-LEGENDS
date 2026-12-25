// A zone on the mat: sunken glass with a hairline rim and bright corner brackets, and light when it can be chosen.
shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, shadows_disabled;

uniform vec4 rim : source_color = vec4(0.55, 0.8, 1.0, 0.7);
uniform vec2 size = vec2(1.5, 1.62);
uniform float lit = 0.0;
uniform float glass = 1.0; // 0 on a table whose zones are carved: only the light shows

void fragment() {
	vec2 p = abs(UV - 0.5) * size;
	vec2 h = size * 0.5 - 0.03;
	float d = max(p.x - h.x, p.y - h.y);
	float w = fwidth(d);
	float hair = smoothstep(0.008 + w, 0.008, abs(d + 0.012));
	float bracket = smoothstep(0.02 + w, 0.02, abs(d + 0.022)) * step(h.x + h.y - 0.5, p.x + p.y) * step(d, 0.0);
	float inside = step(d, 0.0);
	float halo = inside * exp(d * 5.5);
	float pulse = 0.65 + 0.35 * sin(TIME * 5.0);
	hair *= glass;
	bracket *= max(glass, lit);
	vec3 color = rim.rgb * (hair * 0.5 + bracket * 1.2 + halo * 0.16 * glass) + rim.rgb * halo * lit * pulse * 1.3;
	color += vec3(0.008, 0.012, 0.022) * inside * glass + rim.rgb * lit * 0.12 * inside;
	ALBEDO = color;
	ALPHA = clamp(hair * rim.a * 0.55 + bracket * rim.a * 0.85 + inside * (0.5 * glass + lit * pulse * mix(halo, 0.3, glass)), 0.0, 1.0);
}
