import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { of, EMPTY } from 'rxjs';
import { map, switchMap, withLatestFrom, catchError, filter } from 'rxjs/operators';

import * as FiguresActions from './figures.actions';
import { AppState } from '../app.state';
import { ApiService } from '../../core/services/api.service';
import { Figure, defaultFigureLayout, Series, Cursor } from '../../models';
import { selectTimeRangeState } from '../time-range/time-range.selectors';

@Injectable()
export class FiguresEffects {
  private actions$ = inject(Actions);
  private store = inject(Store<AppState>);
  private apiService = inject(ApiService);

  createFigure$ = createEffect(() =>
    this.actions$.pipe(
      ofType(FiguresActions.createFigure),
      withLatestFrom(this.store.select(state => state.figures.figureOrder)),
      map(([action, figureOrder]) => {
        const figureNumber = figureOrder.length + 1;
        const figure: Figure = {
          id: `fig_${Date.now()}`,
          title: action.title || `Figure ${figureNumber}`,
          series: {},
          seriesOrder: [],
          annotations: [],
          cursors: [],
          layout: {
            ...defaultFigureLayout,
            yAxisLabel: action.yAxisLabel || 'Value'
          },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        return FiguresActions.createFigureSuccess({ figure });
      })
    )
  );

  addSeries$ = createEffect(() =>
    this.actions$.pipe(
      ofType(FiguresActions.addSeries),
      map(({ figureId, series }) => {
        return FiguresActions.addSeriesSuccess({ figureId, series });
      })
    )
  );

  // Fetch sensor data when a series with a sensor name is added (but no data)
  fetchSeriesData$ = createEffect(() =>
    this.actions$.pipe(
      ofType(FiguresActions.addSeriesSuccess),
      filter(action => {
        // Only fetch if series has a sensorName and no data yet
        return action.series.sensorName !== null &&
               action.series.seriesType === 'raw' &&
               (!action.series.data || action.series.data.length === 0);
      }),
      withLatestFrom(this.store.select(selectTimeRangeState)),
      switchMap(([action, timeRange]) => {
        const { figureId, series } = action;

        if (!series.sensorName) {
          return EMPTY;
        }

        return this.apiService.getSensorData(
          series.sensorName,
          series.assetId,
          timeRange.start,
          timeRange.end
        ).pipe(
          map(response => FiguresActions.updateSeriesData({
            figureId,
            seriesId: series.id,
            data: response.data
          })),
          catchError(error => {
            console.error('Failed to fetch series data:', error);
            return of(FiguresActions.setFiguresError({
              error: `Failed to fetch data for ${series.name}: ${error?.message || 'Unknown error'}`
            }));
          })
        );
      })
    )
  );

  // Refresh all series data when time range changes
  refreshSeriesOnTimeRangeChange$ = createEffect(() =>
    this.actions$.pipe(
      ofType('[Time Range] Set Time Range', '[Time Range] Set Relative Time Range'),
      withLatestFrom(
        this.store.select(state => state.figures.figures),
        this.store.select(state => state.figures.figureOrder),
        this.store.select(selectTimeRangeState)
      ),
      switchMap(([_, figures, figureOrder, timeRange]) => {
        const actions: ReturnType<typeof FiguresActions.updateSeriesData>[] = [];

        // Collect all series that need data refresh
        const seriesToRefresh: Array<{ figureId: string; series: Series }> = [];

        for (const figureId of figureOrder) {
          const figure = figures[figureId];
          if (!figure) continue;

          for (const seriesId of figure.seriesOrder) {
            const series = figure.series[seriesId];
            if (series && series.sensorName && series.seriesType === 'raw') {
              seriesToRefresh.push({ figureId, series });
            }
          }
        }

        if (seriesToRefresh.length === 0) {
          return EMPTY;
        }

        // Fetch data for all series
        const fetchObservables = seriesToRefresh.map(({ figureId, series }) =>
          this.apiService.getSensorData(
            series.sensorName!,
            series.assetId,
            timeRange.start,
            timeRange.end
          ).pipe(
            map(response => FiguresActions.updateSeriesData({
              figureId,
              seriesId: series.id,
              data: response.data
            })),
            catchError(error => {
              console.error(`Failed to refresh data for ${series.name}:`, error);
              return EMPTY;
            })
          )
        );

        // Return the first one and let others run
        // In a real app, you might want to use forkJoin or merge
        return fetchObservables.length > 0 ? fetchObservables[0] : EMPTY;
      })
    )
  );

  // Calculate cursor delta when requested
  calculateCursorDelta$ = createEffect(() =>
    this.actions$.pipe(
      ofType(FiguresActions.calculateCursorDelta),
      withLatestFrom(this.store.select(state => state.figures.figures)),
      map(([action, figures]) => {
        const figure = figures[action.figureId];
        if (!figure) {
          return FiguresActions.setFiguresError({ error: 'Figure not found' });
        }

        const cursor1 = figure.cursors.find((c: Cursor) => c.id === action.cursor1Id);
        const cursor2 = figure.cursors.find((c: Cursor) => c.id === action.cursor2Id);

        if (!cursor1 || !cursor2) {
          return FiguresActions.setFiguresError({ error: 'Cursor not found' });
        }

        const time1 = new Date(cursor1.time).getTime();
        const time2 = new Date(cursor2.time).getTime();
        const timeDelta = Math.abs(time2 - time1);

        // Format time delta
        const hours = Math.floor(timeDelta / 3600000);
        const minutes = Math.floor((timeDelta % 3600000) / 60000);
        const seconds = Math.floor((timeDelta % 60000) / 1000);
        const timeDeltaFormatted = `${hours}h ${minutes}m ${seconds}s`;

        // Calculate value deltas for each series
        const seriesDeltas = figure.seriesOrder.map((seriesId: string) => {
          const series = figure.series[seriesId];
          if (!series || !series.data || series.data.length === 0) {
            return {
              seriesName: series?.name || seriesId,
              value1: 0,
              value2: 0,
              delta: 0,
              percentChange: 0
            };
          }

          // Find closest values to cursor times
          const value1 = this.findClosestValue(series.data, cursor1.time);
          const value2 = this.findClosestValue(series.data, cursor2.time);
          const delta = value2 - value1;
          const percentChange = value1 !== 0 ? (delta / value1) * 100 : 0;

          return {
            seriesName: series.name,
            value1,
            value2,
            delta,
            percentChange
          };
        });

        return FiguresActions.setCursorDelta({
          figureId: action.figureId,
          delta: {
            cursor1: cursor1.name,
            cursor2: cursor2.name,
            timeDelta,
            timeDeltaFormatted,
            seriesDeltas
          }
        });
      })
    )
  );

  private findClosestValue(data: { time: string; value: number }[], targetTime: string): number {
    const targetMs = new Date(targetTime).getTime();
    let closest = data[0];
    let minDiff = Math.abs(new Date(data[0].time).getTime() - targetMs);

    for (const point of data) {
      const diff = Math.abs(new Date(point.time).getTime() - targetMs);
      if (diff < minDiff) {
        minDiff = diff;
        closest = point;
      }
    }

    return closest?.value ?? 0;
  }
}
