# ai-admin — 后台工作台前端底座

面向各类后台业务的通用前端底座，包含共用布局、设计系统、用户和商品等 CRUD 示例、分类树、演示会话与系统管理。源码和接口契约是开发依据，接手项目、接入真实后端或开发业务时从 [ai-admin Skill](.agents/skills/ai-admin/SKILL.md) 开始。演示 CRUD 的复用方式见 [业务模块开发规范](docs/module-development.md)。

## 目录职责

```text
src/
  app/            main.tsx、App.tsx；按职责分为 api、auth、routing、layout、theme
  features/       页面、表单、业务数据模型、请求和样式，按业务放在同一目录
    users/        用户管理（/users）
    products/     商品管理（/products）
    categories/   分类管理（/categories）
    system/       角色、部门、菜单、数据字典与操作日志，各有独立目录
  pages/          首页、登录、设计系统示例与 403 / 404 状态页
  shared/         通用列表、表单、图片与文件上传、浏览器工具、查询解析、HTTP 错误及纯函数
  styles/         tokens.css（项目变量）、semi-theme.css（Semi 主题映射）、base.css（全局基础样式）
  mocks/          runtime 装配 MSW，各业务目录维护处理器与种子，store 提供演示持久化
docs/             业务模块开发规范（module-development.md）
tests/e2e/        Playwright 用例
scripts/          截图验证脚本（capture-screenshots.mjs）
screenshots/      已跟踪的基线截图与忽略的 local 输出目录
.agents/skills/   项目接手与真实后端接入、演示 CRUD 开发
```

- 同目录使用相对导入，跨目录入口使用 `@/` 指向 `src/`。直接导入实际文件。
- `app/routing/routeRegistry.ts` 维护导航元数据，`AppRouter.tsx` 绑定按需加载的页面并处理权限及演示门控。
- `features` 内的 `*Model.ts` 保存数据契约与业务纯逻辑，`*Api.ts` 发起请求。Mock 处理器复用数据契约；共享组件单独放在 `shared`。`npm run lint` 检查这些导入边界。
- 目录随真实职责创建，业务状态留在页面和领域 Hook，服务端数据由 TanStack Query 管理。
- 项目变量只在 `src/styles/tokens.css` 定义；Semi 主题映射只在 `src/styles/semi-theme.css`（挂在 `body` 上，保证挂到 body 的下拉、弹窗、抽屉同样生效）。

## 技术栈与实际用法

| 技术 | 用法要点 |
| --- | --- |
| React 19 + TypeScript（strict）+ Vite 8 | `tsconfig.app.json` 开启 `strict`；`typecheck` = `tsc -b`（含 app / node / e2e 三个工程） |
| Semi Design | 使用 **`@douyinfe/semi-ui-19`**（React 19 专用包）。入口 `src/app/main.tsx` **必须最先**导入 `@douyinfe/semi-ui-19/react19-adapter`，再导入其他模块。中文语言包：`@douyinfe/semi-ui-19/lib/es/locale/source/zh_CN`，经 `LocaleProvider` 注入 |
| React Router 7 | `App.tsx` 使用 `RouterProvider`，常规模式用 `createBrowserRouter`，Pages 构建用 `createHashRouter`。路由通过访问校验后按需加载页面，加载和失败反馈保留工作台外壳。编辑抽屉用 `useBlocker` 保护未保存内容 |
| TanStack Query 5 | 管理设计系统及用户、商品、分类的演示请求；查询失败支持手动重试，业务数据变更后刷新对应缓存（分类的列表与树共用缓存前缀、不同查询键） |
| MSW 3 | `src/mocks/`：`setupWorker` + `worker.start({ onUnhandledFrame: 'bypass' })`（注意 v3 选项名为 `onUnhandledFrame`）。`public/mockServiceWorker.js` 由 `npx msw init public --save` 生成，升级 msw 后需重新生成 |
| Lucide React | 补充导航与操作图标；组件内部图标用 Semi 自带 |
| Vitest 5 + jsdom | 单测（`src/**/*.test.ts`），验证纯逻辑（侧栏偏好、筛选函数、查询状态解析/序列化、分类层级） |
| Playwright 1.65 | E2E（`tests/e2e/`），每个用例独立浏览器上下文；webServer 自动拉起 dev 或演示预览 |
| oxlint | 脚手架自带 lint（脚手架未提供 ESLint，遵循脚手架配置；如需 ESLint 需另行引入） |

### 关键坑位（改代码前必读）

