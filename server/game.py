from __future__ import annotations

from copy import deepcopy
from dataclasses import dataclass, field
from typing import Any

from server.models.creature import Creature

from .models.card import random_hex, UUID_LENGTH
from .models.player import Player


@dataclass
class Game:
    player_a: Player
    player_b: Player
    game_id: str = field(default_factory=lambda: random_hex(UUID_LENGTH))
    turn_number: int = 1 # needs to be here before init=False (__post_init__)
    current_player: Player = field(init=False)
    opponent_player: Player = field(init=False)
    log: list[dict[str, Any]] = field(default_factory=list)

    def __post_init__(self) -> None:
        self.current_player = self.player_a
        self.opponent_player = self.player_b
        self.log_action("turn_started", [self.current_player.display_name])
        self.current_player.on_turn_started(self)

    def log_action(self, action: str, attr: list[Any], additional_result: dict[str, Any] | None = None) -> None:
        self.log.append({
            "turn_number": self.turn_number,
            "action": action,
            "attr": attr,
            "result": {
                "current_field": deepcopy(self.current_player.field),
                "opponent_field": deepcopy(self.opponent_player.field)
            }
        })
        if additional_result:
            self.log[-1]["result"].update(additional_result)

    
    def play_creature(self, card_id: str) -> None:
        """
        Play a creature card from the current player's hand to the field.

        Args:
            card_id: Instance ID of the creature card to play.

        Returns:
            The creature instance if successfully played, None otherwise.
        """
        creature = self.current_player.play_creature(card_id)
        if creature is not None:
            self.log_action("play_creature", [card_id])
        return creature

    def check_attack(self, attacker: Creature, defender: Creature, attack_index: int = 0) -> dict[str, bool]:
        attacker_survived = True
        defender_survived = True

        # apply advantage damage if any
        attacker_has_advantage = any(t in attacker.attacks[attack_index].advantage_types for t in defender.types)
        attacker_advantage_damage = 0
        if attacker_has_advantage:
            attacker_advantage_damage = attacker.attacks[attack_index].advantage

        # Check if the attack is strong enough to defeat the defender
        if attacker.attacks[attack_index].damage + attacker_advantage_damage >= defender.defense:
            defender_survived = False

        # the defender strikes back

        # apply advantage damage for the defender's strike back if any
        defender_has_advantage = any(t in defender.attacks[0].advantage_types for t in attacker.types)
        defender_advantage_damage = 0
        if defender_has_advantage:
            defender_advantage_damage = defender.attacks[0].advantage

        # use always the first (fast) attack for defense
        if defender.attacks[0].damage + defender_advantage_damage >= attacker.defense:
            attacker_survived = False

        return {
            "attacker_survived": attacker_survived,
            "defender_survived": defender_survived
        }

    def attack(self, attacker_id: str, defender_id: str, attack_index: int = 0) -> None:
        """
        Resolve an attack from the current player's one creature to an opponent's creature.

        Args:
            attacker_id: Instance ID of the attacking creature.
            defender_id: Instance ID of the defending creature.
            attack_index: Which attack of the attacker to use.

        Returns:
            None
        """
        attacker = next((c for c in self.current_player.field if c.instance_id == attacker_id), None)
        defender = next((c for c in self.opponent_player.field if c.instance_id == defender_id), None)
        if attacker and defender:
            attack_result = self.check_attack(attacker, defender, attack_index)

            if not attack_result["defender_survived"]:
                self.opponent_player.field.remove(defender)

            if not attack_result["attacker_survived"]:
                self.current_player.field.remove(attacker)
            else:
                attacker.cooldown = True

            self.log_action("attack", [attacker_id, defender_id, attack_index], attack_result)

    def end_turn(self) -> None:
        """
        Increment the turn number.
        Switch current player and opponent player.
        Draw a new card from the deck to the current player's hand.
        Notify the current player that their turn has started.

        Returns:
            None
        """
        # log the end of the turn
        self.log_action("end_turn", [self.current_player.display_name])
        # increment the turn number
        self.turn_number += 1
        # switch the current and opponent players
        if self.current_player is self.player_a:
            self.current_player = self.player_b
            self.opponent_player = self.player_a
        else:
            self.current_player = self.player_a
            self.opponent_player = self.player_b

        # log the start of the new turn
        self.log_action("new_turn", [self.current_player.display_name])
        # reset the cooldown of all creatures on the current player's field
        for creature in self.current_player.field:
            creature.cooldown = False

        self.log_action("cooldown_reset", [self.current_player.display_name])
            
        # at the start of the new turn, the current player draws a card
        self.current_player.draw(1)
        # notify the current player that their turn has started
        self.current_player.on_turn_started(self)

    def check_if_current_player_has_won(self) -> bool:
        """
        Check if the current player has won the game.

        Returns:
            bool: True if the current player has won, False otherwise.
        """
        # Opponent has no creatures AND current player has at least one creature without cooldown
        has_creature_without_cooldown = any(not creature.cooldown for creature in self.current_player.field)
        return len(self.opponent_player.field) == 0 and has_creature_without_cooldown

    def __str__(self) -> str:
        return (
            f"--- {self.turn_number} ---\n"
            f"Hand Player A: {', '.join(str(card) for card in self.player_a.hand) or 'leer'}\n"
            f"Hand Player B: {', '.join(str(card) for card in self.player_b.hand) or 'leer'}\n"
            f"Field Player A: {', '.join(str(creature) for creature in self.player_a.field) or 'leer'}\n"
            f"Field Player B: {', '.join(str(creature) for creature in self.player_b.field) or 'leer'}\n"
        )
