import { useRef, useState } from 'react';
import { UploadIssue } from '../types/image';

interface UploadPanelProps {
  imageCount: number;
  canGenerate: boolean;
  onFilesSelected: (files: FileList | null) => Promise<void> | void;
  onClearImages: () => void;
  onGenerate: () => void;
  isExporting: boolean;
  onExport: () => void;
  uploadIssues: UploadIssue[];
}

export function UploadPanel({
  imageCount,
  canGenerate,
  onFilesSelected,
  onClearImages,
  onGenerate,
  isExporting,
  onExport,
  uploadIssues,
}: UploadPanelProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragOver(false);
    void onFilesSelected(event.dataTransfer.files);
  }

  return (
    <section className="panel">
      <div
        className={`upload-dropzone ${isDragOver ? 'is-dragover' : ''}`}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
      >
        <h2>上传图片</h2>
        <p>拖拽或点击选择图片（支持 1 - 9 张）</p>
        <div className="upload-actions">
          <button type="button" onClick={() => imageInputRef.current?.click()}>
            选择图片
          </button>
          <button type="button" className="secondary" onClick={onClearImages} disabled={imageCount === 0}>
            清空图片
          </button>
        </div>
        
        {uploadIssues.length > 0 && (
          <div className="upload-issues-block">
            <h4>读取提示：</h4>
            <ul>
              {uploadIssues.map((issue, idx) => (
                <li key={`${issue.fileName}-${idx}`}>{issue.fileName}：{issue.message}</li>
              ))}
            </ul>
          </div>
        )}
        
        <input
          ref={imageInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          hidden
          onChange={(event) => {
            void onFilesSelected(event.target.files);
            event.target.value = '';
          }}
        />
      </div>

      <div className="control-button-grid" style={{ marginTop: '14px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        <button type="button" className="secondary" onClick={onGenerate} disabled={!canGenerate}>
          重新排版预览
        </button>
        <button
          type="button"
          className="primary-button"
          onClick={onExport}
          disabled={!canGenerate || isExporting}
        >
          {isExporting ? '正在导出...' : '下载 PPT'}
        </button>
      </div>
    </section>
  );
}
