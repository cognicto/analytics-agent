import { RelativeTimeValue } from '../../models';

export interface TimeRangeState {
  start: string;
  end: string;
  isRelative: boolean;
  relativeValue: RelativeTimeValue | null;
  syncEnabled: boolean;
}

const now = new Date();
const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

export const initialTimeRangeState: TimeRangeState = {
  start: weekAgo.toISOString(),
  end: now.toISOString(),
  isRelative: true,
  relativeValue: 'last_7_days',
  syncEnabled: true
};
