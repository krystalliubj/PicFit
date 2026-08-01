import type { ImageOrientation } from './image';

export type SlotRole = 'hero' | 'support' | 'narrow';

export interface LayoutSlot {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  role: SlotRole;
  preferredOrientation: ImageOrientation | 'any';
  priority: number;
}

export interface FooterLayout {
  height: number;
  bgColor: string;
  textColor: string;
  logoAreaWidth: number;
}

export interface LayoutTemplate {
  id: string;
  name: string;
  imageCount: number;
  aspectRatio: '16:9';
  pagePadding: number;
  gutter: number;
  imageAreaHeight: number;
  footer: FooterLayout;
  slots: LayoutSlot[];
  shuffledImages?: any[];
  root?: any;
}

export interface NormalizedRect {
  x: number;
  y: number;
  w: number;
  h: number;
}
