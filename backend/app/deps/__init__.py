"""FastAPI dependency providers for application state."""

from app.deps.providers import db, settings

__all__ = ["db", "settings"]
