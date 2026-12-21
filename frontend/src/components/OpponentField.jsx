import OpponentFieldCard from "./OpponentFieldCard.jsx";

// Bewusst KEINE einzelne Drop-Zone für das ganze Gegnerfeld (anders
// als beim Spielerfeld) — jede Gegnerkarte ist ihr eigenes Drop-Ziel,
// weil ein Angriff eine bestimmte Kreatur trifft, nicht "das Feld"
// allgemein. Kein Framer Motion, gleiches CSS-Keyframe-Muster wie
// Hand/Field.
export default function OpponentField({ 
  cards, 
  hitCardId = null, 
  attackingCardId = null,
  dyingCardId = null,
  onPressStart = null,
  onPressEnd = null,
}) {
  return (
    <div className="flex min-h-[150px] w-full items-end justify-start py-7">
      <div className="flex-shrink-0" style={{ width: 20, height: 20}} />
      <div className="flex gap-3">
        {cards.length === 0 && (
          <div className="flex h-[134px] w-[220px] items-center justify-center rounded-xl border border-dashed border-white/10 text-xs text-white/25">
            Gegnerfeld leer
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
