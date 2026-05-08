# Test Cases — Hyperframes vs Remotion 对比 Demo 站 (M1)

来源：`vattention/contexts/2026-05-03-hyperframes-vs-remotion-prompt-对比-demo-站/` 决策与 10 条 AC。
格式：`- [ ]` checkbox，便于后续 AI 测试框架自动勾选。

测试分四档：
- **U** Unit：函数级 / 模块级
- **I** Integration：前后端 / 子进程联调
- **E** E2E：浏览器层端到端
- **M** Manual：人工目测（视频/UI 主观验收）

---

## AC1：输入框 + 内置示例 prompt

- [ ] U-1.1 内置 prompt 列表包含 5 条，3 条来自程序化象限、2 条来自合成象限
- [ ] U-1.2 内置 prompt 数据结构含 `id` / `category` / `text` 三字段
- [ ] E-1.3 主页渲染输入框（`<textarea>`）和 5 个示例按钮
- [ ] E-1.4 点击任一示例按钮后，输入框 value 等于对应 prompt 文本
- [ ] E-1.5 输入框为空时"生成对比"按钮 disabled

## AC2：并行调 Claude 生成两套代码

- [ ] U-2.1 `callClaude(systemPrompt, userPrompt)` 通过 `execFile("claude", [...])` 调用 CLI，返回字符串结果
- [ ] U-2.2 system prompt A（Hyperframes）含可用素材清单、`data-*` 属性约束、要求只输出 HTML
- [ ] U-2.3 system prompt B（Remotion）含 React+Remotion API 约束、要求只输出 `Composition.tsx` 文件内容
- [ ] U-2.4 `extractCodeBlock(text, lang)` 能从 Claude 回复的 markdown 中抽取目标语言代码块；无代码块时整体当作代码返回
- [ ] I-2.5 `POST /api/generate { prompt }` 接口并行触发两次 `callClaude`，响应体含 `hyperframes.code` 与 `remotion.code` 两个字段
- [ ] I-2.6 单次生成耗时统计精确到 ms，分别附在响应体 `hyperframes.generateMs` / `remotion.generateMs`
- [ ] I-2.7 两次调用其中一路失败时，另一路结果仍正常返回（独立错误隔离）

## AC3：左面板 — Hyperframes 代码 + iframe 预览

- [ ] U-3.1 后端把生成的 HTML 写入 `hyperframes-project/index.html`
- [ ] I-3.2 后端首次提交时启动 `npx hyperframes preview`（端口 3001），后续提交复用该进程
- [ ] I-3.3 `GET /api/hyperframes/status` 返回 `{ ready: boolean, port: 3001, startMs }`
- [ ] E-3.4 左面板上半部分显示语法高亮的 HTML 代码（react-syntax-highlighter 或类似），不可编辑
- [ ] E-3.5 左面板下半部分 `<iframe src="http://localhost:3001/...">` 正常加载预览
- [ ] M-3.6 提交新 prompt 后，iframe 内容自动反映新 HTML（依赖 hyperframes preview 的热重载）

## AC4：右面板 — Remotion 代码 + mp4 播放

- [ ] U-4.1 后端把生成的 React 代码写入 `remotion-project/src/Composition.tsx`，并保证 `Root.tsx` / `index.ts` 引用它
- [ ] I-4.2 后端调 `@remotion/renderer` 的 `renderMedia` 输出 `remotion-project/out/video.mp4`
- [ ] I-4.3 渲染耗时统计精确到 ms，附在响应体 `remotion.renderMs`
- [ ] I-4.4 渲染成功后产物可通过静态路由 `GET /assets/remotion/video.mp4` 访问
- [ ] E-4.5 右面板上半部分显示语法高亮的 TSX 代码，不可编辑
- [ ] E-4.6 右面板下半部分 `<video src="/assets/remotion/video.mp4?v={timestamp}" controls>` 正常加载

## AC5：播放/暂停控件

- [ ] E-5.1 右面板 `<video>` 标签 `controls` 属性存在，浏览器原生展示播放/暂停按钮
- [ ] E-5.2 hyperframes preview 的 iframe 内置或暴露的播放控件可用（首选 hyperframes 自带 UI；若无则在 iframe 外加薄薄一层 postMessage 控制）
- [ ] M-5.3 人工点击两侧的播放/暂停，行为符合预期

## AC6：耗时显示

- [ ] U-6.1 `formatDuration(ms)` 输出形如 `1.23 s` 或 `420 ms` 的可读字符串
- [ ] E-6.2 左面板顶部展示「代码生成 X」「预览启动 Y」两行
- [ ] E-6.3 右面板顶部展示「代码生成 X」「视频渲染 Y」两行
- [ ] E-6.4 提交期间显示 `…` 或加载动画，完成后替换为实际耗时

## AC7：5 条内置示例 prompt

- [ ] U-7.1 程序化 #1：红色方块 3 秒匀速从左到右
- [ ] U-7.2 程序化 #2：标题 Hello, World 4 秒逐字符打字
- [ ] U-7.3 程序化 #3：圆形从中心放大全屏 + 蓝→紫渐变 2 秒
- [ ] U-7.4 合成 #1：intro.mp4 + logo.png 第 2 秒淡入 + music.wav，5 秒
- [ ] U-7.5 合成 #2：3 张照片串成 6 秒幻灯片 + bgm.mp3

## AC8：失败处理 + 重试

- [ ] U-8.1 后端捕获 `callClaude` 抛错并以 `{ error: { message, source } }` 形式返回到对应面板字段
- [ ] U-8.2 后端捕获 Remotion `renderMedia` 抛错；前端在右面板视频区显示
- [ ] E-8.3 任一面板失败时，该面板视频/预览区显示错误信息 + 「重试」按钮
- [ ] I-8.4 「重试」按钮触发 `POST /api/regenerate { side: "hyperframes" | "remotion", prompt }`，仅重跑该侧
- [ ] E-8.5 重试期间该面板进入 loading 状态，另一面板不受影响

## AC9：素材预置

- [ ] U-9.1 `assets/` 目录存在 7 个文件：`intro.mp4` / `logo.png` / `music.wav` / `photo1.jpg` / `photo2.jpg` / `photo3.jpg` / `bgm.mp3`
- [ ] I-9.2 后端启动时若 `assets/` 缺文件，给出明确警告（不阻塞启动）
- [ ] U-9.3 system prompt 中包含素材清单（路径 + 媒体类型 + 时长/分辨率）
- [ ] U-9.4 后端把 `assets/` 软链/复制到 `hyperframes-project/public/` 与 `remotion-project/public/`，让两边都能 src 到这些文件

## AC10：单一 npm run dev 启动

- [ ] U-10.1 根 `package.json` 含 `dev` 脚本，使用 `concurrently` 并行启动 frontend + backend
- [ ] I-10.2 启动后 frontend 默认端口 5173 可访问、backend 默认端口 3000 健康检查 `GET /api/health` 返回 200
- [ ] M-10.3 README 中给出零起步指南：`npm install` → `npm run dev` → 浏览器打开 http://localhost:5173

---

## 跨 AC 的共性测试

- [ ] U-X.1 类型定义：前后端共享 `types.ts` 含 `GenerateResponse` / `Prompt` / `Side` 等接口
- [ ] I-X.2 端到端用 `playwright` 跑一个示例 prompt 验证 AC1–AC6 主流程（如时间允许）
- [ ] M-X.3 同一 prompt 跑 3 次，观察 Claude 输出稳定性 + 渲染失败率