1. **Semi `Button` 默认 `theme="light"`**：主操作必须显式 `type="primary" theme="solid"`，否则与次按钮无差别。危险主操作同理 `type="danger" theme="solid"`。
2. **Semi 抽屉组件是 `SideSheet`**，使用 `aria-label` 设置可访问名称，显式开启 `closeOnEsc`。浮层挂载后移动初始焦点，用 `afterVisibleChange` 在关闭后恢复焦点，参考 `DemoDrawer`。`Modal` 默认支持 Esc 关闭。
3. **Semi `Input` 清除按钮是 `showClear`**（不是 allowClear）；`Select` 的下拉框可访问名固定为内部值，给独立 Select 传 **`aria-labelledby`** 指向可见标签，E2E 才能用可访问名称定位。
4. **Vite 监听 `localhost`（本机为 IPv6）**：Playwright 与截图脚本统一用 `http://localhost:5173`，不要用 `127.0.0.1`。
5. **应用外壳在 `.admin-content` 内部滚动**：整页截图/打印需临时加高视口（见 `scripts/capture-screenshots.mjs` 的 `tall` 选项）。

## 添加页面和菜单

1. 在 `src/features/<业务>/` 新建页面组件（页面专属示例、样式随页面维护）。
2. 在 `src/app/routing/routeRegistry.ts` 登记稳定 `id`、路径、标题、图标及访问权限，并在 `src/app/routing/AppRouter.tsx` 用相同 ID 登记动态页面入口。纯演示列表额外登记 `demoDirectory`。未知路径自动落入 `NotFoundPage`。
3. 演示侧栏在 `src/mocks/menus/menuSeed.ts` 增加对应 `routeId` 的节点，按需修改 `src/app/auth/permissions.ts` 和 `src/mocks/roles/roleSeed.ts`。导航用菜单数据展示层级，路由使用注册表校验直达访问权限。顶栏和 `document.title` 优先用菜单名称，回退到注册标题。
4. 可复用工作台布局位于 `src/app/layout/`，视觉变量在 `styles/tokens.css` 定义并在 `semi-theme.css` 映射到 `--semi-*`。

首页、侧栏、面包屑、收藏与 `Ctrl+K` / `⌘K` 全局页面搜索共用 `useNavModel` 的可见菜单树。搜索按名称、分组和路由路径匹配。收藏与列表视图按账号存在本机 `localStorage`，最近访问按账号存在当前标签页的 `sessionStorage`。展示收藏与最近访问时与当前可见菜单取交集。验证新增演示菜单或角色种子时使用新的浏览器上下文，已有菜单和角色以浏览器中保存的数据为准。

浅色、深色和跟随系统由 `src/app/theme/themePreference.ts` 统一管理，入口挂载前应用主题，通过 `tokens.css` 和 `semi-theme.css` 覆盖页面与浮层。窄屏展开侧栏时使用遮罩及主要内容区域的 `inert`，支持菜单跳转、点击遮罩和 Esc 关闭。

## 业务模块开发规范

