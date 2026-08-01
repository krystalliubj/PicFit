# FrameDeck Phase 0 技术说明

## 1. 本轮实现范围

本轮实现 4 图、6 图和 9 图三种不规则版式：

- 上传正好 4、6、9 张本地图片时自动适配对应排版
- 自动识别横图 / 竖图 / 近方图
- 不规则不固定行网格预览 (4 图左大右堆、6 图对称均衡、9 图经典三行)
- 指定主图
- 点击或手动拖拽两张图片完成位置交换
- 填写项目名称和页面标题
- 上传 1 个 Logo
- 动态版式 16:9 导出 `.pptx`

未实现：
- 4、6、9 以外数量自适应
- 多页 PPT
- 焦点拖拽
- AI / API / 登录 / 数据库
- 云端存储
- 手机端适配

## 2. 技术路线

### 前端

- React
- TypeScript
- Vite

### 图片处理

- 浏览器 `File API`
- `FileReader.readAsDataURL`
- `Image` 元素读取宽高
- 预览使用浏览器对象 URL
- 导出使用原始图片的 base64 data URL

### PPT 导出

- `PptxGenJS`
- 所有图片、文字、底栏、Logo 均以独立对象写入
- 不输出整页截图

## 3. 多图不规则模板

模板文件：`src/config/templates.ts`

定义了 4 图、6 图和 9 图版式，全部使用 0~1 的归一化坐标定义：
- **4 图 (layout-4-irregular)**: 1 个大横图 (Hero) + 3 个等高小横图。
- **6 图 (layout-6-balanced)**: 2个大横图 + 4个竖图对称混排。
- **9 图 (layout-9-irregular)**: 经典三行不规则。

模板、图片分析、分配逻辑、PPT 导出均与 UI 代码解耦。

## 4. 图片分配规则

实现文件：`src/utils/imageAssignment.ts`

分配逻辑：
1. 用户指定主图时，主图固定进入 Hero 槽位。
2. 未指定主图时，自动从池中选择最适合 Hero 槽比率且分辨率最高的图片作为主图。
3. 竖图优先分配给模板中更偏向 `portrait` 的槽位。
4. 横图优先分配给更偏向 `landscape` 的槽位。
5. 近方图和其余图片按比例差绝对对数值进行全局匹配。

匹配成本计算式：
```ts
abs(log(imageAspectRatio / slotAspectRatio))
```

## 5. 网页预览裁切方案

实现文件：`src/utils/cropMath.ts`

网页预览使用 centered cover：

- 不拉伸
- 不留白边
- 默认焦点为中心
- 当前阶段不支持手动焦点拖拽

## 6. PPT 导出裁切方案

实现文件：`src/utils/pptExport.ts`

当前导出不是先在浏览器把图片裁成新文件再写入 PPT。

当前做法是：

1. 将原始图片 base64 data URL 写入 PPT
2. 根据图片比例和槽位比例，计算“cover 后的有效图片尺寸”
3. 使用 `PptxGenJS` 的 `sizing.type = 'cover'`
4. 把有效尺寸写入 `sizing.w / sizing.h`
5. 让 PowerPoint 通过 `srcRect` 裁切隐藏区域

这意味着当前实现目标是：

- PPT 内保留完整原图
- 通过 PPT 自身裁切参数表现网页中的 cover 结果

## 7. 为什么没有采用“浏览器预裁切后再导出”

因为那样虽然容易得到视觉一致性，但会丢掉被裁掉的原图区域。

本轮目标优先验证：

- PPT 中每张图是否仍然是独立对象
- 是否能保留原图并通过 PPT 裁切参数复现结果

## 8. 裁切是否可恢复的验证方法

### 已执行验证

我在当前 Windows 环境中做了两层验证：

#### A. OOXML 检查

对导出的测试文件解压并检查 `ppt/slides/slide1.xml`：

- 能看到非零的 `<a:srcRect ... />`
- 说明 PPT 中确实写入了裁切区域，而不是整页截图

示例结果：

```xml
srcRect l="21556" r="21556" t="0" b="0"/>
srcRect l="14286" r="14286" t="0" b="0"/>
```

#### B. Windows PowerPoint COM 打开验证

使用 PowerPoint COM 自动打开测试文件，结果：
- 文件可正常打开
- 独立对象数量正确 (支持多模板匹配导出，对应 4/6/9 槽位对象数量分别生成)
- 对象命名可读，例如：
  - `FD_IMAGE_001`
  - `FD_PROJECT_NAME`
  - `FD_FOOTER_BG`
  - `FD_LOGO`

另外，在裁切测试样例中可观察到：

- `PictureWidth > ShapeWidth`

这说明图片在 PPT 内部的实际内容范围大于当前可见框，隐藏区域并未被物理裁掉。

### 当前结论

**结论：当前实现采用的是“保留完整原图 + PPT 裁切参数”的路线，不是预裁切降级方案。**

但需要如实说明两点：

1. 我已经拿到 OOXML 和 PowerPoint COM 的间接证据，证明隐藏区域仍在 PPT 中
2. 我没有在当前 CLI 环境里完成“人工点击进入 PowerPoint 裁剪模式并把隐藏区域拖回”的 UI 级手动验证

因此更准确的表述是：

- **技术路径上，当前实现属于可恢复裁切路线**
- **Windows 侧已完成文件打开、对象独立、裁切参数写入验证**
- **“人工进入裁剪状态拖回隐藏区域”的最后一步，建议你在 PowerPoint UI 中再做一次手工确认**

## 9. Windows 测试结果

已验证：

- Windows 环境可生成 `.pptx`
- Windows PowerPoint COM 可正常打开
- 对象数量正确
- 对象命名正确
- 裁切参数已写入 OOXML

当前可确认：

- 不是整页截图导出
- 图片、文字、底栏、Logo 均为独立对象

## 10. macOS 测试结果

**未验证。**

当前环境无法直接运行 macOS PowerPoint，因此不能默认兼容。

Phase 0 文档中应明确标记：

- macOS PowerPoint：待人工验证

## 11. 已知限制

1. 当前仅支持正好 4、6 或 9 张图片，上传其他数量会给出红字不满足提示，暂时无法点击排版生成。
2. 页面尺寸及导出比例固定为 16:9 宽屏版式。
3. 当前只支持一个固定底栏样式。
4. 当前未实现焦点拖拽，因此 PPT 也只做居中 cover
5. 当前未做 HEIC、EXIF 方向修正、文件夹导入
6. 当前未做多方案生成
7. 当前未做完整撤销栈，只支持撤销最近一次交换
8. 当前构建包体偏大，Vite 有 chunk size warning，但不影响 Phase 0 运行

## 12. 进入第二步前仍需解决的问题

1. 用真实用户图片做一次完整人工导出验证
2. 在 Windows PowerPoint UI 中手工确认“重新进入裁剪后是否能直接拖回隐藏区域”
3. 在 macOS PowerPoint 上做同样验证
4. 用真实建筑 / 室内案例图检查“网页预览 vs PPT 导出”偏差
5. 再决定 Phase 1 是否继续沿用 `PptxGenJS`

## 13. 启动方式

```bash
npm install
npm run dev
```

构建：

```bash
npm run build
```
