// Rock that breaks out of the table: hard facets in the light, with cracks that glow from its foot upwards.
shader_type spatial;
render_mode cull_back, shadows_disabled;

#include "res://shaders/noise.gdshaderinc"

uniform vec4 tint : source_color = vec4(1.0, 0.6, 0.2, 1.0);
uniform vec4 stone : source_color = vec4(0.2, 0.15, 0.36, 1.0);
uniform float tall = 2.0;

varying vec3 spot;

void vertex() {
	spot = VERTEX;
	float lump = clouds(VERTEX * 2.4 + MODEL_MATRIX[3].xyz) - 0.5;
	VERTEX.xz *= 1.0 + lump * 0.7;
}

void fragment() {
	vec3 facet = normalize(cross(dFdx(VERTEX), dFdy(VERTEX)));
	NORMAL = faceforward(facet, -VIEW, facet);
	float up = spot.y / tall + 0.5;
	float grain = clouds(spot * 5.0);
	ALBEDO = stone.rgb * (0.7 + grain);
	ROUGHNESS = 0.5;
	float crack = smoothstep(0.07, 0.0, abs(clouds(spot * 2.6 + 4.0) - 0.5));
	float rim = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	EMISSION = tint.rgb * (crack * (1.6 - up) + smoothstep(0.65, 0.1, up) * 0.4 + rim * 0.2);
}
