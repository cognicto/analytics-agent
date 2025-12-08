import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatExpansionModule } from '@angular/material/expansion';

import { Series, TransformFunction, CHART_COLORS, DataPoint } from '../../../../models';

@Component({
  selector: 'app-legend-panel',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatIconModule,
    MatButtonModule,
    MatCheckboxModule,
    MatTooltipModule,
    MatSelectModule,
    MatFormFieldModule,
    MatInputModule,
    MatExpansionModule
  ],
  templateUrl: './legend-panel.component.html',
  styleUrl: './legend-panel.component.scss'
})
export class LegendPanelComponent {
  @Input() series: Series[] = [];
  @Input() figureId!: string;

  @Output() toggleVisibility = new EventEmitter<{ seriesId: string; visible: boolean }>();
  @Output() removeSeries = new EventEmitter<string>();
  @Output() addDerivedSeries = new EventEmitter<Series>();

  showAddDerived = false;
  derivedForm = {
    function: 'difference' as TransformFunction,
    series1Id: '',
    series2Id: '',
    name: '',
    windowSize: 10
  };

  transformFunctions: { value: TransformFunction; label: string; requiresTwo: boolean }[] = [
    { value: 'difference', label: 'Difference (A - B)', requiresTwo: true },
    { value: 'ratio', label: 'Ratio (A / B)', requiresTwo: true },
    { value: 'moving_avg', label: 'Moving Average', requiresTwo: false },
    { value: 'moving_std', label: 'Moving Std Dev', requiresTwo: false },
    { value: 'normalize', label: 'Normalize (0-1)', requiresTwo: false },
    { value: 'rate_of_change', label: 'Rate of Change', requiresTwo: false },
    { value: 'cumulative_sum', label: 'Cumulative Sum', requiresTwo: false },
    { value: 'delta', label: 'Point-to-Point Delta', requiresTwo: false }
  ];

  get requiresSecondSeries(): boolean {
    const fn = this.transformFunctions.find(f => f.value === this.derivedForm.function);
    return fn?.requiresTwo ?? false;
  }

  get requiresWindowSize(): boolean {
    return ['moving_avg', 'moving_std'].includes(this.derivedForm.function);
  }

  onToggleVisibility(series: Series): void {
    this.toggleVisibility.emit({
      seriesId: series.id,
      visible: !series.visible
    });
  }

  onRemove(seriesId: string): void {
    this.removeSeries.emit(seriesId);
  }

  onCreateDerived(): void {
    const series1 = this.series.find(s => s.id === this.derivedForm.series1Id);
    if (!series1) return;

    const series2 = this.requiresSecondSeries
      ? this.series.find(s => s.id === this.derivedForm.series2Id)
      : null;

    if (this.requiresSecondSeries && !series2) return;

    // Calculate derived data
    const derivedData = this.calculateDerivedData(
      series1.data,
      series2?.data || null,
      this.derivedForm.function,
      this.derivedForm.windowSize
    );

    const usedColors = this.series.map(s => s.color);
    const color = CHART_COLORS.find(c => !usedColors.includes(c)) || CHART_COLORS[0];

    const derivedSeries: Series = {
      id: `derived_${Date.now()}`,
      name: this.derivedForm.name || `${this.derivedForm.function}(${series1.name}${series2 ? ', ' + series2.name : ''})`,
      sensorName: series1.sensorName,
      sensorName2: series2?.sensorName,
      assetId: series1.assetId,
      seriesType: 'derived',
      transformFunction: this.derivedForm.function,
      transformParams: this.requiresWindowSize ? { windowSize: this.derivedForm.windowSize } : undefined,
      color,
      lineStyle: 'dashed',
      visible: true,
      data: derivedData
    };

    this.addDerivedSeries.emit(derivedSeries);
    this.resetDerivedForm();
  }

