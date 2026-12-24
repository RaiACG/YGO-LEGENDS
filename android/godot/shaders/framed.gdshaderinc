// Keeps a picture inside the cut corners and the rim of the panel it lies on (CutPanel.frame sets the uniforms).
#include "res://shaders/metal.gdshaderinc"

uniform vec2 frame = vec2(0.0); // the panel's size; zero for a picture without a panel
uniform vec2 frame_place = vec2(0.0); // where in the panel the picture begins
uniform float frame_cut = 10.0;

const float RIM = 1.6;

// at: the point in the picture, in pixels.
float framed(vec2 at) {
	return frame.x > 0.0 ? smoothstep(RIM - 0.5, RIM + 0.5, cut_edge(at + frame_place, frame, frame_cut)) : 1.0;
}
