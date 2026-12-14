# BeadCraft · 拼豆工坊

开源、零后端、纯浏览器本地运行的**照片转拼豆图纸生成器与拼搭辅助工作台**。

在线体验地址（启用 GitHub Pages 后访问）：https://z18631688133-ui.github.io/pinpinle/

上传任意图片即可在本地通过 CIELAB (`DE2000`) 感知色差算法映射为标准拼豆色号，支持交互式像素修图、逐行拼豆打卡与高清分板打印导出，保护图片隐私，部署即可用。

---

## 核心特性

- **多品牌色卡内置**：原生支持 **MARD**（A–M 系列 160+ 色）、**Perler**、**Artkal (S/C)** 与 **Hama Midi** 四大主流拼豆色卡，支持保留结构跨品牌切换映射。
- **感知色彩与智能限色**：基于 CIELAB `DE2000` 色差匹配，支持最小感知代价迭代限色（保留眼睛/轮廓等高对比小面积关键细节）、`Floyd-Steinberg` / `Atkinson` 色彩抖动及四角泛洪智能去背。
- **交互式图纸编辑器**：
  - 画笔（`B`）、油漆桶填充（`G`）、吸管（`I`）、橡皮（`E`）、抓手平移（`H` / `Space`）、滚轮定点缩放
  - 全局色号一键替换、水平镜像、90° 旋转、40 步撤销/重做（`Ctrl+Z` / `Ctrl+Y`）
  - 一键切换**圆豆拟真** / **像素方块**视图，按住对比原图
- **拼豆辅助模式**：
  - 点击单颗拼豆或色号批量打卡，实时统计整体及各色完成度
  - 逐行高亮引导（支持键盘 `↑` / `↓` 步进与整行完成）
  - 本地 `localStorage` 自动保存进度，刷新页面不丢失
- **多格式专业导出**：
  - **高清 PNG 图纸**：含行列坐标、单元格色号、29×29 / 52×52 分板参考线与底部配料清单
  - **PDF 分板打印**：自动生成总览清单页 + 按拼板规格切分的单板高清打印页
  - **CSV 配料表**（兼容 Windows Excel UTF-8 BOM）与 **JSON 工程文件**导入/导出
- **深/浅双主题 & 响应式布局**：极简瑞士风格界面，支持桌面端与平板/窄屏抽屉操作。

---

## 本地运行

需要 [Node.js](https://nodejs.org/) `>= 18`。

```bash
# 1. 安装依赖
npm install

# 2. 启动本地开发服务器
npm run dev

# 3. 运行单元测试
npm test

# 4. 类型检查与生产构建
npm run build
```

---

## 一键部署到 GitHub Pages

仓库已内置 [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)：

1. 将代码推送到你的 GitHub 仓库 `main` 分支。
2. 打开仓库 **Settings → Pages → Build and deployment**，将 **Source** 设置为 **GitHub Actions**。
3. 每次推送 `main` 分支后，Workflow 会自动运行单元测试、执行 `npm run build` 并部署到 GitHub Pages。

---

## 技术栈

- **框架**：React 19 + TypeScript 5 + Vite 6
- **样式与图标**：Tailwind CSS v4 + Phosphor Icons
- **导出引擎**：HTML5 Canvas 2D + jsPDF
- **测试**：Vitest

---

## 参与贡献

欢迎提交 Issue 或 Pull Request 来完善色卡校准、新增品牌或优化交互，详见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 开源协议

基于 [MIT License](LICENSE) 开源。
