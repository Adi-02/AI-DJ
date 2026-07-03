from __future__ import annotations

from math import exp

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel


class Track(BaseModel):
    id: int
    title: str
    artist: str
    bpm: int
    key: str
    genre: str
    mood: str
    duration_seconds: int
    color: str


class Recommendation(BaseModel):
    track: Track
    score: float
    reason: str


TRACKS = [
    Track(id=1, title="Midnight Circuit", artist="Nova Static", bpm=124, key="8A", genre="House", mood="Driving", duration_seconds=238, color="#ff6b5f"),
    Track(id=2, title="Neon Current", artist="Soft Relay", bpm=126, key="8A", genre="House", mood="Driving", duration_seconds=252, color="#7c6cff"),
    Track(id=3, title="Glass Horizon", artist="Mira Vale", bpm=122, key="7A", genre="Deep House", mood="Hypnotic", duration_seconds=271, color="#49c7b1"),
    Track(id=4, title="Afterimage", artist="Lumen Park", bpm=128, key="9A", genre="Tech House", mood="Energetic", duration_seconds=226, color="#ff9d4d"),
    Track(id=5, title="Slow Geometry", artist="North Window", bpm=118, key="6A", genre="Electronica", mood="Dreamy", duration_seconds=284, color="#5ba4ff"),
    Track(id=6, title="Signal Bloom", artist="Arden Echo", bpm=125, key="8B", genre="House", mood="Uplifting", duration_seconds=244, color="#f568a6"),
    Track(id=7, title="Parallel Lines", artist="Kinship", bpm=130, key="10A", genre="Techno", mood="Driving", duration_seconds=257, color="#a97cfe"),
    Track(id=8, title="Blue Hour", artist="Vela", bpm=121, key="7A", genre="Deep House", mood="Dreamy", duration_seconds=265, color="#3889e8"),
]

TRACK_BY_ID = {track.id: track for track in TRACKS}

app = FastAPI(title="Tempo API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def camelot_distance(first: str, second: str) -> int:
    first_number, first_mode = int(first[:-1]), first[-1]
    second_number, second_mode = int(second[:-1]), second[-1]
    wheel_distance = abs(first_number - second_number)
    wheel_distance = min(wheel_distance, 12 - wheel_distance)
    return wheel_distance + (0 if first_mode == second_mode else 1)


def similarity(seed: Track, candidate: Track) -> tuple[float, str]:
    bpm_difference = min(
        abs(seed.bpm - candidate.bpm),
        abs(seed.bpm - candidate.bpm * 2),
        abs(seed.bpm * 2 - candidate.bpm),
    )
    tempo_score = exp(-bpm_difference / 8)
    key_score = max(0.0, 1 - camelot_distance(seed.key, candidate.key) / 4)
    genre_score = 1.0 if seed.genre == candidate.genre else 0.45 if "House" in {seed.genre, candidate.genre} else 0.1
    mood_score = 1.0 if seed.mood == candidate.mood else 0.35
    total = 0.35 * tempo_score + 0.25 * key_score + 0.25 * genre_score + 0.15 * mood_score

    reasons = []
    if bpm_difference <= 3:
        reasons.append("tempo")
    if camelot_distance(seed.key, candidate.key) <= 1:
        reasons.append("key")
    if seed.genre == candidate.genre:
        reasons.append("genre")
    if seed.mood == candidate.mood:
        reasons.append("energy")

    reason = "Strong match on " + " and ".join(reasons[:2]) if reasons else "A complementary change of pace"
    return round(total, 3), reason


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/tracks", response_model=list[Track])
def list_tracks() -> list[Track]:
    return TRACKS


@app.get("/api/tracks/{track_id}/recommendations", response_model=list[Recommendation])
def recommendations(
    track_id: int,
    limit: int = Query(default=4, ge=1, le=20),
) -> list[Recommendation]:
    seed = TRACK_BY_ID.get(track_id)
    if not seed:
        raise HTTPException(status_code=404, detail="Track not found")

    ranked = [
        Recommendation(track=candidate, score=score, reason=reason)
        for candidate in TRACKS
        if candidate.id != seed.id
        for score, reason in [similarity(seed, candidate)]
    ]
    return sorted(ranked, key=lambda item: item.score, reverse=True)[:limit]

