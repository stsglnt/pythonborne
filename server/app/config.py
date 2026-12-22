"""Settings come from environment variables (on Render: the service's Environment tab)."""
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Postgres connection string. postgresql://… is accepted and converted for asyncpg.
    database_url: str = "sqlite+aiosqlite:///./dev.db"
    # https://<project>.supabase.co, used to verify sign-in tokens against the project's public keys
    supabase_url: str = ""
    # only for older Supabase projects that still sign tokens with a shared secret (HS256)
    supabase_jwt_secret: str = ""
    # comma-separated list of allowed frontend origins, e.g. https://pythonborne.pages.dev,http://localhost:5173
    cors_origins: str = "http://localhost:5173"
    # Languageborne's own site (and its dev server) uses this API too
    languageborne_origins: str = "https://languageborne.pages.dev,http://localhost:5174"
    # comma-separated emails that get observer mode and the testing tools
    admin_emails: str = ""
    # the one account that may open the admin panel (who has played, last sign-in). Must sign in with Google.
    owner_email: str = "stsglnt@gmail.com"
    # local testing only: lets the co-op socket accept "dev:<id>:<email>" instead of a real token. Never set in production.
    dev_auth: bool = False
    # Study Quest reminders (app/routers/reminders.py). The scheduled job must send this secret in X-Cron-Secret.
    cron_secret: str = ""
    # web push signing key (VAPID private key, base64url). Its public half is in client/src/tracker/push.ts.
    vapid_private_key: str = ""
    # who sends the pushes, as push services require (an https URL or mailto:)
    vapid_subject: str = "https://pythonborne.pages.dev"

    @property
    def async_database_url(self) -> str:
        url = self.database_url
        if url.startswith("postgres://"):
            url = "postgresql://" + url[len("postgres://"):]
        if url.startswith("postgresql://"):
            url = "postgresql+asyncpg://" + url[len("postgresql://"):]
        return url

    @property
    def origins(self) -> list[str]:
        return [o.strip().rstrip("/") for o in f"{self.cors_origins},{self.languageborne_origins}".split(",") if o.strip()]

    @property
    def admins(self) -> set[str]:
        return {e.strip().lower() for e in self.admin_emails.split(",") if e.strip()}


@lru_cache
def get_settings() -> Settings:
    return Settings()
