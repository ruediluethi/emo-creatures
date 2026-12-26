from __future__ import annotations

import json
import random
from dataclasses import dataclass, field
from enum import Enum
from pathlib import Path
from typing import ClassVar

import numpy as np

UUID_LENGTH = 8


def random_hex(length: int) -> str:
    return "".join(random.choice("0123456789abcdef") for _ in range(length))


class CardType(str, Enum):
    CREATURE = "creature"
    ENERGY = "energy"
    EVENT = "event"


class EmotionType(str, Enum):
    ANGRY = "wuetend"
    HAPPY = "gluecklich"
    BORED = "gelangweilt"
    SURPRISED = "ueberrascht"
    SCARED = "aengstlich"
    DISGUSTED = "angeekelt"
    SAD = "traurig"
    ROBOT_HAPPY = "neutral_gluecklich"
    ROBOT_UNHAPPY = "neutral_ungluecklich"


@dataclass
class Card:
    name: str
    instance_id: str = field(default_factory=lambda: random_hex(UUID_LENGTH))

    def __str__(self) -> str:
        return f"{self.name} [{self.instance_id}]"

    @property
    def card_type(self) -> CardType:
        raise NotImplementedError


@dataclass(frozen=True)
class Attack:
    TYPES_LIST: ClassVar[list[str]] = [
        "wuetend", "gluecklich", "gelangweilt", "ueberrascht",
        "aengstlich", "angeekelt", "traurig",
        "neutral_gluecklich", "neutral_ungluecklich"  # ← Hinzugefügt
    ]
    
    # ADVANTAGE_MATRIX: ClassVar[np.ndarray] = np.array([
    #     [  0,  0,  1,  0,  1,  0,  1,  0,  0],  # wütend
    #     [  1,  0,  0,  0,  1,  1,  0,  0,  0],  # glücklich
    #     [  0,  1,  0,  0,  0,  1,  1,  0,  0],  # gelangweilt
    #     [  1,  1,  0,  0,  1,  0,  0,  0,  0],  # überrascht
    #     [  0,  0,  1,  0,  0,  1,  1,  0,  0],  # ängstlich
    #     [  1,  0,  0,  1,  0,  0,  1,  0,  0],  # angeekelt
    #     [  0,  1,  0,  1,  1,  0,  0,  0,  0],  # traurig
    #     [  0,  0,  0,  0,  0,  0,  0,  0,  0],  # neutral_gluecklich
    #     [  0,  0,  0,  0,  0,  0,  0,  0,  0],  # neutral_ungluecklich
    # ])

    ADVANTAGE_MATRIX: ClassVar[np.ndarray] = np.array([
        #  wü  gl  ge  üb  äg  an  tr
        [  0,  0,  0,  0,  0,  1,  0,  0,  0],  # wütend
        [  1,  0,  0,  0,  0,  0,  0,  0,  0],  # glücklich
        [  0,  0,  0,  0,  0,  0,  0,  0,  0],  # gelangweilt
        [  0,  0,  0,  0,  0,  0,  0,  0,  0],  # überrascht
        [  0,  0,  0,  0,  0,  0,  0,  0,  0],  # ängstlich
        [  0,  1,  0,  0,  0,  0,  0,  0,  0],  # angeekelt
        [  0,  0,  0,  0,  0,  0,  0,  0,  0],  # traurig
        [  0,  0,  0,  0,  0,  0,  0,  0,  0],  # neutral_gluecklich
        [  0,  0,  0,  0,  0,  0,  0,  0,  0],  # neutral_ungluecklich
    ])
    
    name: str
    damage: int
    type: EmotionType
    energy_cost: int
    advantage: int = 0
    advantage_types: list[EmotionType] = field(default_factory=list)

    @classmethod
    def from_dict(cls, data: dict) -> "Attack":
        emotion_type = EmotionType(data["type"])
        
        # Berechne advantage_types (mit Fallback wenn Typ nicht in Liste)
        advantage_types = []
        if emotion_type.value in cls.TYPES_LIST:
            type_index = cls.TYPES_LIST.index(emotion_type.value)
            advantage_indices = np.where(cls.ADVANTAGE_MATRIX[type_index] == 1)[0]
            advantage_types = [EmotionType(cls.TYPES_LIST[i]) for i in advantage_indices]
        
        return cls(
            name=data["name"],
            damage=int(data["damage"]),
            type=emotion_type,
            advantage=int(data.get("advantage", 0)),
            energy_cost=int(data.get("energy", 0)),
            advantage_types=advantage_types,
        )

    def __str__(self) -> str:
        return f"{self.name} A{self.damage} E{self.energy_cost} +{self.advantage}"


@dataclass
class CreatureCard(Card):
    index: int = -1
    stage: int = 1
    defense: int = 0
    types: list[EmotionType] = field(default_factory=lambda: [EmotionType.HAPPY])
    attacks: list[Attack] = field(default_factory=list)

    # evolves_from_index: int | None = None # TODO

    @property
    def card_type(self) -> CardType:
        return CardType.CREATURE

    @classmethod
    def from_dict(cls, data: dict) -> "CreatureCard":
        return cls(
            name=data["name"],
            index=int(data.get("index", -1)),
            stage=int(data.get("stage", 1)),
            defense=int(data.get("defense", 0)),
            types=[EmotionType(t) for t in data["type"]],
            attacks=[Attack.from_dict(a) for a in data.get("attacks", [])],
        )


class CardsPool:
    _instance = None
    _cards = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance
    
    @classmethod
    def _load_cards(cls) -> list[dict]:
        if cls._cards is None:
            with cls._resolve_cards_path().open("r", encoding="utf-8") as fh:
                cls._cards = json.load(fh)
        return cls._cards
    
    @staticmethod
    def _resolve_cards_path() -> Path:
        candidates = [
            Path.cwd() / "cards" / "cards.json",
            Path.cwd().parent / "cards" / "cards.json",
            Path(__file__).resolve().parents[2] / "cards" / "cards.json",
        ]
        for candidate in candidates:
            if candidate.exists():
                return candidate
        raise FileNotFoundError("cards.json not found")

    @classmethod
    def create_random_deck(cls, size: int, card_indices: list[int] = None) -> list[CreatureCard]:
        raw_cards = cls._load_cards()

        if card_indices is None:
            card_indices = list(range(len(raw_cards)))

        new_deck = []
        for _ in range(size):
            new_deck.append(CreatureCard.from_dict(raw_cards[random.choice(card_indices)]))

        return new_deck

        # return [
        #     CreatureCard.from_dict(random.choice(raw_cards))
        #     for _ in range(size)
        # ]
    
    @classmethod
    def get_all_cards(cls) -> list[dict]:
        return cls._load_cards()
