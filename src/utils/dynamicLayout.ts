import type { LayoutTemplate, LayoutSlot } from '../types/layout';
import type { ImageAsset } from '../types/image';
import {
  PRD_PAGE_WIDTH_MM,
  PRD_PAGE_HEIGHT_MM,
  PRD_IMAGE_AREA_X_MM,
  PRD_IMAGE_AREA_WIDTH_MM,
  PRD_GAP_MM,
  PRD_FOOTER_HEIGHT_MM,
} from '../config/constants';

export interface TreeNode {
  type: 'leaf' | 'node';
  split?: 'V' | 'H'; // V: 左右并排, H: 上下堆叠
  aspectRatio: number;
  left?: TreeNode;
  right?: TreeNode;
  image?: ImageAsset;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface GeneratedSlot {
  id: string;
  image: ImageAsset;
  rect: Rect;
}

// 简单的种子随机数生成器，保证渲染和导出的排版完全一致且稳定
function createPRNG(seed: number) {
  let s = seed;
  return function () {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

// 自底向上构建二叉裁切树，计算每个子父节点的宽高比
function buildSlicingTree(images: ImageAsset[], prng: () => number): TreeNode {
  if (images.length === 1) {
    return {
      type: 'leaf',
      aspectRatio: images[0].aspectRatio,
      image: images[0],
    };
  }

  const len = images.length;
  let splitIdx = Math.floor(len / 2);
  if (len > 2) {
    // 随机选择分割点，大幅度增加生成二叉树形状的多样性，有利于搜索最佳高度拼图
    splitIdx = 1 + Math.floor(prng() * (len - 1));
  }

  const leftImages = images.slice(0, splitIdx);
  const rightImages = images.slice(splitIdx);

  const leftNode = buildSlicingTree(leftImages, prng);
  const rightNode = buildSlicingTree(rightImages, prng);

  // 随机选择水平（左右）或垂直（上下）切分
  const split = prng() > 0.5 ? 'V' : 'H';

  let aspectRatio = 0;
  if (split === 'V') {
    // 左右并排：父节点宽高比 = 左子宽高比 + 右子宽高比
    aspectRatio = leftNode.aspectRatio + rightNode.aspectRatio;
  } else {
    // 上下堆叠：父节点宽高比的倒数 = 两个子节点宽高比倒数之和
    aspectRatio = 1 / (1 / leftNode.aspectRatio + 1 / rightNode.aspectRatio);
  }

  return {
    type: 'node',
    split,
    aspectRatio,
    left: leftNode,
    right: rightNode,
  };
}

// 自顶向下递归推导每个叶子节点（图片）的实际像素边界，考虑间距（Gutter）的影响
export function computeSlotRects(
  node: TreeNode,
  rect: Rect,
  gutter: number,
  slots: GeneratedSlot[],
) {
  if (node.type === 'leaf') {
    slots.push({
      id: `slot-${slots.length + 1}`,
      image: node.image!,
      rect,
    });
    return;
  }

  const { split, left, right } = node;
  if (!left || !right || !split) return;

  if (split === 'V') {
    // 左右并排：左右子节点高度相同，宽度按各自比例划分，中间留出一个 Gutter
    const wAvail = Math.max(0, rect.w - gutter);
    const sumRatio = left.aspectRatio + right.aspectRatio;
    const wLeft = wAvail * (left.aspectRatio / sumRatio);
    const wRight = wAvail * (right.aspectRatio / sumRatio);

    computeSlotRects(left, { x: rect.x, y: rect.y, w: wLeft, h: rect.h }, gutter, slots);
    computeSlotRects(right, { x: rect.x + wLeft + gutter, y: rect.y, w: wRight, h: rect.h }, gutter, slots);
  } else {
    // 上下堆叠：上下子节点宽度相同，高度按各自比例划分（倒数比例），中间留出一个 Gutter
    const hAvail = Math.max(0, rect.h - gutter);
    const sumInvRatio = 1 / left.aspectRatio + 1 / right.aspectRatio;
    const hLeft = hAvail * ((1 / left.aspectRatio) / sumInvRatio);
    const hRight = hAvail * ((1 / right.aspectRatio) / sumInvRatio);

    computeSlotRects(left, { x: rect.x, y: rect.y, w: rect.w, h: hLeft }, gutter, slots);
    computeSlotRects(right, { x: rect.x, y: rect.y + hLeft + gutter, w: rect.w, h: hRight }, gutter, slots);
  }
}

// 递归计算在给定的宽度下，二叉切分树保持原图比例所需的理想总高度（包含间距）
export function computeHeight(node: TreeNode, w: number, gutter: number): number {
  if (node.type === 'leaf') {
    return w / node.aspectRatio;
  }

  const { split, left, right } = node;
  if (!left || !right || !split) return 0;

  if (split === 'V') {
    // 左右并排：L/R各自分得宽度 w_left = w_avail * ratio_left / sum_ratio
    const wAvail = Math.max(0, w - gutter);
    const sumRatio = left.aspectRatio + right.aspectRatio;
    const wLeft = wAvail * (left.aspectRatio / sumRatio);
    // V切分左右高度一致，直接取左侧递归高度
    return computeHeight(left, wLeft, gutter);
  } else {
    // 上下堆叠：高度为两部分高度之和，中间再加上一个 gutter 间距
    const hLeft = computeHeight(left, w, gutter);
    const hRight = computeHeight(right, w, gutter);
    return hLeft + hRight + gutter;
  }
}

// 确定性的 Fisher-Yates 数组洗牌函数，基于传入的 PRNG 以获得稳定且可复现的随机排列
function shuffleArray<T>(array: T[], prng: () => number): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(prng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generateDynamicTemplate(
  images: ImageAsset[],
  seed: number,
  shouldShuffle: boolean = true,
): LayoutTemplate {
  // 我们使用确定性的随机搜索，在所有可能的二叉裁切树和图片顺序排列的组合中，寻找最完美的无损结构
  const prng = createPRNG(seed);

  let bestRoot: TreeNode | null = null;
  let bestHIdeal = 0;
  let bestImages = images;
  let bestPenalty = Infinity;
  let bestHeightDiff = Infinity;
  let heightInVal = false;

  // 如果不洗牌，我们固定使用传入的图片顺序，仅寻优二叉树的切分结构，这样单次循环复杂度低，1000次即可
  const iterations = shouldShuffle ? 4000 : 1000;
  for (let i = 0; i < iterations; i++) {
    const currentImages = shouldShuffle ? shuffleArray(images, prng) : images;
    const root = buildSlicingTree(currentImages, prng);
    const hIdeal = computeHeight(root, PRD_IMAGE_AREA_WIDTH_MM, PRD_GAP_MM);

    // 计算当前版式高度偏离 [215, 235] 范围的差值
    let heightDiff = 0;
    if (hIdeal < 215) {
      heightDiff = 215 - hIdeal;
    } else if (hIdeal > 235) {
      heightDiff = hIdeal - 235;
    }
    const isInRange = heightDiff === 0;

    // 动态评估当前拼图格子的“大小均匀度”，追求所有图片面积最合理地最大化（最大程度避免过大或过小）
    const candidateSlots: GeneratedSlot[] = [];
    computeSlotRects(root, { x: 0, y: 0, w: PRD_IMAGE_AREA_WIDTH_MM, h: hIdeal }, PRD_GAP_MM, candidateSlots);
    const areas = candidateSlots.map((s) => s.rect.w * s.rect.h);
    
    // 计算标准差与均值的比率（变异系数 CV），该值越低说明面积越均匀
    const meanArea = areas.reduce((sum, a) => sum + a, 0) / areas.length;
    const variance = areas.reduce((sum, a) => sum + Math.pow(a - meanArea, 2), 0) / areas.length;
    const cv = meanArea > 0 ? Math.sqrt(variance) / meanArea : 0;
    
    // 最大/最小格子面积比率，该值越低说明两极分化越小
    const minArea = Math.min(...areas);
    const maxArea = Math.max(...areas);
    const ratio = minArea > 0 ? maxArea / minArea : Infinity;

    // 综合惩罚评分：CV权重为 10，辅以极值比例。同时，若最小格子面积小于 3500平方毫米（约占页面 3% 以下），施加惩罚以强力挤压掉极小格子的排版方案
    let penalty = cv * 10 + ratio;
    if (minArea < 3500) {
      penalty += (3500 - minArea) * 0.1;
    }

    let isBetter = false;
    if (!heightInVal && isInRange) {
      // 首次找到高度完美的方案，立为标杆
      isBetter = true;
      heightInVal = true;
    } else if (heightInVal && isInRange) {
      // 都在高度范围内，优先选择面积分配最均匀的（惩罚分极小化）
      if (penalty < bestPenalty) {
        isBetter = true;
      }
    } else if (!heightInVal && !isInRange) {
      // 都没有在高度范围内，若偏离差值极其接近（在 1mm 以内），则看哪个均匀性更好；否则偏离小的优先
      if (Math.abs(heightDiff - bestHeightDiff) < 1.0) {
        if (penalty < bestPenalty) {
          isBetter = true;
        }
      } else if (heightDiff < bestHeightDiff) {
        isBetter = true;
      }
    }

    if (isBetter || bestRoot === null) {
      bestRoot = root;
      bestHIdeal = hIdeal;
      bestImages = currentImages;
      bestPenalty = penalty;
      bestHeightDiff = heightDiff;
    }
  }

  const root = bestRoot!;
  const hIdeal = bestHIdeal;

  const containerW = PRD_IMAGE_AREA_WIDTH_MM; // 纸张可用宽度 418mm
  let fitW = containerW;
  let fitH = hIdeal;
  let startX = PRD_IMAGE_AREA_X_MM; // 0
  let startY = 20;

  if (hIdeal > 235) {
    // 偏高极端情况：如果所有的排列方案都偏高，为了严格保证：图片绝对不裁剪、左右边距绝对是0（占满418）
    // 只能将排版高度设定为 hIdeal。此时顶部边距设定为 20mm，底部边距会相应变窄（作为保底）
    fitW = containerW;
    fitH = hIdeal;
    startX = PRD_IMAGE_AREA_X_MM;
    startY = 20;
  } else {
    // 完美契合或超矮版面偏宽情况：为了在有底部 20mm 页脚的固定模板中，让排版区域在视觉上绝对居中，
    // 我们排除页脚高度（20mm）后，在剩余的可用高度（275mm）中进行上下垂直等比均分。
    // 这在 fitH 在 [215, 235] 时能精确还原顶边距在 [20, 30]、底边距在 [40, 50] 的规范；
    // 同时在 fitH < 215 的不可能三角超矮版式下，自动实现基于可用区高度的完美垂直等比居中。
    fitW = containerW;
    fitH = hIdeal;
    startX = PRD_IMAGE_AREA_X_MM;

    const usableHeight = PRD_PAGE_HEIGHT_MM - PRD_FOOTER_HEIGHT_MM; // 275mm
    startY = (usableHeight - fitH) / 2;
  }

  const generatedSlots: GeneratedSlot[] = [];
  computeSlotRects(root, { x: startX, y: startY, w: fitW, h: fitH }, PRD_GAP_MM, generatedSlots);

  // 转化为归一化坐标以适配 PreviewCanvas 和 PPTX 英寸导出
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

  return {
    id: 'dynamic-collage',
    name: `动态无损拼图 (种子: ${Math.round(seed * 100000)})`,
    imageCount: images.length,
    aspectRatio: '16:9',
    pagePadding: 0,
    gutter: PRD_GAP_MM,
    imageAreaHeight: fitH,
    footer: {
      height: PRD_FOOTER_HEIGHT_MM / PRD_PAGE_HEIGHT_MM,
      bgColor: 'B22222',
      textColor: 'FFFFFF',
      logoAreaWidth: 0.18,
    },
    slots,
    shuffledImages: bestImages,
    root,
  };
}
