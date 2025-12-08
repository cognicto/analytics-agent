export interface Sensor {
  name: string;
  displayName: string;
  unit: string;
  tableName: string;
  minValue?: number;
  maxValue?: number;
}

export interface Asset {
  id: string;
  name: string;
  description?: string;
}

export interface SensorDataRequest {
  sensorName: string;
  assetId: string;
  startTime: string;
  endTime: string;
  downsampleInterval?: string;
}

export interface SensorDataResponse {
  sensor: string;
  assetId: string;
  data: { time: string; value: number }[];
  metadata: {
    count: number;
    downsampled: boolean;
    interval?: string;
  };
}
