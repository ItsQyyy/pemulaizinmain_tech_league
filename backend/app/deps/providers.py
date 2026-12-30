from __future__ import annotations

from fastapi import Request

from app.config import Database, Settings


def db(request: Request) -> Database:
    return request.app.state.db


def settings(request: Request) -> Settings:
    return request.app.state.settings
