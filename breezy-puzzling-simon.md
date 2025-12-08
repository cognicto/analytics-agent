# Time Series Visualization Application with AI-Powered Natural Language Interface

## Comprehensive Architecture Plan

---

## Table of Contents
1. [Architecture Design](#1-architecture-design)
2. [Model Selection](#2-model-selection)
3. [Database Schema Design](#3-database-schema-design)
4. [Function/Tool Definitions](#4-functiontool-definitions)
5. [API Specification](#5-api-specification)
6. [Frontend Architecture](#6-frontend-architecture)
7. [Development Roadmap](#7-development-roadmap)
8. [MCP Decision](#8-mcp-decision)

---

## 1. Architecture Design

### System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              USER INTERFACE                                  │
│                         (Angular + Plotly.js)                               │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐ │
│  │   Query     │  │   Chart     │  │  Session    │  │   Upload            │ │
│  │   Input     │  │   Manager   │  │  Manager    │  │   Component         │ │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────────────┘ │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────────┐ │
│  │                    NgRx State Management                                │ │
│  │   (Figures, Series, Annotations, Cursors, Sessions, TimeRange)         │ │
│  └─────────────────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────┬────────────────────────────────────────┘
                                     │ REST API (HTTP/JSON)
                                     ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           BACKEND (FastAPI)                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────────────────────────┐ │
│  │                      API Layer (FastAPI Routers)                        │ │
│  │   /query  │  /upload  │  /figures  │  /sessions  │  /data               │ │
│  └─────────────────────────────────────────────────────────────────────────┘ │
│                                     │                                        │
│  ┌─────────────────────────────────────────────────────────────────────────┐ │
│  │                     AI Agent (llama.cpp)                                │ │
│  │   ┌──────────────┐    ┌──────────────┐    ┌──────────────────────────┐  │ │
│  │   │ Query Parser │───▶│ Tool Router  │───▶│ Function Executor        │  │ │
│  │   └──────────────┘    └──────────────┘    └──────────────────────────┘  │ │
│  │                                                                          │ │
│  │   Available Tools:                                                       │ │
│  │   • query_sensor_data    • create_figure      • add_series              │ │
│  │   • add_derived_series   • add_annotation     • add_cursor              │ │
│  │   • set_time_range       • save_session       • load_session            │ │
│  └─────────────────────────────────────────────────────────────────────────┘ │
│                                     │                                        │
│  ┌─────────────────────────────────────────────────────────────────────────┐ │
│  │                     Service Layer                                       │ │
│  │   DataService │ FigureService │ SessionService │ CalculationService     │ │
│  └─────────────────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────┬────────────────────────────────────────┘
                                     │ asyncpg / psycopg
                                     ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         TimescaleDB                                          │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────────────────┐  │
│  │ sensor_metadata │  │ sensor_* tables │  │ sessions / figures / etc    │  │
│  │ (registry)      │  │ (hypertables)   │  │ (application state)         │  │
│  └─────────────────┘  └─────────────────┘  └─────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Component Interaction Flow

```
User Query: "Show temperature sensor for asset A123 from last week"
                                     │
                                     ▼
┌────────────────────────────────────────────────────────────────┐
│ 1. Frontend sends POST /api/query with natural language text   │
└────────────────────────────────────────────────────────────────┘
                                     │
                                     ▼
┌────────────────────────────────────────────────────────────────┐
│ 2. AI Agent (llama.cpp) processes query                        │
│    - Parses intent: "display time series data"                 │
│    - Extracts entities: sensor=temperature, asset=A123         │
│    - Determines time range: last 7 days                        │
│    - Generates tool call: query_sensor_data(...)               │
└────────────────────────────────────────────────────────────────┘
                                     │
                                     ▼
┌────────────────────────────────────────────────────────────────┐
│ 3. Tool Executor runs query_sensor_data                        │
│    - Validates parameters                                       │
│    - Constructs SQL query                                       │
│    - Executes against TimescaleDB                              │
│    - Returns structured data                                    │
└────────────────────────────────────────────────────────────────┘
                                     │
                                     ▼
┌────────────────────────────────────────────────────────────────┐
│ 4. Response assembled and returned to frontend                 │
│    {                                                            │
│      "action": "display_series",                               │
│      "figure_id": "fig_1",                                     │
│      "series": { "name": "temperature_A123", "data": [...] }   │
│    }                                                            │
└────────────────────────────────────────────────────────────────┘
                                     │
                                     ▼
┌────────────────────────────────────────────────────────────────┐
│ 5. Frontend updates NgRx state and renders chart               │
└────────────────────────────────────────────────────────────────┘
```

### Data Flow Diagram

```
CSV Upload Flow:
┌──────┐    ┌─────────┐    ┌───────────────┐    ┌─────────────┐
│ CSV  │───▶│ Frontend│───▶│ POST /upload  │───▶│ CSV Parser  │
│ File │    │ Upload  │    │ (multipart)   │    │ (pandas)    │
└──────┘    └─────────┘    └───────────────┘    └──────┬──────┘
                                                       │
                    ┌──────────────────────────────────┘
                    ▼
           ┌───────────────────────────────────────────────────┐
           │ For each sensor column:                           │
           │   1. Create hypertable if not exists              │
           │   2. Register in sensor_metadata                  │
           │   3. Bulk insert data using COPY                  │
           └───────────────────────────────────────────────────┘

Query Flow:
┌───────────┐    ┌─────────────┐    ┌──────────────────┐
│ Natural   │───▶│ AI Agent    │───▶│ Tool Selection   │
│ Language  │    │ (llama.cpp) │    │ & Parameter      │
│ Query     │    │             │    │ Extraction       │
└───────────┘    └─────────────┘    └────────┬─────────┘
                                             │
              ┌──────────────────────────────┘
              ▼
     ┌────────────────┐    ┌─────────────┐    ┌──────────────┐
     │ Tool Executor  │───▶│ TimescaleDB │───▶│ Structured   │
     │ (Python)       │    │ Query       │    │ Response     │
     └────────────────┘    └─────────────┘    └──────────────┘
```

### Technology Recommendations with Justifications

| Component | Choice | Justification |
|-----------|--------|---------------|
| **Frontend Framework** | Angular 18 | Strong TypeScript support, robust CLI, excellent for enterprise apps |
| **Charting Library** | Plotly.js | Scientific visualization focus, built-in zoom/pan, annotation support, cursor capability |
| **State Management** | NgRx | Predictable state for complex multi-figure scenarios, excellent DevTools |
| **UI Components** | Angular Material | Consistent design, accessibility built-in, good form controls |
| **Backend Framework** | FastAPI | Async support, automatic OpenAPI docs, excellent Python typing |
| **Database** | TimescaleDB | Purpose-built for time series, hypertables, compression, continuous aggregates |
| **AI Runtime** | llama-cpp-python | Efficient local inference, good function calling support |
| **DB Driver** | asyncpg | High-performance async PostgreSQL driver |

---

## 2. Model Selection

### Primary Recommendation: **Mistral-7B-Instruct-v0.3** (GGUF Q4_K_M)

| Criterion | Assessment |
|-----------|------------|
| **Function Calling** | Native support via tool_use format |
| **Performance** | ~15-25 tokens/sec on M1/M2 Mac, ~30-50 t/s with GPU |
| **Context Window** | 32K tokens (sufficient for complex queries) |
| **Resource Usage** | ~4-5GB RAM for Q4_K_M quantization |
| **Quality** | Excellent instruction following, strong reasoning |

### Alternative Options

| Model | Pros | Cons | When to Use |
|-------|------|------|-------------|
| **Functionary-v2.4-7B** | Purpose-built for function calling, highest accuracy | Larger model, slightly slower | When function calling accuracy is critical |
| **Llama-3-8B-Instruct** | Latest Llama, strong general performance | Requires careful prompting for tools | If Mistral has issues |
| **Phi-3-mini-4k** | Very fast, small footprint (~2GB) | Smaller context window (4K) | Resource-constrained environments |
| **Qwen2-7B-Instruct** | Excellent multilingual, good reasoning | Less community tooling | If multilingual support needed |

### Quantization Recommendation

```
Recommended: Q4_K_M (Medium quality, good balance)
- File size: ~4.1GB
- Quality loss: Minimal (<5% perplexity increase)
- Speed: Optimal for real-time interaction

Alternative for quality: Q5_K_M (~5.3GB)
Alternative for speed: Q4_K_S (~3.8GB)
```

### Expected Performance Characteristics

```
Hardware: Apple M1/M2 Mac (8GB+ RAM)
- First token latency: 200-500ms
- Token generation: 15-25 tokens/sec
- Typical response time: 1-3 seconds

Hardware: NVIDIA RTX 3080+
- First token latency: 100-200ms
- Token generation: 40-80 tokens/sec
- Typical response time: 0.5-1.5 seconds
```

---

## 3. Database Schema Design

### Complete TimescaleDB Schema

```sql
-- Enable TimescaleDB extension
CREATE EXTENSION IF NOT EXISTS timescaledb;

-- ============================================
-- CORE TABLES
-- ============================================

-- Sensor metadata registry
CREATE TABLE sensor_metadata (
    id SERIAL PRIMARY KEY,
    sensor_name TEXT NOT NULL UNIQUE,
    table_name TEXT NOT NULL UNIQUE,
    display_name TEXT,
    unit TEXT,
    data_type TEXT DEFAULT 'float',
    min_value FLOAT,
    max_value FLOAT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    metadata JSONB DEFAULT '{}'::jsonb
);

CREATE INDEX idx_sensor_metadata_name ON sensor_metadata(sensor_name);

-- Asset registry
CREATE TABLE assets (
    id SERIAL PRIMARY KEY,
    asset_id TEXT NOT NULL UNIQUE,
    asset_name TEXT,
    description TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_assets_asset_id ON assets(asset_id);

-- Upload history
CREATE TABLE upload_history (
    id SERIAL PRIMARY KEY,
    filename TEXT NOT NULL,
    upload_time TIMESTAMPTZ DEFAULT NOW(),
    row_count INTEGER,
    sensor_columns TEXT[],
    time_range_start TIMESTAMPTZ,
    time_range_end TIMESTAMPTZ,
    status TEXT DEFAULT 'completed',
    error_message TEXT,
    metadata JSONB DEFAULT '{}'::jsonb
);

-- ============================================
-- TEMPLATE FOR SENSOR HYPERTABLES
-- ============================================
-- Each sensor column from CSV creates a table like this:

-- CREATE TABLE sensor_{sanitized_name} (
--     time TIMESTAMPTZ NOT NULL,
--     asset_id TEXT NOT NULL,
--     value DOUBLE PRECISION,
--     quality INTEGER DEFAULT 0
-- );
--
-- SELECT create_hypertable('sensor_{name}', 'time');
--
-- CREATE INDEX idx_sensor_{name}_asset_time
--     ON sensor_{name} (asset_id, time DESC);
--
-- -- Enable compression for older data
-- ALTER TABLE sensor_{name} SET (
--     timescaledb.compress,
--     timescaledb.compress_segmentby = 'asset_id'
-- );
--
-- SELECT add_compression_policy('sensor_{name}', INTERVAL '7 days');

-- ============================================
-- SESSION MANAGEMENT TABLES
-- ============================================

-- Sessions
CREATE TABLE sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    time_range_start TIMESTAMPTZ,
    time_range_end TIMESTAMPTZ,
    metadata JSONB DEFAULT '{}'::jsonb
);

CREATE INDEX idx_sessions_name ON sessions(name);
CREATE INDEX idx_sessions_created ON sessions(created_at DESC);

-- Figures within sessions
CREATE TABLE figures (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES sessions(id) ON DELETE CASCADE,
    figure_index INTEGER NOT NULL,
    title TEXT,
    x_axis_label TEXT DEFAULT 'Time',
    y_axis_label TEXT DEFAULT 'Value',
    layout_config JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(session_id, figure_index)
);

CREATE INDEX idx_figures_session ON figures(session_id);

-- Series within figures
CREATE TABLE series (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    figure_id UUID REFERENCES figures(id) ON DELETE CASCADE,
    series_name TEXT NOT NULL,
    sensor_name TEXT,  -- Primary sensor (NULL only if pure calculated)
    sensor_name_2 TEXT,  -- Secondary sensor for two-sensor operations
    asset_id TEXT,
    series_type TEXT DEFAULT 'raw',  -- 'raw', 'derived'
    transform_function TEXT,  -- For derived: 'difference', 'moving_avg', 'normalize', etc.
    transform_params JSONB DEFAULT '{}'::jsonb,  -- e.g., {"window_size": 10}
    color TEXT,
    line_style TEXT DEFAULT 'solid',
    visible BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    metadata JSONB DEFAULT '{}'::jsonb
);

CREATE INDEX idx_series_figure ON series(figure_id);

-- Annotations
CREATE TABLE annotations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    figure_id UUID REFERENCES figures(id) ON DELETE CASCADE,
    annotation_time TIMESTAMPTZ NOT NULL,
    text TEXT NOT NULL,
    color TEXT DEFAULT '#FF6B6B',
    font_size INTEGER DEFAULT 12,
    arrow_visible BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_annotations_figure ON annotations(figure_id);
CREATE INDEX idx_annotations_time ON annotations(annotation_time);

-- Cursors
CREATE TABLE cursors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    figure_id UUID REFERENCES figures(id) ON DELETE CASCADE,
    cursor_name TEXT NOT NULL,
    cursor_time TIMESTAMPTZ NOT NULL,
    color TEXT DEFAULT '#4ECDC4',
    line_style TEXT DEFAULT 'dashed',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_cursors_figure ON cursors(figure_id);

-- ============================================
-- UTILITY FUNCTIONS
-- ============================================

-- Function to create a new sensor hypertable
CREATE OR REPLACE FUNCTION create_sensor_table(sensor_name TEXT)
RETURNS TEXT AS $$
DECLARE
    table_name TEXT;
BEGIN
    -- Sanitize name for table
    table_name := 'sensor_' || regexp_replace(lower(sensor_name), '[^a-z0-9]', '_', 'g');

    -- Create table
    EXECUTE format('
        CREATE TABLE IF NOT EXISTS %I (
            time TIMESTAMPTZ NOT NULL,
            asset_id TEXT NOT NULL,
            value DOUBLE PRECISION,
            quality INTEGER DEFAULT 0
        )', table_name);

    -- Create hypertable
    PERFORM create_hypertable(table_name, 'time', if_not_exists => TRUE);

    -- Create index
    EXECUTE format('
        CREATE INDEX IF NOT EXISTS idx_%I_asset_time
        ON %I (asset_id, time DESC)', table_name, table_name);

    -- Enable compression
    EXECUTE format('
        ALTER TABLE %I SET (
            timescaledb.compress,
            timescaledb.compress_segmentby = ''asset_id''
        )', table_name);

    RETURN table_name;
END;
$$ LANGUAGE plpgsql;

-- Function to get sensor data with time bucketing
CREATE OR REPLACE FUNCTION get_sensor_data(
    p_table_name TEXT,
    p_asset_id TEXT,
    p_start_time TIMESTAMPTZ,
    p_end_time TIMESTAMPTZ,
    p_bucket_interval INTERVAL DEFAULT NULL
)
RETURNS TABLE(time TIMESTAMPTZ, value DOUBLE PRECISION) AS $$
BEGIN
    IF p_bucket_interval IS NULL THEN
        RETURN QUERY EXECUTE format('
            SELECT time, value
            FROM %I
            WHERE asset_id = $1 AND time >= $2 AND time <= $3
            ORDER BY time', p_table_name)
        USING p_asset_id, p_start_time, p_end_time;
    ELSE
        RETURN QUERY EXECUTE format('
            SELECT time_bucket($4, time) AS time, AVG(value) AS value
            FROM %I
            WHERE asset_id = $1 AND time >= $2 AND time <= $3
            GROUP BY 1
            ORDER BY 1', p_table_name)
        USING p_asset_id, p_start_time, p_end_time, p_bucket_interval;
    END IF;
END;
$$ LANGUAGE plpgsql;
```

### Sample SQL Operations

```sql
-- Insert sensor data (bulk)
COPY sensor_temperature (time, asset_id, value)
FROM STDIN WITH (FORMAT csv);

-- Query last week of data for specific asset
SELECT time, value
FROM sensor_temperature
WHERE asset_id = 'A123'
  AND time >= NOW() - INTERVAL '7 days'
ORDER BY time;

-- Downsampled query for large date ranges (1-hour buckets)
SELECT time_bucket('1 hour', time) AS bucket,
       AVG(value) AS avg_value,
       MIN(value) AS min_value,
       MAX(value) AS max_value
FROM sensor_temperature
WHERE asset_id = 'A123'
  AND time >= NOW() - INTERVAL '30 days'
GROUP BY bucket
ORDER BY bucket;

-- Get all sensors for an asset
SELECT DISTINCT sm.sensor_name, sm.display_name, sm.unit
FROM sensor_metadata sm
JOIN assets a ON EXISTS (
    SELECT 1 FROM sensor_temperature st
    WHERE st.asset_id = a.asset_id LIMIT 1
)
WHERE a.asset_id = 'A123';

-- Calculate derived series (on-the-fly)
SELECT t.time,
       t.value - p.value AS difference
FROM sensor_temperature t
JOIN sensor_pressure p ON t.time = p.time AND t.asset_id = p.asset_id
WHERE t.asset_id = 'A123'
  AND t.time >= NOW() - INTERVAL '7 days'
ORDER BY t.time;
```

---

## 4. Function/Tool Definitions

### Complete Tool Schema for AI Agent

```json
{
  "tools": [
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
            "format": "date-time",
            "description": "Start of time range in ISO 8601 format"
          },
          "end_time": {
            "type": "string",
            "format": "date-time",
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
            "description": "Window size for moving operations (e.g., 10 for 10-point moving average)"
          },
          "series_name": {
            "type": "string",
            "description": "Display name for the derived series"
          },
          "color": {
            "type": "string",
            "description": "Optional color for the series"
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
            "format": "date-time",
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
      "description": "Add a vertical cursor line at a specific time. Cursors can be used to measure deltas between points.",
      "parameters": {
        "type": "object",
        "properties": {
          "figure_id": {
            "type": "string",
            "description": "ID of the figure to add the cursor to"
          },
          "cursor_name": {
            "type": "string",
            "description": "Name/label for the cursor (e.g., 'Cursor A', 'Start')"
          },
          "timestamp": {
            "type": "string",
            "format": "date-time",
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
      "name": "calculate_cursor_delta",
      "description": "Calculate the difference in time and values between two cursors.",
      "parameters": {
        "type": "object",
        "properties": {
          "figure_id": {
            "type": "string",
            "description": "ID of the figure containing the cursors"
          },
          "cursor_1": {
            "type": "string",
            "description": "Name of the first cursor"
          },
          "cursor_2": {
            "type": "string",
            "description": "Name of the second cursor"
          }
        },
        "required": ["figure_id", "cursor_1", "cursor_2"]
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
            "format": "date-time",
            "description": "Start of visible time range"
          },
          "end_time": {
            "type": "string",
            "format": "date-time",
            "description": "End of visible time range"
          },
          "relative": {
            "type": "string",
            "description": "Relative time range (e.g., 'last 24 hours', 'last week', 'last month')"
          }
        },
        "required": []
      }
    },
    {
      "name": "save_session",
      "description": "Save the current session including all figures, series, annotations, and settings.",
      "parameters": {
        "type": "object",
        "properties": {
          "session_name": {
            "type": "string",
            "description": "Name for the saved session"
          },
          "description": {
            "type": "string",
            "description": "Optional description of what this session contains"
          }
        },
        "required": ["session_name"]
      }
    },
    {
      "name": "load_session",
      "description": "Load a previously saved session by name.",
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
      "name": "list_sessions",
      "description": "List all saved sessions.",
      "parameters": {
        "type": "object",
        "properties": {},
        "required": []
      }
    },
    {
      "name": "remove_series",
      "description": "Remove a series from a figure.",
      "parameters": {
        "type": "object",
        "properties": {
          "figure_id": {
            "type": "string",
            "description": "ID of the figure"
          },
          "series_name": {
            "type": "string",
            "description": "Name of the series to remove"
          }
        },
        "required": ["figure_id", "series_name"]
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
}
```

### Predefined Transform Functions

| Function | Description | Required Params | Example Use Case |
|----------|-------------|-----------------|------------------|
| `difference` | Subtract sensor_2 from sensor_1 | sensor_1, sensor_2 | Temperature differential |
| `ratio` | Divide sensor_1 by sensor_2 | sensor_1, sensor_2 | Efficiency ratio |
| `delta` | Point-to-point change (current - previous) | sensor_1 | Rate of change detection |
| `moving_avg` | Rolling average over window | sensor_1, window_size | Smooth noisy data |
| `moving_std` | Rolling standard deviation | sensor_1, window_size | Detect volatility |
| `normalize` | Scale to 0-1 range (min-max normalization) | sensor_1 | Compare different scales |
| `rate_of_change` | Percentage change from previous point | sensor_1 | Trend analysis |
| `cumulative_sum` | Running total from start | sensor_1 | Accumulation tracking |

**Implementation Notes:**
- All functions operate on time-aligned data
- For two-sensor operations, data is joined on timestamp
- Window-based functions handle edge cases by using available data at boundaries
- Normalization uses the min/max within the current time range

### Example Function Calls

```json
// User: "Show temperature sensor for asset A123 from last week"
{
  "name": "query_sensor_data",
  "arguments": {
    "sensor_name": "temperature",
    "asset_id": "A123",
    "start_time": "2024-12-01T00:00:00Z",
    "end_time": "2024-12-08T00:00:00Z"
  }
}

// User: "Create a new figure with pressure and flow sensors"
[
  {
    "name": "create_figure",
    "arguments": {
      "title": "Pressure and Flow Analysis"
    }
  },
  {
    "name": "add_series_to_figure",
    "arguments": {
      "figure_id": "{{new_figure_id}}",
      "sensor_name": "pressure",
      "asset_id": "default",
      "series_name": "Pressure"
    }
  },
  {
    "name": "add_series_to_figure",
    "arguments": {
      "figure_id": "{{new_figure_id}}",
      "sensor_name": "flow",
      "asset_id": "default",
      "series_name": "Flow"
    }
  }
]

// User: "Add a series that is sensor_1 minus sensor_2 to figure 1"
{
  "name": "add_derived_series",
  "arguments": {
    "figure_id": "fig_1",
    "function": "difference",
    "sensor_1": "sensor_1",
    "sensor_2": "sensor_2",
    "asset_id": "default",
    "series_name": "Difference (S1 - S2)"
  }
}

// User: "Show me the 10-point moving average of temperature"
{
  "name": "add_derived_series",
  "arguments": {
    "figure_id": "fig_1",
    "function": "moving_avg",
    "sensor_1": "temperature",
    "asset_id": "A123",
    "window_size": 10,
    "series_name": "Temperature (10-pt MA)"
  }
}

// User: "Normalize the pressure sensor"
{
  "name": "add_derived_series",
  "arguments": {
    "figure_id": "fig_1",
    "function": "normalize",
    "sensor_1": "pressure",
    "asset_id": "A123",
    "series_name": "Pressure (normalized)"
  }
}

// User: "Annotate 'maintenance performed' at 2024-12-01 10:00"
{
  "name": "add_annotation",
  "arguments": {
    "figure_id": "fig_1",
    "timestamp": "2024-12-01T10:00:00Z",
    "text": "maintenance performed"
  }
}

// User: "Add cursors at 9:00 AM and 11:00 AM, show the difference"
[
  {
    "name": "add_cursor",
    "arguments": {
      "figure_id": "fig_1",
      "cursor_name": "Cursor A",
      "timestamp": "2024-12-08T09:00:00Z"
    }
  },
  {
    "name": "add_cursor",
    "arguments": {
      "figure_id": "fig_1",
      "cursor_name": "Cursor B",
      "timestamp": "2024-12-08T11:00:00Z"
    }
  },
  {
    "name": "calculate_cursor_delta",
    "arguments": {
      "figure_id": "fig_1",
      "cursor_1": "Cursor A",
      "cursor_2": "Cursor B"
    }
  }
]
```

---

## 5. API Specification

### REST API Endpoints

#### Authentication
**Not required** - Single user/local deployment. Application runs locally without authentication.

#### Base URL
```
http://localhost:8000/api/v1
```

---

### Endpoints

#### **POST /api/v1/query**
Process natural language query through AI agent.

**Request:**
```json
{
  "query": "Show temperature sensor for asset A123 from last week",
  "session_id": "optional-session-uuid",
  "context": {
    "current_time_range": {
      "start": "2024-12-01T00:00:00Z",
      "end": "2024-12-08T00:00:00Z"
    },
    "active_figures": ["fig_1", "fig_2"]
  }
}
```

**Response:**
```json
{
  "success": true,
  "actions": [
    {
      "type": "display_series",
      "figure_id": "fig_1",
      "series": {
        "id": "series_123",
        "name": "temperature_A123",
        "data": [
          {"time": "2024-12-01T00:00:00Z", "value": 25.4},
          {"time": "2024-12-01T01:00:00Z", "value": 25.6}
        ]
      }
    }
  ],
  "message": "Displaying temperature data for asset A123 from the last week.",
  "tokens_used": 245
}
```

---

#### **POST /api/v1/upload**
Upload CSV file with time series data.

**Request:** `multipart/form-data`
```
file: <csv_file>
asset_id: "A123" (optional, can be column in CSV)
timestamp_column: "timestamp" (optional, default: first column or 'time'/'timestamp')
```

**Response:**
```json
{
  "success": true,
  "upload_id": "upload_456",
  "sensors_created": [
    {"name": "temperature", "table": "sensor_temperature", "rows": 10000},
    {"name": "pressure", "table": "sensor_pressure", "rows": 10000}
  ],
  "time_range": {
    "start": "2024-01-01T00:00:00Z",
    "end": "2024-12-08T00:00:00Z"
  },
  "total_rows": 10000
}
```

---

#### **GET /api/v1/sensors**
List available sensors.

**Query Parameters:**
- `asset_id` (optional): Filter by asset

**Response:**
```json
{
  "sensors": [
    {
      "name": "temperature",
      "display_name": "Temperature",
      "unit": "°C",
      "table_name": "sensor_temperature"
    },
    {
      "name": "pressure",
      "display_name": "Pressure",
      "unit": "bar",
      "table_name": "sensor_pressure"
    }
  ]
}
```

---

#### **GET /api/v1/assets**
List available assets.

**Response:**
```json
{
  "assets": [
    {"id": "A123", "name": "Pump Station Alpha"},
    {"id": "B456", "name": "Compressor Unit Beta"}
  ]
}
```

---

#### **GET /api/v1/data/{sensor_name}**
Direct data query endpoint (bypasses AI agent).

**Query Parameters:**
- `asset_id` (required): Asset identifier
- `start_time` (required): ISO 8601 timestamp
- `end_time` (required): ISO 8601 timestamp
- `downsample` (optional): Interval like "1h", "15m"
- `limit` (optional): Max data points (default: 10000)

**Response:**
```json
{
  "sensor": "temperature",
  "asset_id": "A123",
  "data": [
    {"time": "2024-12-01T00:00:00Z", "value": 25.4},
    {"time": "2024-12-01T01:00:00Z", "value": 25.6}
  ],
  "metadata": {
    "count": 168,
    "downsampled": true,
    "interval": "1h"
  }
}
```

---

#### **POST /api/v1/sessions**
Create/save a session.

**Request:**
```json
{
  "name": "morning_analysis",
  "description": "Analysis of morning sensor readings",
  "figures": [...],
  "time_range": {...},
  "annotations": [...],
  "cursors": [...]
}
```

**Response:**
```json
{
  "success": true,
  "session_id": "sess_789",
  "name": "morning_analysis",
  "created_at": "2024-12-08T10:30:00Z"
}
```

---

#### **GET /api/v1/sessions**
List saved sessions.

**Response:**
```json
{
  "sessions": [
    {
      "id": "sess_789",
      "name": "morning_analysis",
      "created_at": "2024-12-08T10:30:00Z",
      "figure_count": 3
    }
  ]
}
```

---

#### **GET /api/v1/sessions/{session_id}**
Load a specific session.

**Response:**
```json
{
  "id": "sess_789",
  "name": "morning_analysis",
  "time_range": {
    "start": "2024-12-01T00:00:00Z",
    "end": "2024-12-08T00:00:00Z"
  },
  "figures": [
    {
      "id": "fig_1",
      "title": "Temperature Analysis",
      "series": [...],
      "annotations": [...],
      "cursors": [...]
    }
  ]
}
```

---

#### **DELETE /api/v1/sessions/{session_id}**
Delete a session.

---

#### **GET /api/v1/health**
Health check endpoint.

**Response:**
```json
{
  "status": "healthy",
  "database": "connected",
  "model_loaded": true,
  "version": "1.0.0"
}
```

---

### Error Handling

All errors follow this format:

```json
{
  "success": false,
  "error": {
    "code": "SENSOR_NOT_FOUND",
    "message": "Sensor 'humidity' does not exist",
    "details": {
      "available_sensors": ["temperature", "pressure", "flow"]
    }
  }
}
```

**Error Codes:**
| Code | HTTP Status | Description |
|------|-------------|-------------|
| `VALIDATION_ERROR` | 400 | Invalid request parameters |
| `SENSOR_NOT_FOUND` | 404 | Requested sensor doesn't exist |
| `ASSET_NOT_FOUND` | 404 | Requested asset doesn't exist |
| `SESSION_NOT_FOUND` | 404 | Requested session doesn't exist |
| `QUERY_PARSE_ERROR` | 422 | AI couldn't understand the query |
| `DATABASE_ERROR` | 500 | Database operation failed |
| `MODEL_ERROR` | 500 | AI model inference failed |

---

## 6. Frontend Architecture

### Angular Project Structure

```
src/
├── app/
│   ├── core/                          # Singleton services, guards, interceptors
│   │   ├── services/
│   │   │   ├── api.service.ts         # HTTP client wrapper
│   │   │   ├── websocket.service.ts   # Real-time updates (optional)
│   │   │   └── auth.service.ts        # Authentication
│   │   ├── interceptors/
│   │   │   ├── error.interceptor.ts   # Global error handling
│   │   │   └── auth.interceptor.ts    # Add auth headers
│   │   └── guards/
│   │       └── auth.guard.ts
│   │
│   ├── shared/                        # Shared components, pipes, directives
│   │   ├── components/
│   │   │   ├── loading-spinner/
│   │   │   └── error-message/
│   │   ├── pipes/
│   │   │   └── time-format.pipe.ts
│   │   └── directives/
│   │       └── click-outside.directive.ts
│   │
│   ├── features/                      # Feature modules
│   │   ├── dashboard/
│   │   │   ├── dashboard.component.ts
│   │   │   ├── dashboard.component.html
│   │   │   └── dashboard.module.ts
│   │   │
│   │   ├── query-interface/           # Natural language input
│   │   │   ├── components/
│   │   │   │   ├── query-input/
│   │   │   │   │   ├── query-input.component.ts
│   │   │   │   │   └── query-input.component.html
│   │   │   │   └── query-history/
│   │   │   │       └── query-history.component.ts
│   │   │   └── query-interface.module.ts
│   │   │
│   │   ├── charts/                    # Chart/visualization components
│   │   │   ├── components/
│   │   │   │   ├── figure-container/
│   │   │   │   │   ├── figure-container.component.ts
│   │   │   │   │   └── figure-container.component.html
│   │   │   │   ├── time-series-chart/
│   │   │   │   │   ├── time-series-chart.component.ts
│   │   │   │   │   └── time-series-chart.component.html
│   │   │   │   ├── annotation-layer/
│   │   │   │   │   └── annotation-layer.component.ts
│   │   │   │   ├── cursor-layer/
│   │   │   │   │   └── cursor-layer.component.ts
│   │   │   │   └── legend-panel/
│   │   │   │       └── legend-panel.component.ts
│   │   │   ├── services/
│   │   │   │   ├── chart-config.service.ts
│   │   │   │   └── plotly-wrapper.service.ts
│   │   │   └── charts.module.ts
│   │   │
│   │   ├── data-upload/               # CSV upload feature
│   │   │   ├── components/
│   │   │   │   ├── upload-dialog/
│   │   │   │   └── upload-progress/
│   │   │   └── data-upload.module.ts
│   │   │
│   │   └── sessions/                  # Session management
│   │       ├── components/
│   │       │   ├── session-list/
│   │       │   └── session-save-dialog/
│   │       └── sessions.module.ts
│   │
│   ├── store/                         # NgRx state management
│   │   ├── index.ts                   # Store configuration
│   │   ├── app.state.ts               # Root state interface
│   │   │
│   │   ├── figures/
│   │   │   ├── figures.actions.ts
│   │   │   ├── figures.reducer.ts
│   │   │   ├── figures.selectors.ts
│   │   │   └── figures.effects.ts
│   │   │
│   │   ├── time-range/
│   │   │   ├── time-range.actions.ts
│   │   │   ├── time-range.reducer.ts
│   │   │   └── time-range.selectors.ts
│   │   │
│   │   ├── query/
│   │   │   ├── query.actions.ts
│   │   │   ├── query.reducer.ts
│   │   │   └── query.effects.ts
│   │   │
│   │   └── session/
│   │       ├── session.actions.ts
│   │       ├── session.reducer.ts
│   │       └── session.effects.ts
│   │
│   ├── models/                        # TypeScript interfaces
│   │   ├── figure.model.ts
│   │   ├── series.model.ts
│   │   ├── annotation.model.ts
│   │   ├── cursor.model.ts
│   │   ├── session.model.ts
│   │   └── api-response.model.ts
│   │
│   ├── app.component.ts
│   ├── app.component.html
│   ├── app.config.ts
│   └── app.routes.ts
│
├── assets/
│   └── mock-data/                     # Mock data for standalone testing
│       ├── sensors.json
│       ├── sample-series.json
│       └── sessions.json
│
├── environments/
│   ├── environment.ts
│   └── environment.prod.ts
│
└── styles/
    ├── _variables.scss
    ├── _mixins.scss
    └── styles.scss
```

### Component Hierarchy

```
AppComponent
├── HeaderComponent
│   ├── QueryInputComponent          # Natural language input bar
│   └── SessionMenuComponent         # Save/Load/New session
│
├── SidebarComponent
│   ├── SensorListComponent          # Available sensors
│   ├── AssetSelectorComponent       # Asset filter
│   └── TimeRangeSelectorComponent   # Global time range
│
├── MainContentComponent
│   └── FigureGridComponent          # Grid of figures
│       └── FigureContainerComponent (multiple)
│           ├── FigureHeaderComponent
│           │   ├── TitleComponent
│           │   └── FigureActionsComponent (close, settings)
│           ├── TimeSeriesChartComponent  # Plotly.js wrapper
│           │   ├── AnnotationLayerComponent
│           │   └── CursorLayerComponent
│           └── LegendPanelComponent
│
└── FooterComponent
    └── StatusBarComponent           # Query status, connection status
```

### State Management (NgRx)

```typescript
// app.state.ts
export interface AppState {
  figures: FiguresState;
  timeRange: TimeRangeState;
  query: QueryState;
  session: SessionState;
  sensors: SensorsState;
  ui: UIState;
}

// figures/figures.state.ts
export interface FiguresState {
  figures: { [id: string]: Figure };
  figureOrder: string[];  // For maintaining order
  activeFigureId: string | null;
  loading: boolean;
  error: string | null;
}

export interface Figure {
  id: string;
  title: string;
  series: { [id: string]: Series };
  seriesOrder: string[];
  annotations: Annotation[];
  cursors: Cursor[];
  layout: PlotlyLayout;
}

// time-range/time-range.state.ts
export interface TimeRangeState {
  start: string;  // ISO timestamp
  end: string;
  isRelative: boolean;
  relativeValue: string | null;  // e.g., "last 24 hours"
  syncEnabled: boolean;  // Sync across all figures
}

// query/query.state.ts
export interface QueryState {
  currentQuery: string;
  isProcessing: boolean;
  history: QueryHistoryItem[];
  lastError: string | null;
}

// session/session.state.ts
export interface SessionState {
  currentSessionId: string | null;
  currentSessionName: string | null;
  isDirty: boolean;  // Unsaved changes
  availableSessions: SessionSummary[];
  loading: boolean;
}
```

### Charting Library Integration (Plotly.js)

```typescript
// charts/services/plotly-wrapper.service.ts
@Injectable({ providedIn: 'root' })
export class PlotlyWrapperService {

  createChart(
    element: HTMLElement,
    traces: Plotly.Data[],
    layout: Partial<Plotly.Layout>,
    config: Partial<Plotly.Config>
  ): Promise<Plotly.PlotlyHTMLElement> {
    return Plotly.newPlot(element, traces, layout, config);
  }

  addTrace(element: HTMLElement, trace: Plotly.Data): Promise<void> {
    return Plotly.addTraces(element, trace);
  }

  updateLayout(element: HTMLElement, layout: Partial<Plotly.Layout>): Promise<void> {
    return Plotly.relayout(element, layout);
  }

  addAnnotation(element: HTMLElement, annotation: Partial<Plotly.Annotations>): void {
    Plotly.relayout(element, {
      annotations: [...currentAnnotations, annotation]
    });
  }

  addCursor(element: HTMLElement, timestamp: string, label: string): void {
    // Add vertical line shape
    const shape: Partial<Plotly.Shape> = {
      type: 'line',
      x0: timestamp,
      x1: timestamp,
      y0: 0,
      y1: 1,
      yref: 'paper',
      line: { color: '#4ECDC4', width: 2, dash: 'dash' }
    };
    // Add to layout
  }

  onZoom(element: HTMLElement, callback: (range: TimeRange) => void): void {
    element.on('plotly_relayout', (eventData) => {
      if (eventData['xaxis.range[0]'] && eventData['xaxis.range[1]']) {
        callback({
          start: eventData['xaxis.range[0]'],
          end: eventData['xaxis.range[1]']
        });
      }
    });
  }
}
```

---

## 7. Development Roadmap

### Phase 1: Frontend Development (Standalone)

**Goal:** Fully functional frontend with mock data, all visualization features working.

#### Task 1.1: Project Setup
- Initialize Angular 18 project with standalone components
- Configure Angular Material
- Set up SCSS with variables and theme
- Install Plotly.js and typings
- Configure NgRx store
- Set up routing

#### Task 1.2: Core Layout
- Implement AppComponent shell
- Create HeaderComponent with query input placeholder
- Create SidebarComponent structure
- Create MainContentComponent with figure grid

#### Task 1.3: NgRx Store Implementation
- Implement figures slice (actions, reducer, selectors, effects)
- Implement time-range slice
- Implement query slice
- Implement session slice
- Set up store devtools

#### Task 1.4: Chart Components
- Create TimeSeriesChartComponent with Plotly.js
- Implement PlotlyWrapperService
- Add zoom/pan event handling
- Implement time range synchronization
- Create FigureContainerComponent

#### Task 1.5: Annotation System
- Create AnnotationLayerComponent
- Implement annotation rendering in Plotly
- Add annotation CRUD operations
- Style annotation markers

#### Task 1.6: Cursor System
- Create CursorLayerComponent
- Implement draggable cursors
- Calculate and display delta values
- Add cursor management UI

#### Task 1.7: Query Interface
- Create QueryInputComponent
- Implement query history
- Add autocomplete suggestions (mock)
- Create loading/processing states

#### Task 1.8: Session Management
- Create SessionListComponent
- Implement SessionSaveDialogComponent
- Add session load/save actions
- Implement dirty state tracking

#### Task 1.9: Data Upload UI
- Create UploadDialogComponent
- Implement drag-and-drop zone
- Add file validation
- Create upload progress indicator

#### Task 1.10: Mock Data Integration
- Create mock data services
- Implement mock API responses
- Test all features with simulated data
- Document mock data format

**Deliverable:** Standalone frontend application that demonstrates all visualization capabilities using mock data.

---

### Phase 2: Backend AI Agent (Standalone)

**Goal:** Working AI agent that processes natural language queries and returns structured responses.

#### Task 2.1: Project Setup
- Initialize FastAPI project structure
- Set up Poetry/pip dependencies
- Configure environment variables
- Set up logging

#### Task 2.2: Database Setup
- Install/configure TimescaleDB (Docker)
- Run schema migrations
- Create utility functions
- Test basic queries

#### Task 2.3: Data Ingestion
- Implement CSV parser service
- Create dynamic table creation logic
- Implement bulk insert with COPY
- Add sensor metadata registration
- Test with sample CSV files

#### Task 2.4: llama.cpp Integration
- Install llama-cpp-python
- Download and configure Mistral-7B model
- Create model wrapper service
- Test basic inference

#### Task 2.5: Tool Definitions
- Define all tool schemas
- Create tool executor framework
- Implement query_sensor_data tool
- Implement create_figure tool
- Implement add_series tools

#### Task 2.6: Advanced Tools
- Implement add_derived_series with expression parser
- Implement add_annotation tool
- Implement add_cursor tool
- Implement cursor delta calculation

#### Task 2.7: Session Tools
- Implement save_session tool
- Implement load_session tool
- Implement list operations

#### Task 2.8: Query Processing Pipeline
- Create prompt template with system instructions
- Implement tool calling loop
- Handle multi-step tool calls
- Add error recovery

#### Task 2.9: Testing & Optimization
- Write unit tests for all tools
- Test with sample queries via CLI
- Optimize model parameters
- Profile and tune performance

**Deliverable:** Backend API that can process natural language queries and return structured JSON responses for visualization actions.

---

### Phase 3: Integration

**Goal:** Fully integrated application with frontend connected to backend.

#### Task 3.1: API Service Integration
- Replace mock services with real HTTP calls
- Implement error handling
- Add retry logic
- Configure CORS

#### Task 3.2: Query Flow Integration
- Connect QueryInputComponent to backend
- Handle query responses
- Update NgRx state from responses
- Display AI-generated messages

#### Task 3.3: Data Flow Integration
- Implement real data fetching
- Handle large dataset pagination
- Implement data caching strategy
- Add loading states

#### Task 3.4: Upload Integration
- Connect upload component to backend
- Handle multipart form data
- Display upload progress
- Refresh sensor list after upload

#### Task 3.5: Session Integration
- Connect session save/load to backend
- Handle session state synchronization
- Implement conflict resolution

#### Task 3.6: Real-time Features (Optional)
- Add WebSocket for live updates
- Implement streaming responses
- Add real-time collaboration support

#### Task 3.7: End-to-End Testing
- Write E2E tests with Cypress/Playwright
- Test all user flows
- Performance testing
- Load testing

#### Task 3.8: Optimization & Polish
- Implement frontend caching
- Add progressive loading for charts
- Optimize bundle size
- Add error boundaries

**Deliverable:** Fully integrated, production-ready application.

---

### Testing Strategy

| Phase | Test Type | Tools | Coverage Target |
|-------|-----------|-------|-----------------|
| Phase 1 | Unit Tests | Jest, Angular Testing | 80% |
| Phase 1 | Component Tests | Angular Testing Library | All components |
| Phase 2 | Unit Tests | pytest | 85% |
| Phase 2 | Integration Tests | pytest + TestClient | All endpoints |
| Phase 3 | E2E Tests | Playwright | Critical user flows |
| Phase 3 | Performance Tests | k6, Lighthouse | Response time <2s |

---

## 8. MCP Decision

### Answer: **MCP is NOT necessary for this use case.**

### Reasoning

**What is MCP?**
Model Context Protocol (MCP) is Anthropic's open protocol for connecting AI systems to external data sources and tools. It provides a standardized way for AI models to access context from various sources.

**Why MCP is not needed here:**

1. **Single Model Architecture**: Your application uses a single llama.cpp model locally. MCP is designed for scenarios where you need to connect multiple AI systems or share context across different model providers.

2. **Direct Function Calling**: llama.cpp with Mistral/Functionary models supports native function calling. The model can directly invoke your Python functions without needing an intermediary protocol.

3. **Controlled Environment**: All tools and data sources are within your application boundary. MCP adds value when integrating external, third-party tools or when building tools that need to work across multiple AI providers.

4. **Complexity vs Benefit**: MCP would add protocol overhead, additional dependencies, and architectural complexity without providing meaningful benefits for a self-contained application.

### Alternative Approach (Recommended)

```
Direct Function Calling Architecture:

┌──────────────┐    JSON Schema     ┌──────────────┐
│              │    Tool Defs       │              │
│  llama.cpp   │◄──────────────────▶│   FastAPI    │
│  (Mistral)   │                    │   Backend    │
│              │    Function Calls  │              │
└──────────────┘    (JSON)          └──────────────┘
                                           │
                                           ▼
                                    ┌──────────────┐
                                    │  TimescaleDB │
                                    └──────────────┘
```

**Implementation:**
```python
# The model receives tool definitions in its system prompt
# and outputs structured function calls that Python executes directly

tools_schema = [...]  # Your tool definitions from Section 4

response = llm.create_chat_completion(
    messages=[
        {"role": "system", "content": system_prompt_with_tools},
        {"role": "user", "content": user_query}
    ],
    tools=tools_schema,
    tool_choice="auto"
)

# Parse and execute function calls directly
for tool_call in response["choices"][0]["message"]["tool_calls"]:
    result = execute_tool(tool_call["function"]["name"],
                          tool_call["function"]["arguments"])
```

### When to Consider MCP

Consider adding MCP later if you need to:
- Allow external tools/plugins to be added dynamically
- Share your tools with other AI applications
- Integrate with Claude or other MCP-compatible AI systems
- Build a tool marketplace or ecosystem

---

## Summary

This plan provides a complete architecture for building your time series visualization application. Key decisions:

| Decision | Choice | Rationale |
|----------|--------|-----------|
| **Deployment** | Single user / local | No authentication, runs locally |
| **Model** | Mistral-7B-Instruct Q4_K_M | Best balance of function calling, speed, resources |
| **Charting** | Plotly.js | Scientific focus, built-in interactivity |
| **State** | NgRx | Predictable state for complex multi-figure UI |
| **Derived Series** | Predefined functions | Safe, validated transforms (delta, moving_avg, normalize, etc.) |
| **MCP** | Not needed | Direct function calling sufficient |

The three-phase approach ensures each layer is tested independently before integration, reducing debugging complexity and enabling parallel development.

---

## Files to Create

### Backend Structure
```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py                    # FastAPI app entry point
│   ├── config.py                  # Configuration management
│   ├── api/
│   │   ├── __init__.py
│   │   ├── routes/
│   │   │   ├── query.py           # /query endpoint
│   │   │   ├── upload.py          # /upload endpoint
│   │   │   ├── data.py            # /data endpoints
│   │   │   └── sessions.py        # /sessions endpoints
│   │   └── dependencies.py
│   ├── services/
│   │   ├── __init__.py
│   │   ├── ai_agent.py            # llama.cpp wrapper
│   │   ├── data_service.py        # Database operations
│   │   ├── csv_parser.py          # CSV ingestion
│   │   └── session_service.py     # Session management
│   ├── tools/
│   │   ├── __init__.py
│   │   ├── tool_registry.py       # Tool definitions
│   │   ├── tool_executor.py       # Tool execution
│   │   ├── query_tools.py         # Data query tools
│   │   ├── figure_tools.py        # Figure management tools
│   │   └── session_tools.py       # Session tools
│   ├── models/
│   │   ├── __init__.py
│   │   ├── schemas.py             # Pydantic models
│   │   └── database.py            # SQLAlchemy models
│   └── db/
│       ├── __init__.py
│       ├── connection.py          # Database connection
│       └── migrations/            # Alembic migrations
├── tests/
├── pyproject.toml
├── Dockerfile
└── docker-compose.yml
```

### Frontend Structure
```
frontend/
├── src/app/                       # (as detailed in Section 6)
├── angular.json
├── package.json
├── tsconfig.json
└── Dockerfile
```
