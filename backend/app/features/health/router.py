"""Health check router for PERLICA API."""

from __future__ import annotations

from fastapi import APIRouter, Request
from pydantic import BaseModel

from app.config import Database, Settings
from app.schemas import ApiResponse

router = APIRouter(prefix="/api/v1", tags=["health"])


class HealthStatus(BaseModel):
    status: str
    service: str
    environment: str
    database: str


@router.get("/health", response_model=ApiResponse[HealthStatus])
async def health_check(request: Request) -> ApiResponse[HealthStatus]:
    settings: Settings = request.app.state.settings
    db: Database | None = getattr(request.app.state, "db", None)

    db_status = "disconnected"
    if db is not None and db.pool is not None:
        try:
            async with db.pool.acquire() as conn:
                await conn.fetchval("SELECT 1")
            db_status = "connected"
        except Exception:
            db_status = "degraded"

    request_id = getattr(request.state, "request_id", None)
    return ApiResponse(
        success=True,
        data=HealthStatus(
            status="ok",
            service="perlica-backend",
            environment=settings.app_env,
            database=db_status,
        ),
        meta={"request_id": request_id} if request_id else {},
    )
