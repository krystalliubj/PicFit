import { useEffect, useMemo, useRef, useState } from 'react';
import {
  MAX_IMAGE_COUNT,
  ALLOWED_COUNTS,
  STATUS_TEXT,
  PRD_PAGE_WIDTH_MM,
  PRD_PAGE_HEIGHT_MM,
  PRD_IMAGE_AREA_X_MM,
  PRD_IMAGE_AREA_WIDTH_MM,
  PRD_GAP_MM,
  PRD_FOOTER_HEIGHT_MM
} from '../config/constants';
import type { LayoutTemplate, LayoutSlot } from '../types/layout';
import type { AssignedImageMap } from '../types/export';
import type { ImageAsset, UploadIssue } from '../types/image';
import {
  generateDynamicTemplate,
  TreeNode,
  GeneratedSlot,
  computeHeight,
  computeSlotRects
} from '../utils/dynamicLayout';
import { loadImageAssets, revokeImageAssets } from '../utils/imageLoader';

export interface PageData {
  id: string;
  name: string;
  images: ImageAsset[];
  assignments: AssignedImageMap;
  activeTemplate: LayoutTemplate | null;
}

export function useFrameDeckState() {
  // 多页面管理核心状态
  const [pages, setPages] = useState<PageData[]>([
    { id: 'page-1', name: '第 1 页', images: [], assignments: {}, activeTemplate: null }
  ]);
  const [activePageIndex, setActivePageIndex] = useState<number>(0);
  const [layoutSeed, setLayoutSeed] = useState<number>(0.12345);

  // 全局非页面绑定的状态
  const [uploadIssues, setUploadIssues] = useState<UploadIssue[]>([]);
  const [statusMessage, setStatusMessage] = useState<string>(STATUS_TEXT.idle);
  const [projectName, setProjectName] = useState<string>('PicFit 项目');
  const [pageTitle, setPageTitle] = useState<string>('多图不规则版式技术验证');
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [draggingSlotId, setDraggingSlotId] = useState<string | null>(null);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  const dragSwapCommittedRef = useRef<boolean>(false);

  // 当前选中激活页面的状态（由 pages 数据源直接衍生）
  const activePage = pages[activePageIndex] || pages[0];
  const images = activePage.images;
  const assignments = activePage.assignments;
  const activeTemplate = activePage.activeTemplate;

  const canGenerate = images.length > 0 && ALLOWED_COUNTS.includes(images.length as any);

  const slotList = useMemo(() => {
    if (!activeTemplate) return [];
    return [...activeTemplate.slots].sort((a, b) => a.priority - b.priority);
  }, [activeTemplate]);

  // 跨页面分析所有上传的图片资源，防止切换页面时错误的注销 Blob URL
  const allImagesAcrossPages = useMemo(() => {
    const list: ImageAsset[] = [];
    pages.forEach((p) => {
      p.images.forEach((img) => {
        if (!list.some((x) => x.id === img.id)) {
          list.push(img);
        }
      });
    });
    return list;
  }, [pages]);

  const previousAllImagesRef = useRef<ImageAsset[]>([]);

  useEffect(() => {
    const previous = previousAllImagesRef.current;
    previousAllImagesRef.current = allImagesAcrossPages;
    if (previous.length > 0 && previous !== allImagesAcrossPages) {
      // 仅注销从所有页面里彻底删除的图片
      const removed = previous.filter(
        (prevImg) => !allImagesAcrossPages.some((currImg) => currImg.id === prevImg.id)
      );
      if (removed.length > 0) {
        revokeImageAssets(removed);
      }
    }
  }, [allImagesAcrossPages]);


  // 更新当前激活页面的内容辅助函数
  function updateActivePage(updates: Partial<Omit<PageData, 'id' | 'name'>>) {
    setPages((current) =>
      current.map((p, idx) => (idx === activePageIndex ? { ...p, ...updates } : p))
    );
  }

  // 页面管理操作
  function addPage() {
    const newPageId = `page-${Date.now()}`;
    const newPageName = `第 ${pages.length + 1} 页`;
    setPages((current) => [
      ...current,
      { id: newPageId, name: newPageName, images: [], assignments: {}, activeTemplate: null }
    ]);
    setActivePageIndex(pages.length);
    setStatusMessage(`已新建页面：${newPageName}`);
  }

  function deletePage(indexToDelete: number) {
    if (pages.length <= 1) {
      setStatusMessage('无法删除最后一页。');
      return;
    }
    setPages((current) =>
      current
        .filter((_, idx) => idx !== indexToDelete)
        .map((p, idx) => ({ ...p, name: `第 ${idx + 1} 页` }))
    );
    if (activePageIndex >= pages.length - 1) {
      setActivePageIndex(Math.max(0, pages.length - 2));
    }
    setStatusMessage('页面已删除。');
  }

  function selectPage(pageIndex: number) {
    setActivePageIndex(pageIndex);
    setStatusMessage(`切换至：第 ${pageIndex + 1} 页`);
  }

  // 重置 assignments 接口（供 React 状态设置兼容）
  function setAssignmentsForActivePage(action: React.SetStateAction<AssignedImageMap>) {
    setPages((current) =>
      current.map((p, idx) => {
        if (idx !== activePageIndex) return p;
        const nextVal = typeof action === 'function' ? action(p.assignments) : action;
        return { ...p, assignments: nextVal };
      })
    );
  }

  function rebuildAssignments(
    nextImages: ImageAsset[],
    seed: number = layoutSeed,
    shouldShuffle: boolean = true
  ) {
    if (nextImages.length === 0) {
      updateActivePage({
        images: [],
        assignments: {},
        activeTemplate: null
      });
      setSelectedSlotId(null);
      setDraggingSlotId(null);
      return;
    }

    const template = generateDynamicTemplate(nextImages, seed, shouldShuffle);
    const finalImages = template.shuffledImages || nextImages;
    
    const nextAssignments: AssignedImageMap = {};
    template.slots.forEach((slot, index) => {
      const asset = finalImages[index];
      nextAssignments[slot.id] = {
        slotId: slot.id,
        slot,
        asset,
      };
    });

    updateActivePage({
      activeTemplate: template,
      images: finalImages,
      assignments: nextAssignments,
    });
    setSelectedSlotId(null);
    setDraggingSlotId(null);
  }

  async function handleImageFiles(fileList: FileList | null) {
    if (!fileList) {
      return;
    }

    const files = Array.from(fileList);
    const nextCount = images.length + files.length;

    if (nextCount > MAX_IMAGE_COUNT) {
      setStatusMessage(STATUS_TEXT.exceeded);
      return;
    }

    setIsReading(true);
    setStatusMessage(STATUS_TEXT.reading);

    const { assets, issues } = await loadImageAssets(files);
    const mergedImages = [...images, ...assets];

    setUploadIssues((current) => [...current, ...issues]);
    rebuildAssignments(mergedImages, layoutSeed, true);
    setIsReading(false);

    if (ALLOWED_COUNTS.includes(mergedImages.length as any)) {
      setStatusMessage(STATUS_TEXT.ready);
    } else {
      setStatusMessage(STATUS_TEXT.insufficient);
    }
  }

  function removeImage(imageId: string) {
    const nextImages = images.filter((image) => image.id !== imageId);

    rebuildAssignments(nextImages, layoutSeed, true);

    if (nextImages.length === 0) {
      setStatusMessage(STATUS_TEXT.idle);
      return;
    }

    if (ALLOWED_COUNTS.includes(nextImages.length as any)) {
      setStatusMessage(STATUS_TEXT.ready);
    } else {
      setStatusMessage(STATUS_TEXT.insufficient);
    }
  }

  function clearImages() {
    setUploadIssues([]);
    updateActivePage({
      images: [],
      assignments: {},
      activeTemplate: null
    });
    setSelectedSlotId(null);
    setDraggingSlotId(null);
    setStatusMessage(STATUS_TEXT.idle);
  }

  function performSwap(firstSlotId: string, secondSlotId: string) {
    if (firstSlotId === secondSlotId) {
      return;
    }

    const firstAsset = assignments[firstSlotId]?.asset;
    const secondAsset = assignments[secondSlotId]?.asset;
    if (!firstAsset || !secondAsset) return;

    if (!activeTemplate || !activeTemplate.root) {
      updateActivePage({
        assignments: {
          ...assignments,
          [firstSlotId]: { ...assignments[firstSlotId], asset: secondAsset },
          [secondSlotId]: { ...assignments[secondSlotId], asset: firstAsset },
        },
        images: images.map((img) => {
          if (img.id === firstAsset.id) return secondAsset;
          if (img.id === secondAsset.id) return firstAsset;
          return img;
        })
      });
      return;
    }

    // 1. 在当前已排列好的图片列表中交换二者顺序
    const nextImages = [...(activeTemplate.shuffledImages || images)];
    const firstIdx = nextImages.findIndex((img) => img.id === firstAsset.id);
    const secondIdx = nextImages.findIndex((img) => img.id === secondAsset.id);
    if (firstIdx !== -1 && secondIdx !== -1) {
      const temp = nextImages[firstIdx];
      nextImages[firstIdx] = nextImages[secondIdx];
      nextImages[secondIdx] = temp;
    }

    // 2. 递归克隆原有的切分树结构，但在叶子节点赋给对调后的新宽高比与图片对象，以防任何裁剪
    let leafIdx = 0;
    function cloneTreeWithNewRatios(node: TreeNode): TreeNode {
      if (node.type === 'leaf') {
        const img = nextImages[leafIdx++];
        return {
          type: 'leaf',
          aspectRatio: img.aspectRatio,
          image: img,
        };
      }

      const left = cloneTreeWithNewRatios(node.left!);
      const right = cloneTreeWithNewRatios(node.right!);

      let aspectRatio = 0;
      if (node.split === 'V') {
        aspectRatio = left.aspectRatio + right.aspectRatio;
      } else {
        aspectRatio = 1 / (1 / left.aspectRatio + 1 / right.aspectRatio);
      }

      return {
        type: 'node',
        split: node.split,
        aspectRatio,
        left,
        right,
      };
    }

    const newRoot = cloneTreeWithNewRatios(activeTemplate.root);

    // 3. 计算新比例下二叉切割树的理想排版总高度
    const newHIdeal = computeHeight(newRoot, PRD_IMAGE_AREA_WIDTH_MM, PRD_GAP_MM);

    // 4. 重算并分配顶底页边距
    const containerW = PRD_IMAGE_AREA_WIDTH_MM;
    let fitW = containerW;
    let fitH = newHIdeal;
    let startX = PRD_IMAGE_AREA_X_MM;
    let startY = 20;

    if (newHIdeal > 235) {
      startY = 20;
    } else {
      const usableHeight = PRD_PAGE_HEIGHT_MM - PRD_FOOTER_HEIGHT_MM; // 275mm
      startY = (usableHeight - fitH) / 2;
    }

    // 5. 自底向上重新计算新比例下各格子的物理坐标与矩形宽高
    const generatedSlots: GeneratedSlot[] = [];
    computeSlotRects(newRoot, { x: startX, y: startY, w: fitW, h: fitH }, PRD_GAP_MM, generatedSlots);

    const slots: LayoutSlot[] = generatedSlots.map((gs, index) => ({
      id: gs.id,
      x: gs.rect.x / PRD_PAGE_WIDTH_MM,
      y: gs.rect.y / PRD_PAGE_HEIGHT_MM,
      w: gs.rect.w / PRD_PAGE_WIDTH_MM,
      h: gs.rect.h / PRD_PAGE_HEIGHT_MM,
      role: index === 0 ? 'hero' : 'support',
      priority: index + 1,
      preferredOrientation: gs.image.orientation,
    }));

    const nextAssignments: AssignedImageMap = {};
    slots.forEach((slot, index) => {
      const asset = nextImages[index];
      nextAssignments[slot.id] = {
        slotId: slot.id,
        slot,
        asset,
      };
    });

    // 6. 原子性更新模板状态（包括保存新树 root）与分配映射，确保 100% 零裁剪且拓扑不乱
    updateActivePage({
      activeTemplate: {
        ...activeTemplate,
        imageAreaHeight: fitH,
        slots,
        shuffledImages: nextImages,
        root: newRoot,
      },
      assignments: nextAssignments,
      images: nextImages,
    });

    setSelectedSlotId(secondSlotId);
    setStatusMessage('图片位置已交换，格子大小自动微调以保持 100% 零裁剪。');
  }

  function handleSlotSelect(slotId: string) {
    setSelectedSlotId(slotId);
  }

  function handleSlotDragStart(slotId: string) {
    dragSwapCommittedRef.current = false;
    setDraggingSlotId(slotId);
    setSelectedSlotId(slotId);
    setStatusMessage('正在拖拽图片，请拖到另一张图片上完成交换。');
  }

  function handleSlotDragEnd() {
    setDraggingSlotId(null);
    if (!dragSwapCommittedRef.current) {
      setStatusMessage(canGenerate ? STATUS_TEXT.ready : STATUS_TEXT.insufficient);
    }
    dragSwapCommittedRef.current = false;
  }

  function handleSlotDrop(sourceSlotId: string, targetSlotId: string) {
    if (!canGenerate || sourceSlotId === targetSlotId) {
      setDraggingSlotId(null);
      return;
    }

    dragSwapCommittedRef.current = true;
    performSwap(sourceSlotId, targetSlotId);
    setDraggingSlotId(null);
  }

  function generatePreview() {
    if (!canGenerate) {
      setStatusMessage(`当前图片数量不符合，无法生成预览。`);
      return;
    }

    const newSeed = Math.random();
    setLayoutSeed(newSeed);
    rebuildAssignments(images, newSeed, true);
    setStatusMessage('已随机打乱并生成新的无缝拼接拼版，比例已完美保持。');
  }

  function updateImageTransform(slotId: string, zoom: number, pan: { x: number; y: number }) {
    setPages((currentPages) =>
      currentPages.map((page, idx) => {
        if (idx !== activePageIndex) return page;

        const assignment = page.assignments[slotId];
        if (!assignment) return page;

        const updatedAsset = {
          ...assignment.asset,
          focalPoint: { x: pan.x, y: pan.y },
          transform: { zoom, pan },
        };

        const updatedAssignments = {
          ...page.assignments,
          [slotId]: {
            ...assignment,
            asset: updatedAsset,
          },
        };

        const updatedImages = page.images.map((img) =>
          img.id === updatedAsset.id ? updatedAsset : img
        );

        return {
          ...page,
          assignments: updatedAssignments,
          images: updatedImages,
        };
      })
    );
  }

  return {
    assignments,
    canGenerate,
    images,
    isExporting,
    isReading,
    pageTitle,
    projectName,
    selectedSlotId,
    slotList,
    statusMessage,
    draggingSlotId,
    uploadIssues,
    activeTemplate,
    
    // 多页面新导出属性
    pages,
    activePageIndex,
    addPage,
    deletePage,
    selectPage,

    setAssignments: setAssignmentsForActivePage,
    setIsExporting,
    setPageTitle,
    setProjectName,
    setStatusMessage,
    clearImages,
    handleImageFiles,
    handleSlotSelect,
    handleSlotDragEnd,
    handleSlotDragStart,
    handleSlotDrop,
    generatePreview,
    removeImage,
    updateImageTransform,
  };
}
