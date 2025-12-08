"""
Tool executor for processing AI agent function calls.
"""
import logging
from typing import Any, Optional
from datetime import datetime, timedelta
import uuid

from ..services import DataService, SessionService

logger = logging.getLogger(__name__)

# Chart colors for series
CHART_COLORS = [
    "#3498db",  # blue
    "#e74c3c",  # red
    "#2ecc71",  # green
    "#9b59b6",  # purple
    "#f39c12",  # orange
    "#1abc9c",  # teal
    "#e91e63",  # pink
    "#00bcd4",  # cyan
]


class ToolExecutor:
    """Executes tool calls from the AI agent."""

    def __init__(self):
        self.data_service = DataService()
        self.session_service = SessionService()
        self._color_index = 0

    def _get_next_color(self) -> str:
        """Get the next available chart color."""
        color = CHART_COLORS[self._color_index % len(CHART_COLORS)]
        self._color_index += 1
        return color

    async def execute(self, tool_name: str, arguments: dict) -> dict:
        """Execute a tool call and return the result."""
        logger.info(f"Executing tool: {tool_name} with args: {arguments}")

        try:
            if tool_name == "query_sensor_data":
                return await self._query_sensor_data(arguments)
            elif tool_name == "create_figure":
                return await self._create_figure(arguments)
            elif tool_name == "add_series_to_figure":
                return await self._add_series_to_figure(arguments)
            elif tool_name == "add_derived_series":
                return await self._add_derived_series(arguments)
            elif tool_name == "add_annotation":
                return await self._add_annotation(arguments)
            elif tool_name == "add_cursor":
                return await self._add_cursor(arguments)
            elif tool_name == "set_time_range":
                return await self._set_time_range(arguments)
            elif tool_name == "list_sensors":
                return await self._list_sensors(arguments)
            elif tool_name == "list_assets":
                return await self._list_assets(arguments)
            elif tool_name == "save_session":
                return await self._save_session(arguments)
            elif tool_name == "load_session":
                return await self._load_session(arguments)
            elif tool_name == "remove_figure":
                return await self._remove_figure(arguments)
            else:
                return {"error": f"Unknown tool: {tool_name}"}
        except Exception as e:
            logger.error(f"Error executing tool {tool_name}: {e}")
            return {"error": str(e)}

    async def _query_sensor_data(self, args: dict) -> dict:
        """Query sensor data."""
        data, metadata = await self.data_service.get_sensor_data(
            sensor_name=args["sensor_name"],
            asset_id=args["asset_id"],
            start_time=args["start_time"],
            end_time=args["end_time"],
            downsample=args.get("downsample_interval")
        )

        return {
            "action": "display_data",
            "sensor": args["sensor_name"],
            "asset_id": args["asset_id"],
            "data": [{"time": d.time, "value": d.value} for d in data],
            "metadata": metadata
        }

    async def _create_figure(self, args: dict) -> dict:
        """Create a new figure."""
        figure_id = f"fig_{uuid.uuid4().hex[:8]}"

        return {
            "action": "create_figure",
            "figure": {
                "id": figure_id,
                "title": args.get("title", "New Figure"),
                "layout": {
                    "y_axis_label": args.get("y_axis_label", "Value")
                }
            }
        }

    async def _add_series_to_figure(self, args: dict) -> dict:
        """Add a series to a figure."""
        # Fetch the data
        data, metadata = await self.data_service.get_sensor_data(
            sensor_name=args["sensor_name"],
            asset_id=args["asset_id"],
            start_time=args.get("start_time", (datetime.now() - timedelta(days=7)).isoformat()),
            end_time=args.get("end_time", datetime.now().isoformat())
        )

        series_id = f"series_{uuid.uuid4().hex[:8]}"

        return {
            "action": "add_series",
            "figure_id": args["figure_id"],
            "series": {
                "id": series_id,
                "name": args.get("series_name", args["sensor_name"]),
                "sensor_name": args["sensor_name"],
                "asset_id": args["asset_id"],
                "series_type": "raw",
                "color": args.get("color", self._get_next_color()),
                "line_style": "solid",
                "visible": True,
                "data": [{"time": d.time, "value": d.value} for d in data]
            }
        }

    async def _add_derived_series(self, args: dict) -> dict:
        """Add a derived series."""
        series_id = f"derived_{uuid.uuid4().hex[:8]}"

        # For derived series, we return the configuration
        # The frontend will handle the calculation or we can calculate here
        return {
            "action": "add_derived_series",
            "figure_id": args["figure_id"],
            "series": {
                "id": series_id,
                "name": args["series_name"],
                "sensor_name": args["sensor_1"],
                "sensor_name_2": args.get("sensor_2"),
                "asset_id": args["asset_id"],
                "series_type": "derived",
                "transform_function": args["function"],
                "transform_params": {
                    "window_size": args.get("window_size", 10)
                } if args["function"] in ["moving_avg", "moving_std"] else None,
                "color": self._get_next_color(),
                "line_style": "dashed",
                "visible": True
            }
        }

    async def _add_annotation(self, args: dict) -> dict:
        """Add an annotation to a figure."""
        annotation_id = f"ann_{uuid.uuid4().hex[:8]}"

        return {
            "action": "add_annotation",
            "figure_id": args["figure_id"],
            "annotation": {
                "id": annotation_id,
                "figure_id": args["figure_id"],
                "time": args["timestamp"],
                "text": args["text"],
                "color": args.get("color", "#FF6B6B"),
                "font_size": 12,
                "arrow_visible": True,
                "created_at": datetime.now().isoformat()
            }
        }

    async def _add_cursor(self, args: dict) -> dict:
        """Add a cursor to a figure."""
        cursor_id = f"cursor_{uuid.uuid4().hex[:8]}"

        return {
            "action": "add_cursor",
            "figure_id": args["figure_id"],
            "cursor": {
                "id": cursor_id,
                "figure_id": args["figure_id"],
                "name": args["cursor_name"],
                "time": args["timestamp"],
                "color": args.get("color", "#4ECDC4"),
                "line_style": "dashed",
                "created_at": datetime.now().isoformat()
            }
        }

    async def _set_time_range(self, args: dict) -> dict:
        """Set the time range."""
        if args.get("relative"):
            # Parse relative time range
            relative = args["relative"].lower()
            now = datetime.now()

            if "24 hour" in relative or "1 day" in relative:
                start = now - timedelta(days=1)
            elif "week" in relative or "7 day" in relative:
                start = now - timedelta(days=7)
            elif "month" in relative or "30 day" in relative:
                start = now - timedelta(days=30)
            elif "hour" in relative:
                start = now - timedelta(hours=1)
            else:
                start = now - timedelta(days=7)  # Default to 1 week

            return {
                "action": "set_time_range",
                "time_range": {
                    "start": start.isoformat(),
                    "end": now.isoformat(),
                    "is_relative": True,
                    "relative_value": args["relative"]
                }
            }
        else:
            return {
                "action": "set_time_range",
                "time_range": {
                    "start": args.get("start_time"),
                    "end": args.get("end_time"),
                    "is_relative": False
                }
            }

    async def _list_sensors(self, args: dict) -> dict:
        """List available sensors."""
        sensors = await self.data_service.get_sensors(args.get("asset_id"))

        return {
            "action": "list_sensors",
            "sensors": [
                {
                    "name": s.name,
                    "display_name": s.display_name,
                    "unit": s.unit
                }
                for s in sensors
            ]
        }

    async def _list_assets(self, args: dict) -> dict:
        """List available assets."""
        assets = await self.data_service.get_assets()

        return {
            "action": "list_assets",
            "assets": [
                {
                    "id": a.id,
                    "name": a.name,
                    "description": a.description
                }
                for a in assets
            ]
        }

    async def _save_session(self, args: dict) -> dict:
        """Save a session."""
        # This would be called with session state from frontend
        session_id, name = await self.session_service.create_session(
            name=args["session_name"],
            description=args.get("description")
        )

        return {
            "action": "save_session",
            "session_id": session_id,
            "name": name,
            "message": f"Session '{name}' saved successfully"
        }

    async def _load_session(self, args: dict) -> dict:
        """Load a session."""
        # Find session by name
        sessions = await self.session_service.list_sessions()
        matching = [s for s in sessions if s.name.lower() == args["session_name"].lower()]

        if not matching:
            return {
                "error": f"Session '{args['session_name']}' not found"
            }

        session = await self.session_service.get_session(matching[0].id)

        return {
            "action": "load_session",
            "session": session.model_dump() if session else None
        }

    async def _remove_figure(self, args: dict) -> dict:
        """Remove a figure."""
        return {
            "action": "remove_figure",
            "figure_id": args["figure_id"]
        }
