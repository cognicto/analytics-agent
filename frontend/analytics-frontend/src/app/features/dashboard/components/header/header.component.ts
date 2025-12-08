import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Store } from '@ngrx/store';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';

import {
  AppState,
  QueryActions,
  SessionActions,
  SensorsActions,
  selectIsProcessing,
  selectLastMessage,
  selectSessionDisplayName,
  selectIsSessionDirty
} from '../../../../store';
import { UploadDialogComponent } from '../../../data-upload/components/upload-dialog/upload-dialog.component';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatToolbarModule,
    MatIconModule,
    MatButtonModule,
    MatInputModule,
    MatFormFieldModule,
    MatMenuModule,
    MatTooltipModule,
    MatProgressSpinnerModule,
    MatDividerModule,
    MatDialogModule
  ],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss'
})
export class HeaderComponent {
  private store = inject(Store<AppState>);
  private dialog = inject(MatDialog);

  @Input() sidebarOpen = true;
  @Output() toggleSidebar = new EventEmitter<void>();

  queryText = '';
  isProcessing$ = this.store.select(selectIsProcessing);
  lastMessage$ = this.store.select(selectLastMessage);
  sessionName$ = this.store.select(selectSessionDisplayName);
  isDirty$ = this.store.select(selectIsSessionDirty);

  onToggleSidebar(): void {
    this.toggleSidebar.emit();
  }

  onSubmitQuery(): void {
    if (this.queryText.trim()) {
      this.store.dispatch(QueryActions.submitQuery({ query: this.queryText.trim() }));
      this.queryText = '';
    }
  }

  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.onSubmitQuery();
    }
  }

  onNewSession(): void {
    this.store.dispatch(SessionActions.newSession());
  }

  onSaveSession(): void {
    const name = prompt('Enter session name:', 'My Session');
    if (name) {
      this.store.dispatch(SessionActions.saveSession({ name }));
    }
  }

  onUploadCsv(): void {
    const dialogRef = this.dialog.open(UploadDialogComponent, {
      width: '500px',
      disableClose: false
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        // Refresh sensors after successful upload
        this.store.dispatch(SensorsActions.loadSensors({}));
      }
    });
  }
}
