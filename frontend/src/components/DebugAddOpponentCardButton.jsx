export default function DebugAddOpponentCardButton({ onAdd }) {
  return (
    <button
      onClick={onAdd}
      className="fight-value"
      style={{
        backgroundColor: "rgb(0, 159, 219)",
        color: "white",
        fontSize: "1.0rem",
        fontWeight: "200",
        display: "block",
        whiteSpace: "normal",
        padding: "15px 15px",
        borderRadius: "20px",
        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.3)",
        lineHeight: 1.2,
      }}
    >
      MEIN ZUG<br/>BEENDEN
    </button>
  );
}
