// Two artworks crash together along a lightning-bright diagonal (age 0 to 1): the player's from the left or below, the
// CPU's from the right or above.
shader_type canvas_item;

uniform sampler2D near : source_color, filter_linear_mipmap;
uniform sampler2D far : source_color, filter_linear_mipmap;
uniform vec4 near_window = vec4(0.0, 0.0, 1.0, 1.0);
uniform vec4 far_window = vec4(0.0, 0.0, 1.0, 1.0);
// 1 for a duelist cut out of their background, who stands in coloured light instead.
uniform float near_cut = 0.0;
uniform float far_cut = 0.0;
uniform vec2 size = vec2(900.0, 600.0);
uniform float age = 0.0;

const vec3 BLUE = vec3(0.15, 0.55, 1.0);
const vec3 RED = vec3(1.0, 0.2, 0.25);

vec3 artwork(sampler2D picture, vec4 window, float cut, vec3 light, vec2 at) {
	vec2 inside = clamp(at, vec2(0.01), vec2(0.99));
	vec4 color = texture(picture, window.xy + inside * window.zw);
	float shown = color.a * step(abs(at.x - 0.5), 0.5) * step(abs(at.y - 0.5), 0.5);
	vec3 stage = light * 0.75 * exp(-dot(at - 0.5, at - 0.5) * 3.0);
	return mix(color.rgb, mix(stage, color.rgb, shown), cut);
}

void fragment() {
	bool tall = size.y > size.x;
	float along = tall ? 1.0 - UV.y : UV.x;
	float across = tall ? UV.x : UV.y;
	float jag = 0.006 * sin(across * 70.0 + floor(TIME * 24.0) * 2.4) * sin(across * 31.0 - floor(TIME * 24.0));
	float side = along + (across - 0.5) * 0.22 - 0.5 + jag;
	float arrive = 1.0 - pow(1.0 - clamp(age / 0.2, 0.0, 1.0), 3.0);
	float slide = (1.0 - arrive) * 0.9 + (1.0 - age) * 0.05;
	// Each half shows its picture's middle, as wide as the longer side needs.
	vec2 middle = tall ? vec2(0.5, side < 0.0 ? 0.76 : 0.24) : vec2(side < 0.0 ? 0.25 : 0.75, 0.5);
	float reach = tall ? max(size.x, size.y * 0.6) : max(size.y, size.x * 0.6);
	vec2 at = (UV - middle) * size / reach;
	vec2 push = tall ? vec2(0.0, slide) : vec2(-slide, 0.0);
	vec3 art = side < 0.0 ? artwork(near, near_window, near_cut, BLUE, at - push + 0.5) : artwork(far, far_window, far_cut, RED, at + push + 0.5);
	vec3 tint = side < 0.0 ? BLUE : RED;
	vec3 color = art * mix(vec3(1.0), tint, 0.18) + tint * 0.12 * (1.0 - abs(across - 0.5));
	color *= step(slide - 0.05, 0.5 - abs(along - 0.5) + abs(side) + 0.4) * arrive;
	float seam = abs(side);
	color += mix(tint, vec3(1.0), 0.6) * smoothstep(0.012, 0.0, seam) * 1.6 * arrive;
	color += tint * exp(-seam * 22.0) * 0.8 * arrive;
	color += vec3(1.0) * exp(-abs(age - 0.27) * 26.0) * 0.8;
	// Everything turns white before the table appears.
	color = mix(color, vec3(1.0), smoothstep(0.93, 1.0, age));
	COLOR = vec4(color, 1.0);
}
