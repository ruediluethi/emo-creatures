import { useDroppable } from "@dnd-kit/core";
import OpponentFieldCard from "./OpponentFieldCard.jsx";

export default function OpponentField({ 
  cards, 
  hitCardId = null, 
  attackingCardId = null,
  dyingCardId = null,
  onPressStart = null,
  onPressEnd = null,
  fieldIsEmpty = false,
}) {
  const { setNodeRef, isOver } = useDroppable({ id: "opponent-field" });

  return (
    <div 
      ref={fieldIsEmpty === true ? setNodeRef : null}
      className="flex min-h-[150px] w-full items-end justify-start py-7"
      style={fieldIsEmpty === true && isOver ? {
        backgroundColor: "rgba(192, 15, 34, 0.1)",
        transition: "background-color 120ms ease"
      } : {}}
    >
      <div className="flex-shrink-0" style={{ width: 20, height: 20}} />
      <div className="flex gap-3">
        {fieldIsEmpty && (
          <div className="flex h-[134px] w-[220px] items-center justify-center rounded-xl border border-dashed border-white/10 text-xs text-white/25">
            {/* Gegnerfeld leer */}
          </div>
        )}
        {cards.map((card) => (
          <div key={card.id} className="card-enter flex-shrink-0">
            <OpponentFieldCard 
              card={card} 
              isHit={card.id === hitCardId} 
              isAttacking={card.id === attackingCardId} 
              isDying={card.id === dyingCardId}
              onPressStart={onPressStart}
              onPressEnd={onPressEnd}
            />
          </div>
        ))}
      </div>
      <div className="flex-shrink-0" style={{ width: 20, height: 20}} />
    </div>
  );
}