CRUD 业务模块的目录职责、用户管理参考实现、公共能力与接入清单见 [业务模块开发规范](docs/module-development.md)。新增模块沿用 `src/shared/directory` 的公共能力，业务字段与校验留在所属模块，Mock Handler 在写入前按契约校验。商品、用户与分类共用个人视图和详情抽屉，参考 [高频列表与详情](docs/module-development.md#高频列表与详情)。

## 命名规则

- 组件文件 `PascalCase.tsx`；纯逻辑/工具 `camelCase.ts`；测试与源文件同名加 `.test.ts` / e2e 用 `*.spec.ts`。
- CSS 类名 BEM 风格：块 `admin-shell`、元素 `admin-nav__link`、修饰 `admin-nav__link--active`；页面内类名以页名缩写开头（`ds-` = design-system，`home-`）。
- localStorage 键必须带项目命名空间：`ai-admin:<kebab-name>`（如 `ai-admin:sidebar-collapsed`），读写容错、失败回退默认值（参考 `src/app/layout/sidebarPreference.ts`）。
- E2E 控件定位一律用**可访问名称**（`getByRole(..., { name })`）；表单错误提示用 `.semi-form-field-error-message` 过滤文案（与占位文案区分）。

## 示例数据边界

- `GET /api/demo/records?scenario=normal|empty|error` 为设计系统的只读状态演示。
- 用户和商品分别通过 `/api/demo/users` 和 `/api/demo/products` 演示查询、新增、编辑与删除；分类通过 `/api/demo/categories`（分页列表）和 `/api/demo/categories/tree`（全量树数据）演示树 + 列表联动的 CRUD。各模块有独立处理器和持久化记录。用户、商品的「恢复演示数据」还原当前模块的初始记录（分类无该操作）。
- 业务列表支持 URL 查询条件与分页。列表 API 支持 `sort` 和 `order`，默认按更新时间倒序。使用 `?scenario=empty` 或 `?scenario=error` 可以复现空态与失败。
- 开发环境及显式演示构建在需要数据的页面按需启动 MSW，拦截就绪后才请求数据。拦截启动失败时，页面保留导航并显示提示。普通构建只显示演示模式说明。

## 交互规范（后续业务沿用）

- **主次操作**：每个区域只放一个主操作（`type="primary" theme="solid"`）；次操作用默认浅色次按钮；文案直接说明动作。
- **危险操作**：`type="danger"`（重点删除用 `theme="solid"`），必须配文字说明后果，不做纯图标按钮；确认后只产生演示/业务反馈。
- **表单标签和错误提示**：标签置于控件上方，必填项在标签内标记；错误提示紧贴对应控件，写明原因与修复方式（如「请输入有效的邮箱地址」）；提交与重置有明确反馈。
- **列表骨架**：共用页面标题、主操作与内容区间距，页面外层采用平面结构。表格可使用独立描边表面，宽表格仅在容器内横向滚动。
- **表格操作与反馈**：常用操作应能直接触达，低频操作可放入带文字的「更多」，删除仍通过 Modal 二次确认。筛选和排序改变时返回第一页，分页刷新保留表格内容。列表失败时保留筛选和重试入口，结果总数只在有有效结果时展示。
- **弹窗与抽屉**：短流程确认用 `Modal`，查看或编辑单条记录用 `SideSheet`。打开时焦点进入浮层，关闭后回到触发控件或可用的回退控件。编辑抽屉在有未保存改动时提示确认关闭、离开或刷新，字段错误保留输入并引导到对应控件。
- **状态表达**：用可读文字（如「启用 / 停用 / 待审核」标签）表达状态，颜色仅作辅助。
- **控件尺寸**：常规按钮与表单控件统一默认尺寸（34px）；页面全宽溢出受控，宽表格在自身容器内横向滚动（`.ds-table-wrap` 模式）。
- **键盘与焦点**：菜单用链接语义；`:focus-visible` 全局焦点环（`base.css`）；收起的侧栏保留图标、名称提示（Tooltip）与焦点样式。

## 开发与验证命令

```bash
npm run dev           # 开发服务（MSW 默认启用），http://localhost:5173
npm run typecheck     # tsc -b（src + 配置 + e2e，strict）
npm run lint          # oxlint
npm run test          # Vitest 单测（一次性运行）
npm run test:e2e      # Playwright（自动拉起 dev 服务）
npm run build         # 类型检查 + 普通生产构建（禁用 MSW 拦截）
npm run build:demo    # 类型检查 + 演示构建（--mode demo，启用 MSW 拦截）
npm run test:e2e:demo # 演示构建 + 预览服务(4173) 上跑完整 E2E
npm run preview       # 预览 dist（默认 4173）
```

执行 `npm run build:demo && npm run preview`，在浏览器打开设计系统页查看表格示例。普通构建在相同位置显示启动演示模式的说明。

## 浏览器验证与截图

```bash
node scripts/capture-screenshots.mjs          # 完整截图（需 dev 或演示构建）
node scripts/capture-screenshots.mjs minimal  # 普通构建（仅首页 + 设计系统）
node scripts/capture-screenshots.mjs ui-polish # 1280/1440/1920px 验证及四张截图
node scripts/capture-stage-2-1.mjs           # 登录与系统管理截图
# 环境变量：BASE_URL（默认 http://localhost:5173）、OUT_DIR（覆盖默认输出路径）
```

截图默认输出到 `screenshots/local/`。视觉优化与系统管理脚本分别使用其中的 `ui-polish/` 和 `stage-2.1/` 子目录。核对侧栏、顶栏、控件尺寸、文字、间距、焦点、表格可读性和横向溢出。

Phase 2 的 Playwright 布局用例检查 820、1280、1440 和 1920px。在 PowerShell 中设置 `$env:PHASE2_SCREENSHOTS='1'` 后运行 `npm run test:e2e -- tests/e2e/directory.spec.ts`，截图输出到 `screenshots/phase2/`。

## 后续阶段约定

- 业务模块只在各自范围内新增页面、路由、样式与测试；不改动 `src/styles` 的既有变量语义、不绕过 `appRoutes` 配置。
- 2026-12-10 本地普通构建已启用路由拆包。按构建清单统计入口及静态依赖，gzip 后初始 JS 从约 619 kB 降到 390 kB，CSS 从 62 kB 降到 50 kB。这里记录构建产物大小，真实用户首屏与回访耗时仍需在部署环境测量。
- 商品、用户、分类和五个系统管理主列表共用结果工具栏、分页、个人视图与列表反馈。商品、用户和分类提供可经 URL 直达的详情。商品编辑抽屉用于演示组合表单和本地图片处理，见 [商品组合表单](docs/module-development.md#商品组合表单)。
- 当前演示业务由 MSW 提供。实际登录和服务端鉴权、文件上传、批量导入导出及异步任务处理依赖目标系统的接口契约与测试环境。接入时按 [后端接入指南](.agents/skills/ai-admin/references/backend-integration.md) 核对运行模式、请求、会话和页面入口。新增全局能力放在 `app/` 的 Provider 层。
- 提交前必须通过：`npm run typecheck && npm run lint && npm run test && npm run test:e2e`，涉及构建行为时补跑 `npm run build` / `npm run test:e2e:demo`。
