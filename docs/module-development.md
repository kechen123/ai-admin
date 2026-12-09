# 业务模块开发规范（CRUD）

以**用户管理**为标准的演示 CRUD 示例，商品、分类和操作日志展示批量操作、树形和只读流程。目录与文件按实际需求选用，共享列表与交互在 `src/pages/directory`，业务字段与校验留在所属模块。真实 API 按[后端接入指南](../.agents/skills/ai-admin/references/backend-integration.md)实现，复用本文适用的组件和测试方式。

## 目录与文件职责

```text
src/pages/<业务>/
  <Business>Page.tsx      页面组合：列表、筛选栏、表格列、行操作、编辑器与确认流程的装配
  <Business>Editor.tsx    编辑器（抽屉表单）：字段、Semi 表单规则、normalize 归一化
  <Business>Api.ts        业务 API 与类型：URL、字段类型、请求函数、筛选条件声明、纯校验函数
  <业务>.css              页面专属样式（表格最小宽度、业务列布局等）
  <纯逻辑>.ts             仅在有可独立测试的纯逻辑时创建（如分类层级 categoryHierarchy.ts）
  <纯逻辑>.test.ts        与源文件同名的 Vitest 测试
src/mocks/
  <business>Handlers.ts  业务 Handler：查询、新增、修改、删除（含权威校验）
  <business>Seed.ts      种子数据（需要初始演示数据时）
  handlers.ts            共享 Handler 数组：注册各业务 Handler（新增模块在此追加）
tests/e2e/<business>.spec.ts   Playwright E2E（按业务一个文件）
```

- 不建提前空目录、通用数据层或全局状态仓库；页面专属示例与样式随页面维护。
- 文件按需创建：简单模块可以只有 Page + Editor + Api（如用户管理）；出现层级计算、复杂筛选等可测纯逻辑时再拆独立文件（如分类管理的 `categoryHierarchy.ts` + 同名测试）。
- 类型与校验函数放 `<Business>Api.ts`（如 `UserFields`、`validPrice`、`validSortOrder`），仅当多个文件共享且体量大时才拆 `types.ts` / `validation.ts`。

## 标准 CRUD 参考实现：用户管理

按以下链路阅读 `src/pages/users/` 与 `src/mocks/userHandlers.ts`、`tests/e2e/users.spec.ts`，即可复制出一个新模块的骨架：

1. **数据类型**（`usersApi.ts`）：`UserFields` 描述写入字段（表单提交体），`ManagedUser extends UserFields` 追加 `id: string`、`updatedAt: string`（ISO 时间）。列表响应为 `ListResult<ManagedUser>`（`src/app/demoList.ts`：`{ rows, total, page }`）。
2. **输入与响应**：表单值先在 `UserEditor.tsx` 的 `normalize` 中归一化（trim、大小写、字符串转数字），再作为 `UserFields` 提交。服务端错误为 `{ message, field? }`（`src/app/apiClient.ts` 的 `ApiError`）。
3. **API 调用**（`usersApi.ts`）：`fetchUsers(query, signal)` 用 `apiRequest` + `listSearchParams` 发起带查询条件的 GET；`saveUser` 用 `sendJson` 区分 POST/PATCH；`deleteUser` 用 `apiRequest` DELETE；`resetUsers` 为演示还原接口。按本次业务提供所需操作。
4. **Mock 校验与存储**（`userHandlers.ts`）：`createDemoStore('users', seed)` 提供 `read/write/reset/remove/mutate`（`src/mocks/demoStore.ts`）；写入函数（如 `writeUser`）在 `store.mutate` 内基于**最新存储**做权威校验（必填、格式、唯一性），返回 `mockError(message, status, field)` 供抽屉按 `field` 回填。列表用共享 `demoList`（过滤 → 排序 → 分页），业务条件由 `matches` 回调自行读取 `URLSearchParams`。
5. **路由与菜单**（`src/app/routes.tsx`、`src/mocks/menuSeed.ts`）：在 `appRoutes` 登记稳定 `id`、路径、标题、图标、页面和所需访问权限。默认演示菜单节点以 `routeId` 对应页面 `id`，分组使用 `parentId`。
6. **列表与表单组合**（`UsersPage.tsx`）：`useDirectoryList` 管查询与 URL；`DirectoryHeader` / `DirectoryFilterBar` / `DirectoryTable` / `DirectoryEmpty` / `RowActions` / `DirectoryStatus` / `DirectoryDate` 搭出列表骨架；表格列（`ColumnProps`）留在业务页。`UserEditor` 经 `DirectoryEditor`（抽屉）承载字段。
7. **保存与删除**：`useDirectoryEditor`（保存：防重复提交、成功 Toast、失败反馈、放弃修改确认）与 `useDirectoryConfirmation`（删除等二次确认：确认中禁用、失败 Banner、关闭后焦点回退）。删除/恢复后的 `run` 回调内 `await refresh()`。
8. **缓存刷新**：`refresh()` = `invalidateQueries({ queryKey: [<key>] })`（`useDirectoryList.ts`）。分类等多查询模块用同一前缀、不同查询键（列表 `['demo-categories', query]`，树 `['demo-categories', 'tree', scenario]`），一次 `refresh` 全部生效。
9. **验证**：`tests/e2e/users.spec.ts` 覆盖搜索/筛选/重置/分页、表单校验与失败反馈、删除确认与页码修正、URL 恢复、Esc 与焦点恢复、删除失败保留弹窗。新模块至少覆盖同类主流程 + 自身业务校验。

