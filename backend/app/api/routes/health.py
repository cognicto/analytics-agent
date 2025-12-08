from fastapi import APIRouter, Depends
from ...models import HealthResponse
from ...db.connection import get_db_pool

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint."""
    try:
        pool = await get_db_pool()
        async with pool.acquire() as conn:
            await conn.fetchval("SELECT 1")
        db_status = "connected"
    except Exception as e:
        db_status = f"error: {str(e)}"

    return HealthResponse(
        status="healthy" if db_status == "connected" else "degraded",
        database=db_status,
        model_loaded=False,  # Will be updated when AI agent is implemented
        version="1.0.0"
    )
