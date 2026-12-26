from pathlib import Path
import time

from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import random

from server import Game, Repository
from server.models import Bot, CardsPool, Player

# start server in karten/
# uvicorn server.main:app --host 0.0.0.0 --port 8000 --reload --reload-dir server


BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIST = BASE_DIR.parent / "frontend" / "dist"
FRONTEND_MEDIA = BASE_DIR.parent / "frontend" / "public" / "media"

app = FastAPI(title="Emotionskreaturen Singleplayer API")
repo = Repository()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class NewGameRequest(BaseModel):
    player_name: str
class NewGameResponse(BaseModel):
    game_id: str
    cards: list[dict]

@app.post("/game/new", response_model=NewGameResponse)
def new_game(payload: NewGameRequest, idempotency_key: str | None = Header(default=None, alias="Idempotency-Key")):
    player_name = payload.player_name.strip()
    if not player_name:
        raise HTTPException(status_code=400, detail="player_name is required")

    def create_game() -> Game:
        
        # random.seed(42)
        random.seed(int(time.time()))

        # player_a = Player(player_name, CardsPool.create_random_deck(10, [4]))
        # player_b = Bot("Bot", CardsPool.create_random_deck(10, [8]))
        player_a = Player(player_name, CardsPool.create_random_deck(10))
        player_b = Bot("Bot", CardsPool.create_random_deck(10))

        return Game(player_a, player_b)

    game = repo.get_or_create_new_game(create_game, idempotency_key=idempotency_key)

    cards_with_urls = [
        {
            "name": card["name"],
            "index": card["index"]
        }
        for card in CardsPool.get_all_cards()
    ]

    return {"game_id": game.game_id, "cards": cards_with_urls}

@app.get("/game/{game_id}/hand")
def get_player_hand(game_id: str):
    game = repo.get(game_id)
    if game is None:
        raise HTTPException(status_code=404, detail="Game not found")

    return {
        "hand": game.current_player.hand,
        "field": game.current_player.field,
    }


@app.get("/game/{game_id}/play-creature/{card_id}")
def play_creature(game_id: str, card_id: str):
    game = repo.get(game_id)
    if game is None:
        raise HTTPException(status_code=404, detail="Game not found")

    creature = game.play_creature(card_id)
    if creature is None:
        raise HTTPException(status_code=404, detail="Creature not found")

    return {
        "hand": game.current_player.hand,
        "field": game.current_player.field,
    }


@app.get("/game/{game_id}/attack/{attacker_id}/{target_id}")
def attack(game_id: str, attacker_id: str, target_id: str):
    game = repo.get(game_id)
    if game is None:
        raise HTTPException(status_code=404, detail="Game not found")

    game.attack(attacker_id, target_id, 0)

    return {
        "field": game.current_player.field,
        "opponent_field": game.opponent_player.field,
        "last_actions": [game.log[-1]]
    }

@app.get("/game/{game_id}/check_win")
def check_win(game_id: str):
    game = repo.get(game_id)
    if game is None:
        raise HTTPException(status_code=404, detail="Game not found")

    return {
        "win": game.check_if_current_player_has_won()
    }


@app.get("/game/{game_id}/end-turn")
def end_turn(game_id: str):
    game = repo.get(game_id)
    if game is None:
        raise HTTPException(status_code=404, detail="Game not found")

    game.end_turn()

    last_turn_actions = [item for item in game.log if item['turn_number'] == game.turn_number - 1]
    
    return {
        "hand": game.current_player.hand,
        "field": game.current_player.field,
        "opponent_field": game.opponent_player.field,
        "last_actions": last_turn_actions
    }

if FRONTEND_DIST.exists():
    app.mount("/assets", StaticFiles(directory=str(FRONTEND_DIST / "assets")), name="assets")

if FRONTEND_MEDIA.exists():
    app.mount("/media", StaticFiles(directory=str(FRONTEND_MEDIA)), name="media")


@app.get("/{path:path}")
async def serve_frontend(path: str):
    index_file = FRONTEND_DIST / "index.html"
    if index_file.exists():
        return FileResponse(index_file)
    return {"detail": "Frontend build not found"}

