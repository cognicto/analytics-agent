from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from typing import Optional
import logging

from ...models import UploadResponse, SensorCreated, TimeRange
from ...services import CSVParser

router = APIRouter(prefix="/upload", tags=["upload"])
logger = logging.getLogger(__name__)


@router.post("", response_model=UploadResponse)
async def upload_csv(
    file: UploadFile = File(...),
    asset_id: Optional[str] = Form(None),
    timestamp_column: Optional[str] = Form(None)
):
    """Upload a CSV file with time series data."""
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are supported")

    try:
        content = await file.read()
        logger.info(f"Received file: {file.filename}, size: {len(content)} bytes")

        parser = CSVParser()
        result = await parser.parse_and_ingest(
            file_content=content,
            filename=file.filename,
            asset_id=asset_id,
            timestamp_column=timestamp_column
        )

        return UploadResponse(
            success=True,
            upload_id=result["upload_id"],
            sensors_created=[
                SensorCreated(**sensor)
                for sensor in result["sensors_created"]
            ],
            time_range=TimeRange(
                start=result["time_range"]["start"],
                end=result["time_range"]["end"]
            ),
            total_rows=result["total_rows"]
        )

    except ValueError as e:
        logger.error(f"Validation error: {e}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Upload error: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to process file: {str(e)}")
