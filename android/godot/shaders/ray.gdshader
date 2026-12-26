// A ray of power as a round tube along its y axis (age 0 to 1): it shoots out, stands and flickers, and thins away.
shader_type spatial;
render_mode unshaded, blend_add, cull_back, depth_draw_never, shadows_disabled;

#include "res://shaders/noise.gdshaderinc"

uniform vec4 tint : source_color = vec4(1.0);
uniform vec4 heart : source_color = vec4(1.0);
uniform float age = 0.0;
uniform float arrives = 0.15; // the age at which it reaches its target
uniform float leaves = 0.75; // and at which it begins to thin away
uniform float reach = 1.0; // how long it is, in its own widths
uniform float ragged = 0.4;

const float SIDE = 0.5; // the share of a cylinder's picture that is its side

varying float along;

void vertex() {
	along = 1.0 - UV.y / SIDE;
	float width = smoothstep(1.0, leaves, age) * (0.9 + 0.1 * sin(TIME * 70.0));
	float lump = clouds(vec3(normalize(NORMAL.xz) * 1.3, along * reach * 0.8 - TIME * 16.0)) - 0.5;
	// It opens out of a point and swells towards its target.
	float form = smoothstep(0.0, 0.1, along) * mix(0.75, 1.1, along);
	VERTEX.xz *= width * form * (1.0 + lump * ragged * 1.6);
}

void fragment() {
	float facing = clamp(dot(normalize(NORMAL), normalize(VIEW)), 0.0, 1.0);
	float flow = clouds(vec3(UV.x * 6.0, along * reach * 1.4 - TIME * 20.0, 0.0));
	float shot = step(along, age / arrives);
	float glow = pow(facing, 1.6);
	float core = smoothstep(0.62, 0.78, facing + (flow - 0.5) * ragged);
	ALBEDO = tint.rgb * glow * (0.7 + flow) + heart.rgb * core * 1.6;
	ALPHA = clamp(glow * (0.35 + flow * 0.5) + core, 0.0, 1.0) * shot * tint.a;
}
