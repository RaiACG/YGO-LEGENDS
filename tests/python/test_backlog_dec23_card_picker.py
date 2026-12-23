"""Dec 23 backlog (user): Card Picker costs 120."""

import content


def test_card_picker_price():
    assert content.ARTIFACTS["card_picker"][1] == 120
