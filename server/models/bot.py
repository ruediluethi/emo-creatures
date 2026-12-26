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
            while self.hand:
                c = self.hand[0]
                game.play_creature(c.instance_id)

            
            # play random card
            # card = random.choice(self.hand)
            # creature = game.play_creature(card.instance_id)

        # for c in game.current_player.field:
        #     print(c.instance_id, c.card_template.name, c.cooldown)

        for creature in game.current_player.field:
            if creature.cooldown:
                continue

            for target in game.opponent_player.field:
                attack_result = game.check_attack(creature, target, 0)
                # if attack_result["attacker_survived"] and not attack_result["defender_survived"]:
                if not attack_result["defender_survived"]:
                    game.attack(creature.instance_id, target.instance_id, 0)
                    if game.check_if_current_player_has_won():
                        game.log_action("lose", [creature.instance_id, target.instance_id, 0], {
                            "next_creature": next(
                                (c for c in game.current_player.field if not c.cooldown),
                                None
                            )
                        })
                    break # otherwise the same card can attack twice


        # # but played card has cooldown, so search for another available attacker
        # available_attacker = [c for c in game.current_player.field if not c.cooldown]
        # # attack a random opponent creature if possible
        # if game.opponent_player.field and available_attacker:
        #     attacker = random.choice(available_attacker)
        #     target = random.choice(game.opponent_player.field)
        #     game.attack(attacker.instance_id, target.instance_id, 0)

        game.end_turn()
