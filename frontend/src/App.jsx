import { useEffect, useState } from "react";
import Game from "./components/Game.jsx";

export const API_BASE = import.meta.env.DEV ? "http://127.0.0.1:8000" : "";

let pendingNewGameRequestId = null;

function getPendingNewGameRequestId() {
  if (pendingNewGameRequestId === null) {
    pendingNewGameRequestId = crypto.randomUUID();
  }

  return pendingNewGameRequestId;
}

export default function App() {
  const [playerName, setPlayerName] = useState("Test");
  const [gameId, setGameId] = useState(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [allCards, setAllCards] = useState([]);
  const [imagesLoaded, setImagesLoaded] = useState(false);

  async function handleCreateGame(event) {
    // event.preventDefault();

    const trimmedName = playerName.trim();
    if (!trimmedName) {
      setError("Bitte Namen eingeben.");
      return;
    }

    setIsLoading(true);
    setError("");

    

    try {
      const response = await fetch(`${API_BASE}/game/new`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": getPendingNewGameRequestId(),
        },
        body: JSON.stringify({ player_name: trimmedName }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.detail || "Spiel konnte nicht gestartet werden.");
      }

      const data = await response.json();
      setGameId(data.game_id);
      setAllCards(data.cards.map(card => ({
        ...card,
        imageUrl: `/media/cards/${String(card.index).padStart(3, "0")}_${card.name}.png`
      })));
    } catch (err) {
      setError(err.message || "Unbekannter Fehler beim Starten des Spiels.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    if (gameId) return;
    handleCreateGame();
  }, [gameId]);

  useEffect(() => {
    if (!allCards || allCards.length === 0) {
      setImagesLoaded(false);
      return;
    }

    const preloadImages = async () => {
      const imagePromises = allCards.map(card => {
        return new Promise((resolve) => {
          const img = new Image();
          img.onload = resolve;
          img.onerror = resolve;
          img.src = card.imageUrl;
        });
      });

      await Promise.all(imagePromises);
      setImagesLoaded(true);
    };

    preloadImages();
  }, [allCards]);

  if (gameId) {
    return (
      <>
        <div className="hidden">
          {allCards.map(card => (
            <div key={card.index}>
              <img src={card.imageUrl} alt={card.name} />
            </div>
          ))}
        </div>

        {!imagesLoaded && (
          <div className="flex items-center justify-center h-screen bg-[#0b0512]">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-500 mb-4 mx-auto"></div>
              <p className="text-white">Bilder werden geladen...</p>
            </div>
          </div>
        )}

        {imagesLoaded && (
          <Game gameId={gameId} playerName={playerName} />
        )}
      </>
    );
  }



  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0b0512] p-6 text-white">
      <form onSubmit={handleCreateGame} className="w-full max-w-md rounded-2xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur">
        <h1 className="mb-4 text-2xl font-bold">Neues Spiel</h1>

        <label className="mb-2 block text-sm text-white/70" htmlFor="playerName">
          Spielername
        </label>

        <input
          id="playerName"
          type="text"
          value={playerName}
          onChange={(event) => setPlayerName(event.target.value)}
          placeholder="Dein Name"
          className="w-full rounded-xl border border-white/10 bg-[#150a20] px-3 py-2 text-white outline-none ring-0 placeholder:text-white/30 focus:border-pink-400"
        />

        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

        <button
          type="submit"
          disabled={isLoading}
          className="mt-4 w-full rounded-xl bg-pink-500 px-4 py-2 font-semibold text-white transition hover:bg-pink-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? "Startet..." : "Spiel starten"}
        </button>
      </form>
    </main>
  );
}
