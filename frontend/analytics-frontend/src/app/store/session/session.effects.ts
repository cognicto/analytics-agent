import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { of } from 'rxjs';
import { map, switchMap, catchError, withLatestFrom, tap } from 'rxjs/operators';

import * as SessionActions from './session.actions';
import { SessionSummary } from '../../models';
import * as FiguresActions from '../figures/figures.actions';
import * as TimeRangeActions from '../time-range/time-range.actions';
import { AppState } from '../app.state';
import { ApiService } from '../../core/services/api.service';
import { selectAllFigures } from '../figures/figures.selectors';
import { selectTimeRangeState } from '../time-range/time-range.selectors';

@Injectable()
export class SessionEffects {
  private actions$ = inject(Actions);
  private store = inject(Store<AppState>);
  private apiService = inject(ApiService);

  loadSessions$ = createEffect(() =>
    this.actions$.pipe(
      ofType(SessionActions.loadSessions),
      switchMap(() =>
        this.apiService.getSessions().pipe(
          map(response => SessionActions.loadSessionsSuccess({ sessions: response.sessions })),
          catchError(error => of(SessionActions.loadSessionsFailure({ error: error?.message || 'Failed to load sessions' })))
        )
      )
    )
  );

  loadSession$ = createEffect(() =>
    this.actions$.pipe(
      ofType(SessionActions.loadSession),
      switchMap(action =>
        this.apiService.getSession(action.sessionId).pipe(
          map(session => SessionActions.loadSessionSuccess({ session })),
          catchError(error => of(SessionActions.loadSessionFailure({ error: error?.message || 'Failed to load session' })))
        )
      )
    )
  );

  loadSessionByName$ = createEffect(() =>
    this.actions$.pipe(
      ofType(SessionActions.loadSessionByName),
      withLatestFrom(this.store.select(state => state.session.availableSessions)),
      switchMap(([action, sessions]) => {
        const session = sessions.find((s: SessionSummary) => s.name.toLowerCase() === action.sessionName.toLowerCase());
        if (session) {
          return of(SessionActions.loadSession({ sessionId: session.id }));
        }
        return of(SessionActions.loadSessionFailure({ error: `Session "${action.sessionName}" not found` }));
      })
    )
  );

  loadSessionSuccess$ = createEffect(() =>
    this.actions$.pipe(
      ofType(SessionActions.loadSessionSuccess),
      tap(action => {
        // Load the figures from the session
        if (action.session.figures && action.session.figures.length > 0) {
          this.store.dispatch(FiguresActions.clearAllFigures());
          this.store.dispatch(FiguresActions.loadFigures({ figures: action.session.figures }));
        }

        // Set the time range from the session
        if (action.session.timeRange) {
          this.store.dispatch(TimeRangeActions.setTimeRange({
            start: action.session.timeRange.start,
            end: action.session.timeRange.end
          }));
        }
      })
    ),
    { dispatch: false }
  );

  saveSession$ = createEffect(() =>
    this.actions$.pipe(
      ofType(SessionActions.saveSession),
      withLatestFrom(
        this.store.select(selectAllFigures),
        this.store.select(selectTimeRangeState)
      ),
      switchMap(([action, figures, timeRange]) => {
        const sessionData = {
          name: action.name,
          description: action.description,
          figures,
          timeRange: {
            start: timeRange.start,
            end: timeRange.end,
            isRelative: timeRange.isRelative,
            relativeValue: timeRange.relativeValue
          }
        };

        return this.apiService.saveSession(sessionData).pipe(
          map(response => SessionActions.saveSessionSuccess({
            sessionId: response.sessionId,
            name: response.name
          })),
          catchError(error => of(SessionActions.saveSessionFailure({ error: error?.message || 'Failed to save session' })))
        );
      })
    )
  );

  saveSessionSuccess$ = createEffect(() =>
    this.actions$.pipe(
      ofType(SessionActions.saveSessionSuccess),
      map(() => SessionActions.loadSessions())
    )
  );

  deleteSession$ = createEffect(() =>
    this.actions$.pipe(
      ofType(SessionActions.deleteSession),
      switchMap(action =>
        this.apiService.deleteSession(action.sessionId).pipe(
          map(() => SessionActions.deleteSessionSuccess({ sessionId: action.sessionId })),
          catchError(error => of(SessionActions.deleteSessionFailure({ error: error?.message || 'Failed to delete session' })))
        )
      )
    )
  );

  newSession$ = createEffect(() =>
    this.actions$.pipe(
      ofType(SessionActions.newSession),
      tap(() => {
        // Clear all figures when starting a new session
        this.store.dispatch(FiguresActions.clearAllFigures());
        // Reset time range to default
        this.store.dispatch(TimeRangeActions.resetTimeRange());
      })
    ),
    { dispatch: false }
  );
}