class_name SanctumShapes
## The solid shapes of the Celestial Sanctum, built from outlines: slabs, golden mouldings, flat rings and
## turned towers.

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
