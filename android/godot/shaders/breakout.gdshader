// A monster in front of its card. Its cut-out melts away where the artwork's own border cut it off, and a line of light
// runs around it while it bursts out (`burst`). As a shadow it is dark and soft.
shader_type canvas_item;

uniform float burst = 0.0;
uniform float shadow = 0.0;
uniform vec4 tint : source_color = vec4(0.6, 0.85, 1.0, 1.0);

const float REACH = 0.012; // the light's width, as a share of the picture

float shape(sampler2D picture, vec2 at) {
	vec2 border = smoothstep(vec2(0.0), vec2(0.05), at) * smoothstep(vec2(1.0), vec2(0.95), at);
	return texture(picture, at).a * border.x * mix(border.y, 1.0, step(0.5, at.y));
}

void fragment() {
	float here = shape(TEXTURE, UV);
	float around = 0.0;
	for (int i = 0; i < 8; i++) {
		float turn = TAU * float(i) / 8.0;
		around += shape(TEXTURE, UV + vec2(cos(turn), sin(turn)) * REACH * (1.0 + shadow)) / 8.0;
	}
	vec3 color = texture(TEXTURE, UV).rgb;
	float rim = clamp(around - here * 0.75, 0.0, 1.0) * burst;
	vec4 lit = vec4(mix(color, tint.rgb * 1.6, clamp(rim * 1.6, 0.0, 1.0)) + burst * 0.18, max(here, rim));
	COLOR = mix(lit, vec4(0.0, 0.0, 0.02, around * 0.5), shadow);
}
