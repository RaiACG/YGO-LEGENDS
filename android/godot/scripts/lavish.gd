class_name Lavish
## What the picture "Max" adds to the finest drawing of everything else: air that blows light up, light that bounces from
## one surface to the next, a soft distance, finer shadows and more sparks. For the strongest phones only.

## Sparks and stones are this many times as many, and so much smaller.
const PARTICLES := 3.0
const PARTICLE_SIZE := 0.85
const SHADOW_MAP := 8192
const USUAL_SHADOW_MAP := 4096
## The haze over the table: thin enough to keep every card clear while nothing shines in it.
const AIR_DENSITY := 0.006
const AIR_LENGTH := 46.0
const AIR_COLOR := Color(0.75, 0.7, 1.0)
const BOUNCE := 0.7
const BOUNCE_REACH := 3.0
const CONTACT_FADE := Vector2(50.0, 300.0)
## The distance begins to blur so far behind the table's far edge.
const BLUR_BEHIND := 4.0
const BLUR_OVER := 26.0
const BLUR := 0.07
const FAR_EDGE := Vector3(0, 0, -7)

## Whether it is on; Effects and Impacts ask as they build something.
static var on := false


static func count(amount: int) -> int:
	return int(amount * PARTICLES) if on else amount


static func size(usual: float) -> float:
	return usual * PARTICLE_SIZE if on else usual


## Turns it on or off for a view and the arena it looks at.
static func apply(shown: bool, view: Viewport, environment: Environment) -> void:
	on = shown
	view.anisotropic_filtering_level = Viewport.ANISOTROPY_16X if on else Viewport.ANISOTROPY_4X
	RenderingServer.directional_shadow_atlas_set_size(SHADOW_MAP if on else USUAL_SHADOW_MAP, not on)
	RenderingServer.directional_soft_shadow_filter_set_quality(
			RenderingServer.SHADOW_QUALITY_SOFT_ULTRA if on else RenderingServer.SHADOW_QUALITY_SOFT_LOW)
	RenderingServer.environment_glow_set_use_bicubic_upscale(on)
	var contact := RenderingServer.ENV_SSAO_QUALITY_HIGH if on else RenderingServer.ENV_SSAO_QUALITY_MEDIUM
	RenderingServer.environment_set_ssao_quality(contact, not on, 0.5, 2, CONTACT_FADE.x, CONTACT_FADE.y)
	environment.ssil_enabled = on
	environment.ssil_intensity = BOUNCE
	environment.ssil_radius = BOUNCE_REACH
	environment.volumetric_fog_enabled = on
	environment.volumetric_fog_density = AIR_DENSITY
	environment.volumetric_fog_albedo = AIR_COLOR
	environment.volumetric_fog_length = AIR_LENGTH
	environment.volumetric_fog_sky_affect = 0.0
	environment.volumetric_fog_ambient_inject = 0.0


static func blur_from(camera: DuelCamera) -> float:
	return camera.depth_of(FAR_EDGE) + BLUR_BEHIND


## The eye of a camera at the table: sharp up to its far edge, soft behind it.
static func eye(camera: DuelCamera) -> CameraAttributes:
	var look := CameraAttributesPractical.new()
	look.dof_blur_far_enabled = true
	look.dof_blur_far_distance = blur_from(camera)
	look.dof_blur_far_transition = BLUR_OVER
	look.dof_blur_amount = BLUR
	return look
