export interface Annotation {
  id: string;
  figureId: string;
  time: string;
  text: string;
  color: string;
  fontSize: number;
  arrowVisible: boolean;
  yPosition?: number;
  createdAt: string;
}

export interface AddAnnotationRequest {
  figureId: string;
  timestamp: string;
  text: string;
  color?: string;
}

export const defaultAnnotationColor = '#ff6b6b';
export const defaultAnnotationFontSize = 12;
