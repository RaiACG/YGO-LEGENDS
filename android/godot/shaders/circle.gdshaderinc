// A turning seal of rings, a star and runes, drawn in light. `p` runs from -1 to 1; `points` is the star's corners.
float seal_line(float away, float width) {
	return smoothstep(width, 0.0, abs(away)) + 0.35 * exp(-abs(away) * 26.0);
}

float seal_polygon(vec2 p, float corners, float radius, float turn) {
	float step_angle = TAU / corners;
	float angle = atan(p.y, p.x) + turn;
	float local = mod(angle, step_angle) - step_angle * 0.5;
	return length(p) * cos(local) - radius * cos(step_angle * 0.5);
}

float seal(vec2 p, float points, float time) {
	float r = length(p);
	float angle = atan(p.y, p.x);
	float light = seal_line(r - 0.94, 0.012) + seal_line(r - 0.78, 0.008) + seal_line(r - 0.4, 0.008);
	light += seal_line(seal_polygon(p, points, 0.78, time * 0.5), 0.01);
	light += seal_line(seal_polygon(p, points, 0.78, time * 0.5 + PI / points), 0.01);
	light += 0.7 * seal_line(seal_polygon(p, points, 0.4, -time * 0.9), 0.008);
	// Runes: short strokes that differ from cell to cell, between the two outer rings.
	float cell = (angle + time * 0.35) / TAU * 36.0;
	float glyph = fract(sin(floor(cell) * 12.99) * 43758.5);
	vec2 inside = vec2(fract(cell) - 0.5, (r - 0.86) / 0.05);
	float stroke = smoothstep(0.1, 0.03, abs(inside.x + (glyph - 0.5) * 0.4 * inside.y));
	stroke += smoothstep(0.22, 0.05, abs(inside.y - glyph + 0.5)) * step(abs(inside.x), 0.3);
	light += stroke * step(abs(inside.y), 0.95) * 0.8;
	return light * step(r, 1.0);
}
