// A blow lands (age 0 to 1): drawn spikes of light and ink shoot out of its middle inside a bright ring, as in an anime.
shader_type spatial;
render_mode unshaded, blend_premul_alpha, cull_disabled, depth_draw_never, depth_test_disabled, shadows_disabled;

uniform vec4 tint : source_color = vec4(1.0);
uniform vec4 heart : source_color = vec4(1.0); // the colour of its middle
uniform float age = 0.0;
uniform float seed = 0.0;

const float SPIKES = 22.0;
const float INKED = 0.34; // the share of spikes drawn in ink
const float RING_WIDTH = 0.035;

float hash(float n) {
	return fract(sin(n * 91.7 + seed) * 43758.5453);
}

// A spike of the given round: how much of it covers this place.
float spike(float turn, float far, float round_number, float run) {
	float place = turn * SPIKES + round_number * 0.5;
	float number = mod(floor(place), SPIKES) + round_number * 57.0;
	float reach = mix(0.35, 0.98, hash(number)) * run;
	float inside = age * 1.15 * hash(number + 9.0);
	float width = mix(0.12, 0.46, hash(number + 3.0)) * (1.0 - far / max(reach, 0.001));
	float edge = abs(fract(place) - 0.5);
	return smoothstep(width, width * 0.7, edge) * step(far, reach) * smoothstep(inside, inside + 0.08, far);
}

void vertex() {
	// Turned to the camera wherever it stands.
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(INV_VIEW_MATRIX[0], INV_VIEW_MATRIX[1], INV_VIEW_MATRIX[2], MODEL_MATRIX[3]);
}

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float far = length(p);
	float turn = atan(p.y, p.x) / TAU + 0.5;
	float run = 1.0 - pow(1.0 - age, 4.0);
	float fade = 1.0 - smoothstep(0.5, 1.0, age);
	float light = spike(turn, far, 0.0, run);
	float ink = spike(turn, far, 1.0, run) * step(1.0 - INKED, hash(floor(turn * SPIKES + 0.5) + 21.0));
	float ring_far = abs(far - run * 0.9);
	float ring = smoothstep(RING_WIDTH, RING_WIDTH * 0.3, ring_far) + exp(-ring_far * 16.0) * 0.35;
	float glow = exp(-far * mix(8.0, 16.0, age)) * (1.0 - age);
	vec3 color = mix(heart.rgb * 2.2, tint.rgb * 1.6, smoothstep(0.1, 0.7, far)) * light;
	color += tint.rgb * ring * 1.5 * (1.0 - age) + heart.rgb * glow * 2.6;
	// The ink is the dark of the blow's own colour.
	color = mix(color, tint.rgb * 0.05, ink);
	float shown = fade * smoothstep(1.0, 0.94, far) * tint.a;
	ALBEDO = color * shown;
	ALPHA = clamp(max(light * 0.8, ink) + glow, 0.0, 1.0) * shown;
}
