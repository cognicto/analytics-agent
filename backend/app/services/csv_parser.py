import pandas as pd
import io
import logging
from typing import Optional
from datetime import datetime
from asyncpg import Pool

from ..db.connection import get_db_pool, create_sensor_table

logger = logging.getLogger(__name__)


class CSVParser:
    """Service for parsing and ingesting CSV files."""

    def __init__(self, pool: Optional[Pool] = None):
        self._pool = pool

    async def get_pool(self) -> Pool:
        if self._pool is None:
            self._pool = await get_db_pool()
        return self._pool

    async def parse_and_ingest(
        self,
        file_content: bytes,
        filename: str,
        asset_id: Optional[str] = None,
        timestamp_column: Optional[str] = None
    ) -> dict:
        """Parse CSV and ingest data into TimescaleDB."""
        pool = await self.get_pool()

        # Read CSV into pandas DataFrame
        df = pd.read_csv(io.BytesIO(file_content))
        logger.info(f"Loaded CSV with {len(df)} rows and columns: {list(df.columns)}")

        # Find timestamp column
        time_col = self._find_timestamp_column(df, timestamp_column)
        if time_col is None:
            raise ValueError("Could not identify timestamp column in CSV")

        # Parse timestamps and ensure timezone awareness
        df[time_col] = pd.to_datetime(df[time_col])
        # If timestamps are timezone-naive, assume UTC
        if df[time_col].dt.tz is None:
            df[time_col] = df[time_col].dt.tz_localize('UTC')
        df = df.sort_values(time_col)

        # Find asset_id column if not provided
        if asset_id is None:
            asset_col = self._find_asset_column(df)
            if asset_col:
                # Multiple assets in file
                asset_ids = df[asset_col].unique()
            else:
                # Use default asset ID
                asset_id = "default"
                asset_ids = [asset_id]
                asset_col = None
        else:
            asset_ids = [asset_id]
            asset_col = None

        # Find sensor columns (numeric columns that aren't time or asset)
        exclude_cols = {time_col}
        if asset_col:
            exclude_cols.add(asset_col)

        sensor_columns = [
            col for col in df.columns
            if col not in exclude_cols and pd.api.types.is_numeric_dtype(df[col])
        ]

        if not sensor_columns:
            raise ValueError("No numeric sensor columns found in CSV")

        logger.info(f"Found sensor columns: {sensor_columns}")

        # Ingest each sensor
        sensors_created = []
        total_rows = 0

        for sensor_name in sensor_columns:
            # Create table for sensor
            table_name = await create_sensor_table(pool, sensor_name)

            # Prepare data for bulk insert
            sensor_data = df[[time_col, sensor_name]].dropna()

            if asset_col:
                # Multiple assets
                for aid in asset_ids:
                    asset_data = df[df[asset_col] == aid][[time_col, sensor_name]].dropna()
                    if len(asset_data) > 0:
                        rows_inserted = await self._bulk_insert(
                            pool, table_name, str(aid),
                            asset_data[time_col].tolist(),
                            asset_data[sensor_name].tolist()
                        )
                        total_rows += rows_inserted
            else:
                # Single asset
                rows_inserted = await self._bulk_insert(
                    pool, table_name, asset_id,
                    sensor_data[time_col].tolist(),
                    sensor_data[sensor_name].tolist()
                )
                total_rows += rows_inserted

            sensors_created.append({
                "name": sensor_name,
                "table": table_name,
                "rows": len(sensor_data)
            })

        # Record upload in history
        async with pool.acquire() as conn:
            upload_id = await conn.fetchval("""
                INSERT INTO upload_history
                    (filename, row_count, sensor_columns, time_range_start, time_range_end)
                VALUES ($1, $2, $3, $4, $5)
                RETURNING id
            """,
                filename,
                len(df),
                sensor_columns,
                df[time_col].min(),
                df[time_col].max()
            )

            # Ensure assets exist
            for aid in asset_ids:
                await conn.execute("""
                    INSERT INTO assets (asset_id, asset_name)
                    VALUES ($1, $2)
                    ON CONFLICT (asset_id) DO NOTHING
                """, str(aid), str(aid))

        return {
            "upload_id": f"upload_{upload_id}",
            "sensors_created": sensors_created,
            "time_range": {
                "start": df[time_col].min().isoformat(),
                "end": df[time_col].max().isoformat()
            },
            "total_rows": total_rows
        }

    async def _bulk_insert(
        self,
        pool: Pool,
        table_name: str,
        asset_id: str,
        times: list,
        values: list
    ) -> int:
        """Bulk insert data into a sensor table."""
        async with pool.acquire() as conn:
            # Prepare records with proper datetime conversion
            records = []
            for t, v in zip(times, values):
                if pd.notna(v):
                    # Convert pandas Timestamp to Python datetime
                    if hasattr(t, 'to_pydatetime'):
                        dt = t.to_pydatetime()
                    else:
                        dt = t
                    records.append((dt, asset_id, float(v), 0))

            if not records:
                return 0

            # Use COPY for bulk insert
            await conn.copy_records_to_table(
                table_name,
                records=records,
                columns=["time", "asset_id", "value", "quality"]
            )

            return len(records)

    def _find_timestamp_column(self, df: pd.DataFrame, hint: Optional[str] = None) -> Optional[str]:
        """Find the timestamp column in a DataFrame."""
        # If hint provided, try that first
        if hint and hint in df.columns:
            return hint

        # Check for exact match first (case-sensitive)
        if 'timestamp' in df.columns:
            return 'timestamp'

        # Common timestamp column names (case-insensitive)
        time_names = ['timestamp', 'time', 'datetime', 'date', 'ts', 't']

        for col in df.columns:
            if col.lower() in time_names:
                return col

        # Try to find a column that can be parsed as datetime
        for col in df.columns:
            try:
                pd.to_datetime(df[col].head(10))
                return col
            except:
                continue

        return None

    def _find_asset_column(self, df: pd.DataFrame) -> Optional[str]:
        """Find the asset ID column in a DataFrame."""
        # Check for exact match first (case-sensitive)
        if 'assetId' in df.columns:
            return 'assetId'

        # Common asset column names (case-insensitive)
        asset_names = ['assetid', 'asset_id', 'asset', 'device_id', 'device', 'id', 'unit_id', 'unit']

        for col in df.columns:
            if col.lower() in asset_names:
                return col

        return None
