// A soft light around a rectangle: usable cards, choosable zones and targets.
shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled;

uniform vec4 tint : source_color = vec4(0.2, 0.7, 1.0, 1.0);
uniform vec2 inner = vec2(0.72, 0.8); // the card's share of this quad
uniform float strength = 1.0;
uniform float aspect = 1.0;

void fragment() {
	vec2 p = abs(UV * 2.0 - 1.0) - inner;
	p.y *= aspect;
	float away = length(max(p, vec2(0.0))) + min(max(p.x, p.y), 0.0);
	float room = 1.0 - inner.x;
	float glow = away > 0.0 ? pow(max(1.0 - away / room, 0.0), 2.4) : smoothstep(-0.06, 0.0, away);
	float run = 0.75 + 0.25 * sin(TIME * 4.0 + atan(UV.y - 0.5, UV.x - 0.5) * 2.0);
	ALBEDO = tint.rgb * 1.6;
	ALPHA = glow * strength * run * tint.a;
}
