import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, delay } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  QueryRequest,
  QueryResponse,
  UploadResponse,
  Sensor,
  Asset,
  SessionSummary,
  Session,
  SensorDataResponse
} from '../../models';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  // Query
  submitQuery(request: QueryRequest): Observable<QueryResponse> {
    if (environment.useMockData) {
      return this.mockQueryResponse(request);
    }
    return this.http.post<QueryResponse>(`${this.baseUrl}/query`, request);
  }

  // Sensors
  getSensors(assetId?: string): Observable<{ sensors: Sensor[] }> {
    if (environment.useMockData) {
      return this.mockSensors();
    }
    const params: Record<string, string> = {};
    if (assetId) params['asset_id'] = assetId;
    return this.http.get<{ sensors: Sensor[] }>(`${this.baseUrl}/sensors`, { params });
  }

  // Assets
  getAssets(): Observable<{ assets: Asset[] }> {
    if (environment.useMockData) {
      return this.mockAssets();
    }
    return this.http.get<{ assets: Asset[] }>(`${this.baseUrl}/assets`);
  }

  // Data
  getSensorData(
    sensorName: string,
    assetId: string,
    startTime: string,
    endTime: string,
    downsample?: string
  ): Observable<SensorDataResponse> {
    if (environment.useMockData) {
      return this.mockSensorData(sensorName, assetId, startTime, endTime);
    }
    const params: any = {
      asset_id: assetId,
      start_time: startTime,
      end_time: endTime
    };
    if (downsample) params.downsample = downsample;
    return this.http.get<SensorDataResponse>(`${this.baseUrl}/data/${sensorName}`, { params });
  }

  // Sessions
  getSessions(): Observable<{ sessions: SessionSummary[] }> {
    if (environment.useMockData) {
      return this.mockSessions();
    }
    return this.http.get<{ sessions: SessionSummary[] }>(`${this.baseUrl}/sessions`);
  }

  getSession(sessionId: string): Observable<Session> {
    return this.http.get<Session>(`${this.baseUrl}/sessions/${sessionId}`);
  }

  saveSession(session: Partial<Session>): Observable<{ success: boolean; sessionId: string; name: string }> {
    return this.http.post<{ success: boolean; sessionId: string; name: string }>(`${this.baseUrl}/sessions`, session);
  }

  deleteSession(sessionId: string): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(`${this.baseUrl}/sessions/${sessionId}`);
  }

  // Upload
  uploadCsv(file: File, assetId?: string): Observable<UploadResponse> {
    if (environment.useMockData) {
      return this.mockUploadCsv(file, assetId);
    }
    const formData = new FormData();
    formData.append('file', file);
    if (assetId) formData.append('asset_id', assetId);
    return this.http.post<UploadResponse>(`${this.baseUrl}/upload`, formData);
  }

  // Mock implementations
  private mockQueryResponse(request: QueryRequest): Observable<QueryResponse> {
    return of({
      success: true,
      actions: [],
      message: `Processed query: "${request.query}"`,
      tokensUsed: 100
    }).pipe(delay(500));
  }

  private mockSensors(): Observable<{ sensors: Sensor[] }> {
    return of({
      sensors: [
        { name: 'temperature', displayName: 'Temperature', unit: '°C', tableName: 'sensor_temperature' },
        { name: 'pressure', displayName: 'Pressure', unit: 'bar', tableName: 'sensor_pressure' },
        { name: 'flow_rate', displayName: 'Flow Rate', unit: 'm³/h', tableName: 'sensor_flow_rate' },
        { name: 'humidity', displayName: 'Humidity', unit: '%', tableName: 'sensor_humidity' },
        { name: 'vibration', displayName: 'Vibration', unit: 'mm/s', tableName: 'sensor_vibration' }
      ]
    }).pipe(delay(200));
  }

  private mockAssets(): Observable<{ assets: Asset[] }> {
    return of({
      assets: [
        { id: 'A123', name: 'Pump Station Alpha', description: 'Main pump station' },
        { id: 'B456', name: 'Compressor Unit Beta', description: 'Secondary compressor' },
        { id: 'C789', name: 'Heat Exchanger Gamma', description: 'Heat recovery unit' }
      ]
    }).pipe(delay(200));
  }

  private mockSensorData(
    sensorName: string,
    assetId: string,
    startTime: string,
    endTime: string
  ): Observable<SensorDataResponse> {
    const start = new Date(startTime).getTime();
    const end = new Date(endTime).getTime();
    const points = 200;
    const interval = (end - start) / points;

    const data: { time: string; value: number }[] = [];
    let baseValue = 50 + Math.random() * 50;

    for (let i = 0; i < points; i++) {
      const time = new Date(start + i * interval).toISOString();
      // Add some realistic variation
      baseValue += (Math.random() - 0.5) * 5;
      baseValue = Math.max(0, Math.min(100, baseValue));
      data.push({ time, value: baseValue });
    }

    return of({
      sensor: sensorName,
      assetId,
      data,
      metadata: {
        count: points,
        downsampled: false
      }
    }).pipe(delay(300));
  }

  private mockSessions(): Observable<{ sessions: SessionSummary[] }> {
    return of({
      sessions: [
        { id: 'sess_1', name: 'Morning Analysis', figureCount: 3, createdAt: new Date().toISOString() },
        { id: 'sess_2', name: 'Weekly Report', figureCount: 5, createdAt: new Date(Date.now() - 86400000).toISOString() }
      ]
    }).pipe(delay(200));
  }

  private mockUploadCsv(file: File, assetId?: string): Observable<UploadResponse> {
    // Simulate parsing CSV and creating sensors
    const fileName = file.name;
    const mockSensors = [
      { name: 'sensor_1', table: 'sensor_sensor_1', rows: 1000 },
      { name: 'sensor_2', table: 'sensor_sensor_2', rows: 1000 },
      { name: 'sensor_3', table: 'sensor_sensor_3', rows: 1000 }
    ];

    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    return of({
      success: true,
      uploadId: `upload_${Date.now()}`,
      sensorsCreated: mockSensors,
      timeRange: {
        start: weekAgo.toISOString(),
        end: now.toISOString()
      },
      totalRows: 1000
    }).pipe(delay(1000)); // Simulate upload time
  }
}
