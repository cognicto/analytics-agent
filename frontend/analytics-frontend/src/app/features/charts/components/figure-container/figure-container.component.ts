import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Store } from '@ngrx/store';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { MatTabsModule } from '@angular/material/tabs';

import { Figure, Annotation, Cursor, Series } from '../../../../models';
import { AppState, FiguresActions, selectTimeRange } from '../../../../store';
import { TimeSeriesChartComponent } from '../time-series-chart/time-series-chart.component';
import { LegendPanelComponent } from '../legend-panel/legend-panel.component';
import { AnnotationPanelComponent } from '../annotation-panel/annotation-panel.component';
import { CursorPanelComponent } from '../cursor-panel/cursor-panel.component';

@Component({
  selector: 'app-figure-container',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
    MatTooltipModule,
    MatDividerModule,
    MatTabsModule,
    TimeSeriesChartComponent,
    LegendPanelComponent,
    AnnotationPanelComponent,
    CursorPanelComponent
  ],
  templateUrl: './figure-container.component.html',
  styleUrl: './figure-container.component.scss'
})
export class FigureContainerComponent {
  private store = inject(Store<AppState>);

  @Input() figure!: Figure;
  @Output() remove = new EventEmitter<void>();

  timeRange$ = this.store.select(selectTimeRange);
  panelOpen = false;

  onRemove(): void {
    this.remove.emit();
  }

  onEditTitle(): void {
    const newTitle = prompt('Enter new title:', this.figure.title);
    if (newTitle && newTitle !== this.figure.title) {
      this.store.dispatch(FiguresActions.updateFigureTitle({
        figureId: this.figure.id,
        title: newTitle
      }));
    }
  }

  togglePanel(): void {
    this.panelOpen = !this.panelOpen;
  }

  onTimeRangeChange(range: { start: string; end: string }): void {
    console.log('Time range changed:', range);
  }

  // Series actions
  onToggleSeriesVisibility(event: { seriesId: string; visible: boolean }): void {
    this.store.dispatch(FiguresActions.setSeriesVisibility({
      figureId: this.figure.id,
      seriesId: event.seriesId,
      visible: event.visible
    }));
  }

  onRemoveSeries(seriesId: string): void {
    this.store.dispatch(FiguresActions.removeSeries({
      figureId: this.figure.id,
      seriesId
    }));
  }

  onAddDerivedSeries(series: Series): void {
    this.store.dispatch(FiguresActions.addSeries({
      figureId: this.figure.id,
      series
    }));
  }

  // Annotation actions
  onAddAnnotation(event: { time: string; text: string }): void {
    const annotation: Annotation = {
      id: `ann_${Date.now()}`,
      figureId: this.figure.id,
      time: event.time,
      text: event.text,
      color: '#FF6B6B',
      fontSize: 12,
      arrowVisible: true,
      createdAt: new Date().toISOString()
    };
    this.store.dispatch(FiguresActions.addAnnotation({
      figureId: this.figure.id,
      annotation
    }));
  }

  onRemoveAnnotation(annotationId: string): void {
    this.store.dispatch(FiguresActions.removeAnnotation({
      figureId: this.figure.id,
      annotationId
    }));
  }

  onUpdateAnnotation(event: { id: string; text: string }): void {
    this.store.dispatch(FiguresActions.updateAnnotation({
      figureId: this.figure.id,
      annotationId: event.id,
      text: event.text
    }));
  }

  // Cursor actions
  onAddCursor(event: { name: string; time: string }): void {
    const cursor: Cursor = {
      id: `cursor_${Date.now()}`,
      figureId: this.figure.id,
      name: event.name,
      time: event.time,
      color: '#4ECDC4',
      lineStyle: 'dashed',
      createdAt: new Date().toISOString()
    };
    this.store.dispatch(FiguresActions.addCursor({
      figureId: this.figure.id,
      cursor
    }));
  }

  onRemoveCursor(cursorId: string): void {
    this.store.dispatch(FiguresActions.removeCursor({
      figureId: this.figure.id,
      cursorId
    }));
  }

  onUpdateCursor(event: { id: string; time: string }): void {
    this.store.dispatch(FiguresActions.updateCursorPosition({
      figureId: this.figure.id,
      cursorId: event.id,
      time: event.time
    }));
  }

  get seriesList() {
    return this.figure.seriesOrder.map(id => this.figure.series[id]).filter(Boolean);
  }
}
