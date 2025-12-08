import {
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  SimpleChanges,
  ViewChild,
  AfterViewInit,
  Output,
  EventEmitter
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import * as Plotly from 'plotly.js-dist-min';

import { Series, Annotation, Cursor, FigureLayout, TimeRange } from '../../../../models';

@Component({
  selector: 'app-time-series-chart',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './time-series-chart.component.html',
  styleUrl: './time-series-chart.component.scss'
})
export class TimeSeriesChartComponent implements OnInit, AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('chartContainer', { static: true }) chartContainer!: ElementRef<HTMLDivElement>;

  @Input() figureId!: string;
  @Input() series: Series[] = [];
  @Input() annotations: Annotation[] = [];
  @Input() cursors: Cursor[] = [];
  @Input() timeRange!: TimeRange;
  @Input() layout!: FigureLayout;

  @Output() timeRangeChange = new EventEmitter<{ start: string; end: string }>();
  @Output() cursorMove = new EventEmitter<{ cursorId: string; time: string }>();

  private chartInitialized = false;
  private resizeObserver!: ResizeObserver;

  ngOnInit(): void {
    this.setupResizeObserver();
  }

  ngAfterViewInit(): void {
    this.initChart();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (this.chartInitialized) {
      if (changes['series'] || changes['annotations'] || changes['cursors']) {
        this.updateChart();
      }
      if (changes['timeRange']) {
        this.updateTimeRange();
      }
    }
  }

  ngOnDestroy(): void {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
    Plotly.purge(this.chartContainer.nativeElement);
  }

  private setupResizeObserver(): void {
    this.resizeObserver = new ResizeObserver(() => {
      if (this.chartInitialized) {
        Plotly.Plots.resize(this.chartContainer.nativeElement);
      }
    });
    this.resizeObserver.observe(this.chartContainer.nativeElement);
  }

  private async initChart(): Promise<void> {
    const traces = this.buildTraces();
    const layout = this.buildLayout();
    const config = this.buildConfig();

    await Plotly.newPlot(
      this.chartContainer.nativeElement,
      traces,
      layout,
      config
    );

    this.setupEventListeners();
    this.chartInitialized = true;
  }

  private buildTraces(): Plotly.Data[] {
    const traces: Plotly.Data[] = [];

    // Add series traces
    for (const s of this.series) {
      if (!s.visible) continue;

      traces.push({
        x: s.data.map(d => d.time),
        y: s.data.map(d => d.value),
        type: 'scatter',
        mode: 'lines',
        name: s.name,
        line: {
          color: s.color,
          width: 2,
          dash: s.lineStyle === 'dashed' ? 'dash' : s.lineStyle === 'dotted' ? 'dot' : 'solid'
        },
        hovertemplate: '%{y:.2f}<br>%{x}<extra></extra>'
      });
    }

    return traces;
  }

  private buildLayout(): Partial<Plotly.Layout> {
    const layout: Partial<Plotly.Layout> = {
      autosize: true,
      margin: this.layout?.margin || { t: 20, r: 20, b: 50, l: 60 },
      xaxis: {
        title: { text: this.layout?.xAxisLabel || 'Time' },
        type: 'date',
        rangeslider: { visible: false },
        range: this.timeRange ? [this.timeRange.start, this.timeRange.end] : undefined,
        gridcolor: '#e0e0e0',
        linecolor: '#e0e0e0'
      },
      yaxis: {
        title: { text: this.layout?.yAxisLabel || 'Value' },
        gridcolor: '#e0e0e0',
        linecolor: '#e0e0e0',
        zeroline: false
      },
      showlegend: false,
      hovermode: 'x unified',
      dragmode: 'zoom',
      annotations: this.buildAnnotations(),
      shapes: this.buildCursorShapes(),
      paper_bgcolor: 'transparent',
      plot_bgcolor: 'transparent'
    };

    return layout;
  }

  private buildAnnotations(): Partial<Plotly.Annotations>[] {
    return this.annotations.map(ann => ({
      x: ann.time,
      y: ann.yPosition ?? 1,
      yref: ann.yPosition ? 'y' : 'paper' as Plotly.YAxisName,
      text: ann.text,
      showarrow: ann.arrowVisible,
      arrowhead: 2,
      arrowsize: 1,
      arrowwidth: 2,
      arrowcolor: ann.color,
      font: {
        size: ann.fontSize,
        color: ann.color
      },
      bgcolor: 'white',
      bordercolor: ann.color,
      borderwidth: 1,
      borderpad: 4
    }));
  }

  private buildCursorShapes(): Partial<Plotly.Shape>[] {
    return this.cursors.map(cursor => ({
      type: 'line' as const,
      x0: cursor.time,
      x1: cursor.time,
      y0: 0,
      y1: 1,
      yref: 'paper' as Plotly.YAxisName,
      line: {
        color: cursor.color,
        width: 2,
        dash: cursor.lineStyle === 'dashed' ? 'dash' : cursor.lineStyle === 'dotted' ? 'dot' : 'solid'
      }
    }));
  }

  private buildConfig(): Partial<Plotly.Config> {
    return {
      responsive: true,
      displayModeBar: true,
      modeBarButtonsToRemove: [
        'select2d',
        'lasso2d',
        'autoScale2d'
      ],
      displaylogo: false,
      scrollZoom: true
    };
  }

  private setupEventListeners(): void {
    const element = this.chartContainer.nativeElement as any;

    // Handle zoom/pan events
    element.on('plotly_relayout', (eventData: any) => {
      if (eventData['xaxis.range[0]'] && eventData['xaxis.range[1]']) {
        this.timeRangeChange.emit({
          start: eventData['xaxis.range[0]'],
          end: eventData['xaxis.range[1]']
        });
      }
    });

    // Handle double-click to reset zoom
    element.on('plotly_doubleclick', () => {
      if (this.timeRange) {
        this.updateTimeRange();
      }
    });
  }

  private async updateChart(): Promise<void> {
    const traces = this.buildTraces();
    const layout = this.buildLayout();

    await Plotly.react(
      this.chartContainer.nativeElement,
      traces,
      layout
    );
  }

  private async updateTimeRange(): Promise<void> {
    if (!this.timeRange) return;

    await Plotly.relayout(this.chartContainer.nativeElement, {
      'xaxis.range': [this.timeRange.start, this.timeRange.end]
    });
  }
}
