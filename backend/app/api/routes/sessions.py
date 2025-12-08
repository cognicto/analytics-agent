from fastapi import APIRouter, HTTPException
import logging

from ...models import (
    SessionListResponse,
    Session,
    SessionCreateRequest,
    SessionCreateResponse
)
from ...services import SessionService

router = APIRouter(prefix="/sessions", tags=["sessions"])
logger = logging.getLogger(__name__)


@router.get("", response_model=SessionListResponse)
async def list_sessions():
    """List all saved sessions."""
    try:
        service = SessionService()
        sessions = await service.list_sessions()
        return SessionListResponse(sessions=sessions)
    except Exception as e:
        logger.error(f"Error listing sessions: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{session_id}", response_model=Session)
async def get_session(session_id: str):
    """Get a session by ID."""
    try:
        service = SessionService()
        session = await service.get_session(session_id)
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        return session
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting session: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("", response_model=SessionCreateResponse)
async def create_session(request: SessionCreateRequest):
    """Create a new session."""
    try:
        service = SessionService()
        session_id, name = await service.create_session(
            name=request.name,
            description=request.description,
            time_range=request.time_range.model_dump() if request.time_range else None,
            figures=request.figures
        )
        return SessionCreateResponse(
            success=True,
            session_id=session_id,
            name=name
        )
    except Exception as e:
        logger.error(f"Error creating session: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/{session_id}", response_model=SessionCreateResponse)
async def update_session(session_id: str, request: SessionCreateRequest):
    """Update an existing session."""
    try:
        service = SessionService()
        success = await service.update_session(
            session_id=session_id,
            name=request.name,
            description=request.description,
            time_range=request.time_range.model_dump() if request.time_range else None,
            figures=request.figures
        )
        if not success:
            raise HTTPException(status_code=404, detail="Session not found")
        return SessionCreateResponse(
            success=True,
            session_id=session_id,
            name=request.name
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating session: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{session_id}")
async def delete_session(session_id: str):
    """Delete a session."""
    try:
        service = SessionService()
        success = await service.delete_session(session_id)
        if not success:
            raise HTTPException(status_code=404, detail="Session not found")
        return {"success": True}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting session: {e}")
        raise HTTPException(status_code=500, detail=str(e))
