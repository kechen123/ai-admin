# 业务模块开发规范（CRUD）

以**用户管理**为标准的演示 CRUD 示例，商品、分类和操作日志展示批量操作、树形和只读流程。目录与文件按实际需求选用，共享列表与交互在 `src/shared/directory`，业务字段与校验留在所属模块。真实 API 按[后端接入指南](../.agents/skills/ai-admin/references/backend-integration.md)实现，复用本文适用的组件和测试方式。

## 目录与文件职责

```text
src/features/<业务>/
  <Business>Page.tsx      页面组合：列表、筛选栏、表格列、行操作、编辑器与确认流程的装配
  <Business>Editor.tsx    编辑器（抽屉表单）：字段、Semi 表单规则、normalize 归一化
  <business>Model.ts      业务记录、写入字段、纯校验、业务筛选和接口约定
  <business>Api.ts        HTTP 请求与响应，按需透传取消信号
  <业务>.css              页面专属样式（表格最小宽度、业务列布局等）
  <纯逻辑>.ts             仅在有可独立测试的纯逻辑时创建（如分类层级 categoryHierarchy.ts）
  <纯逻辑>.test.ts        与源文件同名的 Vitest 测试
src/mocks/<业务>/
  <business>Handlers.ts  业务 Handler：查询、新增、修改、删除（含权威校验）
  <business>Seed.ts      种子数据（需要初始演示数据时）
src/mocks/runtime/handlers.ts  统一注册各业务 Handler
tests/e2e/<business>.spec.ts   Playwright E2E（按业务一个文件）
```

- 不建提前空目录、通用数据层或全局状态仓库；页面专属示例与样式随页面维护。
- 表格与表单装配留在业务页面，数据契约和业务纯逻辑放在 `*Model.ts`。目录内使用相对导入，跨目录使用 `@/` 直接导入模块。
- Mock Handler 共享模型里的类型、字段校验和筛选规则。应用路由负责演示模式接入，共享列表与表单独立运行。

## 标准 CRUD 参考实现：用户管理

按以下链路阅读 `src/features/users/` 与 `src/mocks/users/userHandlers.ts`、`tests/e2e/users.spec.ts`，即可复制出一个新模块的骨架：

1. **数据类型**（`userModel.ts`）。`UserFields` 描述写入字段，`ManagedUser` 增加标识与时间，`UserRow` 再增加关联名称。列表响应 `ListResult<UserRow>` 的结构是 `{ rows, total, page }`。
2. **输入与响应**。`UserEditor.tsx` 把表单值归一化为 `UserFields`。请求入口把服务端错误 `{ message, field? }` 转成 `ApiError`，供表单回填。
3. **API 调用**（`usersApi.ts`）：`fetchUsers(query, signal)` 用 `apiRequest` + `listSearchParams` 发起带查询条件的 GET；`saveUser` 用 `sendJson` 区分 POST/PATCH；`deleteUser` 用 `apiRequest` DELETE；`resetUsers` 为演示还原接口。按本次业务提供所需操作。
4. **Mock 校验与存储**（`userHandlers.ts`）：`createDemoStore('users', seed)` 提供 `read/write/reset/remove/mutate`（`src/mocks/store/demoStore.ts`）；写入函数（如 `writeUser`）在 `store.mutate` 内基于**最新存储**做权威校验（必填、格式、唯一性），返回 `mockError(message, status, field)` 供抽屉按 `field` 回填。列表用共享 `demoList`（过滤 → 排序 → 分页），业务条件由 `matches` 回调自行读取 `URLSearchParams`。
5. **路由与菜单**。在 `routeRegistry.ts` 登记稳定 ID、路径、默认标题、图标和权限，在 `AppRouter.tsx` 用同一 ID 绑定页面。演示菜单节点的 `routeId` 对应页面 ID，分组使用 `parentId`。
6. **列表与表单组合**（`UsersPage.tsx`）：`useDirectoryList` 管查询与 URL；`DirectoryHeader` / `DirectoryFilterBar` / `DirectoryTable` / `DirectoryEmpty` / `RowActions` / `DirectoryStatus` / `DirectoryDate` 搭出列表骨架；表格列（`ColumnProps`）留在业务页。`UserEditor` 经 `DirectoryEditor`（抽屉）承载字段。
7. **保存与删除**：`useDirectoryEditor`（保存：防重复提交、成功 Toast、失败反馈、放弃修改确认）与 `useDirectoryConfirmation`（删除等二次确认：确认中禁用、失败 Banner、关闭后焦点回退）。删除/恢复后的 `run` 回调内 `await refresh()`。
8. **缓存刷新**：`refresh()` = `invalidateQueries({ queryKey: [<key>] })`（`useDirectoryList.ts`）。分类等多查询模块用同一前缀、不同查询键（列表 `['demo-categories', query]`，树 `['demo-categories', 'tree', scenario]`），一次 `refresh` 全部生效。
9. **验证**：`tests/e2e/users.spec.ts` 覆盖搜索/筛选/重置/分页、表单校验与失败反馈、删除确认与页码修正、URL 恢复、Esc 与焦点恢复、删除失败保留弹窗。新模块至少覆盖同类主流程 + 自身业务校验。

