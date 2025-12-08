import { Component, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Store } from '@ngrx/store';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Actions, ofType } from '@ngrx/effects';
import { Subject, take, takeUntil } from 'rxjs';

import { FigureGridComponent } from './components/figure-grid/figure-grid.component';
import {
  AppState,
  FiguresActions,
  selectAllFigures,
  selectHasFigures
} from '../../store';
import { Series, CHART_COLORS, DataPoint } from '../../models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    FigureGridComponent
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnDestroy {
  private store = inject(Store<AppState>);
  private actions$ = inject(Actions);
  private destroy$ = new Subject<void>();

  figures$ = this.store.select(selectAllFigures);
  hasFigures$ = this.store.select(selectHasFigures);

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onCreateFigure(): void {
    this.store.dispatch(FiguresActions.createFigure({ title: 'New Figure' }));
  }

  onCreateDemoFigure(): void {
    // Listen for the createFigureSuccess action to get the new figure ID
    // Use take(1) to only handle this specific creation
    this.actions$.pipe(
      ofType(FiguresActions.createFigureSuccess),
      take(1),
      takeUntil(this.destroy$)
    ).subscribe(({ figure }) => {
      // Generate demo data
      const temperatureData = this.generateDemoData('temperature', 24 * 7);
      const pressureData = this.generateDemoData('pressure', 24 * 7);

      // Add temperature series
      const tempSeries: Series = {
        id: `series_temp_${Date.now()}`,
        name: 'Temperature (°C)',
        sensorName: 'temperature',
        assetId: 'DEMO-001',
        seriesType: 'raw',
        color: CHART_COLORS[0],
        lineStyle: 'solid',
        visible: true,
        data: temperatureData
      };

      this.store.dispatch(FiguresActions.addSeries({
        figureId: figure.id,
        series: tempSeries
      }));

      // Add pressure series after a small delay to ensure unique IDs
      setTimeout(() => {
        const pressureSeries: Series = {
          id: `series_pres_${Date.now()}`,
          name: 'Pressure (bar)',
          sensorName: 'pressure',
          assetId: 'DEMO-001',
          seriesType: 'raw',
          color: CHART_COLORS[1],
          lineStyle: 'solid',
          visible: true,
          data: pressureData
        };

        this.store.dispatch(FiguresActions.addSeries({
          figureId: figure.id,
          series: pressureSeries
        }));
      }, 10);
    });

    // Dispatch the create figure action
    this.store.dispatch(FiguresActions.createFigure({
      title: 'Temperature vs Pressure - Demo',
      yAxisLabel: 'Value'
    }));
  }

  private generateDemoData(type: string, hours: number): DataPoint[] {
    const data: DataPoint[] = [];
    const now = new Date();
    const startTime = new Date(now.getTime() - hours * 60 * 60 * 1000);

    let baseValue: number;
    let amplitude: number;
    let noise: number;

    if (type === 'temperature') {
      baseValue = 25;
      amplitude = 10;
      noise = 2;
    } else {
      baseValue = 10;
      amplitude = 3;
      noise = 0.5;
    }

    for (let i = 0; i < hours; i++) {
      const time = new Date(startTime.getTime() + i * 60 * 60 * 1000);

      // Simulate daily cycle
      const hourOfDay = time.getHours();
      const dailyCycle = Math.sin((hourOfDay - 6) * Math.PI / 12);

      // Add some random noise
      const randomNoise = (Math.random() - 0.5) * noise;

      const value = baseValue + dailyCycle * amplitude + randomNoise;

      data.push({
        time: time.toISOString(),
        value: Math.round(value * 100) / 100
      });
    }

    return data;
  }
}
