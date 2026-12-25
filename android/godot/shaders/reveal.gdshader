// The stage of a summoned ace: a storm in its attribute's colour that turns behind it, with rays and stars, over the darkened
// table. A monster that does not come out of its card is shown in a slanted pane with edges of light.
shader_type canvas_item;

uniform sampler2D picture : source_color, filter_linear_mipmap;
uniform vec4 window = vec4(0.0, 0.0, 1.0, 1.0); // of the artwork on the picture
uniform vec2 size = vec2(951.0, 669.0);
uniform vec4 tint : source_color = vec4(0.4, 0.7, 1.0, 1.0);
uniform float age = 0.0; // 0 to 1 over the whole scene
uniform float open = 1.0;
uniform float pane = 1.0; // 0: no pane, the monster stands there itself
uniform vec2 edges = vec2(0.16, 0.84); // of the pane, along the display's longer side
uniform vec2 middle = vec2(0.5, 0.46); // of the storm
uniform float mirrored = 0.0; // 1: the opponent's turns the other way

const float LEAN = 0.16;
const float TWIST = 2.6;
const float RAYS = 9.0;

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
	vec2 cell = floor(p);
	vec2 f = smoothstep(0.0, 1.0, fract(p));
	return mix(mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x), mix(hash(cell + vec2(0.0, 1.0)), hash(cell + 1.0), f.x), f.y);
}

float cloud(vec2 p) {
	return noise(p) * 0.5 + noise(p * 2.1 + 3.7) * 0.3 + noise(p * 4.3 + 9.1) * 0.2;
}

vec3 art(vec2 at) {
	return texture(picture, window.xy + clamp(at, vec2(0.01), vec2(0.99)) * window.zw).rgb;
}

void fragment() {
	bool tall = size.y > size.x;
	float shorter = min(size.x, size.y);
	vec2 p = (UV - middle) * size / shorter * 2.0;
	p.x *= mix(1.0, -1.0, mirrored);
	float far = length(p);
	// The storm: clouds wound around the middle, torn into long arms.
	float turn = TWIST * log(far + 0.25) - age * 2.6;
	vec2 wound = mat2(vec2(cos(turn), sin(turn)), vec2(-sin(turn), cos(turn))) * p;
	float arms = cloud(wound * vec2(1.3, 3.6) + 4.0);
	arms *= 0.45 + cloud(wound * 0.9 + 11.0);
	float storm = smoothstep(0.24, 0.72, arms) * exp(-far * 0.95) * 2.1;
	float heart = exp(-far * far * 1.3);
	vec3 rich = tint.rgb * tint.rgb * 0.9 + tint.rgb * 0.12;
	vec3 color = rich * (storm * 0.85 + heart * 0.5) + mix(tint.rgb, vec3(1.0), 0.4) * pow(storm, 3.0) * 0.16;
	// Rays that sweep around behind the monster.
	vec2 way = p / max(far, 0.001);
	float ray = pow(noise(way * RAYS * 0.4 + age * 1.2) * noise(way * RAYS - age * 0.9 + 5.0), 1.6);
	color += tint.rgb * ray * smoothstep(0.1, 0.8, far) * exp(-far * 0.7) * 1.2;
	// Stars that fly outwards.
	for (float layer = 0.0; layer < 2.0; layer++) {
		vec2 grid = p * (3.2 + layer * 2.4) * (1.25 - age * 0.45) + layer * 7.3;
		vec2 cell = floor(grid);
		float chance = hash(cell + layer);
		vec2 off = fract(grid) - 0.5 - (vec2(hash(cell + 3.0), hash(cell + 5.0)) - 0.5) * 0.6;
		float spark = 0.012 / (abs(off.x * off.y) * 60.0 + dot(off, off) * 3.0 + 0.012);
		color += mix(tint.rgb, vec3(1.0), 0.6) * spark * step(0.78, chance) * (0.35 + 0.65 * abs(sin(age * 9.0 + chance * 40.0))) * smoothstep(0.5, 0.2, length(off));
	}
	color += mix(tint.rgb, vec3(1.0), 0.6) * pow(1.0 - age, 14.0) * exp(-far * 1.2) * 1.6;
	float shade = clamp(0.84 + storm * 0.3, 0.0, 1.0);
	if (pane > 0.0) {
		float along = tall ? UV.y + (UV.x - 0.5) * LEAN : UV.x + (UV.y - 0.5) * LEAN;
		float centre = (edges.x + edges.y) * 0.5;
		vec2 at = tall ? vec2(0.5, centre) : vec2(centre, 0.5);
		float side = (edges.y - edges.x + LEAN) * (tall ? size.y : size.x);
		side = max(side, tall ? size.x : size.y);
		vec2 on_art = (UV - at) * size / side * mix(0.97, 0.88, age) + 0.5;
		float inside = smoothstep(-0.0015, 0.0015, along - edges.x) * smoothstep(-0.0015, 0.0015, edges.y - along);
		float glint = exp(-pow((along - mix(-0.4, 1.5, age * 1.6)) * 14.0, 2.0));
		color = mix(color, art(on_art) * 1.06 + glint * 0.35, inside);
		shade = max(shade, inside);
		float rim = min(abs(along - edges.x), abs(along - edges.y));
		color += mix(tint.rgb, vec3(1.0), 0.75) * (smoothstep(0.0042, 0.0022, rim) + 0.45 * exp(-rim * 60.0));
	}
	COLOR = vec4(color, shade * open);
}