## 扩展示例

- **商品：业务筛选下拉与批量操作**（`src/pages/products/`）。`productCategorySelect: DirectorySelectFilter<'category'>`（`productsApi.ts`）把「商品分类」下拉的字段名、标签、选项、默认值传给共享 `DirectoryFilterBar`；`productConditions: DirectoryConditions<{ category: string }>` 声明 URL 条件解析。批量上下架由 `ProductsPage` 的 `toolbar` 插槽 + `rowSelection` 控制，批量接口 `updateProductStatuses` 与并发局部更新校验在 `productHandlers.ts` 的 `batchStatus`。
- **分类：树与列表联动**（`src/pages/categories/`）。`CategoryTree.tsx`（可访问树面板：展开补齐、Tab 入口与焦点回退）与列表（`useDirectoryList` + `categoryConditions`）通过 `nodeId` URL 参数联动；层级纯逻辑（构树、后代收集、上级校验、稳定排序、祖先链与 Tab 入口推导 `resolveTabEntry`）在 `categoryHierarchy.ts`，Handler 与前端共用。上级选项排除自身及全部后代（`CategoryEditor` 用 `collectSubtreeIds`），Handler 侧 `checkParent` 拒绝自身、后代与不存在的父级，删除前校验子分类（`categoryHandlers.ts`）。
- **操作日志：只读列表和详情**（`src/pages/system/logs/LogsPage.tsx`）。复用列表查询、URL 条件、空态和重试，行尾只提供打开详情抽屉。抽屉从当前行展示摘要，业务另有详情端点时由该模块查询。

### 分类树筛选约定（Phase 3）

- 选中节点显示**该节点及全部后代**；关键字、状态与节点条件取交集；筛选与排序先于分页。
- 选择「全部分类」清除节点条件；选中节点用独立 `nodeId` URL 参数（其余沿用 `keyword`、`status`、`page`、`pageSize`、`sort`、`order`、`scenario`）。
- 切换节点或右侧筛选回到第 1 页；右侧「重置」只清关键字和状态，保留左侧选中节点。
- 刷新与前进/后退恢复选中，并在**选中节点或其祖先路径变化时**展开其祖先（换父级后展开新祖先；用户手动折叠保持折叠，列表选中条件不变）。
- **URL 修正规则**：自动修正在同一条决策与写入路径中完成（`CategoriesPage` 的单一 effect，一次 `setParams`），不依赖函数式写法合并多批调用。`nodeId` 未确认有效前，共享 Hook 的页码写回挂起（`useDirectoryList` 的 `holdPageCorrection`），失效节点的空列表不会把页码提前收紧。树确认无效后，列表的有效条件切换为「全部分类」（`conditionOverride`）：**回退请求进入列表查询状态**（TanStack Query），复用列表的加载 / 错误 / 重试 UI——该查询失败时保留当前 URL、列表显示错误、「重试」按有效条件重发该回退请求；成功后以**回退结果**校正页码（保留对回退结果仍有效的页码、修正超界页码）并一次 `replace` 写回（清理 `nodeId`，保留筛选、排序、每页条数与无关参数）。守卫与请求共用 `normalizeDirectoryQuery` 归一化（非法 `status` 视为「全部状态」，额外条件非法值回退默认），请求期间筛选或导航变化时旧结果不改写新 URL；占位数据与过期结果不写回页码。回退条件与修正后 URL 的查询条件一致，`replace` 后命中同一查询键，不重复发请求。节点有效时的页码修正仍由共享 Hook 按列表结果执行（与用户、商品一致）。
- **失效节点处理**：先由树确认（仅在树成功加载后判定无效），确认后按上述规则回退「全部分类」；树请求失败时保留原节点条件。
- **模拟错误方式**：列表用 `scenario=empty|error`（空态 / 失败）；树的演示失败条件独立为 `treeScenario=error`，与列表 `scenario` 无关。任一方失败不影响另一方（列表失败时树仍可用、树失败时列表仍可用且保留 `nodeId`）；「重试」只重新发起对应请求。树端点返回全量数据，不受列表搜索、分页和空态影响。

