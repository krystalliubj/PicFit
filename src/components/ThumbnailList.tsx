import type { ImageAsset } from '../types/image';

interface ThumbnailListProps {
  images: ImageAsset[];
  onRemove: (imageId: string) => void;
}

function formatFileSize(size: number): string {
  if (size >= 1024 * 1024) {
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  }

  return `${Math.round(size / 1024)} KB`;
}

export function ThumbnailList({
  images,
  onRemove,
}: ThumbnailListProps) {
  return (
    <section className="panel">
      <div className="section-header">
        <h2>图片缩略图</h2>
        <span>{images.length} / 9</span>
      </div>
      <div className="thumbnail-grid">
        {images.map((image, index) => {
          return (
            <article key={image.id} className="thumbnail-card">
              <div className="thumbnail-image-wrapper">
                <img src={image.previewUrl} alt={image.fileName} className="thumbnail-image" />
                <span className="thumbnail-index">{index + 1}</span>
              </div>
              <div className="thumbnail-body">
                <strong title={image.fileName}>{image.fileName}</strong>
                <span>
                  {image.width} × {image.height}
                </span>
                <span>
                  {image.orientation} · {formatFileSize(image.fileSize)}
                </span>
                {image.warning ? <em>{image.warning}</em> : null}
              </div>
              <div className="thumbnail-actions">
                <button type="button" className="secondary" onClick={() => onRemove(image.id)}>
                  删除
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
