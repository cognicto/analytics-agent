import { createFeatureSelector, createSelector } from '@ngrx/store';
import { SensorsState } from './sensors.state';

export const selectSensorsState = createFeatureSelector<SensorsState>('sensors');

export const selectAllSensors = createSelector(
  selectSensorsState,
  (state) => state.sensors
);

export const selectAllAssets = createSelector(
  selectSensorsState,
  (state) => state.assets
);

export const selectSelectedAssetId = createSelector(
  selectSensorsState,
  (state) => state.selectedAssetId
);

export const selectSelectedAsset = createSelector(
  selectAllAssets,
  selectSelectedAssetId,
  (assets, selectedId) => assets.find(a => a.id === selectedId) ?? null
);

export const selectSensorsLoading = createSelector(
  selectSensorsState,
  (state) => state.loading
);

export const selectSensorsError = createSelector(
  selectSensorsState,
  (state) => state.error
);

export const selectSensorByName = (sensorName: string) => createSelector(
  selectAllSensors,
  (sensors) => sensors.find(s => s.name === sensorName)
);

export const selectHasSensors = createSelector(
  selectAllSensors,
  (sensors) => sensors.length > 0
);

export const selectHasAssets = createSelector(
  selectAllAssets,
  (assets) => assets.length > 0
);
