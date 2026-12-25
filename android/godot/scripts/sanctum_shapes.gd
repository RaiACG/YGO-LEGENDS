class_name SanctumShapes
## The solid shapes of the Celestial Sanctum, built from outlines: slabs, golden mouldings, curved petals, flat rings and
## turned towers.

const PETAL := Vector2(0.72, 3.0) # as in tools/godot/sanctum_art.py: half its width, and its length
const PETAL_ACROSS := 12
const PETAL_ALONG := 20
const PETAL_FOLD := 0.3 # how far its spine stands over its edges
const PETAL_CREST := 1.25 # 1: folded sharply like a blade, 2: round
const PETAL_LIFT := 1.1 # how far it rises towards its tip ...
const PETAL_CURL := 0.55 # ... which bends down again
const PETAL_THICKNESS := 0.09
const TUBE_SIDES := 8
const TURNED_SIDES := 28


## A rectangle without its corners, from above.
static func cut_box(half: Vector2, cut: float) -> PackedVector2Array:
	return [
		Vector2(half.x - cut, -half.y), Vector2(half.x, cut - half.y), Vector2(half.x, half.y - cut),
		Vector2(half.x - cut, half.y), Vector2(cut - half.x, half.y), Vector2(-half.x, half.y - cut),
		Vector2(-half.x, cut - half.y), Vector2(cut - half.x, -half.y),
	]


## A plate with straight sides. Its texture coordinates lie over a picture that shows `pictured` to each side; its sides
## are black in the vertices' colour, because the picture belongs to its top alone.
static func slab(rim: PackedVector2Array, thickness: float, pictured: Vector2) -> ArrayMesh:
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	var add := func(at: Vector2, height: float, normal: Vector3) -> void:
		tool.set_normal(normal)
		tool.set_color(Color.WHITE if normal == Vector3.UP else Color.BLACK)
		tool.set_uv(at / pictured / 2 + Vector2.ONE / 2)
		tool.add_vertex(Vector3(at.x, height, at.y))
	for i in rim.size():
		var from := rim[i]
		var to := rim[(i + 1) % rim.size()]
		for corner: Vector2 in [Vector2.ZERO, from, to]:
			add.call(corner, 0.0, Vector3.UP)
		var out := (to - from).orthogonal().normalized()
		var normal := Vector3(out.x, 0, out.y) * signf(out.dot(from))
		for corner: Array in [[from, 0], [from, 1], [to, 0], [to, 0], [from, 1], [to, 1]]:
			add.call(corner[0], -thickness * corner[1], normal)
	tool.generate_tangents()
	return tool.commit()


static func flat(line: PackedVector2Array, height := 0.0) -> PackedVector3Array:
	var spots := PackedVector3Array()
	for at in line:
		spots.append(Vector3(at.x, height, at.y))
	return spots


## A round moulding along a line, `size` wide and high from its middle; several lines become one shape.
static func moulding(lines: Array, size: Vector2, closed := true) -> ArrayMesh:
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	for line: PackedVector3Array in lines:
		var count := line.size()
		var rings: Array[PackedVector3Array] = []
		var normals: Array[PackedVector3Array] = []
		for i in count:
			var before := line[posmod(i - 1, count)] if closed or i > 0 else line[i]
			var after := line[(i + 1) % count] if closed or i < count - 1 else line[i]
			var way := (after - before).normalized()
			var side := way.cross(Vector3.UP).normalized()
			# Around a corner the moulding is as much wider as the corner is sharp.
			var bend := absf((line[i] - before).normalized().dot(way)) if line[i] != before else 1.0
			var ring := PackedVector3Array()
			var facing := PackedVector3Array()
			for k in TUBE_SIDES + 1:
				var turn := TAU * k / TUBE_SIDES
				ring.append(line[i] + side * cos(turn) * size.x / maxf(bend, 0.5) + Vector3.UP * sin(turn) * size.y)
				facing.append((side * cos(turn) / size.x + Vector3.UP * sin(turn) / size.y).normalized())
			rings.append(ring)
			normals.append(facing)
		for i in count if closed else count - 1:
			_add_strip(tool, rings[(i + 1) % count], rings[i], normals[(i + 1) % count], normals[i])
	return tool.commit()


