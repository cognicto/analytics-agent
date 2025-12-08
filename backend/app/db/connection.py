import asyncpg
from asyncpg import Pool
from typing import Optional
import logging

from ..config import settings

logger = logging.getLogger(__name__)

_pool: Optional[Pool] = None


async def init_db() -> Pool:
    """Initialize the database connection pool."""
    global _pool
    if _pool is None:
        logger.info(f"Connecting to database: {settings.database_host}:{settings.database_port}/{settings.database_name}")
        _pool = await asyncpg.create_pool(
            host=settings.database_host,
            port=settings.database_port,
            database=settings.database_name,
            user=settings.database_user,
            password=settings.database_password,
            min_size=5,
            max_size=20
        )
        logger.info("Database connection pool created")

        # Initialize schema
        await init_schema(_pool)

    return _pool


async def close_db():
    """Close the database connection pool."""
    global _pool
    if _pool is not None:
        await _pool.close()
        _pool = None
        logger.info("Database connection pool closed")


async def get_db_pool() -> Pool:
    """Get the database connection pool."""
    global _pool
    if _pool is None:
        _pool = await init_db()
    return _pool


async def init_schema(pool: Pool):
    """Initialize the database schema."""
    async with pool.acquire() as conn:
        # Check if TimescaleDB extension exists
        try:
            await conn.execute("CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE")
            logger.info("TimescaleDB extension enabled")
        except Exception as e:
            logger.warning(f"TimescaleDB extension may already exist or not available: {e}")

        # Create sensor_metadata table
        await conn.execute("""
            CREATE TABLE IF NOT EXISTS sensor_metadata (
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
            )
        """)

        # Create index on sensor_name
        await conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_sensor_metadata_name
            ON sensor_metadata(sensor_name)
        """)

        # Create assets table
        await conn.execute("""
            CREATE TABLE IF NOT EXISTS assets (
                id SERIAL PRIMARY KEY,
                asset_id TEXT NOT NULL UNIQUE,
                asset_name TEXT,
                description TEXT,
                metadata JSONB DEFAULT '{}'::jsonb,
                created_at TIMESTAMPTZ DEFAULT NOW()
            )
        """)

        await conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_assets_asset_id
            ON assets(asset_id)
        """)

        # Create upload_history table
        await conn.execute("""
            CREATE TABLE IF NOT EXISTS upload_history (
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
            )
        """)

        # Create sessions table
        await conn.execute("""
            CREATE TABLE IF NOT EXISTS sessions (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                name TEXT NOT NULL,
                description TEXT,
                created_at TIMESTAMPTZ DEFAULT NOW(),
                updated_at TIMESTAMPTZ DEFAULT NOW(),
                time_range_start TIMESTAMPTZ,
                time_range_end TIMESTAMPTZ,
                state JSONB DEFAULT '{}'::jsonb,
                metadata JSONB DEFAULT '{}'::jsonb
            )
        """)

        await conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_sessions_name
            ON sessions(name)
        """)

        await conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_sessions_created
            ON sessions(created_at DESC)
        """)

        logger.info("Database schema initialized")


async def create_sensor_table(pool: Pool, sensor_name: str) -> str:
    """Create a table for a sensor (with optional TimescaleDB hypertable)."""
    # Sanitize name for table
    table_name = "sensor_" + "".join(c if c.isalnum() else "_" for c in sensor_name.lower())

    async with pool.acquire() as conn:
        # Create table
        await conn.execute(f"""
            CREATE TABLE IF NOT EXISTS {table_name} (
                time TIMESTAMPTZ NOT NULL,
                asset_id TEXT NOT NULL,
                value DOUBLE PRECISION,
                quality INTEGER DEFAULT 0
            )
        """)

        # Try to create hypertable if TimescaleDB is available
        try:
            # Check if TimescaleDB extension exists
            has_timescale = await conn.fetchval("""
                SELECT EXISTS (
                    SELECT 1 FROM pg_extension WHERE extname = 'timescaledb'
                )
            """)

            if has_timescale:
                # Check if already a hypertable
                is_hypertable = await conn.fetchval("""
                    SELECT EXISTS (
                        SELECT 1 FROM timescaledb_information.hypertables
                        WHERE hypertable_name = $1
                    )
                """, table_name)

                if not is_hypertable:
                    await conn.execute(f"""
                        SELECT create_hypertable('{table_name}', 'time', if_not_exists => TRUE)
                    """)
                    logger.info(f"Created hypertable: {table_name}")
            else:
                logger.info(f"TimescaleDB not available, using regular table: {table_name}")
        except Exception as e:
            logger.warning(f"Hypertable creation skipped for {table_name}: {e}")

        # Create index
        await conn.execute(f"""
            CREATE INDEX IF NOT EXISTS idx_{table_name}_asset_time
            ON {table_name} (asset_id, time DESC)
        """)

        # Register in sensor_metadata
        await conn.execute("""
            INSERT INTO sensor_metadata (sensor_name, table_name, display_name)
            VALUES ($1, $2, $3)
            ON CONFLICT (sensor_name) DO UPDATE SET
                updated_at = NOW()
        """, sensor_name, table_name, sensor_name.replace("_", " ").title())

    return table_name
