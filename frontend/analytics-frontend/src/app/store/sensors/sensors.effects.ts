import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { of } from 'rxjs';
import { map, switchMap, catchError } from 'rxjs/operators';

import * as SensorsActions from './sensors.actions';
import { ApiService } from '../../core/services/api.service';

@Injectable()
export class SensorsEffects {
  private actions$ = inject(Actions);
  private apiService = inject(ApiService);

  loadSensors$ = createEffect(() =>
    this.actions$.pipe(
      ofType(SensorsActions.loadSensors),
      switchMap(({ assetId }) =>
        this.apiService.getSensors(assetId).pipe(
          map(response => SensorsActions.loadSensorsSuccess({ sensors: response.sensors })),
          catchError(error => of(SensorsActions.loadSensorsFailure({ error: error.message })))
        )
      )
    )
  );

  loadAssets$ = createEffect(() =>
    this.actions$.pipe(
      ofType(SensorsActions.loadAssets),
      switchMap(() =>
        this.apiService.getAssets().pipe(
          map(response => SensorsActions.loadAssetsSuccess({ assets: response.assets })),
          catchError(error => of(SensorsActions.loadAssetsFailure({ error: error.message })))
        )
      )
    )
  );

  refreshSensorsAndAssets$ = createEffect(() =>
    this.actions$.pipe(
      ofType(SensorsActions.refreshSensorsAndAssets),
      switchMap(() => [
        SensorsActions.loadSensors({}),
        SensorsActions.loadAssets()
      ])
    )
  );
}
