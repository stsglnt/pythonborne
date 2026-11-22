"""Sign-in: the game gets a session from Supabase (Google login) and sends its access token here.
We verify the token's signature against the Supabase project's public keys (JWKS), then load or create the player."""
from dataclasses import dataclass

import jwt
from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from .config import Settings, get_settings
from .db import get_session
from .models import Player

_jwks_client: jwt.PyJWKClient | None = None
# PyJWT only checks exp when present; a token without exp (or sub) must not pass
_REQUIRED = {"require": ["exp", "sub"]}


def _jwks(settings: Settings) -> jwt.PyJWKClient:
    global _jwks_client
    if _jwks_client is None:
        _jwks_client = jwt.PyJWKClient(f"{settings.supabase_url.rstrip('/')}/auth/v1/.well-known/jwks.json", cache_keys=True, lifespan=3600)
    return _jwks_client


@dataclass
class Claims:
    sub: str
    email: str


def verify_token(token: str, settings: Settings) -> Claims:
    try:
        header = jwt.get_unverified_header(token)
        if header.get("alg") == "HS256":
            if not settings.supabase_jwt_secret:
                raise jwt.InvalidTokenError("HS256 token but no SUPABASE_JWT_SECRET configured")
            payload = jwt.decode(token, settings.supabase_jwt_secret, algorithms=["HS256"], audience="authenticated", options=_REQUIRED)
        else:
            key = _jwks(settings).get_signing_key_from_jwt(token).key
            payload = jwt.decode(token, key, algorithms=["ES256", "RS256"], audience="authenticated", options=_REQUIRED)
    except jwt.PyJWTError as e:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, f"invalid token: {e}") from e
    return Claims(sub=str(payload["sub"]), email=str(payload.get("email", "")).lower())


def get_claims(authorization: str = Header(default=""), settings: Settings = Depends(get_settings)) -> Claims:
    if not authorization.lower().startswith("bearer "):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "missing bearer token")
    return verify_token(authorization[7:].strip(), settings)


async def current_player(
    claims: Claims = Depends(get_claims),
    session: AsyncSession = Depends(get_session),
    settings: Settings = Depends(get_settings),
) -> Player:
    player = await session.get(Player, claims.sub)
    is_admin = claims.email in settings.admins
    if player is None:
        player = Player(id=claims.sub, email=claims.email, is_admin=is_admin)
        session.add(player)
        await session.commit()
    elif player.email != claims.email or player.is_admin != is_admin:
        player.email, player.is_admin = claims.email, is_admin
        await session.commit()
    return player
