"""Every duelist who can be picked can also be unlocked, starting from the two who are free."""

import achievement_model
import campaign
import content

FREE = {0, 1}
WON_AS = "won_as:"


def test_every_duelist_can_be_reached():
    reached = set(FREE)
    waiting = set(content.PLAYABLE_IDS) - FREE
    while True:
        joining = set()
        for index in waiting:
            metric, _ = campaign.unlock_rule(index)
            if not metric.startswith(WON_AS) or int(metric[len(WON_AS) :]) in reached:
                joining.add(index)
        if not joining:
            break
        reached |= joining
        waiting -= joining
    assert not waiting, [content.CHARACTERS[index]["name"] for index in waiting]


def test_a_rule_names_the_duelist_it_asks_for():
    for index in set(content.PLAYABLE_IDS) - FREE:
        metric, _ = campaign.unlock_rule(index)
        if metric.startswith(WON_AS):
            winner = content.CHARACTERS[int(metric[len(WON_AS) :])]["name"]
            assert winner in campaign.unlock_text(index)


def test_every_locked_duelist_has_an_achievement():
    rows = {row["id"] for row in achievement_model.entries()}
    assert {f"character:{index}" for index in content.PLAYABLE_IDS[2:]} <= rows
