"""
AI Agent service using llama.cpp for natural language query processing.
"""
import json
import logging
import os
import re
from typing import Optional, Any
from datetime import datetime, timedelta

from ..tools.tool_registry import get_tool_definitions
from ..tools.tool_executor import ToolExecutor
from ..config import settings

logger = logging.getLogger(__name__)

# Try to import llama-cpp-python
try:
    from llama_cpp import Llama
    LLAMA_AVAILABLE = True
except ImportError:
    LLAMA_AVAILABLE = False
    logger.warning("llama-cpp-python not installed. AI agent will use rule-based fallback.")


SYSTEM_PROMPT = """You are a function-calling assistant for a time series visualization application. You MUST respond with JSON containing function calls. Do NOT provide general knowledge - ONLY call the provided functions.

Available functions:
{tools}

RULES:
1. ALWAYS respond with valid JSON - no other text
2. When user asks about sensors/data, call list_sensors or list_assets
3. To display data: call create_figure, then add_series_to_figure for each sensor
4. For "last week", "last month" etc., calculate actual ISO dates from: {current_time}

OUTPUT FORMAT (respond with ONLY this JSON, nothing else):
{{"function_calls": [{{"name": "function_name", "arguments": {{}}}}], "message": "what you did"}}

EXAMPLES:
- "list sensors" -> {{"function_calls": [{{"name": "list_sensors", "arguments": {{}}}}], "message": "Listing available sensors"}}
- "show temperature" -> {{"function_calls": [{{"name": "create_figure", "arguments": {{"title": "Temperature"}}}}, {{"name": "add_series_to_figure", "arguments": {{"figure_id": "fig_1", "sensor_name": "temperature", "asset_id": "default"}}}}], "message": "Created temperature chart"}}"""


