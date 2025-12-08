import { Sensor, Asset } from '../../models';

export interface SensorsState {
  sensors: Sensor[];
  assets: Asset[];
  selectedAssetId: string | null;
  loading: boolean;
  error: string | null;
}

export const initialSensorsState: SensorsState = {
  sensors: [],
  assets: [],
  selectedAssetId: null,
  loading: false,
  error: null
};
