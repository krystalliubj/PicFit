export const ALLOWED_COUNTS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
export const MAX_IMAGE_COUNT = 9; // 最大支持 9 张图片
export const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 单张图片 25 MB
export const LOW_RESOLUTION_THRESHOLD = 1600 * 900; // 低分辨率警告阈值

// 定义原始 PRD 中的物理尺寸
export const PRD_PAGE_WIDTH_MM = 418;
export const PRD_PAGE_HEIGHT_MM = 295;
export const PRD_IMAGE_AREA_X_MM = 0;
export const PRD_IMAGE_AREA_Y_MM = 20;
export const PRD_IMAGE_AREA_WIDTH_MM = 418;
export const PRD_IMAGE_AREA_HEIGHT_MM = 235;
export const PRD_GAP_MM = 1;
export const PRD_FOOTER_Y_MM = 275;
export const PRD_FOOTER_HEIGHT_MM = 20;

// DPI for PPTX, PptxGenJS uses inches. 1 inch = 25.4 mm. 1pt = 1/72 inch
export const PPT_DPI = 96; // Standard DPI for screen/web
export const MM_TO_INCH = 1 / 25.4;

// 转换为 PptxGenJS (英寸) 尺寸
export const PPT_PAGE_WIDTH_INCH = PRD_PAGE_WIDTH_MM * MM_TO_INCH;
export const PPT_PAGE_HEIGHT_INCH = PRD_PAGE_HEIGHT_MM * MM_TO_INCH;

export const PPT_IMAGE_AREA_X_INCH = PRD_IMAGE_AREA_X_MM * MM_TO_INCH;
export const PPT_IMAGE_AREA_Y_INCH = PRD_IMAGE_AREA_Y_MM * MM_TO_INCH;
export const PPT_IMAGE_AREA_WIDTH_INCH = PRD_IMAGE_AREA_WIDTH_MM * MM_TO_INCH;
export const PPT_IMAGE_AREA_HEIGHT_INCH = PRD_IMAGE_AREA_HEIGHT_MM * MM_TO_INCH;

export const PPT_GAP_INCH = PRD_GAP_MM * MM_TO_INCH;

export const PPT_FOOTER_Y_INCH = PRD_FOOTER_Y_MM * MM_TO_INCH;
export const PPT_FOOTER_HEIGHT_INCH = PRD_FOOTER_HEIGHT_MM * MM_TO_INCH;

// 用于浏览器预览的像素尺寸 (假设 1mm = 1.5px，仅用于视觉展示)
export const PREVIEW_SCALE_FACTOR = 1.5; // px per mm

export const PREVIEW_PAGE_WIDTH_PX = PRD_PAGE_WIDTH_MM * PREVIEW_SCALE_FACTOR;
export const PREVIEW_PAGE_HEIGHT_PX = PRD_PAGE_HEIGHT_MM * PREVIEW_SCALE_FACTOR;

export const PREVIEW_IMAGE_AREA_X_PX = PRD_IMAGE_AREA_X_MM * PREVIEW_SCALE_FACTOR;
export const PREVIEW_IMAGE_AREA_Y_PX = PRD_IMAGE_AREA_Y_MM * PREVIEW_SCALE_FACTOR;
export const PREVIEW_IMAGE_AREA_WIDTH_PX = PRD_IMAGE_AREA_WIDTH_MM * PREVIEW_SCALE_FACTOR;
export const PREVIEW_IMAGE_AREA_HEIGHT_PX = PRD_IMAGE_AREA_HEIGHT_MM * PREVIEW_SCALE_FACTOR;

export const PREVIEW_GAP_PX = PRD_GAP_MM * PREVIEW_SCALE_FACTOR;

export const PREVIEW_FOOTER_Y_PX = PRD_FOOTER_Y_MM * PREVIEW_SCALE_FACTOR;
export const PREVIEW_FOOTER_HEIGHT_PX = PRD_FOOTER_HEIGHT_MM * PREVIEW_SCALE_FACTOR;

export const STATUS_TEXT = {
  idle: '请选择并上传 1 到 9 张图片开始排版。',
  reading: '图片上传中，请稍候。',
  ready: '图片数量合适，可以生成预览并导出 PPT。',
  insufficient: '未检测到图片，请上传图片。',
  exceeded: '当前最多支持上传 9 张图片，请重新删减。',
  exportSuccess: 'PPT 导出成功，请在 PowerPoint/WPS 中验证裁切可恢复性。',
  exportFailed: 'PPT 导出失败，请稍后重试。',
} as const;

export const BRANDING = {
  footerRed: 'B22222',
  white: 'FFFFFF',
  pageBackground: '#f3f4f6',
  border: '#d1d5db',
  accent: '#991b1b',
};
