// The end of a duel, drawn like a page of a manga: the winner's artwork behind a slanted edge, speed lines and a screen
// of dots. After a lost duel its colours drain away and glass cracks over it.
shader_type canvas_item;

uniform sampler2D picture : source_color, filter_linear_mipmap, hint_default_transparent;
uniform vec4 window = vec4(0.0, 0.0, 1.0, 1.0);
uniform float cut = 0.0; // 1 for a duelist cut out of their background
uniform vec4 tint : source_color = vec4(1.0, 0.75, 0.3, 1.0);
uniform vec2 size = vec2(900.0, 600.0);
uniform float open = 1.0; // how far the pane has come in, 0 to 1
uniform float lost = 0.0;

const float SLANT = 0.2;
const float LINES = 130.0;
const float DRAWN_RATE = 10.0; // new drawings of the lines in a second
const float DOT_SIZE = 9.0;
const vec3 INK = vec3(0.012, 0.014, 0.03);

vec2 random(vec2 p) {
	return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
}

float speed_lines(vec2 from) {
	float turn = (atan(from.y, from.x) / TAU + 0.5) * LINES;
	vec2 chance = random(vec2(mod(floor(turn), LINES), floor(TIME * DRAWN_RATE)));
	float grown = clamp((length(from) - mix(0.42, 0.85, chance.x)) / 0.6, 0.0, 1.0);
	return smoothstep(grown * 0.5, grown * 0.5 - 0.14, abs(fract(turn) - 0.5)) * step(0.45, chance.y) * step(0.001, grown);
}

// How close a crack is: the borders between random cells.
float cracks(vec2 p) {
	vec2 cell = floor(p);
	float best = 9.0;
	float second = 9.0;
	for (int y = -1; y <= 1; y++) {
		for (int x = -1; x <= 1; x++) {
			vec2 at = cell + vec2(float(x), float(y));
			float away = distance(at + random(at), p);
			second = min(second, max(away, best));
			best = min(best, away);
		}
	}
	return smoothstep(0.035, 0.0, second - best);
}

void fragment() {
	bool tall = size.y > size.x;
	vec2 at = UV * size;
	// The pane's edge: the page before it is ink, where words and buttons stand.
	float edge = tall ? (0.6 - UV.y - (UV.x - 0.5) * SLANT) * size.y : (UV.x - 0.4 + (UV.y - 0.5) * SLANT) * size.x;
	edge -= (1.0 - open) * max(size.x, size.y);
	// The artwork fills the pane.
	vec2 middle = tall ? vec2(0.5, 0.3) : vec2(0.7, 0.5);
	float reach = tall ? max(size.x, size.y * 0.68) : max(size.y, size.x * 0.72);
	vec2 on_art = (UV - middle) * size / reach / (1.04 + 0.03 * sin(TIME * 0.35)) + 0.5;
	vec4 art = texture(picture, window.xy + clamp(on_art, vec2(0.004), vec2(0.996)) * window.zw);
	float inside = step(abs(on_art.x - 0.5), 0.5) * step(abs(on_art.y - 0.5), 0.5);
	vec2 from = (UV - middle) * size / size.y;
	vec3 stage = tint.rgb * (0.65 * exp(-dot(from, from) * 2.6) + 0.08);
	vec3 color = mix(art.rgb, mix(stage, art.rgb, art.a * inside), cut);
	float grey = dot(color, vec3(0.3, 0.59, 0.11));
	color = mix(color, mix(vec3(0.03, 0.04, 0.09), vec3(0.62, 0.68, 0.85), grey), lost * 0.82);
	color = mix(color, tint.rgb * 0.3 + vec3(0.7), speed_lines(from) * (1.0 - lost) * 0.85);
	color = mix(color, INK, speed_lines(from * 1.1) * lost * 0.8);
	float crack = cracks(from * 2.6 + 4.0) * lost * smoothstep(0.1, 0.9, length(from) + 0.25);
	color += crack * vec3(0.6, 0.7, 0.95);
	// The dots grow towards the edge until they are the page.
	vec2 turned = mat2(vec2(0.7071, 0.7071), vec2(-0.7071, 0.7071)) * at / DOT_SIZE;
	float dots = length(fract(turned) - 0.5);
	float shade = smoothstep(0.24 * max(size.x, size.y), 0.0, edge);
	color = mix(color, INK, smoothstep(shade * 0.75 + 0.06, shade * 0.75 - 0.06, dots) * step(0.02, shade));
	float stripe = smoothstep(7.0, 5.5, abs(edge - 4.0));
	vec3 page = INK + tint.rgb * 0.10 * exp(edge / 260.0);
	color = mix(page, color, smoothstep(-0.7, 0.7, edge));
	color = mix(color, tint.rgb * 1.15, stripe);
	color = mix(color, tint.rgb * 0.7, smoothstep(2.0, 1.0, abs(edge + 14.0)));
	// The table shows through the page until the pane is there.
	COLOR = vec4(color, max(smoothstep(-0.7, 0.7, edge), smoothstep(0.3, 1.0, open) * 0.96));
}
