# 贡献指南

感谢关注并参与 **BeadCraft · 拼豆工坊**！

## 开发流程

1. Fork 本仓库并创建功能分支：`git checkout -b feat/your-feature`
2. 安装依赖并启动开发服务器：
   ```bash
   npm install
   npm run dev
   ```
3. 修改代码后请确保单元测试和类型检查全部通过：
   ```bash
   npm test
   npm run typecheck
   npm run build
   ```
4. 提交清晰的 Commit 信息并创建 Pull Request。

## 新增或校准拼豆色卡

色卡定义位于 `src/core/palettes/` 目录下（如 `mard.ts`、`perler.ts`）：

1. 每条色卡记录包含 `{ code, name, hex }`：
   - `code`：品牌内唯一色号，不允许重复
   - `name`：简洁准确的中文颜色名称
   - `hex`：标准 6 位十六进制颜色，例如 `#E30328`
2. 如果新增品牌，请在 `src/core/types.ts` 的 `BrandId` 与 `src/core/palettes/index.ts` 中注册。
3. 运行 `npm test` 验证 `palettes.test.ts` 中的色号唯一性与合法性校验。
