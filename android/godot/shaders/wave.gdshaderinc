// The wave of light that runs through the Celestial Sanctum's gold from where something happened on the table.
uniform vec2 wave_at = vec2(0.0); // on the table, in the world's units
uniform float wave_front = 0.0; // how far it has come
uniform float wave_light = 0.0;
uniform vec3 wave_color : source_color = vec3(1.0);

const float WAVE_TAIL = 4.5; // how far its light trails behind it

// How bright the wave is at a place.
float wave_there(vec2 at) {
	float behind = wave_front - distance(at, wave_at);
	return smoothstep(-0.25, 0.0, behind) * exp(-max(behind, 0.0) / WAVE_TAIL * 2.5) * wave_light;
}
