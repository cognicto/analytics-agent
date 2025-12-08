import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatListModule } from '@angular/material/list';
import { MatTooltipModule } from '@angular/material/tooltip';

import { Annotation } from '../../../../models';

@Component({
  selector: 'app-annotation-panel',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatIconModule,
    MatButtonModule,
    MatInputModule,
    MatFormFieldModule,
    MatListModule,
    MatTooltipModule
  ],
  templateUrl: './annotation-panel.component.html',
  styleUrl: './annotation-panel.component.scss'
})
export class AnnotationPanelComponent {
  @Input() annotations: Annotation[] = [];
  @Input() figureId!: string;

  @Output() addAnnotation = new EventEmitter<{ time: string; text: string }>();
  @Output() removeAnnotation = new EventEmitter<string>();
  @Output() updateAnnotation = new EventEmitter<{ id: string; text: string }>();

  newAnnotationText = '';
  newAnnotationTime = '';
  editingId: string | null = null;
  editingText = '';

  onAdd(): void {
    if (this.newAnnotationText.trim() && this.newAnnotationTime) {
      this.addAnnotation.emit({
        time: this.newAnnotationTime,
        text: this.newAnnotationText.trim()
      });
      this.newAnnotationText = '';
      this.newAnnotationTime = '';
    }
  }

  onRemove(id: string): void {
    this.removeAnnotation.emit(id);
  }

  onStartEdit(annotation: Annotation): void {
    this.editingId = annotation.id;
    this.editingText = annotation.text;
  }

  onSaveEdit(): void {
    if (this.editingId && this.editingText.trim()) {
      this.updateAnnotation.emit({
        id: this.editingId,
        text: this.editingText.trim()
      });
    }
    this.cancelEdit();
  }

  cancelEdit(): void {
    this.editingId = null;
    this.editingText = '';
  }

  formatTime(time: string): string {
    return new Date(time).toLocaleString();
  }
}
