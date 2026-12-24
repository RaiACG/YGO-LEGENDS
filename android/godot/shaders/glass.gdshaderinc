// The stained glass shared by the windows and their light on the floor.

vec2 glass_hash(vec2 p, float seed) {
	p += seed * 17.31;
	return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
}

vec3 glass_color(float h) {
	if (h < 0.24) return vec3(0.08, 0.3, 0.95);
	if (h < 0.42) return vec3(0.8, 0.08, 0.2);
	if (h < 0.6) return vec3(1.0, 0.66, 0.12);
	if (h < 0.76) return vec3(0.05, 0.62, 0.56);
	if (h < 0.9) return vec3(0.45, 0.14, 0.8);
	return vec3(0.8, 0.9, 1.0);
}

// Colour of a pointed-arch window at uv (0 to 1, v upwards); black outside it.
vec3 stained_glass(vec2 uv, vec2 cells, float seed, float time) {
	float q = abs(uv.x - 0.5) * 2.0;
	float t = clamp((uv.y - 0.72) / 0.28, 0.0, 1.0);
	float room = 1.0 - t * t - q;
	if (room < 0.0 || uv.y < 0.0 || uv.y > 1.0) return vec3(0.0);
	vec2 g = uv * cells;
	vec2 cell = floor(g);
	float first = 9.0;
	float second = 9.0;
	vec2 id = cell;
	for (int y = -1; y <= 1; y++) {
		for (int x = -1; x <= 1; x++) {
			vec2 n = cell + vec2(float(x), float(y));
			float d = length(n + 0.15 + 0.7 * glass_hash(n, seed) - g);
			if (d < first) {
				second = first;
				first = d;
				id = n;
			} else if (d < second) {
				second = d;
			}
		}
	}
	vec2 h = glass_hash(id, seed);
	float lead = smoothstep(0.03, 0.12, second - first);
	float bars = smoothstep(0.02, 0.04, q) * smoothstep(0.004, 0.012, abs(fract(uv.y * 5.0) - 0.5) * 0.2);
	float light = 0.7 + 0.3 * sin(time * 0.35 + h.y * 6.28 + uv.y * 3.0);
	return glass_color(h.x) * light * (0.55 + 0.75 * uv.y) * lead * bars * smoothstep(0.0, 0.07, room);
}
