import PptxGenJS from 'pptxgenjs';
import {
  MM_TO_INCH,
  PRD_PAGE_WIDTH_MM,
  PRD_PAGE_HEIGHT_MM,
  PRD_FOOTER_Y_MM,
  PRD_FOOTER_HEIGHT_MM
} from '../config/constants';
import type { AssignedImageMap } from '../types/export';
import { computeCropWindow } from './cropMath';
import { buildPptFileName } from './fileName';

interface ExportPageData {
  assignments: AssignedImageMap;
}

interface ExportPresentationArgs {
  pages: ExportPageData[];
  projectName: string;
}

// 统一尺寸毫米（mm）转换到 PptxGenJS 英寸（inch）的工具函数
function mmToInch(mm: number): number {
  return mm * MM_TO_INCH;
}

export async function exportPresentation({
  pages,
  projectName,
}: ExportPresentationArgs): Promise<string> {
  const pptx = new PptxGenJS();
  
  // 1. 定义符合 PRD 的 418mm * 295mm 页面尺寸
  const pageWInches = mmToInch(PRD_PAGE_WIDTH_MM);
  const pageHInches = mmToInch(PRD_PAGE_HEIGHT_MM);

  pptx.defineLayout({
    name: 'PRD_CUSTOM_LAYOUT',
    width: pageWInches,
    height: pageHInches,
  });
  pptx.layout = 'PRD_CUSTOM_LAYOUT';

  pptx.author = 'TRAE Code Assistant';
  pptx.company = 'FrameDeck';
  pptx.subject = 'FrameDeck 多图物理版式完美验证';
  pptx.title = `${projectName || 'FrameDeck'} - 技术验证`;

  // 2. 遍历页面列表，循环添加幻灯片页
  pages.forEach((page, pageIdx) => {
    const slide = pptx.addSlide();
    slide.background = { color: 'FFFFFF' };

    // 过滤掉没有图片的分配，只对有图片的分配进行渲染
    const slotEntries = Object.values(page.assignments)
      .filter((entry) => Boolean(entry.asset))
      .sort((a, b) => a.slot.priority - b.slot.priority);

    slotEntries.forEach((entry, index) => {
      const slot = entry.slot;

      // 将归一化的比例坐标还原回精确的毫米（mm）数值
      const slotX_mm = slot.x * PRD_PAGE_WIDTH_MM;
      const slotY_mm = slot.y * PRD_PAGE_HEIGHT_MM;
      const slotW_mm = slot.w * PRD_PAGE_WIDTH_MM;
      const slotH_mm = slot.h * PRD_PAGE_HEIGHT_MM;

      // 通过 mmToInch 统一转换，直接指定在 PPT 里的英寸坐标
      const xInches = mmToInch(slotX_mm);
      const yInches = mmToInch(slotY_mm);
      const wInches = mmToInch(slotW_mm);
      const hInches = mmToInch(slotH_mm);

      // 计算高精度、像素级别的居中 cover 裁剪视窗，并累加用户的缩放（zoom）
      const crop = computeCropWindow(
        entry.asset.width,
        entry.asset.height,
        slotW_mm,
        slotH_mm,
        entry.asset.focalPoint,
        entry.asset.transform?.zoom ?? 1,
      );

      // 计算铺满（Cover）且累加 zoom 缩放后，原始图片在 PPT 中理应有的无裁剪尺寸（英寸）
      const imageRatio = entry.asset.width / entry.asset.height;
      const slotRatio = slotW_mm / slotH_mm;
      const zoom = entry.asset.transform?.zoom ?? 1;

      let scaledW_inches = 0;
      let scaledH_inches = 0;

      if (imageRatio > slotRatio) {
        // 宽图：高度以插槽为基准，宽度向两侧溢出
        scaledH_inches = hInches * zoom;
        scaledW_inches = scaledH_inches * imageRatio;
      } else {
        // 竖图/窄图：宽度以插槽为基准，高度向上下溢出
        scaledW_inches = wInches * zoom;
        scaledH_inches = scaledW_inches / imageRatio;
      }

      // 将原图上的像素偏移百分比换算到 PPT 里的英寸偏移
      const offsetX_inches = (crop.x / entry.asset.width) * scaledW_inches;
      const offsetY_inches = (crop.y / entry.asset.height) * scaledH_inches;

      // 以 'crop' 形式导入，确保形状大小（w / h）精确贴合 slot 插槽，同时通过裁剪坐标呈现 Cover 效果
      slide.addImage({
        objectName: `FD_IMAGE_P${pageIdx + 1}_${String(index + 1).padStart(3, '0')}`,
        data: entry.asset.dataUrl,
        x: xInches,
        y: yInches,
        w: scaledW_inches,
        h: scaledH_inches,
        sizing: {
          type: 'crop',
          x: offsetX_inches,
          y: offsetY_inches,
          w: wInches,
          h: hInches,
        },
      });
    });

    // 3. 所有图片放置完成后，最后覆盖添加页脚形状
    // 页脚 Y = 275mm，高 = 20mm，使用毫米单位进行 mmToInch 转换
    const footerYInches = mmToInch(PRD_FOOTER_Y_MM);
    const footerHInches = mmToInch(PRD_FOOTER_HEIGHT_MM);

    slide.addShape(pptx.ShapeType.rect, {
      objectName: `FD_FOOTER_BG_P${pageIdx + 1}`,
      x: 0,
      y: footerYInches,
      w: pageWInches,
      h: footerHInches,
      fill: { color: 'FFFFFF', transparency: 100 }, // 完全透明白底
      line: { color: 'FFFFFF', transparency: 100 },
    });
  });

  const fileName = buildPptFileName();
  await pptx.writeFile({ fileName, compression: true });
  return fileName;
}
