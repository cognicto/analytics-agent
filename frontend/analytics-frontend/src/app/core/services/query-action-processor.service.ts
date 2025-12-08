import { Injectable, inject } from '@angular/core';
import { Store } from '@ngrx/store';

import { AppState } from '../../store/app.state';
import * as FiguresActions from '../../store/figures/figures.actions';
import * as TimeRangeActions from '../../store/time-range/time-range.actions';
import * as SessionActions from '../../store/session/session.actions';
import * as SensorsActions from '../../store/sensors/sensors.actions';
import {
  QueryAction,
  Series,
  Annotation,
  Cursor,
  getNextColor,
  defaultAnnotationColor,
  defaultAnnotationFontSize,
  defaultCursorColor
} from '../../models';

@Injectable({
  providedIn: 'root'
})
export class QueryActionProcessorService {
  private store = inject(Store<AppState>);

  processActions(actions: QueryAction[]): void {
    if (!actions || actions.length === 0) {
      return;
    }

    for (const action of actions) {
      this.processAction(action);
    }
  }

  private processAction(action: QueryAction): void {
    switch (action.type) {
      case 'create_figure':
        this.handleCreateFigure(action);
        break;

      case 'display_series':
        this.handleDisplaySeries(action);
        break;

      case 'add_derived_series':
        this.handleAddDerivedSeries(action);
        break;

      case 'add_annotation':
        this.handleAddAnnotation(action);
        break;

      case 'add_cursor':
        this.handleAddCursor(action);
        break;

      case 'show_cursor_delta':
        this.handleShowCursorDelta(action);
        break;

      case 'set_time_range':
        this.handleSetTimeRange(action);
        break;

      case 'save_session':
        this.handleSaveSession(action);
        break;

      case 'load_session':
        this.handleLoadSession(action);
        break;

      case 'remove_series':
        this.handleRemoveSeries(action);
        break;

      case 'remove_figure':
        this.handleRemoveFigure(action);
        break;

      case 'list_sensors':
        this.handleListSensors();
        break;

      case 'list_assets':
        this.handleListAssets();
        break;

      case 'list_sessions':
        this.handleListSessions();
        break;

      default:
        console.warn(`Unknown action type: ${(action as QueryAction).type}`);
    }
  }

  private handleCreateFigure(action: QueryAction): void {
    this.store.dispatch(FiguresActions.createFigure({
      title: action.series?.name || 'New Figure'
    }));
  }

  private handleDisplaySeries(action: QueryAction): void {
    if (!action.figureId || !action.series) {
      console.warn('display_series action missing figureId or series');
      return;
    }

    const series: Series = {
      id: action.series.id || `series_${Date.now()}`,
      name: action.series.name,
      sensorName: action.series.name,
      assetId: 'default',
      seriesType: 'raw',
      color: getNextColor([]),
      lineStyle: 'solid',
      visible: true,
      data: action.series.data || []
    };

    this.store.dispatch(FiguresActions.addSeries({
      figureId: action.figureId,
      series
    }));
  }

  private handleAddDerivedSeries(action: QueryAction): void {
    if (!action.figureId || !action.series) {
      console.warn('add_derived_series action missing figureId or series');
      return;
    }

    const series: Series = {
      id: action.series.id || `derived_${Date.now()}`,
      name: action.series.name,
      sensorName: null,
      assetId: 'default',
      seriesType: 'derived',
      color: getNextColor([]),
      lineStyle: 'solid',
      visible: true,
      data: action.series.data || []
    };

    this.store.dispatch(FiguresActions.addSeries({
      figureId: action.figureId,
      series
    }));
  }

  private handleAddAnnotation(action: QueryAction): void {
    if (!action.figureId || !action.annotation) {
      console.warn('add_annotation action missing figureId or annotation');
      return;
    }

    const annotation: Annotation = {
      id: action.annotation.id || `ann_${Date.now()}`,
      figureId: action.figureId,
      time: action.annotation.time,
      text: action.annotation.text,
      color: defaultAnnotationColor,
      fontSize: defaultAnnotationFontSize,
      arrowVisible: true,
      createdAt: new Date().toISOString()
    };

    this.store.dispatch(FiguresActions.addAnnotation({
      figureId: action.figureId,
      annotation
    }));
  }

  private handleAddCursor(action: QueryAction): void {
    if (!action.figureId || !action.cursor) {
      console.warn('add_cursor action missing figureId or cursor');
      return;
    }

    const cursor: Cursor = {
      id: action.cursor.id || `cursor_${Date.now()}`,
      figureId: action.figureId,
      name: action.cursor.name,
      time: action.cursor.time,
      color: defaultCursorColor,
      lineStyle: 'dashed',
      createdAt: new Date().toISOString()
    };

    this.store.dispatch(FiguresActions.addCursor({
      figureId: action.figureId,
      cursor
    }));
  }

  private handleShowCursorDelta(action: QueryAction): void {
    if (!action.figureId || !action.cursorDelta) {
      console.warn('show_cursor_delta action missing figureId or cursorDelta');
      return;
    }

    // The cursor delta information is typically displayed in the UI
    // The actual delta calculation happens in the figures effect or selector
    // Here we just need to ensure both cursors exist
    console.log('Cursor delta:', action.cursorDelta);
  }

  private handleSetTimeRange(action: QueryAction): void {
    if (!action.timeRange) {
      console.warn('set_time_range action missing timeRange');
      return;
    }

    this.store.dispatch(TimeRangeActions.setTimeRange({
      start: action.timeRange.start,
      end: action.timeRange.end
    }));
  }

  private handleSaveSession(action: QueryAction): void {
    if (!action.session) {
      console.warn('save_session action missing session');
      return;
    }

    this.store.dispatch(SessionActions.saveSession({
      name: action.session.name
    }));
  }

  private handleLoadSession(action: QueryAction): void {
    if (!action.session) {
      console.warn('load_session action missing session');
      return;
    }

    if (action.session.id) {
      this.store.dispatch(SessionActions.loadSession({
        sessionId: action.session.id
      }));
    } else if (action.session.name) {
      this.store.dispatch(SessionActions.loadSessionByName({
        sessionName: action.session.name
      }));
    }
  }

  private handleRemoveSeries(action: QueryAction): void {
    if (!action.figureId || !action.series) {
      console.warn('remove_series action missing figureId or series');
      return;
    }

    this.store.dispatch(FiguresActions.removeSeries({
      figureId: action.figureId,
      seriesId: action.series.id
    }));
  }

  private handleRemoveFigure(action: QueryAction): void {
    if (!action.figureId) {
      console.warn('remove_figure action missing figureId');
      return;
    }

    this.store.dispatch(FiguresActions.removeFigure({
      figureId: action.figureId
    }));
  }

  private handleListSensors(): void {
    this.store.dispatch(SensorsActions.loadSensors({}));
  }

  private handleListAssets(): void {
    this.store.dispatch(SensorsActions.loadAssets());
  }

  private handleListSessions(): void {
    this.store.dispatch(SessionActions.loadSessions());
  }
}