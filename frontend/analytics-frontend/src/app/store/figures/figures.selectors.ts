import { createFeatureSelector, createSelector } from '@ngrx/store';
import { FiguresState } from './figures.state';

export const selectFiguresState = createFeatureSelector<FiguresState>('figures');

export const selectAllFigures = createSelector(
  selectFiguresState,
  (state) => state.figureOrder.map(id => state.figures[id]).filter(Boolean)
);

export const selectFiguresMap = createSelector(
  selectFiguresState,
  (state) => state.figures
);

export const selectFigureOrder = createSelector(
  selectFiguresState,
  (state) => state.figureOrder
);

export const selectActiveFigureId = createSelector(
  selectFiguresState,
  (state) => state.activeFigureId
);

export const selectActiveFigure = createSelector(
  selectFiguresState,
  (state) => state.activeFigureId ? state.figures[state.activeFigureId] : null
);

export const selectFigureById = (figureId: string) => createSelector(
  selectFiguresState,
  (state) => state.figures[figureId]
);

export const selectSeriesByFigure = (figureId: string) => createSelector(
  selectFigureById(figureId),
  (figure) => figure ? figure.seriesOrder.map(id => figure.series[id]).filter(Boolean) : []
);

export const selectAnnotationsByFigure = (figureId: string) => createSelector(
  selectFigureById(figureId),
  (figure) => figure?.annotations ?? []
);

export const selectCursorsByFigure = (figureId: string) => createSelector(
  selectFigureById(figureId),
  (figure) => figure?.cursors ?? []
);

export const selectFiguresLoading = createSelector(
  selectFiguresState,
  (state) => state.loading
);

export const selectFiguresError = createSelector(
  selectFiguresState,
  (state) => state.error
);

export const selectFigureCount = createSelector(
  selectFiguresState,
  (state) => state.figureOrder.length
);

export const selectHasFigures = createSelector(
  selectFigureCount,
  (count) => count > 0
);
