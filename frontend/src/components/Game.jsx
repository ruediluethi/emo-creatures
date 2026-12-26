import { use, useEffect, useState } from "react";
import { DndContext, PointerSensor, TouchSensor, useSensor, useSensors, DragOverlay, pointerWithin } from "@dnd-kit/core";
import Hand from "./Hand.jsx";
import Field from "./Field.jsx";
import OpponentField from "./OpponentField.jsx";
import DeckButton from "./DeckButton.jsx";
import DebugAddOpponentCardButton from "./DebugAddOpponentCardButton.jsx";
import CardFace, { CARD_HEIGHT, CARD_WIDTH } from "./CardFace.jsx";
import { drawRandomCard } from "../data/cardTemplates.js";
import { API_BASE } from "../App.jsx";

const ATTACK_ANIMATION_DURATION = 700;
const CARD_ENTER_ANIMATION_DURATION = 500;

async function fetchAction(gameId, action) {
	try {
		const response = await fetch(`${API_BASE}/game/${gameId}/${action}`);
		if (!response.ok) {
			throw new Error("Failed to fetch hand");
		}
		const data = await response.json();
		const mapField = (creature) => ({ 
			id: creature.instance_id,
			name: creature.card_template.name,
			imageUrl: `/media/cards/${creature.card_template.index.toString().padStart(3, "0")}_${creature.card_template.name}.png`,
			coolDown: creature.cooldown,
			types: creature.types,
			defense: creature.defense,
			attacks: creature.attacks
		});
		return [
			(data.hand ?? []).map((card) => ({ 
				id: card.instance_id,
				name: card.name,
				imageUrl: `/media/cards/${card.index.toString().padStart(3, "0")}_${card.name}.png`,
			})),
			(data.field ?? []).map(mapField),
			(data.opponent_field ?? []).map(mapField),
			(data.last_actions ?? []).map((action) => ({
				turnNumber: action.turn_number,
				action: action.action,
				attr: action.attr,
				result: {
					currentField: (action.result.current_field ?? []).map(mapField),
					opponentField: (action.result.opponent_field ?? []).map(mapField),
					attackerSurvived: action.result.attacker_survived,
					defenderSurvived: action.result.defender_survived,
					nextCreature: action.result.next_creature,
				},
			})),
		];
	} catch (err) {
		console.error(err);
	}
}


/**
 * Zwei unterschiedliche Drag-Quellen, unterschieden über
 * `active.data.current.type`:
 *   - "handCard"        -> Hand.jsx / DraggableHandCard, Ziel: Feld (spielen)
 *   - "playerFieldCard" -> Field.jsx / PlayerFieldCard, Ziel: einzelne
 *                          Gegnerkarte (Angriff)
 *
 * Beide bleiben bewusst beim reinen dnd-kit-Muster ohne Framer Motion
 * auf den Drag-Quellen selbst (siehe Kommentare in den jeweiligen
 * Komponenten) — das war die Lektion aus den vorherigen Bugs.
 *
 * Angriff hat aktuell KEINE Kampf-Logik (kein Schaden, keine
 * entfernten Kreaturen) — nur die Interaktion + visuelles Feedback
 * (Lunge beim Angreifer, Impact-Puls beim Ziel). Die eigentliche
 * Regelauswertung kommt später vom Server.
 */