## 扩展示例

- **商品：当前页批量操作、库存展示和组合表单**（`src/features/products/`）。商品抽屉覆盖文本、金额、数字步进、下拉、日期、单选、复选、开关、标签、备注和图片选择。详情展示保存后的封面与销售设置。
- **分类与部门的树形列表**。`useTreeDirectoryList` 通过 `nodeId` 挂接列表，统一处理树就绪、失效节点回退与分页校正。构树和键盘交互沿用模块内组件，分类 Handler 与编辑器共用 `categoryHierarchy.ts`。
- **操作日志：只读列表和详情**（`src/features/system/logs/LogsPage.tsx`）。复用列表查询、URL 条件、空态和重试，行尾只提供打开详情抽屉。抽屉从当前行展示摘要，业务另有详情端点时由该模块查询。

### 高频列表与详情

- **区分正在填写与已生效的筛选**。`DirectoryFilterBar` 开启 `showApplied` 展示可单独移除的条件，`DirectorySortSelect` 复用 URL 的 `sort` 和 `order`。筛选和排序变化回到第一页。空结果可清除筛选，请求失败保留筛选和重试。分类列表清除右侧筛选时保留树节点。
- **共用列表骨架**。主列表在 `DirectoryTable` 顶部显示数量或请求状态，排序在同一排，分页和每页条数在底部。商品可在选中记录后显示批量操作。用户、商品、分类、角色、部门、菜单、字典类型和操作日志均提供个人视图。菜单树按配置顺序分层展示并按一级分支分页，日志的自定义日期筛选通过 `DirectoryAppliedFilters` 展示已生效条件。
- **个人视图**。`DirectoryViewSettings` 与 `useDirectoryPreferences` 负责列显隐、紧凑行高和命名视图。按业务和账号存在浏览器中。命名视图保存已生效的筛选、排序、每页条数和布局，应用时回到第一页。分类视图可包含树节点，失效节点仍沿用树确认及 URL 校正规则。
- **可直达详情**。三个示例用 `useRecordLocation` 和 `DirectoryDetails`，通过 `/products?product=<id>`、`/users?user=<id>`、`/categories?category=<id>` 打开抽屉。详情端点按对应的 `:view` 权限校验，记录缺失返回 404。列表保持挂载，详情开启时暂停页码校正。从列表打开后关闭可回到原查询、滚动位置和触发链接，直接打开时关闭只移除详情参数。
- **以容器宽度调整列**。窄屏把 SKU、邮箱或分类编码作为名称附近的次要信息。系统管理主列表用 `useDirectoryColumnView` 优先保留名称、状态和可用行操作，并按空间逐步收起可选列。商品的删除收在「更多」中，仍使用确认弹窗。`DirectoryTable` 支持固定表头和紧凑行高，表格需要横向滚动时保留容器内滚动。
- **让保存结果可理解**。商品通过 `useDirectoryEditor` 的 `onSaved` 自定义提示，并与 Mock Handler 共用 `matchesProductFilters`。仍匹配时短暂高亮可见记录，改动导致商品离开当前筛选时说明原因。刷新受影响的列表和详情缓存。
- **批量上下架只处理当前页已选商品**。确认前显示范围和数量。`updateProductStatuses` 和 Mock Handler 的 `batchStatus` 保持整批成功或整批失败，选中的商品已被移除时反馈成功与未完成数量。其他业务如需跨页选择或允许部分成功，先明确后端契约。

