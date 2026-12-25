class_name Loudness
## Brings the player's own songs (own_music.gd) to the loudness of the game's music: recordings differ so much that some
## could hardly be heard. A few short samples across the song tell how loud it is.

## How loud the game's own pieces are, measured the same way.
const WANTED := -16.0
const MOST_GAIN := 18.0
const LEAST_GAIN := -12.0
const SAMPLES := 10
const SAMPLE_FRAMES := 4096
## Quieter samples are pauses and do not count.
const PAUSE := -50.0


## The decibels to add to a song.
static func gain(song: AudioStream) -> float:
	var loudness := measure(song)
	return clampf(WANTED - loudness, LEAST_GAIN, MOST_GAIN) if loudness > PAUSE else 0.0


## The average loudness of a song in decibels.
static func measure(song: AudioStream) -> float:
	var playback := song.instantiate_playback()
	var power := 0.0
	var heard := 0
	for i in SAMPLES:
		playback.start(song.get_length() * (i + 0.5) / SAMPLES)
		var sample := _power(playback.mix_audio(1.0, SAMPLE_FRAMES))
		if linear_to_db(sqrt(sample)) > PAUSE:
			power += sample
			heard += 1
	playback.stop()
	return linear_to_db(sqrt(power / heard)) if heard else -INF


static func _power(frames: PackedVector2Array) -> float:
	var sum := 0.0
	for frame in frames:
		sum += frame.length_squared()
	return sum / 2 / maxi(frames.size(), 1)
