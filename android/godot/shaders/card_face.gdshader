// A card's front or back: the picture with rounded corners, a moving sheen and the glow of a card that can be used.
shader_type spatial;
render_mode unshaded, cull_back;

uniform sampler2D picture : source_color, filter_linear_mipmap_anisotropic;
uniform float corner = 0.035;
uniform float aspect = 1.46;
uniform float sheen = 0.0;
uniform float dim = 0.0;
uniform float flash = 0.0;
uniform float foil = 0.0; // rainbow foil that changes with the angle it is seen from

vec3 rainbow(float at) {
	return 0.5 + 0.5 * cos(TAU * (at + vec3(0.0, 0.33, 0.67)));
}

void fragment() {
	vec2 p = UV * vec2(1.0, aspect);
	vec2 edge = max(vec2(corner) - min(p, vec2(1.0, aspect) - p), vec2(0.0));
	if (length(edge) > corner) discard;
	vec3 color = texture(picture, UV).rgb;
	float band = smoothstep(0.16, 0.0, abs(fract((UV.x + UV.y * 0.6) * 0.5 - TIME * 0.16) - 0.5));
	color += sheen * band * vec3(0.35, 0.45, 0.6);
	if (foil > 0.0) {
		vec2 tilt = vec2(dot(VIEW, TANGENT), dot(VIEW, BINORMAL));
		float lean = tilt.x * 1.6 + tilt.y * 1.2;
		float stripes = pow(0.5 + 0.5 * sin((UV.x * 1.3 + UV.y * 0.8 + lean * 2.0) * TAU), 3.0);
		vec2 grain = floor(UV * vec2(150.0, 219.0));
		float glitter = fract(sin(dot(grain, vec2(12.9898, 78.233))) * 43758.5453 + lean * 3.0);
		float bright = dot(color, vec3(0.3, 0.6, 0.1));
		color += rainbow(UV.y * 0.9 + UV.x * 0.4 + lean) * foil * (stripes * 0.4 + step(0.985, glitter)) * (0.25 + bright);
	}
	color = mix(color, vec3(1.0), flash);
	// Unshaded: a scan must stay readable, whatever light the arena throws on it.
	ALBEDO = color * mix(0.96, 2.0, flash) * (1.0 - dim);
}