## 公共 CRUD 能力（src/pages/directory）

| 符号 | 文件 | 职责 |
| --- | --- | --- |
| `DirectoryPage` | `DirectoryList.tsx` | 页面外壳 + 演示模式门控（`useDemoMocking`），普通构建显示说明 |
| `DirectoryHeader` | `DirectoryList.tsx` | 页面标题 + 主操作「新增<实体>」；次操作 `onReset`（恢复演示数据）可选 |
| `DirectoryFilterBar` | `DirectoryList.tsx` | 关键字、状态、搜索、重置；业务下拉经 `select: DirectorySelectFilter<V>` 传入 |
| `DirectoryTable` | `DirectoryList.tsx` | 表格容器：`toolbar` 插槽、横向滚动、总数与分页 |
| `DirectoryEmpty` | `DirectoryList.tsx` | 空态 / 失败重试 |
| `RowActions` / `DirectoryStatus` / `DirectoryDate` | `DirectoryList.tsx` | 行操作、状态标签、时间格式化 |
| `DirectoryEditor` / `DirectoryFormSelect` | `DirectoryEditor.tsx` | 抽屉表单：焦点进入/回退、Esc、放弃修改确认、字段错误回填（`ApiError.field`） |
| `useDirectoryEditor` | `useDirectoryEditor.ts` | 保存流程（防重复、Toast、失败反馈） |
| `useDirectoryConfirmation` | `DirectoryConfirmation.tsx` | 确认流程（删除/恢复/批量）+ `restoreDirectoryFocus` |
| `useDirectoryList` / `normalizeDirectoryQuery` | `useDirectoryList.ts` | 查询（支持 `conditionOverride` 有效条件覆盖，查询键含覆盖值）、请求取消、占位数据、服务端页码修正（`holdPageCorrection` 可挂起）、缓存失效；`normalizeDirectoryQuery` 为查询请求与 URL 修正守卫共用的归一化 |
| `DirectoryConditions` / `DirectorySelectFilter` / `DirectoryFilters` | `useDirectoryList.ts` | 额外 URL 条件与筛选下拉的类型化声明 |
| `readListQuery` / `listSearchParams` / `applyListQueryUpdate` / `applyResolvedPage` / `readChoiceParam` / `readStringParam` | `src/app/demoList.ts` | 查询状态解析/序列化的纯逻辑（含默认值省略、无关参数保留） |
| `textRule` | `directoryValidation.ts` | 表单规则助手（先 trim 再校验） |

- 额外 URL 条件由调用方声明：`DirectoryConditions<T>` 的 `defaults`（默认值省略规则）+ `parse`（解析并校验，非法回退默认）。商品用 `category`，分类用 `nodeId`，用户不声明。共享层不引用任何具体业务字段。
- 业务列、表单字段、字段校验、层级计算、批量选择、库存展示等一律留在业务模块；只有三个模块都稳定共享的行为才进 `directory/`。

## 职责划分

| 关注点 | 负责方 |
| --- | --- |
| URL 查询（解析、默认值省略、页码修正、历史导航） | 共享：`useDirectoryList` + `demoList.ts` 纯逻辑；业务声明 `DirectoryConditions` |
| 表格列与展示（含截断与 title） | 业务：`<Business>Page.tsx` 的 `ColumnProps` |
| 数据归一化（trim、数字转换、空值映射） | 业务：编辑器 `normalize` + Handler 写入前再归一化 |
| 业务校验 | 业务：表单规则（即时反馈）+ Handler 权威校验（`mutate` 内、基于最新存储、带 `field`） |
| 错误回填 | 共享：`DirectoryEditor` 依据 `ApiError.field` `setError`；业务提供 `initial` 字段名对齐 |
| 缓存刷新 | 业务触发（保存/删除回调里 `refresh()`）；共享实现失效逻辑 |
| 演示模式（MSW 门控、普通构建提示） | 共享：`DirectoryPage` + `src/mocks/useDemoMocking.ts` |
| 种子与持久化 | 业务：`src/mocks/<business>Seed.ts` + `createDemoStore('命名空间', seed)` |

