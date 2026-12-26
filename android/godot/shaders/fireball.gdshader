// An explosion drawn like in an anime (age 0 to 1): a ball that billows out in flat steps of light, from a white heart to
// the colour of the attack to smoke, and is eaten away by holes.
shader_type spatial;
render_mode unshaded, blend_mix, cull_back, depth_draw_never, shadows_disabled;

#include "res://shaders/noise.gdshaderinc"

uniform vec4 tint : source_color = vec4(1.0, 0.4, 0.1, 1.0);
uniform vec4 heart : source_color = vec4(1.0, 0.95, 0.75, 1.0);
uniform vec4 smoke : source_color = vec4(0.1, 0.06, 0.2, 1.0);
uniform float age = 0.0;
uniform float seed = 0.0;
uniform float lumps = 0.42; // how far it billows

varying vec3 ball;
varying float swell;

void vertex() {
	ball = normalize(VERTEX);
	swell = clouds(ball * 2.1 + vec3(seed, seed * 0.7 - age * 1.6, seed));
	VERTEX *= 1.0 + (swell - 0.5) * 2.0 * lumps;
}

void fragment() {
	float facing = clamp(dot(normalize(NORMAL), normalize(VIEW)), 0.0, 1.0);
	float fine = clouds(ball * 3.1 + vec3(seed, -age * 2.6 + seed, 0.0));
	// It cools from its hollows and its rim inwards; what it cools to is still lit by its heart.
	float heat = swell * 0.7 + fine * 0.5 + facing * 0.45 - age * 1.25;
	vec3 color = mix(smoke.rgb, tint.rgb, 0.12 + facing * 0.12);
	color = mix(color, mix(smoke.rgb, tint.rgb, 0.65), smoothstep(0.02, 0.12, heat));
	color = mix(color, tint.rgb * 1.3, smoothstep(0.3, 0.38, heat));
	color = mix(color, heart.rgb * 1.5, smoothstep(0.62, 0.74, heat));
	ALBEDO = color;
	float eaten = smoothstep(0.25, 1.0, age) * 0.9;
	float whole = smoothstep(eaten - 0.12, eaten + 0.06, fine * 0.75 + swell * 0.3);
	ALPHA = whole * smoothstep(0.0, 0.3 + age * 0.4, facing) * smoothstep(1.0, 0.75, age) * tint.a;
}
