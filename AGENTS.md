# ai-admin — 后台工作台前端底座

面向各类后台业务的通用前端底座。当前阶段：**Phase 1 基础工程与 UI 设计系统**（共用后台框架、示例首页、设计系统展示页）。界面借鉴飞书的浅色、紧凑布局与清晰交互反馈，使用本项目自己的品牌与视觉细节。后续业务模块一律在本底座上增量开发，沿用本文约定。

## 目录职责

```text
src/
  app/            应用入口（main.tsx）、全局 Provider（App.tsx）、路由与菜单配置（routes.tsx）
  layouts/        后台布局（AdminLayout）、侧栏导航（Sidebar）、侧栏偏好存储（sidebarPreference.ts）
  pages/
    home/         示例首页
    design-system/ 组件示例与示例数据请求（各分区组件随页面维护）
    NotFoundPage.tsx  未知路径提示与返回首页入口
  styles/         tokens.css（项目变量）、semi-theme.css（Semi 主题映射）、base.css（全局基础样式）
  mocks/          MSW 浏览器端初始化与请求处理器、示例数据契约（demoData.ts）
tests/e2e/        Playwright 用例
scripts/          截图验证脚本（capture-screenshots.mjs）
screenshots/      验证截图产物（dev / normal-build）
```

- 不建提前空目录、通用数据层或全局状态仓库；组件示例与所属页面放在一起。
- 项目变量只在 `src/styles/tokens.css` 定义；Semi 主题映射只在 `src/styles/semi-theme.css`（挂在 `body` 上，保证挂到 body 的下拉、弹窗、抽屉同样生效）。

## 技术栈与实际用法

| 技术 | 用法要点 |
| --- | --- |
| React 19 + TypeScript（strict）+ Vite 8 | `tsconfig.app.json` 开启 `strict`；`typecheck` = `tsc -b`（含 app / node / e2e 三个工程） |
| Semi Design | 使用 **`@douyinfe/semi-ui-19`**（React 19 专用包）。入口 `src/app/main.tsx` **必须最先**导入 `@douyinfe/semi-ui-19/react19-adapter`，再导入其他模块。中文语言包：`@douyinfe/semi-ui-19/lib/es/locale/source/zh_CN`，经 `LocaleProvider` 注入 |
| React Router 7 | `react-router-dom`（BrowserRouter + Routes）。菜单用 `Link`，按路由匹配结果设置 `aria-current="page"`，支持键盘访问 |
| TanStack Query 5 | 仅示例请求使用（`useDemoRecords`）；示例查询 `retry: false`，失败态由页面提供「重试」按钮 `refetch` |
| MSW 3 | `src/mocks/`：`setupWorker` + `worker.start({ onUnhandledFrame: 'bypass' })`（注意 v3 选项名为 `onUnhandledFrame`）。`public/mockServiceWorker.js` 由 `npx msw init public --save` 生成，升级 msw 后需重新生成 |
| Lucide React | 补充导航与操作图标；组件内部图标用 Semi 自带 |
| Vitest 5 + jsdom | 单测（`src/**/*.test.ts`），验证纯逻辑（侧栏偏好、筛选函数） |
| Playwright 1.65 | E2E（`tests/e2e/`），每个用例独立浏览器上下文；webServer 自动拉起 dev 或演示预览 |
| oxlint | 脚手架自带 lint（脚手架未提供 ESLint，遵循脚手架配置；如需 ESLint 需另行引入） |

### 关键坑位（改代码前必读）

1. **Semi `Button` 默认 `theme="light"`**：主操作必须显式 `type="primary" theme="solid"`，否则与次按钮无差别。危险主操作同理 `type="danger" theme="solid"`。
2. **Semi 抽屉组件是 `SideSheet`**，使用 `aria-label` 设置可访问名称，显式开启 `closeOnEsc`。浮层挂载后移动初始焦点，用 `afterVisibleChange` 在关闭后恢复焦点，参考 `DemoDrawer`。`Modal` 默认支持 Esc 关闭。
3. **Semi `Input` 清除按钮是 `showClear`**（不是 allowClear）；`Select` 的下拉框可访问名固定为内部值，给独立 Select 传 **`aria-labelledby`** 指向可见标签，E2E 才能用可访问名称定位。
4. **Vite 监听 `localhost`（本机为 IPv6）**：Playwright 与截图脚本统一用 `http://localhost:5173`，不要用 `127.0.0.1`。
5. **应用外壳在 `.admin-content` 内部滚动**：整页截图/打印需临时加高视口（见 `scripts/capture-screenshots.mjs` 的 `tall` 选项）。