## 何时用公共能力、何时直接扩展

- 列表、筛选、分页、抽屉编辑、二次确认、演示门控 → 用 `src/pages/directory` 现有组件与 Hook。
- 业务下拉筛选 → 传 `DirectorySelectFilter` 配置，不要改共享组件。
- 页面级特殊布局（如分类的树 + 列表双栏）→ 业务页面自行组合（`CategoriesPage.tsx` 的 `categories-layout`），公共组件仍用于每块内容。
- 单条记录的特有交互（批量选择、树、库存标签）→ 直接用 React / Semi 组件写在业务模块；不要把业务分支塞进共享层（禁止按实体名称分支、动态 schema）。
- 共享接口使用明确的 TypeScript 类型（`ListQuery`、`ListResult<T>`、`DirectoryConditions<T>`），不使用 `any`。

## 设计 token 与可访问性

- 视觉变量只引用 `src/styles/tokens.css`（间距 4px 基准、控件 32px、圆角、文字色阶）；不写魔法值。
- 主操作 `type="primary" theme="solid"`；危险操作 `type="danger"`（重点删除 `theme="solid"`）并配文字后果；每个区域只放一个主操作。
- 浮层：短流程确认用 `Modal`，单条记录编辑/查看用 `SideSheet`；打开焦点进入浮层、Esc 可关、关闭后焦点回触发按钮（共享组件已处理）。
- E2E 定位一律用可访问名称：表单控件 `aria-label`/`label`，独立 Select 用 `aria-labelledby` 指向可见标签，树提供 `role="tree"`/`role="treeitem"`、`aria-selected`、`aria-expanded` 与节点 `aria-label`；键盘可达（Tab、方向键、Enter/Space）。
- 长文本截断用 `ellipsis` + `title`（或 `showTitle`）保留完整内容查看方式。

## 测试与验证

- **Vitest**（`src/**/*.test.ts`）：纯逻辑必须测——查询状态解析/序列化（`src/app/demoList.test.ts`：默认值、非法值、额外条件、无关参数保留、页码回退与节点条件清理互不覆盖）、层级逻辑（`categoryHierarchy.test.ts`：根节点、三级后代、合法换父级、自身、后代、不存在的父级）、侧栏偏好、筛选函数。
- **Playwright**（`tests/e2e/*.spec.ts`）：每个用例独立浏览器上下文（种子数据确定）。覆盖主流程 + 业务校验 + 失败反馈 + URL 恢复 + 焦点/键盘。跨 UI 校验服务端权威规则时，在同一测试环境用 `page.evaluate(fetch(...))` 对真实 MSW Handler 发请求（如非法 PATCH 被拒且存储未变）。布局用例检查 1280/1440/1920（分类）或 820–1920（用户/商品）。
- **截图**：布局用例内以 `PHASE3_SCREENSHOTS=1`（分类）/`PHASE2_SCREENSHOTS=1`（用户、商品）门控输出到 `screenshots/phase2|phase3/`。
- **命令**：

```bash
npm run typecheck      # tsc -b（src + 配置 + e2e，strict）
npm run lint           # oxlint
npm run test           # Vitest
npm run test:e2e       # Playwright（自动拉起 dev）
npm run build          # 类型检查 + 普通构建（禁用 MSW）
npm run test:e2e:demo  # 演示构建 + 预览（4173）上的完整 E2E
```

- 提交前必须通过 `npm run typecheck && npm run lint && npm run test && npm run test:e2e`；改动 Mock/构建行为时补跑 `npm run build` / `npm run test:e2e:demo`。

## 演示 CRUD 模块接入清单

1. `src/pages/<业务>/` 建 Page、Editor、Api（+按需纯逻辑与样式）。
2. `src/mocks/<business>Handlers.ts` + 种子，`createDemoStore` 独立命名空间，`handlers.ts` 注册。
3. `routes.tsx` 追加 `appRoutes` 一项。默认侧栏在 `src/mocks/menuSeed.ts` 登记 `routeId` 和所属分组。按需登记 `src/app/permissions.ts` 和演示角色授权。
4. 业务条件用 `DirectoryConditions` / `DirectorySelectFilter` 声明，不改共享层。
5. Vitest 覆盖纯逻辑；`tests/e2e/<business>.spec.ts` 覆盖主流程与校验。
6. 跑全量验证命令并核对截图。
