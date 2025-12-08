import { FiguresState } from './figures/figures.state';
import { TimeRangeState } from './time-range/time-range.state';
import { QueryState } from './query/query.state';
import { SessionState } from './session/session.state';
import { SensorsState } from './sensors/sensors.state';

export interface AppState {
  figures: FiguresState;
  timeRange: TimeRangeState;
  query: QueryState;
  session: SessionState;
  sensors: SensorsState;
}