export default function Game({ gameId, playerName }) {
	// const [hand, setHand] = useState(() => [drawRandomCard(), drawRandomCard(), drawRandomCard()]);
	const [hand, setHand] = useState([]);
	const [field, setField] = useState([]);
	const [opponentField, setOpponentField] = useState([]);
	const [turnNumber, setTurnNumber] = useState(0);

	useEffect(() => {
		fetchAction(gameId, "hand").then(([hand, field]) => {
			setHand(hand);
			setField(field);
		});
	}, [gameId]);


	const [activeCard, setActiveCard] = useState(null);
	const [activeSource, setActiveSource] = useState(null); // "handCard" | "playerFieldCard"
	const [isOverField, setIsOverField] = useState(false);
	const [isOverOpponentCard, setIsOverOpponentCard] = useState(false);

	// Long-press Modal
	const [pressedCard, setPressedCard] = useState(null);



	// Transiente visuelle Angriffs-Rückmeldung, nicht Teil des
	// eigentlichen Spielzustands — läuft nach kurzer Zeit automatisch ab.
	const [attackFlashCardId, setAttackFlashCardId] = useState(null); // { attackerId, targetId }
	const [defenseFlashCardId, setDefenseFlashCardId] = useState(null); // { defenderId, attackerId }
	const [opponentDyingCardId, setOpponentDyingCardId] = useState(null); // { attackerId }
	const [playerDyingCardId, setPlayerDyingCardId] = useState(null); // { defenderId }
	const [isOpponentTurn, setIsOpponentTurn] = useState(false);

	const sensors = useSensors(
		useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
		useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 8 } })
	);

	// const handleDraw = () => {
	// 	fetchAction(gameId, "draw").then(([hand, field]) => {
	// 		setHand(hand);
	// 		setField(field);
	// 	});
	// };

	const handleEndTurn = async () => {
		const [handNew, fieldNew, opponentFieldNew, lastActions] = await fetchAction(gameId, "end-turn");
    
		setIsOpponentTurn(true); // after ending the turn, it becomes the opponent's turn
		for (const action of lastActions) {
			if (action.action === "cooldown_reset") {
				console.log('cooldown_reset action', action);
				setOpponentField(action.result.currentField); // its the opponent's turn, so the current field is the opponent's field
				await new Promise(resolve => setTimeout(resolve, 1000));

			}else if (action.action === "play_creature") {
				console.log('play_creature action', action);
				setOpponentField(action.result.currentField); // its the opponent's turn, so the current field is the opponent's field
				await new Promise(resolve => setTimeout(resolve, CARD_ENTER_ANIMATION_DURATION)); 

			}else if (action.action === "attack") {
				console.log('attack action', action);

				setAttackFlashCardId(action.attr[0]);
				setDefenseFlashCardId(action.attr[1]);
				window.setTimeout(() => {
					setAttackFlashCardId(null);
					setDefenseFlashCardId(null);
				}, ATTACK_ANIMATION_DURATION);

				if (action.result.attacker_survived === false) {
					setOpponentDyingCardId(action.attr[0]);
				}
				if (action.result.defender_survived === false) {
					setPlayerDyingCardId(action.attr[1]);
				}
				// window.setTimeout(() => {
				// 	setPlayerDyingCardId(null);
				// 	setOpponentDyingCardId(null);
				// }, ATTACK_ANIMATION_DURATION);

				await new Promise(resolve => setTimeout(resolve, ATTACK_ANIMATION_DURATION));

				setField(action.result.opponentField);
				setOpponentField(action.result.currentField);

				await new Promise(resolve => setTimeout(resolve, 1000));

			}else if (action.action === "lose") {

				setAttackFlashCardId(action.result.nextCreature?.instance_id ?? null);
				window.setTimeout(() => {
					setAttackFlashCardId(null);
				}, ATTACK_ANIMATION_DURATION);
				await new Promise(resolve => setTimeout(resolve, ATTACK_ANIMATION_DURATION/2));

				setGameIsLost(true);
				return;

			}else if (action.action === "end_turn") {
				setTurnNumber(action.turnNumber);

			}else{
				console.log('other action', action);
			}
		}
		
		setHand(handNew);
		setField(fieldNew);
		setOpponentField(opponentFieldNew);

		setIsOpponentTurn(false); // after updating the fields, it becomes the player's turn again
	};

	const handleDragStart = (event) => {
		const { type, card } = event.active.data.current ?? {};
		setActiveCard(card ?? null);
		setActiveSource(type ?? null);
	};

	const [oppenentFieldIsEmpty, setOpponentFieldIsEmpty] = useState(false);
	const [playerFieldIsEmpty, setPlayerFieldIsEmpty] = useState(false);

	const [gameIsWon, setGameIsWon] = useState(false);
	const [gameIsLost, setGameIsLost] = useState(false);

	useEffect(() => {
		setOpponentFieldIsEmpty(turnNumber > 0 && opponentField.length === 0);
		setPlayerFieldIsEmpty(turnNumber > 0 && field.length === 0);
	}, [turnNumber, opponentField, field]);

	// Vorschau am Feld-Ende gilt nur beim Spielen einer Handkarte, nicht
	// beim Angreifen (sonst würde sie kurz aufblitzen, während man mit
	// einer Feldkarte über das eigene Feld startet).
	const handleDragOver = (event) => {
		setIsOverOpponentCard(event.over?.id?.startsWith("opponent-") ?? false);
		if (activeSource !== "handCard") {
			setIsOverField(false);
			return;
		}
		setIsOverField(event.over?.id === "field" || event.over?.id === "opponent-field");
	};

	const handleDragEnd = async (event) => {
		const { active, over } = event;
		const source = activeSource;
		setActiveCard(null);
		setActiveSource(null);
		setIsOverField(false);

		if (!over) return;

		if (source === "handCard" && over.id === "field") {


			const card = hand.find((c) => c.id === active.id);
			if (!card) return;
			// set it hard first
			setHand((prev) => prev.filter((c) => c.id !== active.id));
			setField((prev) => [...prev, {
				...card,
				coolDown: true
			}]);
			// then update the server asynchronously
			fetchAction(gameId, "play-creature/" + card.id).then(([hand, field]) => {
				setHand(hand);
				setField(field);
			});
			return;
		}

		if (source === "playerFieldCard" && over.data.current?.type === "opponentCreature") {
			const targetId = over.data.current.card.id;
			// remove it from the field for now
			// setField((prev) => prev.filter((c) => c.id !== active.id));
			// animation

			setAttackFlashCardId(active.id);
			setDefenseFlashCardId(targetId);
			window.setTimeout(() => {
				setAttackFlashCardId(null);
				setDefenseFlashCardId(null);
			}, ATTACK_ANIMATION_DURATION);

			fetchAction(gameId, "attack/" + active.id + "/" + targetId).then(([hand, field, opponentField, lastActions]) => {
				
				const action = lastActions[0];
				if (action.result.attacker_survived === false) {
					setPlayerDyingCardId(active.id);
				}
				if (action.result.defender_survived === false) {
					setOpponentDyingCardId(targetId);
				}
				window.setTimeout(() => {
					// setPlayerDyingCardId(null);
					// setOpponentDyingCardId(null);

					setField(field);
					setOpponentField(opponentField);
				}, ATTACK_ANIMATION_DURATION);
			});

			
			// await new Promise(resolve => setTimeout(resolve, ATTACK_ANIMATION_DURATION)); 

		}

		if (source === "playerFieldCard" &&  over.id === "opponent-field"){
			try {
				const response = await fetch(`${API_BASE}/game/${gameId}/check_win`);
				if (!response.ok) {
					throw new Error("Failed to fetch hand");
				}
				const data = await response.json();
				if (data.win) {
					setGameIsWon(true);
				}
			} catch (error) {
				console.error(error);
			}
		}
	};

	return (
		<>
		{/* <div className="mb-3 flex items-center justify-between px-6 pt-4 text-sm text-white/70">
			<div>
			<span className="font-semibold text-white">Spieler:</span> {playerName}
			</div>
			<div>
			<span className="font-semibold text-white">Game ID:</span> {gameId}
			</div>
		</div> */}

		<DndContext
			sensors={sensors}
			collisionDetection={pointerWithin}
			onDragStart={handleDragStart}
			onDragOver={handleDragOver}
			onDragEnd={handleDragEnd}
		>
			<div className="relative flex game-screen w-full flex-col overflow-hidden bg-[radial-gradient(ellipse_at_50%_50%,_#e2e2e2_0%,_#e2e2e2_50%,_#a5a5a5_100%)] text-white">
				{/* Gegnerbereich */}
				<div className={`flex h-2/5 min-h-0 flex-col items-center justify-end overflow-x-auto${oppenentFieldIsEmpty ? " pulse-yellow" : ""}`}>
					<OpponentField 
						cards={opponentField} 
						fieldIsEmpty={oppenentFieldIsEmpty}
						hitCardId={defenseFlashCardId}
						attackingCardId={attackFlashCardId}
						dyingCardId={opponentDyingCardId}
						onPressStart={(card) => setPressedCard(card)}
						onPressEnd={() => setPressedCard(null)}
					/>
				</div>

				{/* Trennlinie zwischen den Spielhälften */}
				<div className="relative h-[3px] w-full shrink-0 bg-gradient-to-r from-transparent via-white/100 to-transparent" />

				{/* Spielerbereich */}
				<div 
					className="flex h-3/5 min-h-0 flex-col items-center justify-start overflow-x-auto"
				>
					<Field
						cards={field}
						previewCard={isOverField ? activeCard : null}
						hitCardId={defenseFlashCardId}
						attackingCardId={attackFlashCardId}
						dyingCardId={playerDyingCardId}
						onPressStart={(card) => setPressedCard(card)}
						onPressEnd={() => setPressedCard(null)}
					/>
				</div>
			</div>

			{/* hand karten */}
			<div className="fixed bottom-0 left-0 z-10 flex w-full items-end justify-between gap-6 px-3 py-3 pointer-events-none pb-6">
				<div className="flex items-end justify-start pointer-events-auto">
					<Hand 
						cards={hand}
						onPressStart={(card) => setPressedCard(card)}
						onPressEnd={() => setPressedCard(null)}
					/>
				</div>
				{/* <DeckButton onDraw={handleDraw} /> */}
			</div>

			{!isOpponentTurn && (
				<div className="fixed bottom-0 right-0 z-20 flex items-end justify-end gap-6 px-3 pb-3">
					<DebugAddOpponentCardButton onAdd={handleEndTurn} />
				</div>
			)}

			<DragOverlay dropAnimation={null}>
			{activeCard ? (
				<CardFace
					card={activeCard}
					isDragging={true}
					isOverOpponentCard={isOverOpponentCard}
					//   className={`shadow-2xl ring-2 ${activeSource === "playerFieldCard" ? "ring-red-400/50" : "ring-white/30"}`}
				/>
			) : null}
			</DragOverlay>
		</DndContext>

		{/* Long-press Card Modal */}
		{pressedCard && (
			<div
				className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
				onClick={(e) => {
					e.stopPropagation();
					setPressedCard(null);
				}}
				// onTouchEnd={(e) => {
				// 	e.stopPropagation();
				// 	setPressedCard(null);
				// }}
			>
				<div
					className="select-none"
					onClick={(e) => {
						e.stopPropagation();
						setPressedCard(null);
					}}
					// onTouchEnd={(e) => {
					// 	e.stopPropagation();
					// 	setPressedCard(null);
					// }}
					style={{
						// width: CARD_WIDTH * 2,
						height: CARD_HEIGHT * 2,
						borderRadius: 20,
						boxShadow: "0 20px 60px rgba(0,0,0,0.6)",
						// overflow: "hidden",
						outline: "10px solid rgb(255,255,255)",
					}}
				>
					<img
						src={pressedCard.imageUrl}
						alt={pressedCard.name}
						draggable={false}
						style={{
							width: "100%",
							height: "100%",
							objectFit: "cover",
						}}
					/>
				</div>
			</div>
		)}

		{gameIsWon && (
			<div
				className="fixed inset-0 z-50 flex items-center justify-center"
				onClick={(e) => e.stopPropagation()}
				onTouchEnd={(e) => e.stopPropagation()}
				style={{
					backgroundColor: "rgba(0, 148, 71, 1.0)",
					animation: "fade-in 500ms ease-out"
				}}
			>
				<div
					className="fight-value text-4xl font-bold"
					style={{
						color: "white"
					}}
				>
					GEWONNEN!
				</div>
			</div>
		)}

		{gameIsLost && (
			<div
				className="fixed inset-0 z-50 flex items-center justify-center"
				onClick={(e) => e.stopPropagation()}
				onTouchEnd={(e) => e.stopPropagation()}
				style={{
					backgroundColor: "rgba(192, 15, 34, 1.0)",
					animation: "fade-in 1s ease-out"
				}}
			>
				<div
					className="fight-value text-4xl font-bold"
					style={{
						color: "white"
					}}
				>
					VERLOREN!
				</div>
			</div>
		)}

		</>
	);
}
