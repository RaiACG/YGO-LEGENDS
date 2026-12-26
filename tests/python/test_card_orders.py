"""The shop's order of cards of the player's choice (all_eras.pick_cards): once a shop, and dearer each time in a run."""

import all_eras
import campaign
import pytest

COINS = 1000
SHOPS = 3


@pytest.fixture
def run():
    run = campaign.new_run(0)
    run.update(stage="shop", gold=COINS)
    return run


def test_each_order_of_a_run_costs_more(run):
    card = campaign.CARDS[0]["id"]
    paid = []
    for shop in range(1, SHOPS + 1):
        before = run["gold"]
        run["round"] = shop
        all_eras.pick_cards(run, [card])
        paid.append(before - run["gold"])
    assert paid == [100, 150, 200]


def test_a_shop_takes_one_order(run):
    card = campaign.CARDS[0]["id"]
    all_eras.pick_cards(run, [card])
    with pytest.raises(ValueError, match="once in each shop"):
        all_eras.pick_cards(run, [card])


def test_an_order_that_cannot_be_paid_changes_nothing(run):
    run["gold"] = all_eras.PICK_PRICE - 1
    with pytest.raises(ValueError):
        all_eras.pick_cards(run, [campaign.CARDS[0]["id"]])
    assert "card_orders" not in run and all_eras.can_pick(run)
