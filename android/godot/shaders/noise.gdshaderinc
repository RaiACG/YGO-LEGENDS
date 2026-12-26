// Smooth noise in space from 0 to 1, for smoke, flames and currents.
float hash3(vec3 p) {
	p = fract(p * vec3(0.1031, 0.1030, 0.0973));
	p += dot(p, p.yxz + 33.33);
	return fract((p.x + p.y) * p.z);
}

float noise3(vec3 p) {
	vec3 cell = floor(p);
	vec3 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	vec4 low = vec4(hash3(cell), hash3(cell + vec3(1, 0, 0)), hash3(cell + vec3(0, 1, 0)), hash3(cell + vec3(1, 1, 0)));
	vec4 high = vec4(hash3(cell + vec3(0, 0, 1)), hash3(cell + vec3(1, 0, 1)), hash3(cell + vec3(0, 1, 1)), hash3(cell + vec3(1, 1, 1)));
	vec4 near_far = mix(low, high, f.z);
	vec2 sides = mix(near_far.xy, near_far.zw, f.y);
	return mix(sides.x, sides.y, f.x);
}

// Two layers of it: large shapes with a finer edge.
float clouds(vec3 p) {
	return noise3(p) * 0.65 + noise3(p * 2.3 + 7.0) * 0.35;
}
