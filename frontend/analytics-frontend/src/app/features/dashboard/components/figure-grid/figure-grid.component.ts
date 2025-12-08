import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Store } from '@ngrx/store';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';

import { Figure } from '../../../../models';
import { AppState, FiguresActions } from '../../../../store';
import { FigureContainerComponent } from '../../../charts/components/figure-container/figure-container.component';

@Component({
  selector: 'app-figure-grid',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
    FigureContainerComponent
  ],
  templateUrl: './figure-grid.component.html',
  styleUrl: './figure-grid.component.scss'
})
export class FigureGridComponent {
  @Input() figures: Figure[] = [];

  constructor(private store: Store<AppState>) {}

  onAddFigure(): void {
    this.store.dispatch(FiguresActions.createFigure({ title: 'New Figure' }));
  }

  onRemoveFigure(figureId: string): void {
    this.store.dispatch(FiguresActions.removeFigure({ figureId }));
  }

  trackByFigureId(index: number, figure: Figure): string {
    return figure.id;
  }
}
