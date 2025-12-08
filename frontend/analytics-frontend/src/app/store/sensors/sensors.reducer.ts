import { createReducer, on } from '@ngrx/store';
import { initialSensorsState, SensorsState } from './sensors.state';
import * as SensorsActions from './sensors.actions';

export const sensorsReducer = createReducer(
  initialSensorsState,

  // Load Sensors
  on(SensorsActions.loadSensors, (state): SensorsState => ({
    ...state,
    loading: true,
    error: null
  })),

  on(SensorsActions.loadSensorsSuccess, (state, { sensors }): SensorsState => ({
    ...state,
    sensors,
    loading: false
  })),

  on(SensorsActions.loadSensorsFailure, (state, { error }): SensorsState => ({
    ...state,
    loading: false,
    error
  })),

  // Load Assets
  on(SensorsActions.loadAssets, (state): SensorsState => ({
    ...state,
    loading: true,
    error: null
  })),

  on(SensorsActions.loadAssetsSuccess, (state, { assets }): SensorsState => ({
    ...state,
    assets,
    loading: false
  })),

  on(SensorsActions.loadAssetsFailure, (state, { error }): SensorsState => ({
    ...state,
    loading: false,
    error
  })),

  // Select Asset
  on(SensorsActions.selectAsset, (state, { assetId }): SensorsState => ({
    ...state,
    selectedAssetId: assetId
  })),

  // Clear Error
  on(SensorsActions.clearSensorsError, (state): SensorsState => ({
    ...state,
    error: null
  })),

  // Refresh
  on(SensorsActions.refreshSensorsAndAssets, (state): SensorsState => ({
    ...state,
    loading: true,
    error: null
  }))
);