### 商品组合表单

- `ProductEditor` 按商品资料、售价与库存、销售设置组织。预计补货日期按 `YYYY-MM-DD` 保存，只记录日期。配送方式、销售渠道和推荐展示随商品记录保存，演示用旧记录缺省为快递配送、未设置销售渠道和未开启推荐。
- `ProductCoverField` 将共享 `ImageUpload` 接入表单的修改检测与提交。空态为虚线方形加号，支持选取、拖入、预览、更换和移除。演示接受单张 5 MB 以内的 JPG、PNG 或 WebP，压缩后的 WebP 预览随商品保存。

### 图片与文件上传

- `src/shared/uploads/ImageUpload.tsx` 通过 `value` 和 `onChange` 接进业务表单，`prepareImage` 决定如何读取、转换或上传图片。真实上传可在回调中返回接口给出的图片 URL，业务侧按接口保存资源标识。
- `src/shared/uploads/FileUpload.tsx` 支持多选、拖放、格式与大小限制，文件行展示文件名、大小、进度和处理结果，支持移除与失败重试。业务通过 `uploadFile(file, { signal, onProgress })` 传入请求，并可用 `onChange` 读取列表变化。设计系统中的示例在本机读取文件。
- 可点击的单图用 `src/shared/images/ImagePreviewTrigger.tsx` 包住现有缩略图，`image.src` 可单独传原图地址。多图预览传 `images` 与 `initialIndex` 给 `ImageViewer`，关闭时焦点回到 `returnFocusTo`。商品演示使用现有封面地址，显示精度取决于保存的图片尺寸。

### 常用组件示例

- 图标集合（`/design-system/icons`）收录常用 Lucide 图标，可按分类或中英文搜索并复制具名导入和 JSX 写法。
- 富文本编辑器（`/design-system/rich-text`）使用 `src/shared/rich-text/RichTextEditor.tsx`。由调用方通过 `value` 和 `onChange` 接收 HTML，详情可复用 `readOnly` 展示。示例图片通过 HTTP 或 HTTPS 地址插入，保存由接入的业务负责。
- JSON 编辑器（`/design-system/json`）使用 Semi `JsonViewer`，示例展示语法校验、格式化、查找和复制。Semi 的 `value` 作为编辑器初始内容，实时内容通过 `onChange` 读取。

### 分类树筛选约定（Phase 3）

