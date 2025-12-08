"""
Tool definitions for the AI agent.
These tools are presented to the LLM for function calling.
"""

TOOLS = [
    {
        "name": "query_sensor_data",
        "description": "Retrieve time series data for a specific sensor and asset within a time range. Use this when the user wants to see or display sensor data.",
        "parameters": {
            "type": "object",
            "properties": {
                "sensor_name": {
                    "type": "string",
                    "description": "Name of the sensor (e.g., 'temperature', 'pressure', 'flow')"
                },
                "asset_id": {
                    "type": "string",
                    "description": "Identifier of the asset (e.g., 'A123', 'pump_001')"
                },
                "start_time": {
                    "type": "string",
                    "description": "Start of time range in ISO 8601 format"
                },
                "end_time": {
                    "type": "string",
                    "description": "End of time range in ISO 8601 format"
                },
                "downsample_interval": {
                    "type": "string",
                    "description": "Optional interval for downsampling (e.g., '1 hour', '15 minutes')"
                }
            },
            "required": ["sensor_name", "asset_id", "start_time", "end_time"]
        }
    },
    {
        "name": "create_figure",
        "description": "Create a new chart/figure to display time series data. Returns the figure ID for adding series.",
        "parameters": {
            "type": "object",
            "properties": {
                "title": {
                    "type": "string",
                    "description": "Title for the figure"
                },
                "y_axis_label": {
                    "type": "string",
                    "description": "Label for the Y axis"
                }
            },
            "required": []
        }
    },
    {
        "name": "add_series_to_figure",
        "description": "Add a sensor data series to an existing figure.",
        "parameters": {
            "type": "object",
            "properties": {
                "figure_id": {
                    "type": "string",
                    "description": "ID of the figure to add the series to"
                },
                "sensor_name": {
                    "type": "string",
                    "description": "Name of the sensor"
                },
                "asset_id": {
                    "type": "string",
                    "description": "Asset identifier"
                },
                "series_name": {
                    "type": "string",
                    "description": "Display name for the series in legend"
                },
                "color": {
                    "type": "string",
                    "description": "Optional color for the series (hex code)"
                }
            },
            "required": ["figure_id", "sensor_name", "asset_id"]
        }
    },
    {
        "name": "add_derived_series",
        "description": "Add a calculated/derived series using predefined transform functions on sensor data.",
        "parameters": {
            "type": "object",
            "properties": {
                "figure_id": {
                    "type": "string",
                    "description": "ID of the figure to add the derived series to"
                },
                "function": {
                    "type": "string",
                    "enum": ["difference", "ratio", "delta", "moving_avg", "moving_std", "normalize", "rate_of_change", "cumulative_sum"],
                    "description": "Transform function to apply"
                },
                "sensor_1": {
                    "type": "string",
                    "description": "Primary sensor name"
                },
                "sensor_2": {
                    "type": "string",
                    "description": "Secondary sensor (for difference/ratio operations)"
                },
                "asset_id": {
                    "type": "string",
                    "description": "Asset identifier"
                },
                "window_size": {
                    "type": "integer",
                    "description": "Window size for moving operations"
                },
                "series_name": {
                    "type": "string",
                    "description": "Display name for the derived series"
                }
            },
            "required": ["figure_id", "function", "sensor_1", "asset_id", "series_name"]
        }
    },
    {
        "name": "add_annotation",
        "description": "Add a text annotation at a specific timestamp on a figure.",
        "parameters": {
            "type": "object",
            "properties": {
                "figure_id": {
                    "type": "string",
                    "description": "ID of the figure to annotate"
                },
                "timestamp": {
                    "type": "string",
                    "description": "Timestamp where the annotation should appear"
                },
                "text": {
                    "type": "string",
                    "description": "Annotation text"
                },
                "color": {
                    "type": "string",
                    "description": "Optional color for the annotation"
                }
            },
            "required": ["figure_id", "timestamp", "text"]
        }
    },
    {
        "name": "add_cursor",
        "description": "Add a vertical cursor line at a specific time.",
        "parameters": {
            "type": "object",
            "properties": {
                "figure_id": {
                    "type": "string",
                    "description": "ID of the figure to add the cursor to"
                },
                "cursor_name": {
                    "type": "string",
                    "description": "Name/label for the cursor"
                },
                "timestamp": {
                    "type": "string",
                    "description": "Time position for the cursor"
                },
                "color": {
                    "type": "string",
                    "description": "Optional color for the cursor line"
                }
            },
            "required": ["figure_id", "cursor_name", "timestamp"]
        }
    },
    {
        "name": "set_time_range",
        "description": "Set the visible time range for all figures (synchronized zoom).",
        "parameters": {
            "type": "object",
            "properties": {
                "start_time": {
                    "type": "string",
                    "description": "Start of visible time range"
                },
                "end_time": {
                    "type": "string",
                    "description": "End of visible time range"
                },
                "relative": {
                    "type": "string",
                    "description": "Relative time range (e.g., 'last 24 hours', 'last week')"
                }
            },
            "required": []
        }
    },
    {
        "name": "list_sensors",
        "description": "List all available sensors in the database.",
        "parameters": {
            "type": "object",
            "properties": {
                "asset_id": {
                    "type": "string",
                    "description": "Optional: filter sensors by asset"
                }
            },
            "required": []
        }
    },
    {
        "name": "list_assets",
        "description": "List all available assets in the database.",
        "parameters": {
            "type": "object",
            "properties": {},
            "required": []
        }
    },
    {
        "name": "save_session",
        "description": "Save the current session.",
        "parameters": {
            "type": "object",
            "properties": {
                "session_name": {
                    "type": "string",
                    "description": "Name for the saved session"
                },
                "description": {
                    "type": "string",
                    "description": "Optional description"
                }
            },
            "required": ["session_name"]
        }
    },
    {
        "name": "load_session",
        "description": "Load a previously saved session.",
        "parameters": {
            "type": "object",
            "properties": {
                "session_name": {
                    "type": "string",
                    "description": "Name of the session to load"
                }
            },
            "required": ["session_name"]
        }
    },
    {
        "name": "remove_figure",
        "description": "Remove/close a figure.",
        "parameters": {
            "type": "object",
            "properties": {
                "figure_id": {
                    "type": "string",
                    "description": "ID of the figure to remove"
                }
            },
            "required": ["figure_id"]
        }
    }
]


def get_tool_definitions() -> list[dict]:
    """Get tool definitions formatted for the LLM."""
    return TOOLS
