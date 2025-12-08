import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Store } from '@ngrx/store';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';

import {
  AppState,
  SensorsActions,
  TimeRangeActions,
  selectAllSensors,
  selectAllAssets,
  selectSelectedAssetId,
  selectTimeRange,
  selectRelativeTimeValue,
  selectSyncEnabled
} from '../../../../store';
import { RELATIVE_TIME_OPTIONS, RelativeTimeValue } from '../../../../models';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatExpansionModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatSelectModule,
    MatFormFieldModule,
    MatChipsModule,
    MatTooltipModule,
    MatDividerModule
  ],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss'
})
export class SidebarComponent implements OnInit {
  private store = inject(Store<AppState>);

  sensors$ = this.store.select(selectAllSensors);
  assets$ = this.store.select(selectAllAssets);
  selectedAssetId$ = this.store.select(selectSelectedAssetId);
  timeRange$ = this.store.select(selectTimeRange);
  relativeTimeValue$ = this.store.select(selectRelativeTimeValue);
  syncEnabled$ = this.store.select(selectSyncEnabled);

  relativeTimeOptions = RELATIVE_TIME_OPTIONS;
  currentAssetId: string | null = null;

  constructor() {
    this.selectedAssetId$.subscribe(id => this.currentAssetId = id);
  }

  ngOnInit(): void {
    this.store.dispatch(SensorsActions.loadSensors({}));
    this.store.dispatch(SensorsActions.loadAssets());
  }

  onAssetSelect(assetId: string | null): void {
    this.store.dispatch(SensorsActions.selectAsset({ assetId }));
    this.store.dispatch(SensorsActions.loadSensors({ assetId: assetId ?? undefined }));
  }

  onTimeRangeSelect(value: RelativeTimeValue): void {
    this.store.dispatch(TimeRangeActions.setRelativeTimeRange({ relativeValue: value }));
  }

  onToggleSync(): void {
    this.store.dispatch(TimeRangeActions.toggleSyncEnabled());
  }

  onSensorClick(sensorName: string, assetId: string | null): void {
    // This would typically open a dialog or dispatch an action to add the sensor to a figure
    console.log('Sensor clicked:', sensorName, 'for asset:', assetId);
  }
}
