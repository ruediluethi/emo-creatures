export const CARD_WIDTH = 143;
export const CARD_HEIGHT = 200;

// Bewusst "dumm" gehalten: kennt weder dnd-kit noch Framer Motion.
// Drag-Verhalten und Animation kommen von den umgebenden Komponenten
// (HandCard, FieldCard), damit CardFace unabhängig wiederverwendbar bleibt
// (z. B. auch für eine reine Vorschau/Detailansicht ohne Drag).
export default function CardFace({ 
	card, 
	className = "", 
	style = {}, 
	isDragging = false,
	isOverOpponentCard = false,
	attackInfo
}) {

	return (
		<div
		className={`select-none ${className}`} 
		style={{
			position: "relative",
			width: CARD_WIDTH,
			height: CARD_HEIGHT,
			borderRadius: 8,
			boxShadow: isDragging ? 
				(isOverOpponentCard
					? "0 0 30px 0px rgba(192, 15, 34, 0.9), -5px 10px 15px -3px rgba(0,0,0,0.4)" 
					: "0 0 30px -5px rgba(253, 198, 0, 0.6), -5px 10px 15px -3px rgba(0,0,0,0.4)" 
				) : (isOverOpponentCard
					?  "0 0 15px -5px rgba(192, 15, 34, 0.9), 0 10px 15px -3px rgba(0,0,0,0.1)"
					: "0 10px 15px -3px rgba(0,0,0,0.1)"
				),
			transition: "box-shadow 120ms ease, background-color 120ms ease",
			backgroundColor: isOverOpponentCard ? "rgb(192, 15, 34)" : "rgba(255, 255, 255, 0.0)",
			// objectFit: "cover",
			...style,
		}}
		>
		<img
			src={card.imageUrl}
			alt={card.name}
			draggable={false}
			
			style={{
				width: CARD_WIDTH,
				height: CARD_HEIGHT,
				opacity: isOverOpponentCard ? 0.8 : 1,
				transition: "opacity 120ms ease",
				filter: card.coolDown ? "grayscale(80%) brightness(1.2) contrast(0.6)" : "none",
			}}
		/>
		{attackInfo && (
			<div
				style={{
					position: "absolute",
					top: "50%",
					left: "50%",
					marginTop: -40,
					width: 0,
					height: 0,
					zIndex: 1000
				}}
			>
				<div style={{
					position: "absolute",
					top: -32,
					right: 0,
					width: 120,
					height: 64,
					backgroundColor: "rgb(255,255,255)",
					borderRadius: 32,
					textAlign: "center",
					paddingTop: 7,
					paddingLeft: 60,
				}}>
					<div style={{
						position: "absolute",
						top: 0,
						left: 5,
						width: 64,
						height: 64,
						background: "url(/media/assets/standard_attacke.png) no-repeat center center",
						backgroundSize: "contain"
					}}></div>
					<div style={{
						position: "absolute",
						top: 0,
						left: 20,
						width: 64,
						height: 64,
						background: `url(/media/assets/${attackInfo.attackerType}.png) no-repeat center center`,
						backgroundSize: "contain"
					}}></div>
					<span className="fight-value">{attackInfo.attack}</span>
				</div>
				<div style={{
					position: "absolute",
					top: -28,
					left: 0,
					width: 64,
					height: 64,
					background: `url(/media/assets/verteidigung${attackInfo.attack >= attackInfo.defense ? "_broken" : ""}.png) no-repeat center center`,
					backgroundSize: "contain",
					textAlign: "center",
					paddingTop: 3,
					paddingRight: 2,
				}}>
					<span className="fight-value">{attackInfo.defense}</span>
				</div>

				<div style={{
					position: "absolute",
					top: 37,
					left: 0,
					width: 90,
					height: 48,
					backgroundColor: "rgb(255,255,255)",
					borderRadius: 32,
					textAlign: "center",
					paddingTop: 5,
					paddingLeft: 45,
				}}>
					<div style={{
						position: "absolute",
						top: 0,
						left: 5,
						width: 48,
						height: 48,
						background: "url(/media/assets/standard_attacke.png) no-repeat center center",
						backgroundSize: "contain"
					}}></div>
					<div style={{
						position: "absolute",
						top: 0,
						left: 20,
						width: 48,
						height: 48,
						background: `url(/media/assets/${attackInfo.defenderType}.png) no-repeat center center`,
						backgroundSize: "contain"
					}}></div>
					<span className="fight-value" style={{ fontSize: "1.5rem" }}>{attackInfo.strikeBack}</span>
				</div>
				<div style={{
					position: "absolute",
					top: 37,
					right: 0,
					width: 48,
					height: 48,
					background: `url(/media/assets/verteidigung${attackInfo.strikeBack >= attackInfo.attackDefense ? "_broken" : ""}.png) no-repeat center center`,
					backgroundSize: "contain",
					textAlign: "center",
					paddingTop: 3,
				}}>
					<span className="fight-value" style={{ fontSize: "1.5rem" }}>{attackInfo.attackDefense}</span>
				</div>

			</div>
			
		)}
		</div>
	);
}
