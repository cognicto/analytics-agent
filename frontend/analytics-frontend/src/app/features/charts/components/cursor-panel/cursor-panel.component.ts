import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatListModule } from '@angular/material/list';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';

import { Cursor, CursorDelta } from '../../../../models';

@Component({
  selector: 'app-cursor-panel',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatIconModule,
    MatButtonModule,
    MatInputModule,
    MatFormFieldModule,
    MatListModule,
    MatTooltipModule,
    MatChipsModule
  ],
  templateUrl: './cursor-panel.component.html',
  styleUrl: './cursor-panel.component.scss'
})
export class CursorPanelComponent {
  @Input() cursors: Cursor[] = [];
  @Input() figureId!: string;

  @Output() addCursor = new EventEmitter<{ name: string; time: string }>();
  @Output() removeCursor = new EventEmitter<string>();
  @Output() updateCursor = new EventEmitter<{ id: string; time: string }>();
  @Output() calculateDelta = new EventEmitter<{ cursor1Id: string; cursor2Id: string }>();

  newCursorName = '';
  newCursorTime = '';
  selectedCursors: string[] = [];
  delta: CursorDelta | null = null;

  private cursorColors = ['#4ECDC4', '#FF6B6B', '#45B7D1', '#96CEB4', '#FFEAA7'];

  onAdd(): void {
    if (this.newCursorName.trim() && this.newCursorTime) {
      this.addCursor.emit({
        name: this.newCursorName.trim(),
        time: this.newCursorTime
      });
      this.newCursorName = '';
      this.newCursorTime = '';
    }
  }

  onRemove(id: string): void {
    this.removeCursor.emit(id);
    this.selectedCursors = this.selectedCursors.filter(c => c !== id);
    if (this.selectedCursors.length < 2) {
      this.delta = null;
    }
  }

  onTimeChange(cursor: Cursor, event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.value) {
      this.updateCursor.emit({
        id: cursor.id,
        time: input.value
      });
    }
  }

  toggleCursorSelection(cursorId: string): void {
    const index = this.selectedCursors.indexOf(cursorId);
    if (index === -1) {
      if (this.selectedCursors.length < 2) {
        this.selectedCursors.push(cursorId);
      } else {
        this.selectedCursors = [this.selectedCursors[1], cursorId];
      }
    } else {
      this.selectedCursors.splice(index, 1);
    }

    if (this.selectedCursors.length === 2) {
      this.onCalculateDelta();
    } else {
      this.delta = null;
    }
  }

  onCalculateDelta(): void {
    if (this.selectedCursors.length === 2) {
      const cursor1 = this.cursors.find(c => c.id === this.selectedCursors[0]);
      const cursor2 = this.cursors.find(c => c.id === this.selectedCursors[1]);

      if (cursor1 && cursor2) {
        const time1 = new Date(cursor1.time).getTime();
        const time2 = new Date(cursor2.time).getTime();
        const deltaMs = time2 - time1;

        this.delta = {
          cursor1: cursor1.id,
          cursor2: cursor2.id,
          timeDelta: deltaMs,
          timeDeltaFormatted: this.formatDuration(deltaMs),
          seriesDeltas: []
        };
      }
    }
  }

  formatTime(time: string): string {
    return new Date(time).toLocaleString();
  }

  formatDuration(ms: number): string {
    const absMs = Math.abs(ms);
    const sign = ms < 0 ? '-' : '';

    const seconds = Math.floor(absMs / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) {
      return `${sign}${days}d ${hours % 24}h ${minutes % 60}m`;
    } else if (hours > 0) {
      return `${sign}${hours}h ${minutes % 60}m ${seconds % 60}s`;
    } else if (minutes > 0) {
      return `${sign}${minutes}m ${seconds % 60}s`;
    } else {
      return `${sign}${seconds}s`;
    }
  }

  getCursorColor(index: number): string {
    return this.cursorColors[index % this.cursorColors.length];
  }

  isCursorSelected(cursorId: string): boolean {
    return this.selectedCursors.includes(cursorId);
  }
}
