export type ImageOrientation = 'portrait' | 'square' | 'landscape';

export interface FocalPoint {
  x: number;
  y: number;
}

export interface ImageTransform {
  zoom: number; // 1 = 100%
  pan: { x: number; y: number }; // 0-1 range
}

export interface ImageAsset {
  id: string;
  file: File;
  fileName: string;
  width: number;
  height: number;
  aspectRatio: number;
  orientation: ImageOrientation;
  fileSize: number;
  resolutionScore: number;
  isMain: boolean;
  focalPoint: FocalPoint;
  previewUrl: string;
  dataUrl: string;
  warning?: string;
  transform: ImageTransform;
}

export interface UploadIssue {
  fileName: string;
  message: string;
}
