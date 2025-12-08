from fastapi import APIRouter, Query, HTTPException
from typing import Optional
import logging

from ...models import (
    SensorListResponse,
    Sensor,
    AssetListResponse,
    Asset,
    SensorDataResponse,
    DataPoint,
    DataMetadata
)
from ...services import DataService

router = APIRouter(tags=["data"])
logger = logging.getLogger(__name__)


@router.get("/sensors", response_model=SensorListResponse)
async def get_sensors(asset_id: Optional[str] = Query(None)):
    """List all available sensors."""
    try:
        service = DataService()
        sensors = await service.get_sensors(asset_id)
        return SensorListResponse(sensors=sensors)
    except Exception as e:
        logger.error(f"Error fetching sensors: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/assets", response_model=AssetListResponse)
async def get_assets():
    """List all available assets."""
    try:
        service = DataService()
        assets = await service.get_assets()
        return AssetListResponse(assets=assets)
    except Exception as e:
        logger.error(f"Error fetching assets: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/data/{sensor_name}", response_model=SensorDataResponse)
async def get_sensor_data(
    sensor_name: str,
    asset_id: str = Query(..., description="Asset identifier"),
    start_time: str = Query(..., description="Start time (ISO 8601)"),
    end_time: str = Query(..., description="End time (ISO 8601)"),
    downsample: Optional[str] = Query(None, description="Downsample interval (e.g., '1h', '15m')"),
    limit: int = Query(10000, description="Maximum data points")
):
    """Get sensor data for a specific time range."""
    try:
        service = DataService()
        data, metadata = await service.get_sensor_data(
            sensor_name=sensor_name,
            asset_id=asset_id,
            start_time=start_time,
            end_time=end_time,
            downsample=downsample,
            limit=limit
        )

        return SensorDataResponse(
            sensor=sensor_name,
            asset_id=asset_id,
            data=data,
            metadata=DataMetadata(**metadata)
        )
    except ValueError as e:
        logger.error(f"Validation error: {e}")
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        logger.error(f"Error fetching data: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/data/{sensor_name}/stats")
async def get_sensor_stats(
    sensor_name: str,
    asset_id: str = Query(..., description="Asset identifier")
):
    """Get statistics for a sensor."""
    try:
        service = DataService()
        stats = await service.get_sensor_stats(sensor_name, asset_id)
        return stats
    except ValueError as e:
        logger.error(f"Validation error: {e}")
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        logger.error(f"Error fetching stats: {e}")
        raise HTTPException(status_code=500, detail=str(e))