  private calculateDerivedData(
    data1: DataPoint[],
    data2: DataPoint[] | null,
    fn: TransformFunction,
    windowSize: number
  ): DataPoint[] {
    switch (fn) {
      case 'difference':
        return this.calculateDifference(data1, data2!);
      case 'ratio':
        return this.calculateRatio(data1, data2!);
      case 'moving_avg':
        return this.calculateMovingAvg(data1, windowSize);
      case 'moving_std':
        return this.calculateMovingStd(data1, windowSize);
      case 'normalize':
        return this.calculateNormalize(data1);
      case 'rate_of_change':
        return this.calculateRateOfChange(data1);
      case 'cumulative_sum':
        return this.calculateCumulativeSum(data1);
      case 'delta':
        return this.calculateDelta(data1);
      default:
        return data1;
    }
  }

  private calculateDifference(data1: DataPoint[], data2: DataPoint[]): DataPoint[] {
    const result: DataPoint[] = [];
    const data2Map = new Map(data2.map(d => [d.time, d.value]));

    for (const point of data1) {
      const value2 = data2Map.get(point.time);
      if (value2 !== undefined) {
        result.push({ time: point.time, value: point.value - value2 });
      }
    }
    return result;
  }

  private calculateRatio(data1: DataPoint[], data2: DataPoint[]): DataPoint[] {
    const result: DataPoint[] = [];
    const data2Map = new Map(data2.map(d => [d.time, d.value]));

    for (const point of data1) {
      const value2 = data2Map.get(point.time);
      if (value2 !== undefined && value2 !== 0) {
        result.push({ time: point.time, value: point.value / value2 });
      }
    }
    return result;
  }

  private calculateMovingAvg(data: DataPoint[], windowSize: number): DataPoint[] {
    const result: DataPoint[] = [];
    for (let i = 0; i < data.length; i++) {
      const start = Math.max(0, i - windowSize + 1);
      const window = data.slice(start, i + 1);
      const avg = window.reduce((sum, p) => sum + p.value, 0) / window.length;
      result.push({ time: data[i].time, value: avg });
    }
    return result;
  }

  private calculateMovingStd(data: DataPoint[], windowSize: number): DataPoint[] {
    const result: DataPoint[] = [];
    for (let i = 0; i < data.length; i++) {
      const start = Math.max(0, i - windowSize + 1);
      const window = data.slice(start, i + 1);
      const avg = window.reduce((sum, p) => sum + p.value, 0) / window.length;
      const variance = window.reduce((sum, p) => sum + Math.pow(p.value - avg, 2), 0) / window.length;
      result.push({ time: data[i].time, value: Math.sqrt(variance) });
    }
    return result;
  }

  private calculateNormalize(data: DataPoint[]): DataPoint[] {
    const values = data.map(d => d.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;

    return data.map(d => ({
      time: d.time,
      value: (d.value - min) / range
    }));
  }

  private calculateRateOfChange(data: DataPoint[]): DataPoint[] {
    const result: DataPoint[] = [];
    for (let i = 1; i < data.length; i++) {
      const prev = data[i - 1].value;
      const curr = data[i].value;
      const roc = prev !== 0 ? ((curr - prev) / prev) * 100 : 0;
      result.push({ time: data[i].time, value: roc });
    }
    return result;
  }

  private calculateCumulativeSum(data: DataPoint[]): DataPoint[] {
    let sum = 0;
    return data.map(d => {
      sum += d.value;
      return { time: d.time, value: sum };
    });
  }

  private calculateDelta(data: DataPoint[]): DataPoint[] {
    const result: DataPoint[] = [];
    for (let i = 1; i < data.length; i++) {
      result.push({
        time: data[i].time,
        value: data[i].value - data[i - 1].value
      });
    }
    return result;
  }

  resetDerivedForm(): void {
    this.showAddDerived = false;
    this.derivedForm = {
      function: 'difference',
      series1Id: '',
      series2Id: '',
      name: '',
      windowSize: 10
    };
  }

  getSeriesIcon(type: string): string {
    switch (type) {
      case 'derived':
        return 'functions';
      case 'raw':
      default:
        return 'show_chart';
    }
  }
}
