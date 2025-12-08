export interface TimeRange {
  start: string;
  end: string;
  isRelative: boolean;
  relativeValue: RelativeTimeValue | null;
}

export type RelativeTimeValue =
  | 'last_hour'
  | 'last_6_hours'
  | 'last_24_hours'
  | 'last_7_days'
  | 'last_30_days'
  | 'last_90_days';

export interface RelativeTimeOption {
  value: RelativeTimeValue;
  label: string;
  duration: number; // in milliseconds
}

export const RELATIVE_TIME_OPTIONS: RelativeTimeOption[] = [
  { value: 'last_hour', label: 'Last Hour', duration: 60 * 60 * 1000 },
  { value: 'last_6_hours', label: 'Last 6 Hours', duration: 6 * 60 * 60 * 1000 },
  { value: 'last_24_hours', label: 'Last 24 Hours', duration: 24 * 60 * 60 * 1000 },
  { value: 'last_7_days', label: 'Last 7 Days', duration: 7 * 24 * 60 * 60 * 1000 },
  { value: 'last_30_days', label: 'Last 30 Days', duration: 30 * 24 * 60 * 60 * 1000 },
  { value: 'last_90_days', label: 'Last 90 Days', duration: 90 * 24 * 60 * 60 * 1000 }
];

export function getRelativeTimeRange(relativeValue: RelativeTimeValue): { start: string; end: string } {
  const option = RELATIVE_TIME_OPTIONS.find(o => o.value === relativeValue);
  if (!option) {
    throw new Error(`Unknown relative time value: ${relativeValue}`);
  }

  const end = new Date();
  const start = new Date(end.getTime() - option.duration);

  return {
    start: start.toISOString(),
    end: end.toISOString()
  };
}

export function formatTimeRange(range: TimeRange): string {
  if (range.isRelative && range.relativeValue) {
    const option = RELATIVE_TIME_OPTIONS.find(o => o.value === range.relativeValue);
    return option?.label ?? 'Custom';
  }

  const start = new Date(range.start);
  const end = new Date(range.end);

  const formatDate = (d: Date) => d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  return `${formatDate(start)} - ${formatDate(end)}`;
}
