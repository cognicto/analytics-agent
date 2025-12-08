import json
import logging
from typing import Optional
from datetime import datetime
from asyncpg import Pool
import uuid

from ..db.connection import get_db_pool
from ..models import Session, SessionSummary, Figure

logger = logging.getLogger(__name__)


class SessionService:
    """Service for session management."""

    def __init__(self, pool: Optional[Pool] = None):
        self._pool = pool

    async def get_pool(self) -> Pool:
        if self._pool is None:
            self._pool = await get_db_pool()
        return self._pool

    async def list_sessions(self) -> list[SessionSummary]:
        """List all saved sessions."""
        pool = await self.get_pool()

        async with pool.acquire() as conn:
            rows = await conn.fetch("""
                SELECT id, name, created_at, state
                FROM sessions
                ORDER BY created_at DESC
            """)

            sessions = []
            for row in rows:
                state = row["state"] or {}
                figures = state.get("figures", [])
                sessions.append(SessionSummary(
                    id=str(row["id"]),
                    name=row["name"],
                    figure_count=len(figures),
                    created_at=row["created_at"].isoformat()
                ))

            return sessions

    async def get_session(self, session_id: str) -> Optional[Session]:
        """Get a session by ID."""
        pool = await self.get_pool()

        async with pool.acquire() as conn:
            row = await conn.fetchrow("""
                SELECT id, name, description, created_at, updated_at,
                       time_range_start, time_range_end, state
                FROM sessions
                WHERE id = $1
            """, uuid.UUID(session_id))

            if not row:
                return None

            state = row["state"] or {}

            # Build time range
            time_range = None
            if row["time_range_start"] and row["time_range_end"]:
                time_range = {
                    "start": row["time_range_start"].isoformat(),
                    "end": row["time_range_end"].isoformat(),
                    "is_relative": state.get("is_relative", False),
                    "relative_value": state.get("relative_value")
                }

            # Parse figures from state
            figures = []
            for fig_data in state.get("figures", []):
                figures.append(Figure(**fig_data))

            return Session(
                id=str(row["id"]),
                name=row["name"],
                description=row["description"],
                time_range=time_range,
                figures=figures,
                created_at=row["created_at"].isoformat(),
                updated_at=row["updated_at"].isoformat()
            )

    async def create_session(
        self,
        name: str,
        description: Optional[str] = None,
        time_range: Optional[dict] = None,
        figures: Optional[list] = None
    ) -> tuple[str, str]:
        """Create a new session."""
        pool = await self.get_pool()

        async with pool.acquire() as conn:
            # Build state JSON
            state = {
                "figures": [fig.model_dump() if hasattr(fig, 'model_dump') else fig for fig in (figures or [])],
                "is_relative": time_range.get("is_relative", False) if time_range else False,
                "relative_value": time_range.get("relative_value") if time_range else None
            }

            # Parse time range
            time_start = None
            time_end = None
            if time_range:
                if time_range.get("start"):
                    time_start = datetime.fromisoformat(time_range["start"].replace('Z', '+00:00'))
                if time_range.get("end"):
                    time_end = datetime.fromisoformat(time_range["end"].replace('Z', '+00:00'))

            session_id = await conn.fetchval("""
                INSERT INTO sessions (name, description, time_range_start, time_range_end, state)
                VALUES ($1, $2, $3, $4, $5)
                RETURNING id
            """, name, description, time_start, time_end, json.dumps(state))

            return str(session_id), name

    async def update_session(
        self,
        session_id: str,
        name: Optional[str] = None,
        description: Optional[str] = None,
        time_range: Optional[dict] = None,
        figures: Optional[list] = None
    ) -> bool:
        """Update an existing session."""
        pool = await self.get_pool()

        async with pool.acquire() as conn:
            # Get current session
            current = await conn.fetchrow("""
                SELECT state FROM sessions WHERE id = $1
            """, uuid.UUID(session_id))

            if not current:
                return False

            current_state = current["state"] or {}

            # Update state
            if figures is not None:
                current_state["figures"] = [
                    fig.model_dump() if hasattr(fig, 'model_dump') else fig
                    for fig in figures
                ]

            if time_range:
                current_state["is_relative"] = time_range.get("is_relative", False)
                current_state["relative_value"] = time_range.get("relative_value")

            # Build update query
            updates = ["updated_at = NOW()"]
            params = [uuid.UUID(session_id)]
            param_idx = 2

            if name is not None:
                updates.append(f"name = ${param_idx}")
                params.append(name)
                param_idx += 1

            if description is not None:
                updates.append(f"description = ${param_idx}")
                params.append(description)
                param_idx += 1

            if time_range:
                if time_range.get("start"):
                    updates.append(f"time_range_start = ${param_idx}")
                    params.append(datetime.fromisoformat(time_range["start"].replace('Z', '+00:00')))
                    param_idx += 1
                if time_range.get("end"):
                    updates.append(f"time_range_end = ${param_idx}")
                    params.append(datetime.fromisoformat(time_range["end"].replace('Z', '+00:00')))
                    param_idx += 1

            updates.append(f"state = ${param_idx}")
            params.append(json.dumps(current_state))

            query = f"""
                UPDATE sessions
                SET {', '.join(updates)}
                WHERE id = $1
            """

            await conn.execute(query, *params)
            return True

    async def delete_session(self, session_id: str) -> bool:
        """Delete a session."""
        pool = await self.get_pool()

        async with pool.acquire() as conn:
            result = await conn.execute("""
                DELETE FROM sessions WHERE id = $1
            """, uuid.UUID(session_id))

            return result == "DELETE 1"
