import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { of } from 'rxjs';
import { map, switchMap, catchError, withLatestFrom, tap } from 'rxjs/operators';

import * as QueryActions from './query.actions';
import { AppState } from '../app.state';
import { ApiService } from '../../core/services/api.service';
import { QueryActionProcessorService } from '../../core/services/query-action-processor.service';
import { QueryRequest, QueryResponse } from '../../models';
import { QueryHistoryItem } from './query.state';
import { selectTimeRangeState } from '../time-range/time-range.selectors';
import { selectFigureOrder } from '../figures/figures.selectors';

@Injectable()
export class QueryEffects {
  private actions$ = inject(Actions);
  private store = inject(Store<AppState>);
  private apiService = inject(ApiService);
  private queryActionProcessor = inject(QueryActionProcessorService);

  submitQuery$ = createEffect(() =>
    this.actions$.pipe(
      ofType(QueryActions.submitQuery),
      withLatestFrom(
        this.store.select(selectTimeRangeState),
        this.store.select(selectFigureOrder)
      ),
      switchMap(([action, timeRange, figureOrder]) => {
        const request: QueryRequest = {
          query: action.query,
          context: {
            currentTimeRange: {
              start: timeRange.start,
              end: timeRange.end
            },
            activeFigures: figureOrder
          }
        };

        return this.apiService.submitQuery(request).pipe(
          map((response: QueryResponse) => {
            // Process the actions from the response
            this.queryActionProcessor.processActions(response.actions);
            return QueryActions.submitQuerySuccess({ response });
          }),
          catchError(error => {
            const errorMessage = error?.error?.message || error?.message || 'Failed to process query';
            return of(QueryActions.submitQueryFailure({ error: errorMessage }));
          })
        );
      })
    )
  );

  replayQuery$ = createEffect(() =>
    this.actions$.pipe(
      ofType(QueryActions.replayQuery),
      withLatestFrom(this.store.select(state => state.query.history)),
      switchMap(([action, history]) => {
        const historyItem = history.find((h: QueryHistoryItem) => h.id === action.historyId);
        if (historyItem) {
          return of(QueryActions.submitQuery({ query: historyItem.query }));
        }
        return of(QueryActions.submitQueryFailure({ error: 'Query not found in history' }));
      })
    )
  );
}