## 添加页面和菜单

1. 在 `src/pages/<业务>/` 新建页面组件（页面专属示例、样式随页面维护）。
2. 在 `src/app/routes.tsx` 的 `appRoutes` 追加一项（`path` / `title` / `icon` / `element`）。
   侧栏菜单、顶栏标题、`document.title` 共用 React Router 按 `appRoutes` 得出的匹配结果，首页只匹配根路由。
3. 未知路径自动落入 `NotFoundPage`，不需要额外注册。
4. 新增可复用布局结构才进 `layouts/`；新增视觉变量进 `styles/tokens.css` 并在 `semi-theme.css` 映射到 `--semi-*`。

## 命名规则

- 组件文件 `PascalCase.tsx`；纯逻辑/工具 `camelCase.ts`；测试与源文件同名加 `.test.ts` / e2e 用 `*.spec.ts`。
- CSS 类名 BEM 风格：块 `admin-shell`、元素 `admin-nav__link`、修饰 `admin-nav__link--active`；页面内类名以页名缩写开头（`ds-` = design-system，`home-`）。
- localStorage 键必须带项目命名空间：`ai-admin:<kebab-name>`（如 `ai-admin:sidebar-collapsed`），读写容错、失败回退默认值（参考 `src/layouts/sidebarPreference.ts`）。
- E2E 控件定位一律用**可访问名称**（`getByRole(..., { name })`）；表单错误提示用 `.semi-form-field-error-message` 过滤文案（与占位文案区分）。

## 示例数据边界

- 只有 **一条**示例只读请求：`GET /api/demo/records?scenario=normal|empty|error`，契约与固定数据都在 `src/mocks/demoData.ts`（唯一数据来源）。
- 场景参数仅用于演示加载 / 失败 / 重试 / 空状态，后续业务不得复用该接口或示例数据。
- 开发环境及显式演示构建在设计系统的数据展示区按需启动 MSW，拦截就绪后才加载示例表格。拦截启动失败时，数据展示区给出提示，其余组件和导航可正常使用。
- 普通构建仅显示演示模式入口说明，示例请求和拦截器均未启动。

## 交互规范（后续业务沿用）

- **主次操作**：每个区域只放一个主操作（`type="primary" theme="solid"`）；次操作用默认浅色次按钮；文案直接说明动作。
- **危险操作**：`type="danger"`（重点删除用 `theme="solid"`），必须配文字说明后果，不做纯图标按钮；确认后只产生演示/业务反馈。
- **表单标签和错误提示**：标签置于控件上方，必填项在标签内标记；错误提示紧贴对应控件，写明原因与修复方式（如「请输入有效的邮箱地址」）；提交与重置有明确反馈。
- **表格行操作**：放行尾；「查看/编辑详情」打开抽屉；批量或破坏性操作不放行内。筛选区提供关键字 + 状态 + 清空筛选，无匹配时给「无匹配记录」提示。
- **弹窗与抽屉**：需要确认后继续的短流程用弹窗（`Modal`，确认/取消/关闭 + Esc）；查看或编辑单条记录详情用抽屉（`SideSheet`，开启 Esc 关闭）。打开时焦点进入浮层，关闭后回到触发按钮。
- **状态表达**：用可读文字（如「启用 / 停用 / 待审核」标签）表达状态，颜色仅作辅助。
- **控件尺寸**：常规按钮与表单控件统一默认尺寸（32px）；页面全宽溢出受控，宽表格在自身容器内横向滚动（`.ds-table-wrap` 模式）。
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
# 环境变量：BASE_URL（默认 http://localhost:5173）、OUT_DIR（默认 screenshots）
```

查看截图重点核对：控件高度（32px）、中文字体与 14px 正文 / 20–24px 页标题、4px 间距节奏、主色 #245BD8、键盘焦点环、浮层主题与阴影、窄窗口表格横向滚动与页面溢出。

## 后续阶段约定

- 业务模块只在各自范围内新增页面、路由、样式与测试；不改动 `src/styles` 的既有变量语义、不绕过 `appRoutes` 配置。
- 本阶段无后端、登录鉴权、权限、CRUD 引擎；引入这些能力时保持布局与主题入口不变，新增全局能力放在 `app/` 的 Provider 层。
- 提交前必须通过：`npm run typecheck && npm run lint && npm run test && npm run test:e2e`，涉及构建行为时补跑 `npm run build` / `npm run test:e2e:demo`。
