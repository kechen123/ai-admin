# 后台工作台（ai-admin）

面向各类后台业务的通用前端底座，提供共用后台布局、首页、设计系统展示页和三个可操作的 CRUD 示例。

技术栈为 React 19、TypeScript、Vite、Semi Design、React Router、TanStack Query 和 MSW，使用 Vitest 和 Playwright 验证。

## 已实现能力

| 模块 | 能力 |
| --- | --- |
| 用户管理 | 姓名或邮箱搜索、状态筛选、分页、新增、编辑、确认删除和恢复演示数据 |
| 商品管理 | 名称或 SKU 搜索、分类和状态筛选、分页、增删改、当前页批量上下架和恢复演示数据 |
| 分类管理 | 分类树与列表联动、搜索、状态筛选、分页、增删改和父子关系校验 |

三个模块复用列表、筛选、分页、编辑抽屉和确认交互。查询条件与页码保存在 URL 中。演示数据经 MSW 提供，在当前浏览器中持久化。列表可通过 `?scenario=empty` 或 `?scenario=error` 验证空态和请求失败。

## 启动与验证

```bash
npm ci
npm run dev           # http://localhost:5173，启用 MSW
npm run typecheck
npm run lint
npm run test
npm run build         # 普通构建，关闭演示数据拦截
npx playwright install chromium
npm run test:e2e      # Playwright 管理开发服务
npm run test:e2e:demo # Playwright 先做演示构建，再启动预览服务
```

如需预览带演示数据的构建，可运行 `npm run build:demo` 和 `npm run preview`。

## 使用 create-crud Skill

在 Codex 中打开本仓库，用自然语言请求新增一个完整 CRUD 模块，或输入 `$create-crud` 显式调用。例如 `$create-crud 新增供应商管理，字段包含名称、联系人、电话、状态和创建时间，支持按名称搜索、按状态筛选及增删改查`。局部样式、文案和 Bug 修复走常规开发流程。

Skill 先预检业务规则。活动类型、动态必填字段或其他影响结果的规则缺失时，先集中确认。字段和操作已明确时，沿用项目默认的分页、列表和抽屉交互，直接实现。新模块复用现有 API Client、Mock 数据接入与测试约定。[Skill 定义](./.agents/skills/create-crud/SKILL.md) · [业务模块开发规范](./docs/module-development.md) · [项目约定](./AGENTS.md)

## V1 发布验收

| 验证 | 结果 |
| --- | --- |
| TypeScript、Lint、Skill 格式校验 | 通过 |
| Vitest | 40 项通过 |
| Vite 普通构建、演示构建 | 通过 |
| 正式项目 Playwright · Chromium 演示构建 | 最终全量 66 项通过 |
| 正式项目 Playwright · Chromium 开发模式 | 全量运行 64 项通过，另两项修正等待条件后各连续通过两次 |
| 确认需求后生成的活动管理 · 隔离 Worktree | 4 项通过 |
| 标准供应商管理 · 隔离 Worktree | 3 项通过 |

开发模式测试会在首次页面初始化完成后再执行用例。本次验收修正了用例中的请求时序、弹窗焦点等待和隔离案例的状态标签定位。

## 已知限制

- 当前为前端底座，演示数据依赖浏览器 Service Worker 和本地存储。普通构建显示演示模式说明，尚未接入真实后端、认证或权限体系。
- Skill 的确认步骤由模型遵循。必须在人工确认前强制保持只读时，先用 Codex Plan 模式收集规则，确认后再发起实现回合。
- Vite 构建仍会报告主包大小和第三方依赖警告。
- 活动、会员和供应商用于隔离验收，正式项目提供用户、商品和分类管理。
