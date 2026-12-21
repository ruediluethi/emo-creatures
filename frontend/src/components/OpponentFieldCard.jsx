import { useDroppable, useDndContext } from "@dnd-kit/core";
import { useState, useEffect } from "react";
import CardFace from "./CardFace.jsx";

// Jede Gegnerkarte ist ihr EIGENES Drop-Ziel (nicht nur die ganze
// Gegner-Feld-Zone) — nur so lässt sich ein Angriff auf eine
// bestimmte Kreatur erkennen. `isOver` kommt direkt aus dem Hook,
// keine eigene App-State-Schicht nötig (jede Karte verwaltet ihren
// eigenen Hover-Zustand selbst).
export default function OpponentFieldCard({ card, isHit = false, isAttacking = false, isDying = false, onPressStart, onPressEnd }) {
  const { setNodeRef, isOver } = useDroppable({
    id: `opponent-${card.id}`,
    data: { type: "opponentCreature", card },
  });

  const { active } = useDndContext();

  // const [hoveredCard, setHoveredCard] = useState(null);
  const [attackInfo, setAttackInfo] = useState(null);
  useEffect(() => {
    if (!isOver) {
      setAttackInfo(null);
      return;
    }
    if (active?.data?.current?.card?.id) {

      const defenderTypes = card.types ?? [];
      const advantageAttackTypes = active?.data?.current?.card?.attacks?.[0]?.advantage_types ?? [];

      const matchingAttackTypes = defenderTypes.filter(type => advantageAttackTypes.includes(type));

      const attackerTypes = active?.data?.current?.card?.types ?? [];
      const advantageDefenseTypes = card.attacks?.[0]?.advantage_types ?? [];

      const matchingDefenseTypes = attackerTypes.filter(type => advantageDefenseTypes.includes(type));

      setAttackInfo({ 
        defense: card.defense,
        attack: active?.data?.current?.card?.attacks?.[0]?.damage ?? 0,
        attackerType: active?.data?.current?.card?.attacks?.[0]?.type ?? null,
        attackerAdvantageTypes: matchingAttackTypes,
        advantageDamage: matchingAttackTypes.length > 0 ? active?.data?.current?.card?.attacks?.[0]?.advantage ?? 0 : 0,
        
        strikeBack: card.attacks?.[0]?.damage ?? 0,
        attackDefense: active?.data?.current?.card?.defense ?? 0,
        defenderType: card.attacks?.[0]?.type ?? null,
        defenderAdvantageTypes: matchingDefenseTypes,
        strikeBackAdvantageDamage: matchingDefenseTypes.length > 0 ? card.attacks?.[0]?.advantage ?? 0 : 0
      });
      // console.log(card, active?.data?.current?.card);
      // setAttackInfo({ attackerId: active.data.current.card.id, targetId: card.id });
    } else {
      setAttackInfo(null);
    }
  }, [isOver, active?.data?.current?.card?.id]);


  return (
    <div
      ref={setNodeRef}
      className={`${isAttacking ? "is-attacking" : ""} ${isHit ? "is-hit" : ""} ${isDying ? "is-dying" : ""}`}
      style={{
        // borderRadius: 12,
        // outline: isOver ? "2px solid rgba(248,113,113,0.85)" : "2px solid transparent",
        // outlineOffset: 3,
        // transition: "outline-color 120ms ease",

      }}
    >
      <CardFace card={card} isOverOpponentCard={isOver} attackInfo={attackInfo} onPressStart={onPressStart} onPressEnd={onPressEnd} />
    </div>
  );
}
