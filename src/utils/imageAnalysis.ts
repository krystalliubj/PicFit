import { LOW_RESOLUTION_THRESHOLD } from '../config/constants';
import type { ImageOrientation } from '../types/image';

export function getOrientation(aspectRatio: number): ImageOrientation {
  if (aspectRatio < 0.8) {
    return 'portrait';
  }

  if (aspectRatio <= 1.2) {
    return 'square';
  }

  return 'landscape';
}

export function getResolutionScore(width: number, height: number): number {
  return width * height;
}

export function getResolutionWarning(width: number, height: number): string | undefined {
  if (width * height < LOW_RESOLUTION_THRESHOLD) {
    return '分辨率偏低，导出到 PPT 后可能不够清晰。';
  }

  return undefined;
}
