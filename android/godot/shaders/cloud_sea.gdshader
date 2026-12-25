// The sea of clouds far below the Celestial Sanctum: two layers of the painted tile that drift past each other and sink
// into the evening's haze.
shader_type spatial;
render_mode unshaded, shadows_disabled;

uniform sampler2D tile : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform vec3 haze : source_color = vec3(0.55, 0.32, 0.72);
uniform float span = 46.0; // world units that one tile covers
uniform float shade = 0.3; // the board shall stay the brightest thing in sight

varying vec2 at;

void vertex() {
	at = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz;
}

void fragment() {
	vec3 near_layer = texture(tile, at / span + TIME * vec2(0.0016, 0.0007)).rgb;
	vec3 far_layer = texture(tile, at.yx / span * 0.6 - TIME * vec2(0.0007, 0.0004)).rgb;
	float cover = smoothstep(0.16, 0.45, near_layer.g);
	vec3 color = mix(far_layer * vec3(0.45, 0.42, 0.85), near_layer, cover);
	ALBEDO = mix(color * shade, haze * shade, smoothstep(40.0, 190.0, length(at)));
}