- 选中节点显示**该节点及全部后代**；关键字、状态与节点条件取交集；筛选与排序先于分页。
- 选择「全部分类」清除节点条件；选中节点用独立 `nodeId` URL 参数（其余沿用 `keyword`、`status`、`page`、`pageSize`、`sort`、`order`、`scenario`）。
- 切换节点或右侧筛选回到第 1 页；右侧「重置」只清关键字和状态，保留左侧选中节点。
- 刷新与前进/后退恢复选中，并在**选中节点或其祖先路径变化时**展开其祖先（换父级后展开新祖先；用户手动折叠保持折叠，列表选中条件不变）。
- **URL 修正规则**。`useTreeDirectoryList` 在树确认节点前暂缓校正页码。节点失效后，以全部分类发起回退查询。回退成功时一次 `replace` 清理 `nodeId` 并校正页码，同时保留筛选、排序、每页条数与无关参数。失败时保留 URL 和重试入口，期间浏览器导航产生的新查询受地址与条件双重校验保护。修正后的 URL 命中回退结果的同一个查询键。
- **失效节点处理**：先由树确认（仅在树成功加载后判定无效），确认后按上述规则回退「全部分类」；树请求失败时保留原节点条件。
- **模拟错误方式**：列表用 `scenario=empty|error`（空态 / 失败）；树的演示失败条件独立为 `treeScenario=error`，与列表 `scenario` 无关。任一方失败不影响另一方（列表失败时树仍可用、树失败时列表仍可用且保留 `nodeId`）；「重试」只重新发起对应请求。树端点返回全量数据，不受列表搜索、分页和空态影响。

## 公共 CRUD 能力（src/shared/directory）

| 符号 | 文件 | 职责 |
| --- | --- | --- |
| `DirectoryHeader` | `DirectoryHeader.tsx` | 页面标题和新增、恢复等操作 |
| `DirectoryFilterBar` / `DirectoryAppliedFilters` | `DirectoryFilters.tsx` | 查询、清除和重置筛选 |
| `DirectoryTable` / `DirectoryEmpty` / `DirectoryPagination` | `DirectoryTable.tsx` / `DirectoryPagination.tsx` | 表格容器、失败和空态反馈、中文分页 |
| `RowActions` / `DirectoryStatus` / `DirectoryDate` | `DirectoryRowActions.tsx` / `DirectoryCells.tsx` | 行操作、状态标签和时间格式化。`deleteInMenu` 可将删除放入「更多」 |
| `DirectoryEditor` / `DirectoryFormSelect` | `DirectoryEditor.tsx` | 抽屉表单、焦点恢复、未保存时保护关闭/后退/刷新、字段错误回填与定位 |
| `useDirectoryEditor` | `useDirectoryEditor.ts` | 保存、刷新、失败反馈，`onSaved` 可定制成功提示 |
| `DirectorySortSelect` / `DirectoryViewSettings` | 同名文件 | 排序、列显隐、紧凑行高和可复用查询视图 |
| `DirectoryDetails` / `useRecordLocation` | 同名文件 | 鉴权详情请求、URL 直达、返回位置与焦点 |
| `useDirectoryConfirmation` / `restoreDirectoryFocus` | `DirectoryConfirmation.tsx` / `directoryFocus.ts` | 确认流程与焦点恢复 |
| `useDirectoryList` / `useTreeDirectoryList` | 同名文件 | 列表查询、请求取消、占位数据、缓存失效与 URL 校正；树形列表增加节点校验和失效回退 |
| `normalizeDirectoryQuery` / `DirectoryConditions` / `DirectorySelectFilter` | `directoryQuery.ts` | 查询归一化与额外筛选条件类型 |
| `readListQuery` / `listSearchParams` / `applyListQueryUpdate` / `applyResolvedPage` / `readChoiceParam` / `readStringParam` | `src/shared/query/listQuery.ts` | 查询状态解析/序列化的纯逻辑（含默认值省略、无关参数保留） |
| `textRule` | `directoryValidation.ts` | 表单规则助手（先 trim 再校验） |

- 额外 URL 条件由调用方声明：`DirectoryConditions<T>` 的 `defaults`（默认值省略规则）+ `parse`（解析并校验，非法回退默认）。商品用 `category`，分类用 `nodeId`，用户不声明。共享层不引用任何具体业务字段。
- 公用列表和表单行为放在 `shared/directory`。业务列、字段、层级规则、批量操作和库存展示留在所属业务模块。

## 职责划分

