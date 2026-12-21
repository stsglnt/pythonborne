from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import get_settings
from .routers import admin, coop, echoes, guests, lb, leaderboard, me, reminders

settings = get_settings()
app = FastAPI(title="Pythonborne API", version="0.2.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.origins,
    allow_methods=["GET", "PUT", "POST", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)
app.include_router(me.router)
app.include_router(leaderboard.router)
app.include_router(coop.router)
app.include_router(echoes.router)
app.include_router(admin.router)
app.include_router(guests.router)
app.include_router(reminders.router)
app.include_router(lb.router)


@app.get("/health")
async def health() -> dict:
    return {"ok": True}
