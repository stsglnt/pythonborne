from collections.abc import AsyncIterator

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from .config import get_settings

_settings = get_settings()
_connect_args = {}
if _settings.async_database_url.startswith("postgresql+asyncpg"):
    # Supabase's connection pooler doesn't support prepared statement caching
    _connect_args = {"statement_cache_size": 0}

engine = create_async_engine(_settings.async_database_url, pool_pre_ping=True, connect_args=_connect_args)
SessionLocal = async_sessionmaker(engine, expire_on_commit=False)


async def get_session() -> AsyncIterator[AsyncSession]:
    async with SessionLocal() as session:
        yield session