| 关注点 | 负责方 |
| --- | --- |
| URL 查询（解析、默认值省略、页码修正、历史导航） | 共享：`useDirectoryList` + `listQuery.ts` 纯逻辑；业务声明 `DirectoryConditions` |
| 表格列与展示（含截断与 title） | 业务：`<Business>Page.tsx` 的 `ColumnProps` |
| 数据归一化（trim、数字转换、空值映射） | 业务：编辑器 `normalize` + Handler 写入前再归一化 |
| 业务校验 | 业务：表单规则（即时反馈）+ Handler 权威校验（`mutate` 内、基于最新存储、带 `field`） |
| 错误回填 | 共享：`DirectoryEditor` 依据 `ApiError.field` `setError`；业务提供 `initial` 字段名对齐 |
| 缓存刷新 | 业务触发（保存/删除回调里 `refresh()`）；共享实现失效逻辑 |
| 演示模式（MSW 门控、普通构建提示） | 应用路由读取 `demoDirectory` 并装配 `DemoDirectoryPage` |
| 种子与持久化 | `src/mocks/<业务>/` 中的种子和 `createDemoStore` |

## 何时用公共能力、何时直接扩展

- 列表、筛选、分页、抽屉编辑和确认流程使用 `src/shared/directory` 中的组件与 Hook。
- 业务下拉筛选 → 传 `DirectorySelectFilter` 配置，不要改共享组件。
- 页面级特殊布局（如分类的树 + 列表双栏）→ 业务页面自行组合（`CategoriesPage.tsx` 的 `directory-split`），公共组件仍用于每块内容。
- 单条记录的特有交互（批量选择、树、库存标签）→ 直接用 React / Semi 组件写在业务模块；不要把业务分支塞进共享层（禁止按实体名称分支、动态 schema）。
- 共享接口使用明确的 TypeScript 类型（`ListQuery`、`ListResult<T>`、`DirectoryConditions<T>`），不使用 `any`。

## 设计 token 与可访问性

- 视觉变量只引用 `src/styles/tokens.css`（间距 4px 基准、常规控件 34px、圆角、文字色阶）；不写魔法值。
- 主操作 `type="primary" theme="solid"`；危险操作 `type="danger"`（重点删除 `theme="solid"`）并配文字后果；每个区域只放一个主操作。
- 浮层：短流程确认用 `Modal`，单条记录编辑/查看用 `SideSheet`；打开焦点进入浮层、Esc 可关、关闭后焦点回触发按钮（共享组件已处理）。
- E2E 定位一律用可访问名称：表单控件 `aria-label`/`label`，独立 Select 用 `aria-labelledby` 指向可见标签，树提供 `role="tree"`/`role="treeitem"`、`aria-selected`、`aria-expanded` 与节点 `aria-label`；键盘可达（Tab、方向键、Enter/Space）。
- 长文本截断用 `ellipsis` + `title`（或 `showTitle`）保留完整内容查看方式。

## 测试与验证

- **Vitest**（`src/**/*.test.ts`）：纯逻辑必须测——查询状态解析/序列化（`src/shared/query/listQuery.test.ts`：默认值、非法值、额外条件、无关参数保留、页码回退与节点条件清理互不覆盖）、层级逻辑（`categoryHierarchy.test.ts`：根节点、三级后代、合法换父级、自身、后代、不存在的父级）、侧栏偏好、筛选函数。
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

1. 在 `src/features/<业务>/` 创建页面、Model、API 与所需的编辑器和样式。
2. 在 `src/mocks/<业务>/` 实现处理器与种子，按命名空间持久化，接入 `src/mocks/runtime/handlers.ts`。
3. 在 `routeRegistry.ts` 和 `AppRouter.tsx` 登记路由与页面。默认侧栏在 `src/mocks/menus/menuSeed.ts` 登记 `routeId` 和所属分组。按需增加页面权限和演示角色授权。
4. 业务条件用 `DirectoryConditions` / `DirectorySelectFilter` 声明，不改共享层。
5. Vitest 覆盖纯逻辑；`tests/e2e/<business>.spec.ts` 覆盖主流程与校验。
6. 跑全量验证命令并核对截图。
