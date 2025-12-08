import { createAction, props } from '@ngrx/store';
import { Figure, Series, Annotation, Cursor, CursorDelta } from '../../models';

// Create Figure
export const createFigure = createAction(
  '[Figures] Create Figure',
  props<{ title?: string; yAxisLabel?: string }>()
);

export const createFigureSuccess = createAction(
  '[Figures] Create Figure Success',
  props<{ figure: Figure }>()
);

// Add Series
export const addSeries = createAction(
  '[Figures] Add Series',
  props<{ figureId: string; series: Series }>()
);

export const addSeriesSuccess = createAction(
  '[Figures] Add Series Success',
  props<{ figureId: string; series: Series }>()
);

// Update Series Data
export const updateSeriesData = createAction(
  '[Figures] Update Series Data',
  props<{ figureId: string; seriesId: string; data: { time: string; value: number }[] }>()
);

// Remove Series
export const removeSeries = createAction(
  '[Figures] Remove Series',
  props<{ figureId: string; seriesId: string }>()
);

// Toggle Series Visibility
export const toggleSeriesVisibility = createAction(
  '[Figures] Toggle Series Visibility',
  props<{ figureId: string; seriesId: string }>()
);

// Add Annotation
export const addAnnotation = createAction(
  '[Figures] Add Annotation',
  props<{ figureId: string; annotation: Annotation }>()
);

export const removeAnnotation = createAction(
  '[Figures] Remove Annotation',
  props<{ figureId: string; annotationId: string }>()
);

export const updateAnnotation = createAction(
  '[Figures] Update Annotation',
  props<{ figureId: string; annotationId: string; text: string }>()
);

export const setSeriesVisibility = createAction(
  '[Figures] Set Series Visibility',
  props<{ figureId: string; seriesId: string; visible: boolean }>()
);

// Add Cursor
export const addCursor = createAction(
  '[Figures] Add Cursor',
  props<{ figureId: string; cursor: Cursor }>()
);

export const updateCursorPosition = createAction(
  '[Figures] Update Cursor Position',
  props<{ figureId: string; cursorId: string; time: string }>()
);

export const removeCursor = createAction(
  '[Figures] Remove Cursor',
  props<{ figureId: string; cursorId: string }>()
);

// Cursor Delta
export const calculateCursorDelta = createAction(
  '[Figures] Calculate Cursor Delta',
  props<{ figureId: string; cursor1Id: string; cursor2Id: string }>()
);

export const setCursorDelta = createAction(
  '[Figures] Set Cursor Delta',
  props<{ figureId: string; delta: CursorDelta }>()
);

// Figure Management
export const setActiveFigure = createAction(
  '[Figures] Set Active Figure',
  props<{ figureId: string | null }>()
);

export const removeFigure = createAction(
  '[Figures] Remove Figure',
  props<{ figureId: string }>()
);

export const updateFigureTitle = createAction(
  '[Figures] Update Figure Title',
  props<{ figureId: string; title: string }>()
);

export const reorderFigures = createAction(
  '[Figures] Reorder Figures',
  props<{ figureOrder: string[] }>()
);

// Load Figures (from session)
export const loadFigures = createAction(
  '[Figures] Load Figures',
  props<{ figures: Figure[] }>()
);

// Clear All
export const clearAllFigures = createAction(
  '[Figures] Clear All Figures'
);

// Error Handling
export const setFiguresError = createAction(
  '[Figures] Set Error',
  props<{ error: string }>()
);

export const clearFiguresError = createAction(
  '[Figures] Clear Error'
);

// Loading State
export const setFiguresLoading = createAction(
  '[Figures] Set Loading',
  props<{ loading: boolean }>()
);
