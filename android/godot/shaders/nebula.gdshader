// Deep space around the arena: drifting clouds of light in two colours, dust lanes and twinkling stars.
shader_type spatial;
render_mode unshaded, cull_front, depth_draw_never, shadows_disabled, fog_disabled;

uniform sampler3D clouds : filter_linear_mipmap, repeat_enable;
uniform vec3 cool : source_color = vec3(0.05, 0.22, 0.75);
uniform vec3 warm : source_color = vec3(0.5, 0.08, 0.62);
uniform vec3 bright : source_color = vec3(0.25, 0.8, 1.0);
uniform float strength = 1.0;

varying vec3 way;

void vertex() {
	way = VERTEX;
}

float hash(vec3 p) {
	return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
}

float stars(vec3 at, float grid, float share) {
	vec3 p = at * grid;
	vec3 cell = floor(p);
	float pick = hash(cell);
	vec3 spot = fract(p) - 0.5 - (vec3(hash(cell + 1.0), hash(cell + 2.0), hash(cell + 3.0)) - 0.5) * 0.6;
	float twinkle = 0.6 + 0.4 * sin(TIME * (1.0 + pick * 3.0) + pick * 90.0);
	return step(1.0 - share, pick) * smoothstep(0.13, 0.0, length(spot)) * twinkle;
}

void fragment() {
	vec3 at = normalize(way);
	vec3 drift = vec3(TIME * 0.004, TIME * 0.0025, 0.0);
	float warp = texture(clouds, at * 0.55 + drift).r;
	float large = texture(clouds, at * 0.8 + warp * 0.5 - drift).r;
	float fine = texture(clouds, at * 2.3 + warp * 0.7 + drift * 2.0).r;
	float cloud = smoothstep(0.38, 0.85, large * 0.72 + fine * 0.32);
	float lane = smoothstep(0.35, 0.62, texture(clouds, at * 1.5 + 0.37 + warp * 0.35).r);
	vec3 color = vec3(0.004, 0.007, 0.022);
	color += mix(cool, warm, smoothstep(0.35, 0.65, warp + at.x * 0.18)) * cloud * lane * 0.95;
	color += bright * pow(cloud * lane, 4.0) * 0.9;
	color *= strength;
	color += vec3(0.85, 0.92, 1.0) * (stars(at, 46.0, 0.05) + 0.6 * stars(at, 90.0, 0.05)) * (1.0 - cloud * 0.6);
	ALBEDO = color;
}
