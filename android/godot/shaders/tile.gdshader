// A menu tile: a slanted pane with artwork that drifts, a glowing rim, fine lines and a gleam that passes now and then.
shader_type canvas_item;

uniform sampler2D picture : source_color, filter_linear_mipmap;
uniform sampler2D screen : hint_screen_texture, filter_linear_mipmap, repeat_disable;
// The artwork's window on the card scan: position and size.
uniform vec4 window = vec4(0.0, 0.0, 1.0, 1.0);
uniform vec2 size = vec2(300.0, 100.0);
uniform vec4 tint : source_color = vec4(0.3, 0.7, 1.0, 1.0);
uniform float slant = 0.24; // how far the sides lean, by the tile's height
uniform float pressed = 0.0;
uniform float locked = 0.0;
uniform float phase = 0.0;

void fragment() {
	vec2 p = UV * size;
	float lean = slant * size.y;
	float cosine = 1.0 / sqrt(1.0 + slant * slant);
	float left = (p.x - lean * (1.0 - UV.y)) * cosine;
	float right = (size.x - lean * UV.y - p.x) * cosine;
	float edge = min(min(left, right), min(p.y, size.y - p.y));
	float along = clamp(left / (size.x - lean), 0.0, 1.0);
	// The window filled by width, with a slow drift up and down.
	float share = clamp(size.y / size.x, 0.1, 1.0) * 0.92;
	float top = mix(0.05, 1.0 - share, 0.3 + 0.12 * sin(TIME * 0.25 + phase));
	vec3 art = texture(picture, window.xy + vec2(0.04 + UV.x * 0.92, top + UV.y * share) * window.zw).rgb;
	art = mix(art, vec3(dot(art, vec3(0.3, 0.6, 0.1))) * 0.5 + tint.rgb * 0.12, locked);
	vec3 behind = textureLod(screen, SCREEN_UV, 3.5).rgb;
	vec3 glass = mix(behind * 0.5 + vec3(0.01, 0.02, 0.05), tint.rgb * 0.3, along * 0.5);
	vec3 color = mix(glass, art * 1.05, smoothstep(0.22, 0.75, along));
	color += tint.rgb * 0.05 * step(0.6, fract(left / 6.0)) * (1.0 - smoothstep(0.0, 0.5, along));
	float sweep = fract(TIME * 0.13 + phase * 0.17) * 3.0 - 0.6;
	color += vec3(0.5, 0.6, 0.75) * smoothstep(0.07, 0.0, abs(along - sweep)) * (1.0 - locked);
	color += tint.rgb * exp(-edge * 0.14) * 0.5;
	// A thick bar of light on the leading edge, a hairline around the rest.
	color = mix(color, tint.rgb * 1.6, smoothstep(6.5, 5.0, left));
	color = mix(color, tint.rgb * 1.25, smoothstep(1.8, 0.9, edge));
	color += tint.rgb * pressed * 0.4;
	COLOR = vec4(color, COLOR.a * smoothstep(-0.5, 0.6, edge));
}
