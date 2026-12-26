// The stage of a boss's entrance (boss_entrance.gd): crimson smoke rises in the dark, light breaks through behind the
// boss, their strongest monster looms over them, and a bolt of lightning reveals both.
shader_type canvas_item;

uniform sampler2D mist : filter_linear_mipmap, repeat_enable; // clouds, veils
uniform sampler2D monster : source_color, filter_linear_mipmap;
uniform vec4 window = vec4(0.0, 0.0, 1.0, 1.0); // the artwork's part of that picture
uniform float has_monster = 0.0;
uniform vec2 size = vec2(900.0, 600.0);
uniform vec2 heart = vec2(0.5, 0.47); // the middle of the boss, as shares of the display
uniform float dread = 0.0; // how far the stage has come out of the black
uniform float lit = 0.0; // 1 once the bolt has struck
uniform float flash = 0.0;
uniform float ring = 0.0; // the blow's wave, from 0 to 1

const vec3 NIGHT = vec3(0.012, 0.002, 0.02);
const vec3 SMOKE = vec3(0.3, 0.02, 0.07);
const vec3 FLAME = vec3(1.0, 0.2, 0.12);
const vec3 VIOLET = vec3(0.3, 0.06, 0.55);
const vec3 BOLT = vec3(1.0, 0.78, 0.85);
const float MONSTER_SIZE = 1.28; // of the display's shorter side
const vec2 MONSTER_LIFT = vec2(0.0, 0.1);
const float SOFT = 2.5; // level of detail: smoke has no grain
const float EMBERS = 13.0; // to the display's shorter side

float ember(vec2 at) {
	vec2 grid = at * EMBERS + vec2(sin(TIME * 0.7 + at.y * 6.0) * 0.4, TIME * 1.9);
	vec2 cell = floor(grid);
	vec4 chance = texture(mist, cell * 0.137);
	vec2 beside = fract(grid) - 0.5 - (chance.rb - 0.5) * 0.7;
	return smoothstep(0.1 * chance.g + 0.02, 0.0, length(beside * vec2(1.0, 0.55))) * step(0.6, chance.b);
}

// A crooked line from the top edge down to the heart, with a thin branch.
float bolt(vec2 at, float seed) {
	float bend = (texture(mist, vec2(seed, at.y * 0.25)).r - 0.5) * 0.8 + (textureLod(mist, vec2(seed + 0.3, at.y * 0.45), 4.0).r - 0.5) * 0.3;
	float line = abs(at.x - bend * smoothstep(0.05, -0.4, at.y));
	return min(0.011 / (line + 0.004), 2.5) * smoothstep(0.1, -0.02, at.y);
}

void fragment() {
	vec2 at = (UV - heart) * size / min(size.x, size.y);
	float far = length(at);
	vec2 way = at / max(far, 0.001);
	float rise = TIME * 0.03;
	vec2 bend = texture(mist, at * 0.21 + vec2(0.0, rise)).rg - 0.5;
	vec4 smoke = textureLod(mist, at * 0.17 + bend * 0.2 + vec2(0.1, rise * 2.0), SOFT);
	float low = smoothstep(-0.35, 0.6, at.y);
	vec3 color = NIGHT + mix(VIOLET * 0.35, SMOKE, low) * smoke.r * smoke.r * (0.35 + low);
	// Light breaks through behind the boss, in beams.
	float beams = texture(mist, way * 0.23 + TIME * 0.006).r * texture(mist, way * 0.61 - TIME * 0.009).r;
	float glow = exp(-far * 3.2);
	color += FLAME * glow * (0.25 + 0.6 * lit) + mix(VIOLET, FLAME, lit) * smoothstep(0.25, 0.8, beams) * exp(-far * 1.3) * (0.25 + lit);
	// The monster: a shadow with a burning edge at first, then itself.
	vec2 inside = (at + MONSTER_LIFT) / MONSTER_SIZE + 0.5;
	if (has_monster > 0.5 && inside == clamp(inside, vec2(0.0), vec2(1.0))) {
		vec4 beast = texture(monster, window.xy + inside * window.zw);
		vec2 border = abs(inside - 0.5) * 2.0;
		float fade = smoothstep(1.0, 0.45, length(border)) * beast.a;
		float bright = dot(beast.rgb, vec3(0.3, 0.55, 0.15));
		vec3 shadow = mix(SMOKE * 0.4, FLAME, pow(bright, 2.5)) * bright;
		color = mix(color, mix(shadow, beast.rgb * vec3(0.95, 0.55, 0.62), lit * 0.75), fade * has_monster * (0.45 + 0.3 * lit));
	}
	// Smoke drifts in front of it, thickest at the floor.
	color = mix(color, SMOKE * smoke.g * 1.3, smoothstep(0.25, 0.95, low * (0.4 + smoke.r)) * 0.8);
	color += FLAME * ember(at) * (0.5 + low) * (0.5 + lit) * 1.6;
	color *= dread * (1.0 - 0.55 * smoothstep(0.45, 1.15, far));
	float strike = bolt(at, 0.13) + bolt(at * vec2(-1.0, 1.0) + vec2(0.1, 0.0), 0.71) * 0.5;
	color += BOLT * strike * flash + BOLT * flash * flash * 0.55;
	float front = abs(far - ring * 1.6);
	color += FLAME * smoothstep(0.09, 0.0, front) * (1.0 - ring) * step(0.001, ring) * 1.4;
	COLOR = vec4(color, 1.0);
}
