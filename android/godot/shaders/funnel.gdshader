// A wall of water, wind or flames that stands up in a circle (age 0 to 1). A cylinder of height 1 is bent into its shape.
shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never, shadows_disabled;

#include "res://shaders/noise.gdshaderinc"

uniform vec4 tint : source_color = vec4(1.0);
uniform vec4 heart : source_color = vec4(1.0);
uniform float age = 0.0;
uniform float foot = 0.6; // its radius at the table
uniform float mouth = 1.4; // and at its top
uniform float height = 2.0;
uniform float spin = 1.0; // turns while it stands
uniform float slant = 2.0; // how the strokes wind around it
uniform float torn = 0.6;
uniform float falls = 0.0; // 1: it sinks back; 0: it runs out at the top

const float SIDE = 0.5; // the share of a cylinder's picture that is its side

varying float up;

void vertex() {
	up = 1.0 - UV.y / SIDE;
	float grown = 1.0 - pow(1.0 - min(age * 2.2, 1.0), 3.0);
	float sunk = mix(1.0, 1.0 - smoothstep(0.4, 1.0, age), falls);
	float turn = UV.x * TAU;
	float edge = clouds(vec3(cos(turn), sin(turn), age * 2.0) * 2.4);
	float radius = mix(foot, mouth, pow(up, 1.6)) * mix(0.5, 1.0 + age * 0.35, grown);
	VERTEX.xz = normalize(VERTEX.xz) * radius;
	VERTEX.y = up * height * grown * sunk * mix(1.0, 0.35 + edge * 1.3, torn);
}

void fragment() {
	float around = UV.x * TAU + age * spin * TAU + up * slant;
	float strokes = clouds(vec3(cos(around) * 3.2, sin(around) * 3.2, up * 1.6 - age * 4.0));
	float gone = mix(smoothstep(0.35, 1.0, age), smoothstep(0.55, 1.0, age), falls);
	float open = gone * 0.95 + up * 0.36;
	float body = smoothstep(open, open + 0.22, strokes);
	float foam = smoothstep(0.56, 0.7, strokes + (1.0 - up) * 0.1);
	ALBEDO = mix(tint.rgb * mix(1.1, 0.7, up), heart.rgb * 1.35, foam);
	ALPHA = body * mix(0.5, 0.85, foam) * (1.0 - smoothstep(0.75, 1.0, age)) * smoothstep(1.0, 0.6, up) * tint.a;
}
