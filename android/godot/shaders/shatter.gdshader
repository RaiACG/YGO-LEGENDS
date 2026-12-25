// A card bursting into shards (age 0 to 1). UV2 is a shard's middle on the card, COLOR its own three random numbers.
shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled;

uniform sampler2D picture : source_color, filter_linear_mipmap;
uniform vec4 tint : source_color = vec4(0.7, 0.85, 1.0, 1.0);
uniform float age = 0.0;

mat3 turn(vec3 axis, float angle) {
	axis = normalize(axis);
	float s = sin(angle);
	float c = cos(angle);
	float o = 1.0 - c;
	return mat3(
		vec3(o * axis.x * axis.x + c, o * axis.x * axis.y + axis.z * s, o * axis.z * axis.x - axis.y * s),
		vec3(o * axis.x * axis.y - axis.z * s, o * axis.y * axis.y + c, o * axis.y * axis.z + axis.x * s),
		vec3(o * axis.z * axis.x + axis.y * s, o * axis.y * axis.z - axis.x * s, o * axis.z * axis.z + c));
}

void vertex() {
	vec3 middle = vec3(UV2, 0.0);
	vec3 rnd = COLOR.rgb;
	vec3 local = turn(rnd - 0.5, age * (4.0 + rnd.x * 9.0)) * (VERTEX - middle);
	float out_way = 1.0 - pow(1.0 - age, 2.5);
	vec3 fly = vec3(middle.xy * (1.6 + rnd.y * 2.6) + (rnd.xy - 0.5) * 1.4, 0.8 + rnd.z * 2.6) * out_way;
	fly.z -= age * age * 2.4;
	VERTEX = middle + local * (1.0 - age * 0.55) + fly;
}

void fragment() {
	float hot = pow(1.0 - age, 5.0);
	vec4 art = texture(picture, UV);
	ALBEDO = art.rgb * (1.0 - age * 0.4) + tint.rgb * hot * 1.8;
	ALPHA = smoothstep(1.0, 0.55, age) * art.a;
}
