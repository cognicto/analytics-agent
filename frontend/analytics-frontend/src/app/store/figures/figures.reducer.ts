import { createReducer, on } from '@ngrx/store';
import { initialFiguresState, FiguresState } from './figures.state';
import * as FiguresActions from './figures.actions';
import { defaultFigureLayout } from '../../models';

export const figuresReducer = createReducer(
  initialFiguresState,

  // Create Figure
  on(FiguresActions.createFigureSuccess, (state, { figure }): FiguresState => ({
    ...state,
    figures: { ...state.figures, [figure.id]: figure },
    figureOrder: [...state.figureOrder, figure.id],
    activeFigureId: figure.id
  })),

  // Add Series
  on(FiguresActions.addSeriesSuccess, (state, { figureId, series }): FiguresState => {
    const figure = state.figures[figureId];
    if (!figure) return state;

    return {
      ...state,
      figures: {
        ...state.figures,
        [figureId]: {
          ...figure,
          series: { ...figure.series, [series.id]: series },
          seriesOrder: [...figure.seriesOrder, series.id]
        }
      }
    };
  }),

  // Update Series Data
  on(FiguresActions.updateSeriesData, (state, { figureId, seriesId, data }): FiguresState => {
    const figure = state.figures[figureId];
    if (!figure || !figure.series[seriesId]) return state;

    return {
      ...state,
      figures: {
        ...state.figures,
        [figureId]: {
          ...figure,
          series: {
            ...figure.series,
            [seriesId]: { ...figure.series[seriesId], data }
          }
        }
      }
    };
  }),

  // Remove Series
  on(FiguresActions.removeSeries, (state, { figureId, seriesId }): FiguresState => {
    const figure = state.figures[figureId];
    if (!figure) return state;

    const { [seriesId]: removed, ...remainingSeries } = figure.series;
    return {
      ...state,
      figures: {
        ...state.figures,
        [figureId]: {
          ...figure,
          series: remainingSeries,
          seriesOrder: figure.seriesOrder.filter(id => id !== seriesId)
        }
      }
    };
  }),

  // Toggle Series Visibility
  on(FiguresActions.toggleSeriesVisibility, (state, { figureId, seriesId }): FiguresState => {
    const figure = state.figures[figureId];
    if (!figure || !figure.series[seriesId]) return state;

    return {
      ...state,
      figures: {
        ...state.figures,
        [figureId]: {
          ...figure,
          series: {
            ...figure.series,
            [seriesId]: {
              ...figure.series[seriesId],
              visible: !figure.series[seriesId].visible
            }
          }
        }
      }
    };
  }),

  // Add Annotation
  on(FiguresActions.addAnnotation, (state, { figureId, annotation }): FiguresState => {
    const figure = state.figures[figureId];
    if (!figure) return state;

    return {
      ...state,
      figures: {
        ...state.figures,
        [figureId]: {
          ...figure,
          annotations: [...figure.annotations, annotation]
        }
      }
    };
  }),

  // Remove Annotation
  on(FiguresActions.removeAnnotation, (state, { figureId, annotationId }): FiguresState => {
    const figure = state.figures[figureId];
    if (!figure) return state;

    return {
      ...state,
      figures: {
        ...state.figures,
        [figureId]: {
          ...figure,
          annotations: figure.annotations.filter(a => a.id !== annotationId)
        }
      }
    };
  }),

  // Update Annotation
  on(FiguresActions.updateAnnotation, (state, { figureId, annotationId, text }): FiguresState => {
    const figure = state.figures[figureId];
    if (!figure) return state;

    return {
      ...state,
      figures: {
        ...state.figures,
        [figureId]: {
          ...figure,
          annotations: figure.annotations.map(a =>
            a.id === annotationId ? { ...a, text } : a
          )
        }
      }
    };
  }),

  // Set Series Visibility
  on(FiguresActions.setSeriesVisibility, (state, { figureId, seriesId, visible }): FiguresState => {
    const figure = state.figures[figureId];
    if (!figure || !figure.series[seriesId]) return state;

    return {
      ...state,
      figures: {
        ...state.figures,
        [figureId]: {
          ...figure,
          series: {
            ...figure.series,
            [seriesId]: {
              ...figure.series[seriesId],
              visible
            }
          }
        }
      }
    };
  }),

  // Add Cursor
  on(FiguresActions.addCursor, (state, { figureId, cursor }): FiguresState => {
    const figure = state.figures[figureId];
    if (!figure) return state;

    return {
      ...state,
      figures: {
        ...state.figures,
        [figureId]: {
          ...figure,
          cursors: [...figure.cursors, cursor]
        }
      }
    };
  }),

  // Update Cursor Position
  on(FiguresActions.updateCursorPosition, (state, { figureId, cursorId, time }): FiguresState => {
    const figure = state.figures[figureId];
    if (!figure) return state;

    return {
      ...state,
      figures: {
        ...state.figures,
        [figureId]: {
          ...figure,
          cursors: figure.cursors.map(c =>
            c.id === cursorId ? { ...c, time } : c
          )
        }
      }
    };
  }),

  // Remove Cursor
  on(FiguresActions.removeCursor, (state, { figureId, cursorId }): FiguresState => {
    const figure = state.figures[figureId];
    if (!figure) return state;

    return {
      ...state,
      figures: {
        ...state.figures,
        [figureId]: {
          ...figure,
          cursors: figure.cursors.filter(c => c.id !== cursorId)
        }
      }
    };
  }),

  // Set Active Figure
  on(FiguresActions.setActiveFigure, (state, { figureId }): FiguresState => ({
    ...state,
    activeFigureId: figureId
  })),

  // Remove Figure
  on(FiguresActions.removeFigure, (state, { figureId }): FiguresState => {
    const { [figureId]: removed, ...remainingFigures } = state.figures;
    const newOrder = state.figureOrder.filter(id => id !== figureId);

    return {
      ...state,
      figures: remainingFigures,
      figureOrder: newOrder,
      activeFigureId: state.activeFigureId === figureId
        ? (newOrder[0] ?? null)
        : state.activeFigureId
    };
  }),

  // Update Figure Title
  on(FiguresActions.updateFigureTitle, (state, { figureId, title }): FiguresState => {
    const figure = state.figures[figureId];
    if (!figure) return state;

    return {
      ...state,
      figures: {
        ...state.figures,
        [figureId]: { ...figure, title }
      }
    };
  }),

  // Reorder Figures
  on(FiguresActions.reorderFigures, (state, { figureOrder }): FiguresState => ({
    ...state,
    figureOrder
  })),

  // Load Figures (from session)
  on(FiguresActions.loadFigures, (state, { figures }): FiguresState => {
    const figuresMap: { [id: string]: typeof figures[0] } = {};
    const figureOrder: string[] = [];

    figures.forEach(figure => {
      figuresMap[figure.id] = figure;
      figureOrder.push(figure.id);
    });

    return {
      ...state,
      figures: figuresMap,
      figureOrder,
      activeFigureId: figureOrder[0] ?? null
    };
  }),

  // Clear All
  on(FiguresActions.clearAllFigures, (): FiguresState => initialFiguresState),

  // Error Handling
  on(FiguresActions.setFiguresError, (state, { error }): FiguresState => ({
    ...state,
    error,
    loading: false
  })),

  on(FiguresActions.clearFiguresError, (state): FiguresState => ({
    ...state,
    error: null
  })),

  // Loading State
  on(FiguresActions.setFiguresLoading, (state, { loading }): FiguresState => ({
    ...state,
    loading
  }))
);
