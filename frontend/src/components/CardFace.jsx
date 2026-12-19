import { useState, useRef, useEffect } from "react";

export const CARD_WIDTH = 143;
export const CARD_HEIGHT = 200;
const LONG_PRESS_DURATION = 500; // ms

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
	const [isPressed, setIsPressed] = useState(false);
	const pressTimeoutRef = useRef(null);
	const pressStartRef = useRef(null);

	const handlePressStart = (e) => {
		pressStartRef.current = { x: e.clientX || e.touches?.[0]?.clientX, y: e.clientY || e.touches?.[0]?.clientY };
		pressTimeoutRef.current = setTimeout(() => {
			setIsPressed(true);
		}, LONG_PRESS_DURATION);
	};

	const handlePressMove = (e) => {
		if (!pressStartRef.current) return;
		const currentX = e.clientX || e.touches?.[0]?.clientX;
		const currentY = e.clientY || e.touches?.[0]?.clientY;
		const distance = Math.sqrt(
			Math.pow(currentX - pressStartRef.current.x, 2) + 
			Math.pow(currentY - pressStartRef.current.y, 2)
		);
		if (distance > 10) {
			clearTimeout(pressTimeoutRef.current);
			setIsPressed(false);
		}
	};

	const handlePressEnd = () => {
		clearTimeout(pressTimeoutRef.current);
		setIsPressed(false);
		pressStartRef.current = null;
	};

	useEffect(() => {
		return () => {
			clearTimeout(pressTimeoutRef.current);
		};
	}, []);

	const scaledWidth = CARD_WIDTH * (isPressed ? 1.5 : 1);
	const scaledHeight = CARD_HEIGHT * (isPressed ? 1.5 : 1);

	return (
		<div
		className={`select-none ${className}`}
		onMouseDown={handlePressStart}
		onMouseMove={handlePressMove}
		onMouseUp={handlePressEnd}
		onMouseLeave={handlePressEnd}
		onTouchStart={handlePressStart}
		onTouchMove={handlePressMove}
		onTouchEnd={handlePressEnd}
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
			zIndex: isPressed ? 99999 : "auto",
			// objectFit: "cover",
			...style,
		}}
		>
		<img
			src={card.imageUrl}
			alt={card.name}
			draggable={false}
			
			style={{
				position: "absolute",
				top: "50%",
				left: "50%",
				width: scaledWidth,
				height: scaledHeight,
				maxWidth: "none",
				maxHeight: "none",
				transform: "translate(-50%, -50%)",
				opacity: isOverOpponentCard ? 0.8 : 1,
				transition: "opacity 120ms ease, width 120ms ease, height 120ms ease",
				filter: card.coolDown ? "grayscale(80%) brightness(1.2) contrast(0.6)" : "none",
			}}
		/>
		{attackInfo && (
			<div
				style={{
					position: "absolute",
					top: "50%",
					left: "50%",
					transform: "translate(-50%, -50%)",
					zIndex: 1000,
					display: "flex",
					flexDirection: "column",
					alignItems: "center",
					gap: 10,
				}}
			>
				{/* Top Row: Attack vs Defense */}
				<div style={{ display: "flex", gap: 0, alignItems: "center" }}>
					{/* Attack Box */}
					<div style={{
						display: "flex",
						alignItems: "center",
						justifyContent: "center",
						gap: 5,
						height: 64,
						backgroundColor: "rgb(255,255,255)",
						borderRadius: 32,
						paddingRight: 15,
					}}>
						<div style={{
							position: "relative",
							width: 64,
							height: 64,
							background: "url(/media/assets/standard_attacke.png) no-repeat center center",
							backgroundSize: "contain"
						}}>
							<div style={{
								position: "absolute",
								top: 0,
								left: 15,
								width: 64,
								height: 64,
								background: `url(/media/assets/${attackInfo.attackerType}.png) no-repeat center center`,
								backgroundSize: "contain"
							}}></div>
						</div>
						<span className="fight-value">{attackInfo.attack}</span>
						{attackInfo.advantageDamage > 0 && (
							<>
								{attackInfo.attackerAdvantageTypes.map((type, index) => (
									<div key={`${card.id}-attack-${type}`} style={{
										width: 64,
										height: 64,
										background: `url(/media/assets/${type}.png) no-repeat center center`,
										backgroundSize: "contain",
										marginLeft: -10,
										marginRight: -20
									}}></div>
								))}
								<span className="fight-value">+{attackInfo.advantageDamage}</span>
							</>
						)}
					</div>

					{/* Defense Box */}
					<div style={{
						display: "flex",
						alignItems: "center",
						justifyContent: "center",
						width: 64,
						height: 64,
						background: `url(/media/assets/verteidigung${attackInfo.attack + attackInfo.advantageDamage >= attackInfo.defense ? "_broken" : ""}.png) no-repeat center center`,
						backgroundSize: "contain",
						paddingBottom: 8
					}}>
						<span className="fight-value">{attackInfo.defense}</span>
					</div>
				</div>

				{/* Bottom Row: Striker vs Defender */}
				<div style={{ display: "flex", gap: 0, alignItems: "center" }}>
					
					{/* Defender Box */}
					<div style={{
						display: "flex",
						alignItems: "center",
						justifyContent: "center",
						width: 48,
						height: 48,
						background: `url(/media/assets/verteidigung${attackInfo.strikeBack + attackInfo.strikeBackAdvantageDamage >= attackInfo.attackDefense ? "_broken" : ""}.png) no-repeat center center`,
						backgroundSize: "contain",
						paddingBottom: 5
					}}>
						<span className="fight-value" style={{ fontSize: "1.5rem" }}>{attackInfo.attackDefense}</span>
					</div>

					{/* Striker Box */}
					<div style={{
						display: "flex",
						alignItems: "center",
						justifyContent: "center",
						gap: 4,
						height: 48,
						backgroundColor: "rgb(255,255,255)",
						borderRadius: 24,
						paddingRight: 10,
					}}>
						<div style={{
							position: "relative",
							width: 48,
							height: 48,
							background: "url(/media/assets/standard_attacke.png) no-repeat center center",
							backgroundSize: "contain"
						}}>
							<div style={{
								position: "absolute",
								top: 0,
								left: 12,
								width: 48,
								height: 48,
								background: `url(/media/assets/${attackInfo.defenderType}.png) no-repeat center center`,
								backgroundSize: "contain"
							}}></div>
						</div>
						<span className="fight-value" style={{ fontSize: "1.5rem" }}>{attackInfo.strikeBack}</span>
						{attackInfo.strikeBackAdvantageDamage > 0 && (
							<>
								{attackInfo.defenderAdvantageTypes.map((type, index) => (
									<div key={`${card.id}-strike-back-${type}`} style={{
										width: 48,
										height: 48,
										background: `url(/media/assets/${type}.png) no-repeat center center`,
										backgroundSize: "contain",
										marginLeft: -8,
										marginRight: -16
									}}></div>
								))}
								<span className="fight-value" style={{ fontSize: "1.5rem" }}>+{attackInfo.strikeBackAdvantageDamage}</span>
							</>
						)}
					</div>
				</div>
			</div>
		)}
		</div>
	);
}
