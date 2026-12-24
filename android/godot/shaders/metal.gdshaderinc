// The metal every frame of the interface is made of: lit from the top left, tinted a little by the panel's colour.
vec3 metal(vec2 uv, vec3 tint) {
	float light = clamp(1.05 - uv.x * 0.45 - uv.y * 0.75, 0.0, 1.0);
	float shine = exp(-pow((uv.x + uv.y * 0.5 - 0.42) * 5.0, 2.0)) * 0.5;
	vec3 base = mix(vec3(0.2, 0.22, 0.28), vec3(0.86, 0.9, 0.98), light);
	return mix(base, tint * (0.35 + light * 0.9), 0.62) + shine * mix(vec3(1.0), tint, 0.4) * 0.6;
}

// How far inside a rectangle with cut corners a point is (top left and bottom right), in points.
float cut_edge(vec2 p, vec2 size, float cut) {
	vec2 q = size - p;
	float edge = min(min(p.x, p.y), min(q.x, q.y));
	return min(edge, min(p.x + p.y - cut, q.x + q.y - cut) * 0.7071);
}
