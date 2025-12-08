import logging
from typing import Optional
from datetime import datetime
from asyncpg import Pool

from ..db.connection import get_db_pool, create_sensor_table
from ..models import Sensor, Asset, DataPoint

logger = logging.getLogger(__name__)


class DataService:
    """Service for sensor data operations."""

    def __init__(self, pool: Optional[Pool] = None):
        self._pool = pool

    async def get_pool(self) -> Pool:
        if self._pool is None:
            self._pool = await get_db_pool()
        return self._pool

    async def get_sensors(self, asset_id: Optional[str] = None) -> list[Sensor]:
        """Get all available sensors."""
        pool = await self.get_pool()

        async with pool.acquire() as conn:
            rows = await conn.fetch("""
                SELECT sensor_name, display_name, unit, table_name
                FROM sensor_metadata
                ORDER BY sensor_name
            """)

            return [
                Sensor(
                    name=row["sensor_name"],
                    display_name=row["display_name"],
                    unit=row["unit"],
                    table_name=row["table_name"]
                )
                for row in rows
            ]

    async def get_assets(self) -> list[Asset]:
        """Get all available assets."""
        pool = await self.get_pool()

        async with pool.acquire() as conn:
            rows = await conn.fetch("""
                SELECT asset_id, asset_name, description
                FROM assets
                ORDER BY asset_id
            """)

            return [
                Asset(
                    id=row["asset_id"],
                    name=row["asset_name"],
                    description=row["description"]
                )
                for row in rows
            ]

    async def get_sensor_data(
        self,
        sensor_name: str,
        asset_id: str,
        start_time: str,
        end_time: str,
        downsample: Optional[str] = None,
        limit: int = 10000
    ) -> tuple[list[DataPoint], dict]:
        """Get sensor data for a specific time range."""
        pool = await self.get_pool()

        # Get table name for sensor
        async with pool.acquire() as conn:
            table_name = await conn.fetchval("""
                SELECT table_name FROM sensor_metadata
                WHERE sensor_name = $1
            """, sensor_name)

            if not table_name:
                raise ValueError(f"Sensor '{sensor_name}' not found")

            # Parse time range
            start_dt = datetime.fromisoformat(start_time.replace('Z', '+00:00'))
            end_dt = datetime.fromisoformat(end_time.replace('Z', '+00:00'))

            if downsample:
                # Downsampled query using time_bucket
                query = f"""
                    SELECT time_bucket($1::interval, time) AS time,
                           AVG(value) AS value
                    FROM {table_name}
                    WHERE asset_id = $2
                      AND time >= $3
                      AND time <= $4
                    GROUP BY 1
                    ORDER BY 1
                    LIMIT $5
                """
                rows = await conn.fetch(query, downsample, asset_id, start_dt, end_dt, limit)
                downsampled = True
            else:
                # Full resolution query
                query = f"""
                    SELECT time, value
                    FROM {table_name}
                    WHERE asset_id = $1
                      AND time >= $2
                      AND time <= $3
                    ORDER BY time
                    LIMIT $4
                """
                rows = await conn.fetch(query, asset_id, start_dt, end_dt, limit)
                downsampled = False

            data = [
                DataPoint(
                    time=row["time"].isoformat(),
                    value=float(row["value"]) if row["value"] is not None else 0.0
                )
                for row in rows
            ]

            metadata = {
                "count": len(data),
                "downsampled": downsampled,
                "interval": downsample if downsampled else None
            }

            return data, metadata

    async def insert_sensor_data(
        self,
        sensor_name: str,
        asset_id: str,
        data: list[tuple[datetime, float]]
    ) -> int:
        """Insert sensor data in bulk."""
        pool = await self.get_pool()

        # Create table if not exists
        table_name = await create_sensor_table(pool, sensor_name)

        async with pool.acquire() as conn:
            # Use COPY for bulk insert
            result = await conn.copy_records_to_table(
                table_name,
                records=[(time, asset_id, value, 0) for time, value in data],
                columns=["time", "asset_id", "value", "quality"]
            )

            # Ensure asset exists
            await conn.execute("""
                INSERT INTO assets (asset_id, asset_name)
                VALUES ($1, $2)
                ON CONFLICT (asset_id) DO NOTHING
            """, asset_id, asset_id)

            return len(data)

    async def get_sensor_stats(self, sensor_name: str, asset_id: str) -> dict:
        """Get statistics for a sensor."""
        pool = await self.get_pool()

        async with pool.acquire() as conn:
            table_name = await conn.fetchval("""
                SELECT table_name FROM sensor_metadata
                WHERE sensor_name = $1
            """, sensor_name)

            if not table_name:
                raise ValueError(f"Sensor '{sensor_name}' not found")

            row = await conn.fetchrow(f"""
                SELECT
                    MIN(time) as min_time,
                    MAX(time) as max_time,
                    COUNT(*) as count,
                    MIN(value) as min_value,
                    MAX(value) as max_value,
                    AVG(value) as avg_value
                FROM {table_name}
                WHERE asset_id = $1
            """, asset_id)

            return {
                "min_time": row["min_time"].isoformat() if row["min_time"] else None,
                "max_time": row["max_time"].isoformat() if row["max_time"] else None,
                "count": row["count"],
                "min_value": float(row["min_value"]) if row["min_value"] else None,
                "max_value": float(row["max_value"]) if row["max_value"] else None,
                "avg_value": float(row["avg_value"]) if row["avg_value"] else None
            }
