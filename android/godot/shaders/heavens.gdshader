// The sky around the Veiled Court, painted: a glowing horizon under deep blue, banks of clouds with bright edges, a
// ribbon of aurora and stars.
shader_type sky;

uniform vec3 zenith : source_color = vec3(0.05, 0.05, 0.3);
uniform vec3 middle : source_color = vec3(0.2, 0.2, 0.75);
uniform vec3 horizon : source_color = vec3(0.95, 0.5, 0.85);
uniform vec3 below : source_color = vec3(0.24, 0.2, 0.66);
uniform vec3 cloud_light : source_color = vec3(1.0, 0.86, 0.95);
uniform vec3 cloud_shade : source_color = vec3(0.45, 0.35, 0.85);
uniform vec3 aurora : source_color = vec3(0.2, 0.95, 0.9);

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
	vec2 cell = floor(p);
	vec2 f = smoothstep(0.0, 1.0, fract(p));
	return mix(mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x), mix(hash(cell + vec2(0.0, 1.0)), hash(cell + 1.0), f.x), f.y);
}

float billows(vec2 p) {
	float sum = 0.0;
	float share = 0.5;
	for (int i = 0; i < 5; i++) {
		sum += share * (1.0 - abs(noise(p) * 2.0 - 1.0));
		p = p * 2.03 + 7.1;
		share *= 0.5;
	}
	return sum;
}

void sky() {
	vec3 to = EYEDIR;
	float high = to.y;
	vec3 color = mix(horizon, middle, smoothstep(0.0, 0.28, high));
	color = mix(color, zenith, smoothstep(0.25, 0.85, high));
	color = mix(color, below, smoothstep(0.02, -0.35, high));
	vec2 stars = to.xz / (abs(to.y) + 0.25) * 60.0;
	float star = step(0.985, hash(floor(stars))) * smoothstep(0.3, 0.0, length(fract(stars) - 0.5));
	color += star * smoothstep(0.15, 0.5, high);
	// Curtains of light.
	float turn = atan(to.x, -to.z);
	float fold = 0.34 + 0.09 * sin(turn * 3.0 + TIME * 0.05) + 0.05 * sin(turn * 7.0 - TIME * 0.08);
	float curtain = smoothstep(fold - 0.05, fold + 0.03, high) * exp(-max(high - fold, 0.0) * 9.0);
	float strands = noise(vec2(turn * 38.0, TIME * 0.2)) * noise(vec2(turn * 9.0 + 3.0, TIME * 0.1));
	color += aurora * curtain * strands * 0.9;
	// Clouds above and below the horizon, in two clear tones with a bright edge.
	vec2 place = vec2(turn * 2.2 + TIME * 0.004, high * 5.5);
	float body = billows(place);
	float bank = 0.66 + 0.55 * abs(high + 0.06);
	float shape = smoothstep(bank, bank + 0.035, body);
	float inner = smoothstep(bank + 0.03, bank + 0.12, billows(place + vec2(0.03, 0.09)));
	color = mix(color, mix(cloud_light, cloud_shade, inner), shape * 0.92);
	COLOR = color;
}
