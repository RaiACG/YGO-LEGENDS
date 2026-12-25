// A card strikes the table (age 0 to 1): light bursts out along its edges and runs over the stone in the card's own shape,
// with rays and dust around it.
shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled;

uniform vec4 tint : source_color = vec4(1.0);
uniform float age = 0.0;
uniform vec2 card = vec2(0.2, 0.29); // half the card's size as a share of half the picture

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
	vec2 off = abs(p) - card;
	float away = length(max(off, vec2(0.0))) + min(max(off.x, off.y), 0.0);
	float run = 1.0 - pow(1.0 - age, 3.0);
	float front = run * 0.62;
	float fade = pow(1.0 - age, 1.6);
	// Two waves in the shape of the card.
	float wave = exp(-pow((away - front) / mix(0.012, 0.05, run), 2.0));
	wave += 0.5 * exp(-pow((away - front * 0.62) / mix(0.01, 0.03, run), 2.0));
	// Rays, torn by noise, as long as the wave has run.
	float turn = atan(p.y, p.x);
	float rays = pow(noise(vec2(turn * 9.0, 2.0)), 3.0) + 0.6 * pow(noise(vec2(turn * 23.0, 7.0)), 4.0);
	rays *= smoothstep(front + 0.12, front * 0.3, away) * step(0.0, away) * exp(-away * 3.0) * 2.6;
	float dust = noise(p * 6.0 + vec2(age * 0.6)) * noise(p * 14.0 - vec2(age)) * exp(-pow((away - front * 0.8) * 5.0, 2.0)) * 1.1;
	float edge = exp(-abs(away) * 26.0) * pow(1.0 - age, 3.0) * 1.1 * step(0.0, away);
	float light = (wave * 1.2 + rays + edge) * fade + dust * fade;
	ALBEDO = mix(tint.rgb * 1.7, vec3(1.8), clamp(edge * 0.7 + wave * (1.0 - run) * 0.6 - 0.2, 0.0, 0.6));
	ALPHA = clamp(light, 0.0, 1.0) * smoothstep(1.0, 0.85, max(abs(p.x), abs(p.y))) * tint.a;
}
