// The whole picture's reaction to a blow: a ripple that bends it from where it struck, split colours, cracked glass, a
// red edge when the player is hurt, and what anime adds to a blow: speed lines and a moment drawn in ink.
shader_type canvas_item;

uniform sampler2D screen : hint_screen_texture, filter_linear, repeat_disable;
uniform vec2 size = vec2(900.0, 600.0);
uniform vec2 centre = vec2(0.5);
uniform float wave = 1.0; // 0 to 1, done at 1
uniform float strength = 0.0;
uniform float pain = 0.0;
uniform float crack = 0.0;
uniform float rush = 0.0; // speed lines
uniform vec2 rush_centre = vec2(0.5);
uniform float ink = 0.0;
uniform vec4 ink_color : source_color = vec4(1.0);

// How far a ripple runs, by the display's height: only the spot that was struck may bend.
const float REACH = 0.42;
const float LINES = 150.0; // of speed, all around
const float DRAWN_RATE = 14.0; // new drawings of them in a second
const float INK_LEVEL = 0.3; // what is darker becomes black
const float BLAZE_LEVEL = 0.9; // and what is brighter too: the heart of a blow

vec2 random(vec2 p) {
	return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
}

// Lines that run from the display's edge towards a point, each as long and as thick as chance wants.
float speed_lines(vec2 from, float open) {
	float turn = (atan(from.y, from.x) / TAU + 0.5) * LINES;
	vec2 chance = random(vec2(mod(floor(turn), LINES), floor(TIME * DRAWN_RATE)));
	float start = mix(open, open + 0.55, chance.x);
	float grown = clamp((length(from) - start) / 0.6, 0.0, 1.0);
	return smoothstep(grown * 0.5, grown * 0.5 - 0.12, abs(fract(turn) - 0.5)) * step(0.35, chance.y) * step(0.001, grown);
}

// The distance to the nearest border between random cells, and the direction to it.
vec3 cells(vec2 p) {
	vec2 cell = floor(p);
	vec2 near_spot = vec2(0.0);
	float best = 9.0;
	float second = 9.0;
	for (int y = -1; y <= 1; y++) {
		for (int x = -1; x <= 1; x++) {
			vec2 at = cell + vec2(float(x), float(y));
			vec2 spot = at + random(at) - p;
			float away = dot(spot, spot);
			if (away < best) {
				second = best;
				best = away;
				near_spot = spot;
			} else if (away < second) {
				second = away;
			}
		}
	}
	return vec3(sqrt(second) - sqrt(best), near_spot);
}

void fragment() {
	vec2 shape = vec2(size.x / size.y, 1.0);
	vec2 from = (UV - centre) * shape;
	float away = length(from);
	vec2 way = from / max(away, 0.001) / shape;
	float front = wave * REACH;
	float ripple = exp(-pow((away - front) * 14.0, 2.0)) * pow(1.0 - wave, 2.0) * strength;
	vec2 at = SCREEN_UV - way * ripple * 0.022;
	vec3 split = vec3(0.0);
	if (crack > 0.0) {
		vec3 glass = cells(from * mix(9.0, 4.0, clamp(away, 0.0, 1.0)) + 3.0);
		float reach = smoothstep(0.75, 0.2, away) * crack;
		split = vec3(smoothstep(0.05, 0.0, glass.x) * reach);
		at += glass.yz * 0.018 * reach;
	}
	vec2 fringe = way * (ripple * 0.008 + crack * 0.002);
	vec3 color = vec3(
		texture(screen, at + fringe).r, texture(screen, at).g, texture(screen, at - fringe).b);
	color += ripple * vec3(0.22, 0.25, 0.3) + split * vec3(0.75, 0.85, 1.0);
	float rim = smoothstep(0.35, 0.8, length((UV - 0.5) * vec2(1.0, 1.0)));
	color = mix(color, vec3(0.85, 0.03, 0.06), rim * pain * 0.75);
	vec2 rushing = (UV - rush_centre) * shape;
	if (rush > 0.0) {
		color = mix(color, vec3(0.93, 0.97, 1.0), speed_lines(rushing, 0.34) * smoothstep(0.0, 0.35, rush) * 0.8);
	}
	if (ink > 0.0) {
		float light = dot(color, vec3(0.3, 0.55, 0.15));
		float drawn = max(smoothstep(INK_LEVEL - 0.03, INK_LEVEL + 0.03, light), speed_lines(rushing, 0.3));
		drawn *= smoothstep(BLAZE_LEVEL + 0.03, BLAZE_LEVEL - 0.03, light);
		vec3 paper = mix(ink_color.rgb, vec3(1.0), smoothstep(0.7, 0.05, length(rushing)));
		color = mix(color, mix(ink_color.rgb * 0.05, paper, drawn), ink);
	}
	COLOR = vec4(color, 1.0);
}
