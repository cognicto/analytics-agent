from fastapi import APIRouter, HTTPException
import logging

from ...models import QueryRequest, QueryResponse, QueryAction
from ...services import get_agent

router = APIRouter(prefix="/query", tags=["query"])
logger = logging.getLogger(__name__)


@router.post("", response_model=QueryResponse)
async def process_query(request: QueryRequest):
    """Process a natural language query through the AI agent."""
    try:
        logger.info(f"Received query: {request.query}")

        # Get the AI agent
        agent = await get_agent()

        # Process the query
        context = request.context.model_dump() if request.context else None
        result = await agent.process_query(request.query, context)

        # Convert result to response model
        actions = []
        for action_data in result.get("actions", []):
            actions.append(QueryAction(
                type=action_data.get("action", "unknown"),
                figure_id=action_data.get("figure_id"),
                series=action_data.get("series"),
                data=action_data
            ))

        return QueryResponse(
            success=result.get("success", False),
            actions=actions,
            message=result.get("message", ""),
            tokens_used=result.get("tokens_used", 0)
        )

    except Exception as e:
        logger.error(f"Error processing query: {e}")
        raise HTTPException(status_code=500, detail=str(e))
