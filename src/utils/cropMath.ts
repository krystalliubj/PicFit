import {
  PREVIEW_PAGE_WIDTH_PX,
  PREVIEW_PAGE_HEIGHT_PX,
  PPT_PAGE_WIDTH_INCH,
  PPT_PAGE_HEIGHT_INCH
} from '../config/constants';
import type { FocalPoint } from '../types/image';
import type { NormalizedRect } from '../types/layout';

export interface CoverCropMeta {
  scale: number;
  renderedWidth: number;
  renderedHeight: number;
  offsetX: number;
  offsetY: number;
  objectPositionX: string;
  objectPositionY: string;
}

export interface CropWindow {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CoverSizingBox {
  w: number;
  h: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function getAspectRatio(width: number, height: number): number {
  return width / height;
}

export function getRatioCost(imageAspectRatio: number, slotAspectRatio: number): number {
  return Math.abs(Math.log(imageAspectRatio / slotAspectRatio));
}

export function toPreviewRect(rect: NormalizedRect): NormalizedRect {
  return {
    x: rect.x * PREVIEW_PAGE_WIDTH_PX,
    y: rect.y * PREVIEW_PAGE_HEIGHT_PX,
    w: rect.w * PREVIEW_PAGE_WIDTH_PX,
    h: rect.h * PREVIEW_PAGE_HEIGHT_PX,
  };
}

export function toPptRect(rect: NormalizedRect): NormalizedRect {
  return {
    x: rect.x * PPT_PAGE_WIDTH_INCH,
    y: rect.y * PPT_PAGE_HEIGHT_INCH,
    w: rect.w * PPT_PAGE_WIDTH_INCH,
    h: rect.h * PPT_PAGE_HEIGHT_INCH,
  };
}

export function computeCoverCropMeta(
  imageWidth: number,
  imageHeight: number,
  frameWidth: number,
  frameHeight: number,
  focalPoint: FocalPoint = { x: 0.5, y: 0.5 },
  zoom: number = 1,
): CoverCropMeta {
  // 1. 计算基础铺满缩放比例
  const baseScale = Math.max(frameWidth / imageWidth, frameHeight / imageHeight);
  
  // 2. 累加用户的 zoom 缩放
  const finalScale = baseScale * zoom;

  const renderedWidth = imageWidth * finalScale;
  const renderedHeight = imageHeight * finalScale;

  const extraX = Math.max(0, renderedWidth - frameWidth);
  const extraY = Math.max(0, renderedHeight - frameHeight);

  const focusX = clamp(focalPoint.x, 0, 1);
  const focusY = clamp(focalPoint.y, 0, 1);

  // 利用 css transform 偏移在浏览器中渲染 objectPosition 的精确结果
  // 也可以直接在 CSS transform: scale() + translate() 组合中实现，
  // 或者利用百分比定位：
  const percentX = focusX * 100;
  const percentY = focusY * 100;

  return {
    scale: finalScale,
    renderedWidth,
    renderedHeight,
    offsetX: extraX * focusX,
    offsetY: extraY * focusY,
    objectPositionX: `${percentX}%`,
    objectPositionY: `${percentY}%`,
  };
}

export function computeCropWindow(
  imageWidth: number,
  imageHeight: number,
  frameWidth: number,
  frameHeight: number,
  focalPoint: FocalPoint = { x: 0.5, y: 0.5 },
  zoom: number = 1,
): CropWindow {
  const imageRatio = imageWidth / imageHeight;
  const frameRatio = frameWidth / frameHeight;
  const focusX = clamp(focalPoint.x, 0, 1);
  const focusY = clamp(focalPoint.y, 0, 1);

  // 1. 先计算原始的 cover 基础视窗（不缩放时，完美铺满槽位所需的图片原始像素大小）
  let baseW = imageWidth;
  let baseH = imageHeight;

  if (imageRatio > frameRatio) {
    // 宽图：高占满，宽裁剪
    baseW = imageHeight * frameRatio;
  } else {
    // 竖图：宽占满，高裁剪
    baseH = imageWidth / frameRatio;
  }

  // 2. 引入缩放 (zoom)。缩放会使我们在原图上【截取更小的一块视窗】
  // 视窗大小与缩放比例成反比：zoom = 2 表示视窗尺寸减半（放大两倍）
  const cropW = baseW / zoom;
  const cropH = baseH / zoom;

  // 3. 计算裁剪视窗在原图上的活动范围，防止越界
  const maxOverflowX = Math.max(0, imageWidth - cropW);
  const maxOverflowY = Math.max(0, imageHeight - cropH);

  // 4. 根据平分（Pan）或者 FocalPoint 计算定位，活动范围按 pan 比例计算偏移
  const x = maxOverflowX * focusX;
  const y = maxOverflowY * focusY;

  return {
    x,
    y,
    w: cropW,
    h: cropH,
  };
}

export function computeCoverSizingBox(
  imageWidth: number,
  imageHeight: number,
  frameWidth: number,
  frameHeight: number,
): CoverSizingBox {
  const imageRatio = imageWidth / imageHeight;
  const frameRatio = frameWidth / frameHeight;

  if (imageRatio > frameRatio) {
    const scale = frameHeight / imageHeight;
    return {
      w: imageWidth * scale,
      h: frameHeight,
    };
  }

  const scale = frameWidth / imageWidth;
  return {
    w: frameWidth,
    h: imageHeight * scale,
  };
}
