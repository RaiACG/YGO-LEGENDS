// The far towers of the Celestial Sanctum: dusky stone with a moonlit edge and warm windows, whose feet sink into mist.
shader_type spatial;
render_mode fog_disabled;

#include "res://shaders/noise.gdshaderinc"

uniform vec3 stone : source_color = vec3(0.2, 0.17, 0.42);
uniform vec3 haze : source_color = vec3(0.42, 0.27, 0.68);
uniform float windows = 0.0; // how brightly they shine, 0 for none

const float FOOT = -3.6; // in the model's own units, where the mist has swallowed it
const float CLEAR = 3.0;
const vec2 WINDOW_GRID = vec2(9.0, 1.15); // around the tower, and to a unit of height
const vec2 WINDOW = vec2(0.13, 0.24); // half its size, as a share of its place in the grid
const vec2 WINDOW_ROWS = vec2(0.7, 3.3);
const float DARK_ROOMS = 0.6; // the share of windows without a light
const vec3 LAMP = vec3(1.0, 0.62, 0.26);
const vec3 MOONLIGHT = vec3(0.5, 0.5, 1.0);
const float FAR_HAZE = 0.45;

varying vec3 local;
varying flat float house; // tells the towers apart

void vertex() {
	local = VERTEX;
	house = floor(MODEL_MATRIX[3].x);
}

void fragment() {
	float mist = 1.0 - smoothstep(FOOT, CLEAR, local.y);
	float away = smoothstep(26.0, 130.0, length(VERTEX)) * FAR_HAZE;
	float veil = max(mist, away);
	vec2 grid = vec2(atan(local.x, local.z) / TAU + 0.5, local.y) * WINDOW_GRID;
	vec2 beside = abs(fract(grid) - 0.5);
	float pane = step(beside.x, WINDOW.x) * step(beside.y, WINDOW.y);
	pane *= step(WINDOW_ROWS.x, local.y) * step(local.y, WINDOW_ROWS.y) * windows;
	pane *= step(DARK_ROOMS, hash3(vec3(floor(grid), house)));
	float rim = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	ALBEDO = stone * (1.0 - veil);
	ROUGHNESS = 0.6;
	SPECULAR = 0.2;
	EMISSION = haze * veil * 0.3 + (LAMP * pane + MOONLIGHT * rim * 0.35) * (1.0 - veil);
}
