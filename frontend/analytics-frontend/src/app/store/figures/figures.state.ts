import { Figure } from '../../models';

export interface FiguresState {
  figures: { [id: string]: Figure };
  figureOrder: string[];
  activeFigureId: string | null;
  loading: boolean;
  error: string | null;
}

export const initialFiguresState: FiguresState = {
  figures: {},
  figureOrder: [],
  activeFigureId: null,
  loading: false,
  error: null
};
