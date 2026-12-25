// The burst of sparks around the newest card of a chain: light that tears away from its four edges.
shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled;

uniform vec4 tint : source_color = vec4(1.0, 0.75, 0.2, 1.0);
uniform float age = 0.0;
uniform vec2 inner = vec2(0.62, 0.7); // half the card's size as a share of half the picture

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
	vec2 cell = floor(p);
	vec2 f = smoothstep(0.0, 1.0, fract(p));
	return mix(mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x), mix(hash(cell + vec2(0.0, 1.0)), hash(cell + 1.0), f.x), f.y);
}

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	vec2 off = abs(p) - inner;
	float away = length(max(off, vec2(0.0))) + min(max(off.x, off.y), 0.0);
	// Along the edge the spikes stand side by side; they flicker several times.
	float beside = off.x > off.y ? p.y : p.x;
	float beat = floor(age * 14.0);
	float spike = pow(noise(vec2(beside * 34.0, beat * 3.7 + sign(p.x + p.y))), 1.6);
	float reach = (0.05 + 0.3 * spike) * smoothstep(0.0, 0.12, age) * (1.0 - age * 0.6);
	float fire = smoothstep(reach, reach * 0.2, away);
	float line = exp(-abs(away - 0.012) * 70.0);
	float fade = 1.0 - smoothstep(0.45, 1.0, age);
	ALBEDO = mix(tint.rgb * 1.5, vec3(2.0, 1.9, 1.5), clamp(line + fire * 0.5 - away * 4.0, 0.0, 1.0));
	ALPHA = clamp(fire * 0.9 + line, 0.0, 1.0) * step(-0.03, away) * fade * tint.a;
}