class AIAgent:
    """AI Agent for processing natural language queries."""

    def __init__(self):
        self.model: Optional[Any] = None
        self.tool_executor = ToolExecutor()
        self._initialized = False

    async def initialize(self):
        """Initialize the AI model."""
        if self._initialized:
            return

        if LLAMA_AVAILABLE and settings.model_path:
            try:
                # Resolve model path - try multiple locations
                model_path = settings.model_path
                if not os.path.isabs(model_path):
                    # Try relative to current working directory first
                    cwd_path = os.path.join(os.getcwd(), model_path)
                    # Try relative to backend directory (3 levels up from this file)
                    backend_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
                    backend_path = os.path.join(backend_dir, model_path)

                    if os.path.exists(cwd_path):
                        model_path = cwd_path
                    elif os.path.exists(backend_path):
                        model_path = backend_path
                    else:
                        logger.warning(f"Model file not found at {cwd_path} or {backend_path}")
                        model_path = None

                if model_path and os.path.exists(model_path):
                    logger.info(f"Loading model from: {model_path}")
                    self.model = Llama(
                        model_path=model_path,
                        n_ctx=settings.model_n_ctx,
                        n_gpu_layers=settings.model_n_gpu_layers,
                        n_batch=settings.model_n_batch,
                        verbose=False,
                        chat_format="mistral-instruct"
                    )
                    logger.info("Model loaded successfully with Metal GPU acceleration")
                else:
                    logger.warning(f"Model file not found at: {model_path}")
                    self.model = None
            except Exception as e:
                logger.error(f"Failed to load model: {e}")
                self.model = None
        else:
            logger.info("Running in rule-based mode (no model loaded)")

        self._initialized = True

    async def process_query(
        self,
        query: str,
        context: Optional[dict] = None
    ) -> dict:
        """Process a natural language query."""
        if not self._initialized:
            await self.initialize()

        logger.info(f"Processing query: {query}")

        if self.model is not None:
            return await self._process_with_llm(query, context)
        else:
            return await self._process_with_rules(query, context)

    async def _process_with_llm(self, query: str, context: Optional[dict]) -> dict:
        """Process query using LLM."""
        tools = get_tool_definitions()
        tools_formatted = self._format_tools_for_prompt(tools)

        now = datetime.now()
        system_prompt = SYSTEM_PROMPT.format(
            tools=tools_formatted,
            current_time=now.isoformat()
        )

        # Build user prompt with context
        user_prompt = query
        if context and context.get("current_time_range"):
            tr = context["current_time_range"]
            user_prompt += f"\n\nCurrent view time range: {tr.get('start')} to {tr.get('end')}"

        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ]

        try:
            logger.info("Generating LLM response...")
            response = self.model.create_chat_completion(
                messages=messages,
                max_tokens=512,
                temperature=settings.model_temperature,
                stop=["```", "\n\nUser:", "\n\nHuman:"]
            )

            content = response["choices"][0]["message"]["content"]
            logger.info(f"LLM response: {content[:500]}...")

            # Parse JSON response from LLM
            parsed = self._parse_llm_response(content)
            actions = []

            # Check if we got valid function calls
            function_calls = parsed.get("function_calls", [])
            if function_calls and isinstance(function_calls, list) and len(function_calls) > 0:
                for call in function_calls:
                    try:
                        result = await self.tool_executor.execute(
                            call["name"],
                            call.get("arguments", {})
                        )
                        if result and "error" not in result:
                            actions.append(result)
                    except Exception as e:
                        logger.error(f"Tool execution error for {call['name']}: {e}")

                if actions:
                    return {
                        "success": True,
                        "actions": actions,
                        "message": parsed.get("message", "Query processed."),
                        "tokens_used": response.get("usage", {}).get("total_tokens", 0)
                    }

            # If no valid function calls or no actions executed, fallback to rule-based
            logger.info("LLM did not return valid function calls, falling back to rule-based processing")
            return await self._process_with_rules(query, context)

        except Exception as e:
            logger.error(f"LLM processing error: {e}")
            # Fallback to rule-based
            return await self._process_with_rules(query, context)

    def _format_tools_for_prompt(self, tools: list[dict]) -> str:
        """Format tools for inclusion in prompt."""
        lines = []
        for tool in tools:
            name = tool["name"]
            desc = tool.get("description", "")
            params = tool.get("parameters", {}).get("properties", {})
            required = tool.get("parameters", {}).get("required", [])

            param_str = ", ".join([
                f"{p}: {params[p].get('type', 'any')}" + (" (required)" if p in required else "")
                for p in params
            ])

            lines.append(f"- {name}({param_str}): {desc}")

        return "\n".join(lines)

    def _parse_llm_response(self, content: str) -> dict:
        """Parse JSON from LLM response."""
        # Try to extract JSON from the response
        content = content.strip()

        # First, try direct JSON parse
        try:
            return json.loads(content)
        except json.JSONDecodeError:
            pass

        # Try to find JSON in markdown code blocks
        json_match = re.search(r'```(?:json)?\s*(\{.*?\})\s*```', content, re.DOTALL)
        if json_match:
            try:
                return json.loads(json_match.group(1))
            except json.JSONDecodeError:
                pass

        # Try to find any JSON object in the response
        json_match = re.search(r'\{[^{}]*"function_calls"[^{}]*\[.*?\][^{}]*\}', content, re.DOTALL)
        if json_match:
            try:
                return json.loads(json_match.group(0))
            except json.JSONDecodeError:
                pass

        # Last resort - look for any JSON-like structure
        try:
            # Find the first { and last }
            start = content.find('{')
            end = content.rfind('}')
            if start != -1 and end != -1 and end > start:
                return json.loads(content[start:end+1])
        except json.JSONDecodeError:
            pass

        logger.warning(f"Could not parse LLM response as JSON: {content[:200]}")
        return {"function_calls": [], "message": content}

    async def _process_with_rules(self, query: str, context: Optional[dict]) -> dict:
        """Process query using rule-based approach (fallback)."""
        query_lower = query.lower()
        actions = []

        # Parse common patterns
        if any(word in query_lower for word in ["show", "display", "plot", "chart", "visualize"]):
            # Try to extract sensor and asset info
            sensors = await self._extract_sensors(query_lower)
            asset_id = self._extract_asset(query_lower) or "string"  # Default asset from test data
            time_range = self._extract_time_range(query_lower)

            if sensors:
                # Create a figure
                figure_result = await self.tool_executor.execute(
                    "create_figure",
                    {"title": f"Analysis - {', '.join(sensors)}"}
                )
                if figure_result and "error" not in figure_result:
                    actions.append(figure_result)
                    figure_id = figure_result.get("figure", {}).get("id")

                    if figure_id:
                        # Add each sensor as a series
                        for sensor in sensors:
                            series_result = await self.tool_executor.execute(
                                "add_series_to_figure",
                                {
                                    "figure_id": figure_id,
                                    "sensor_name": sensor,
                                    "asset_id": asset_id,
                                    "series_name": sensor.replace("_", " ").title(),
                                    "start_time": time_range["start"],
                                    "end_time": time_range["end"]
                                }
                            )
                            if series_result and "error" not in series_result:
                                actions.append(series_result)

                        # Set time range
                        time_range_result = await self.tool_executor.execute(
                            "set_time_range",
                            {"start_time": time_range["start"], "end_time": time_range["end"]}
                        )
                        if time_range_result:
                            actions.append(time_range_result)

        elif "list" in query_lower and "sensor" in query_lower:
            result = await self.tool_executor.execute("list_sensors", {})
            if result:
                actions.append(result)

        elif "list" in query_lower and "asset" in query_lower:
            result = await self.tool_executor.execute("list_assets", {})
            if result:
                actions.append(result)

        elif "save" in query_lower and "session" in query_lower:
            name = self._extract_session_name(query_lower) or "Unnamed Session"
            result = await self.tool_executor.execute(
                "save_session",
                {"session_name": name}
            )
            if result:
                actions.append(result)

        elif "load" in query_lower and "session" in query_lower:
            name = self._extract_session_name(query_lower)
            if name:
                result = await self.tool_executor.execute(
                    "load_session",
                    {"session_name": name}
                )
                if result:
                    actions.append(result)

        message = f"Processed query: '{query}'"
        if not actions:
            message = "I couldn't understand that request. Try asking to 'show temperature sensor' or 'list sensors'."

        return {
            "success": len(actions) > 0,
            "actions": actions,
            "message": message,
            "tokens_used": 0
        }

    async def _extract_sensors(self, query: str) -> list[str]:
        """Extract sensor names from query."""
        # Get available sensors
        from ..services import DataService
        service = DataService()
        sensors = await service.get_sensors()
        sensor_names = [s.name.lower() for s in sensors]

        found = []
        for name in sensor_names:
            if name in query or name.replace("_", " ") in query:
                found.append(name)

        # Also check common sensor keywords
        common_sensors = ["temperature", "pressure", "flow", "humidity", "vibration"]
        for sensor in common_sensors:
            if sensor in query and sensor not in found:
                # Check if it exists in available sensors
                matching = [s for s in sensor_names if sensor in s]
                if matching:
                    found.extend(matching[:1])

        return list(set(found))

    def _extract_asset(self, query: str) -> Optional[str]:
        """Extract asset ID from query."""
        # Look for patterns like "asset A123" or "device B456"
        match = re.search(r'(?:asset|device|unit)\s+([A-Za-z0-9_-]+)', query)
        if match:
            return match.group(1)
        return None

    def _extract_time_range(self, query: str) -> dict:
        """Extract time range from query."""
        now = datetime.now()

        if "last hour" in query or "past hour" in query:
            start = now - timedelta(hours=1)
        elif "last day" in query or "24 hour" in query or "today" in query:
            start = now - timedelta(days=1)
        elif "last week" in query or "7 day" in query or "past week" in query:
            start = now - timedelta(days=7)
        elif "last month" in query or "30 day" in query or "past month" in query:
            start = now - timedelta(days=30)
        else:
            # Default: use date range from 2024-01-01 (matching test data)
            start = datetime(2024, 1, 1, 0, 0, 0)
            end = datetime(2024, 1, 2, 0, 0, 0)
            return {
                "start": start.isoformat() + "Z",
                "end": end.isoformat() + "Z"
            }

        return {
            "start": start.isoformat() + "Z",
            "end": now.isoformat() + "Z"
        }

    def _extract_session_name(self, query: str) -> Optional[str]:
        """Extract session name from query."""
        # Look for quoted names or "named X" patterns
        match = re.search(r'["\']([^"\']+)["\']', query)
        if match:
            return match.group(1)

        match = re.search(r'(?:named?|called?)\s+(\S+)', query)
        if match:
            return match.group(1)

        return None


# Global agent instance
_agent: Optional[AIAgent] = None


async def get_agent() -> AIAgent:
    """Get the global AI agent instance."""
    global _agent
    if _agent is None:
        _agent = AIAgent()
        await _agent.initialize()
    return _agent
