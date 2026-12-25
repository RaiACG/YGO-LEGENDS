class_name MaterialSum
## Counts along while materials are chosen whose Levels must add up (sumGoal in android/web/src/duel-link/duel-host.js; the
## same rules as sumValid in android/web/src/engine/engine.js). A card can have two worths and counts as either.


## Every total that the chosen cards can add up to.
static func totals(ask: Dictionary, picks: Array) -> Array:
	var sums := [0]
	for worths: Array in _chosen(ask, picks):
		var next := {}
		for sum: int in sums:
			for worth: float in worths:
				next[sum + int(worth)] = true
		sums = next.keys()
	return sums


## Whether the choice is right as it is.
static func fits(ask: Dictionary, picks: Array) -> bool:
	if picks.is_empty():
		return false
	var goal := int(ask.sum.goal)
	var sums := totals(ask, picks)
	if not ask.sum.more:
		return goal in sums and picks.size() >= int(ask.sum.least) and picks.size() <= int(ask.sum.most)
	# More than enough is allowed, but no card may be needless.
	var smallest: float = _chosen(ask, picks).map(func(worths: Array) -> float: return worths.min()).min()
	return sums.max() >= goal and sums.min() - smallest < goal


## What the button says until the choice is right, such as "5 / 8".
static func progress(ask: Dictionary, picks: Array) -> String:
	var goal := int(ask.sum.goal)
	var sums := totals(ask, picks)
	# Of a card's two worths the one that fits is meant.
	var reached := sums.filter(func(sum: int) -> bool: return sum <= goal)
	return "%d / %d" % [reached.max() if reached else sums.min(), goal]


static func _chosen(ask: Dictionary, picks: Array) -> Array:
	return ask.sum.given + picks.map(func(i: int) -> Array: return ask.options[i].worths)
