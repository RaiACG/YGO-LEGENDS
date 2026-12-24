// A tile of the main menu: a flat slanted pane in one bright colour whose monster steps out over the upper edge. The pane
// begins `headroom` points below the top of the control. The picture's alpha is the monster's outline.
shader_type canvas_item;

uniform sampler2D picture : source_color, filter_linear_mipmap, repeat_disable;
uniform vec2 size = vec2(300.0, 100.0);
uniform vec4 tint : source_color = vec4(0.3, 0.7, 1.0, 1.0);
uniform float slant = 0.18; // how far the sides lean, by the pane's height
uniform float headroom = 24.0;
// The monster: its middle by the pane's width, the height of its top on the picture, and its size by the control's height.
uniform vec3 stance = vec3(0.72, 0.0, 1.5);
uniform float pressed = 0.0;
uniform float locked = 0.0;
uniform float phase = 0.0;

void fragment() {
	vec2 pane = vec2(size.x, size.y - headroom);
	vec2 p = UV * size - vec2(0.0, headroom);
	vec2 at = p / pane;
	float lean = slant * pane.y;
	float cosine = 1.0 / sqrt(1.0 + slant * slant);
	float left = (p.x - lean * (1.0 - at.y)) * cosine;
	float right = (size.x - lean * at.y - p.x) * cosine;
	float edge = min(min(left, right), min(p.y, pane.y - p.y));
	float along = clamp(left / (size.x - lean), 0.0, 1.0);
	// Deep on the left, where the words stand, and bright on the right.
	vec3 deep = tint.rgb * vec3(0.16, 0.13, 0.2) + vec3(0.01, 0.015, 0.04);
	vec3 color = mix(deep, tint.rgb * 0.95, smoothstep(0.1, 1.0, along + (1.0 - at.y) * 0.15));
	float stripe = fract((p.x + p.y * slant) / 46.0 - TIME * 0.12);
	color += tint.rgb * smoothstep(0.5, 0.52, stripe) * 0.09 * along;
	color += tint.rgb * exp(-pow((along - stance.x) * 4.0, 2.0)) * 0.3;
	// The monster; past the pane it is cut off at the sides and the foot, but not at the top.
	float reach = size.y * stance.z;
	vec2 on = (UV * size - vec2(stance.x * size.x, 0.0)) / reach + vec2(0.5, stance.y);
	on.y += 0.006 * sin(TIME * 1.1 + phase);
	vec4 art = texture(picture, clamp(on, 0.004, 0.996));
	float whole = step(0.0, on.x) * step(on.x, 1.0) * step(on.y, 1.0) * smoothstep(0.0, 0.02, on.y);
	// Above the pane it fades where the control ends, so that no corner looks cut off.
	float above = smoothstep(0.0, 34.0, size.x - p.x) * smoothstep(0.0, 9.0, UV.y * size.y);
	float open = p.y < 0.0 ? above : smoothstep(0.0, 1.0, min(right, pane.y - p.y) - 1.0);
	float shape = art.a * whole * open * smoothstep(0.24, 0.46, along);
	vec3 body = mix(art.rgb * 1.08, vec3(dot(art.rgb, vec3(0.3, 0.6, 0.1))) * tint.rgb * 1.3, locked * 0.55);
	float inside = smoothstep(-0.5, 0.6, edge);
	float shade = textureLod(picture, clamp(on + vec2(0.05, -0.02), 0.004, 0.996), 4.0).a * whole * smoothstep(0.0, 0.15, on.x);
	color *= 1.0 - 0.5 * shade * smoothstep(0.24, 0.46, along);
	float sweep = fract(TIME * 0.11 + phase * 0.17) * 3.4 - 0.6;
	color += vec3(0.35) * smoothstep(0.06, 0.0, abs(along - sweep));
	// A bright bar at the near side and a thin line around.
	color = mix(color, mix(tint.rgb, vec3(1.0), 0.35), smoothstep(5.6, 4.8, left));
	color = mix(color, mix(tint.rgb, vec3(1.0), 0.25), smoothstep(1.8, 1.0, edge) * 0.8);
	color = mix(color, body, shape);
	color += tint.rgb * pressed * 0.4;
	COLOR = vec4(color, COLOR.a * max(inside, shape));
}
