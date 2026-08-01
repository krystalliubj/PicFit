import type { AssignedImageMap } from '../types/export';
import type { LayoutSlot, LayoutTemplate } from '../types/layout';

interface PreviewCanvasProps {
  assignments: AssignedImageMap;
  draggingSlotId: string | null;
  selectedSlotId: string | null;
  slotList: LayoutSlot[];
  activeTemplate: LayoutTemplate | null;
  onSlotSelect: (slotId: string) => void;
  onSlotDragStart: (slotId: string) => void;
  onSlotDragEnd: () => void;
  onSlotDrop: (sourceSlotId: string, targetSlotId: string) => void;
}

export function PreviewCanvas({
  assignments,
  draggingSlotId,
  selectedSlotId,
  slotList,
  activeTemplate,
  onSlotSelect,
  onSlotDragStart,
  onSlotDragEnd,
  onSlotDrop,
}: PreviewCanvasProps) {
  return (
    <section className="panel preview-panel">
      <div className="section-header">
        <h2>页面预览</h2>
        <span>{activeTemplate ? activeTemplate.name : '等待上传图片匹配版式'}</span>
      </div>

      <div className="page-preview">
        <div className="page-preview-inner">
          {activeTemplate ? (
            slotList.map((slot) => {
              const assignment = assignments[slot.id];
              const image = assignment?.asset;

              return (
                <button
                  key={slot.id}
                  type="button"
                  className={`preview-slot ${selectedSlotId === slot.id ? 'is-selected' : ''} ${
                    draggingSlotId === slot.id ? 'is-dragging' : ''
                  }`}
                  draggable={Boolean(image)}
                  onDragStart={(event) => {
                    if (!image) {
                      event.preventDefault();
                      return;
                    }

                    event.dataTransfer.effectAllowed = 'move';
                    event.dataTransfer.setData('text/plain', slot.id);
                    onSlotDragStart(slot.id);
                  }}
                  onDragEnd={() => onSlotDragEnd()}
                  onDragOver={(event) => {
                    if (!image) {
                      return;
                    }

                    event.preventDefault();
                    event.dataTransfer.dropEffect = 'move';
                  }}
                  onDrop={(event) => {
                    if (!image) {
                      return;
                    }

                    event.preventDefault();
                    const sourceSlotId = event.dataTransfer.getData('text/plain');
                    if (!sourceSlotId) {
                      return;
                    }

                    onSlotDrop(sourceSlotId, slot.id);
                  }}
                  style={{
                    left: `${slot.x * 100}%`,
                    top: `${slot.y * 100}%`,
                    width: `${slot.w * 100}%`,
                    height: `${slot.h * 100}%`,
                  }}
                  onClick={() => onSlotSelect(slot.id)}
                >
                  {image ? (
                    <div className="preview-image-container" style={{ width: '100%', height: '100%', overflow: 'hidden', position: 'relative' }}>
                      <img
                        src={image.previewUrl}
                        alt={image.fileName}
                        className="preview-image"
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                        }}
                      />
                    </div>
                  ) : (
                    <div className="preview-placeholder">待分配</div>
                  )}
                  <span className="slot-label">{slot.id}</span>
                </button>
              );
            })
          ) : (
            <div className="preview-empty-state">
              <div className="preview-empty-text">
                <h3>暂无预览</h3>
                <p>请上传 1 到 9 张图片以开始排版。</p>
              </div>
            </div>
          )}

          {activeTemplate && (
            <div
              className="preview-footer"
              style={{
                height: `${activeTemplate.footer.height * 100}%`,
                visibility: 'hidden', // 隐藏整个预览页脚文字和区域
              }}
            >
              <div className="footer-cell footer-left">项目名称</div>
              <div className="footer-cell footer-center">页面标题</div>
              <div className="footer-cell footer-right" style={{ visibility: 'hidden' }}>
                <span>Logo</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
