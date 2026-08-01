import './styles/app.css';
import { PreviewCanvas } from './components/PreviewCanvas';
import { ThumbnailList } from './components/ThumbnailList';
import { UploadPanel } from './components/UploadPanel';
import { useFrameDeckState } from './hooks/useFrameDeckState';
import { exportPresentation } from './utils/pptExport';

export default function App() {
  const {
    assignments,
    canGenerate,
    images,
    isExporting,
    draggingSlotId,
    selectedSlotId,
    slotList,
    statusMessage,
    uploadIssues,
    activeTemplate,
    
    // 多页面属性
    pages,
    activePageIndex,
    addPage,
    deletePage,
    selectPage,

    clearImages,
    generatePreview,
    handleImageFiles,
    handleSlotDragEnd,
    handleSlotDragStart,
    handleSlotDrop,
    handleSlotSelect,
    removeImage,
    setIsExporting,
    setStatusMessage,
  } = useFrameDeckState();

  async function handleExport() {
    // 筛选出所有已经生成了排版分配的页面进行导出
    const exportablePages = pages.filter(
      (p) => Object.keys(p.assignments).length > 0 && p.activeTemplate
    );

    if (exportablePages.length === 0) {
      setStatusMessage('无可导出的页面，请先上传图片并生成排版预览！');
      return;
    }

    try {
      setIsExporting(true);
      setStatusMessage(`正在导出多页 PPT（共 ${exportablePages.length} 页），请稍候。`);
      const fileName = await exportPresentation({
        pages: exportablePages,
        projectName: 'PicFit Export',
      });
      setStatusMessage(
        `导出成功：共 ${exportablePages.length} 页已导出至 ${fileName}。请在 Office/WPS 中确认。`
      );
    } catch (error) {
      setStatusMessage(
        error instanceof Error ? `导出失败：${error.message}` : '导出失败，请稍后重试。',
      );
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <h1>PicFit <span className="app-subtitle">图格</span></h1>
        </div>
      </header>

      <main className="workspace-grid">
        <div className="left-column">
          <UploadPanel
            imageCount={images.length}
            canGenerate={canGenerate}
            onFilesSelected={handleImageFiles}
            onClearImages={clearImages}
            onGenerate={generatePreview}
            isExporting={isExporting}
            onExport={handleExport}
            uploadIssues={uploadIssues}
          />
          <ThumbnailList
            images={images}
            onRemove={removeImage}
          />
        </div>

        <div className="center-column">
          {/* 页面管理标签栏 */}
          <div className="page-tabs-bar">
            <div className="tabs-container">
              {pages.map((page, index) => (
                <div
                  key={page.id}
                  className={`page-tab-item ${activePageIndex === index ? 'is-active' : ''}`}
                  onClick={() => selectPage(index)}
                >
                  <span>{page.name}</span>
                  {pages.length > 1 && (
                    <button
                      type="button"
                      className="delete-tab-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        deletePage(index);
                      }}
                      title="删除此页"
                    >
                      &times;
                    </button>
                  )}
                </div>
              ))}
              <button type="button" className="add-page-tab-btn" onClick={addPage}>
                + 新建页面
              </button>
            </div>
          </div>

          <PreviewCanvas
            assignments={assignments}
            draggingSlotId={draggingSlotId}
            selectedSlotId={selectedSlotId}
            slotList={slotList}
            activeTemplate={activeTemplate}
            onSlotSelect={handleSlotSelect}
            onSlotDragStart={handleSlotDragStart}
            onSlotDragEnd={handleSlotDragEnd}
            onSlotDrop={handleSlotDrop}
          />
          
          {statusMessage && (
            <div className="status-toast">
              <span className="status-indicator"></span>
              <span>{statusMessage}</span>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