static func _add_strip(
		tool: SurfaceTool, near: PackedVector3Array, far: PackedVector3Array, near_normals: PackedVector3Array,
		far_normals: PackedVector3Array) -> void:
	for k in near.size() - 1:
		for corner: Array in [
			[near, near_normals, k], [far, far_normals, k], [near, near_normals, k + 1],
			[near, near_normals, k + 1], [far, far_normals, k], [far, far_normals, k + 1],
		]:
			tool.set_normal(corner[1][corner[2]])
			tool.add_vertex(corner[0][corner[2]])


static func _petal_width(share: float) -> float:
	return PETAL.x * (0.66 + 0.34 * sin(PI * 0.8 * share)) * pow(1.0 - pow(share, 4.0), 0.9)


## A place on a petal; `across` runs from -1 to 1.
static func _petal_spot(across: float, share: float) -> Vector3:
	var fold := PETAL_FOLD * (1.0 - pow(absf(across), PETAL_CREST)) * (1.0 - share * share)
	var rise := PETAL_LIFT * share * share - PETAL_CURL * pow(share, 6.0)
	return Vector3(across * _petal_width(share), fold + rise, share * PETAL.y)


## An enamel petal that grows from the origin along +z.
static func petal() -> ArrayMesh:
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	for row in PETAL_ALONG + 1:
		for column in PETAL_ACROSS + 1:
			var at := _petal_spot(column * 2.0 / PETAL_ACROSS - 1.0, row / float(PETAL_ALONG))
			tool.set_uv(Vector2(at.x / PETAL.x / 2 + 0.5, at.z / PETAL.y))
			tool.add_vertex(at)
	for row in PETAL_ALONG:
		for column in PETAL_ACROSS:
			var corner := row * (PETAL_ACROSS + 1) + column
			var above := corner + PETAL_ACROSS + 1
			for index: int in [corner, corner + 1, above, above, corner + 1, above + 1]:
				tool.add_index(index)
	tool.generate_normals()
	tool.generate_tangents()
	return tool.commit()


## The golden rim of a petal.
static func petal_rim() -> ArrayMesh:
	var line := PackedVector3Array()
	for row in PETAL_ALONG * 2 + 1:
		line.append(_petal_spot(-1.0, row / float(PETAL_ALONG * 2)))
	for row in range(PETAL_ALONG * 2 - 1, -1, -1):
		line.append(_petal_spot(1.0, row / float(PETAL_ALONG * 2)))
	return moulding([line], Vector2(0.03, PETAL_THICKNESS), false)


## The golden spine along a petal's fold, from its foot to its sign.
static func petal_spine() -> ArrayMesh:
	var line := PackedVector3Array()
	for row in PETAL_ALONG / 2 + 1:
		line.append(_petal_spot(0.0, row / float(PETAL_ALONG)))
	return moulding([line], Vector2(0.03, 0.04), false)


static func circle(radius: float, corners: int, height := 0.0) -> PackedVector3Array:
	var line := PackedVector3Array()
	for i in corners:
		line.append(Vector3(cos(TAU * i / corners) * radius, height, sin(TAU * i / corners) * radius))
	return line


## Turned like wood on a lathe. `profile`: [radius, height] from below to above.
static func turned(profile: Array) -> ArrayMesh:
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in profile.size() - 1:
		var low := circle(profile[i][0], TURNED_SIDES, profile[i][1])
		var high := circle(profile[i + 1][0], TURNED_SIDES, profile[i + 1][1])
		var rise: float = profile[i + 1][1] - profile[i][1]
		var slope := Vector2(rise, profile[i][0] - profile[i + 1][0]).normalized()
		var normals := PackedVector3Array()
		for spot in circle(1.0, TURNED_SIDES):
			normals.append(spot * slope.x + Vector3.UP * slope.y)
		for line: PackedVector3Array in [low, high, normals]:
			line.append(line[0])
		_add_strip(tool, high, low, normals, normals)
	return tool.commit()


## The outline of a dome or of a round body between two heights: a share of `bulge` thicker in its middle.
static func rounded(below: float, above: float, from: float, to: float, bulge: float, steps := 9) -> Array:
	var profile := []
	for i in steps + 1:
		var share := i / float(steps)
		profile.append([lerpf(below, above, share) + bulge * sin(PI * share), lerpf(from, to, share)])
	return profile
