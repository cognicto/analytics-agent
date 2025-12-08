import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

import { ApiService } from '../../../../core/services/api.service';

interface UploadState {
  file: File | null;
  assetId: string;
  uploading: boolean;
  progress: number;
  error: string | null;
  success: boolean;
  result: {
    sensors: { name: string; rows: number }[];
    timeRange: { start: string; end: string };
  } | null;
}

@Component({
  selector: 'app-upload-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatIconModule,
    MatButtonModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatProgressBarModule,
    MatSnackBarModule
  ],
  templateUrl: './upload-dialog.component.html',
  styleUrl: './upload-dialog.component.scss'
})
export class UploadDialogComponent {
  private dialogRef = inject(MatDialogRef<UploadDialogComponent>);
  private apiService = inject(ApiService);
  private snackBar = inject(MatSnackBar);

  state: UploadState = {
    file: null,
    assetId: '',
    uploading: false,
    progress: 0,
    error: null,
    success: false,
    result: null
  };

  isDragging = false;

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.handleFile(files[0]);
    }
  }

  onFileSelect(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.handleFile(input.files[0]);
    }
  }

  handleFile(file: File): void {
    if (!file.name.endsWith('.csv')) {
      this.state.error = 'Please select a CSV file';
      return;
    }

    this.state.file = file;
    this.state.error = null;
  }

  removeFile(): void {
    this.state.file = null;
    this.state.error = null;
  }

  async onUpload(): Promise<void> {
    if (!this.state.file) return;

    this.state.uploading = true;
    this.state.progress = 0;
    this.state.error = null;

    try {
      const response = await this.apiService.uploadCsv(
        this.state.file,
        this.state.assetId || undefined
      ).toPromise();

      if (response) {
        this.state.success = true;
        this.state.result = {
          sensors: response.sensorsCreated?.map(s => ({
            name: s.name,
            rows: s.rows
          })) || [],
          timeRange: response.timeRange || { start: '', end: '' }
        };

        this.snackBar.open('File uploaded successfully!', 'Close', {
          duration: 3000,
          horizontalPosition: 'center',
          verticalPosition: 'bottom'
        });
      }
    } catch (error: any) {
      this.state.error = error.message || 'Upload failed';
    } finally {
      this.state.uploading = false;
      this.state.progress = 100;
    }
  }

  onClose(): void {
    this.dialogRef.close(this.state.success);
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }
}
