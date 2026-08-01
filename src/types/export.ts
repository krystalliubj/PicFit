import type { ImageAsset } from './image';
import type { LayoutSlot, NormalizedRect } from './layout';

export interface AssignedImage {
  slotId: string;
  asset: ImageAsset;
  slot: LayoutSlot;
}

export interface AssignedImageMap {
  [slotId: string]: AssignedImage;
}

export interface SlideTextContent {
  projectName: string;
  pageTitle: string;
}

export interface PreviewSlotItem {
  slot: LayoutSlot;
  rect: NormalizedRect;
  image: ImageAsset;
}
