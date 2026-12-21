from __future__ import annotations

import random
from typing import TYPE_CHECKING

from .player import Player

if TYPE_CHECKING:
    from server.game import Game


class Bot(Player):
    def on_turn_started(self, game: Game) -> None:
        
        if self.hand:
            # draw all cards
            # while self.hand:
            #     c = self.hand[0]
            #     game.play_creature(c.instance_id)

            
            # play random card
            card = random.choice(self.hand)
            creature = game.play_creature(card.instance_id)

        for c in game.current_player.field:
            print(c.instance_id, c.card_template.name, c.cooldown)

        # but played card has cooldown, so search for another available attacker
        available_attacker = [c for c in game.current_player.field if not c.cooldown]
        # attack a random opponent creature if possible
        if game.opponent_player.field and available_attacker:
            attacker = random.choice(available_attacker)
            target = random.choice(game.opponent_player.field)
            game.attack(attacker.instance_id, target.instance_id, 0)

        game.end_turn()
