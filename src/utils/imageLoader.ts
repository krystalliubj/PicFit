import { MAX_FILE_SIZE_BYTES } from '../config/constants';
import type { ImageAsset, UploadIssue } from '../types/image';
import { getOrientation, getResolutionScore, getResolutionWarning } from './imageAnalysis';

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
        return;
      }

      reject(new Error('文件读取结果异常'));
    };

    reader.onerror = () => {
      reject(new Error('文件读取失败'));
    };

    reader.readAsDataURL(file);
  });
}

function loadImageMeta(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => {
      resolve({ width: image.naturalWidth, height: image.naturalHeight });
    };

    image.onerror = () => {
      reject(new Error('图片解析失败'));
    };

    image.src = dataUrl;
  });
}

export async function loadImageAsset(file: File, index: number): Promise<ImageAsset> {
  if (!file.type.startsWith('image/')) {
    throw new Error('只支持 JPG、PNG、WebP 图片');
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('单张图片超过 25MB，请压缩后重试');
  }

  const dataUrl = await readFileAsDataUrl(file);
  const { width, height } = await loadImageMeta(dataUrl);
  const aspectRatio = width / height;
  const previewUrl = URL.createObjectURL(file);

  return {
    id: `${file.name}-${file.lastModified}-${index}-${Math.random().toString(36).substring(2, 9)}`,
    file,
    fileName: file.name,
    width,
    height,
    aspectRatio,
    orientation: getOrientation(aspectRatio),
    fileSize: file.size,
    resolutionScore: getResolutionScore(width, height),
    isMain: false,
    focalPoint: { x: 0.5, y: 0.5 },
    previewUrl,
    dataUrl,
    warning: getResolutionWarning(width, height),
    transform: { zoom: 1, pan: { x: 0.5, y: 0.5 } }, // 初始状态为 100% 缩放，居中对齐
  };
}

export async function loadImageAssets(files: File[]): Promise<{
  assets: ImageAsset[];
  issues: UploadIssue[];
}> {
  const settled = await Promise.allSettled(files.map((file, index) => loadImageAsset(file, index)));
  const assets: ImageAsset[] = [];
  const issues: UploadIssue[] = [];

  settled.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      assets.push(result.value);
      return;
    }

    issues.push({
      fileName: files[index]?.name ?? `文件 ${index + 1}`,
      message: result.reason instanceof Error ? result.reason.message : '图片读取失败',
    });
  });

  return { assets, issues };
}

export function revokeImageAssets(assets: ImageAsset[]): void {
  assets.forEach((asset) => {
    URL.revokeObjectURL(asset.previewUrl);
  });
}
