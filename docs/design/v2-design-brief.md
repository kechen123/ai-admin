# ai-admin V2.0-A 设计评审

**方案 C 已锁定。** 在 1440 × 900 下，C 把首条商品从 y=265 提前到 y=176，仍有约 1175px 的表格宽度和 50px 行高。名称与 SKU 在同一列分层展示，金额、库存和状态可以逐列扫描。打开筛选时，字段显露在工具栏下一行，结果仍可见。V2.0-B 先验收全局框架及设计系统，再进入商品正式实现。高频模块是否需要常驻筛选按业务场景评估。

![现版与 A、B、C 双主题并排](prototypes/screens/comparison.png)

[打开并排对照与原图](prototypes/compare.html) · [现版 84 张基线](visual-baseline/gallery.html) · [运行原型及复核方式](prototypes/README.md) · [正式商品试点记录](v2-products/README.md)

## 1. 参考与现版问题

公开页面的截图和操作证据集中在 [设计参考](references/README.md)。实际点击了 Geist 的代码展开、ProTable 的 Demos 和 Semi 的表格分页。Linear、Stripe、飞书采用官方文档证据，登录工作区未实操。Ant Design Pro 独立预览返回空白，使用官方 ProTable 页面核对。

- 现版商品页在面包屑下重复展示「商品管理」。新增、视图设置、恢复演示数据并列在标题区；搜索、分类、状态在下一层；排序单独留在结果工具栏右侧。1280 × 800 的首行从 y=265 开始，分页需要向下滚动。
- 默认 10 行的商品列表在 1280px 下首行高 57px，1440px 下为 49px。缩窄时列会变化，首屏空间因此同时受行高和列显示影响。浅色表格外框、行分隔、次控件边框和多处蓝色动作容易抢夺注意力。
- 现版已提供生效条件、视图、详情深链、键盘与浮层能力。视图设置把列、紧凑行高、保存和应用都放在同一弹窗，切换一个已有视图仍需要打开设置。原型保留独立的查询和视图概念，缩短常用路径。
- 分类、部门在 1440px 下由约 260px 的树和约 897px 的结果区组成。宽度应按树和表格分配。详情 480px、编辑/角色权限抽屉 640px，适合继续分别使用摘要及结构化编辑；在 900px 高度下，商品完整编辑继续依赖抽屉内部滚动。
- 现版空态、错误、加载都有反馈，正常、首次空载及失败时表格结果区高度变化显著。V2 保留结果表头及筛选位置，并分别验证首次加载和已有数据刷新。

## 2. 三套方案与操作路径

| 方案 | 结构与首条位置（1440 × 900） | 操作路径与代价 | 实际截图 |
|---|---|---|---|
| A · 现代 SaaS 紧凑 | 184px 导航，加宽数据区、43px 行高，SKU 放到名称下。首条 y=143 | 搜索直接输入。筛选 → 浮层选字段 → 应用；开面板期间首行不移动，浮层会遮挡局部数据。适合反复浏览和按名称定位 | [浅色](prototypes/screens/a-light-1440.png) · [深色](prototypes/screens/a-dark-1440.png) · [打开筛选](prototypes/screens/a-light-filter-open.png) |
| B · 专业企业后台高效率 | 220px 侧栏、独立 SKU 列、轻量斑马纹、44px 行高。首条 y=174 | 分类和状态下拉常驻，选择即应用。便于反复切条件及逐列比对；搜索与右侧操作更早触发换行，最小表格宽度 930px | [浅色](prototypes/screens/b-light-1440.png) · [深色](prototypes/screens/b-dark-1440.png) · [生效条件](prototypes/screens/b-light-filtered.png) |
| C · 现代 SaaS 与企业后台融合 | 200px 导航、24px 边距、50px 行高、有上限的表面。用名称、SKU 和商品标记组织主列。首条 y=176 | 默认单排工具栏。筛选 → 展开同行下方区 → 应用，字段可以一直看着数据调整，展开时首条下移。收起后保留可移除的条件 | [浅色](prototypes/screens/c-light-1440.png) · [深色](prototypes/screens/c-dark-1440.png) · [展开筛选](prototypes/screens/c-light-filter-open.png) |

三案共用可访问页面名称、个人视图下拉、排序、列设置、更多及新增。点商品名看详情，行尾直接编辑，更多承载删除，选中后显示批量动作。分页同时显示区间与总数。三案共享 36 条仓库原始演示记录。库存小于 10 标低库存，0 标缺货。现有商品请求以关键词、状态和分类为过滤条件，库存可排序；库存状态筛选需先扩展并验证查询契约。

## 3. 设计规范与 Semi 适配

- [Token](v2-design-tokens.md) 定义语义色、间距、密度、对齐及状态。[布局系统](v2-layout-system.md) 定义工作区、列表、树、详情及表单的宽度与滚动分工。
- [交互规范](v2-interaction-patterns.md) 和 [六种页面模板](v2-page-templates.md) 落实无独立列表标题、工具栏左右分工、生效筛选和个人视图切换。
- 正式实现组合项目原有 Semi `Button`、`Input`、`Select`、`Table`、`Tooltip`、`Tag`、`SideSheet` 和 `Modal`。应用保留当前适配入口及主题注入，使用既有主题文件映射下拉、弹窗、选择、表头和焦点。原型用独立 HTML 演示结构与操作，正式组件以现有 Semi 和共享列表为准。
- 已更新 [create-crud 技能](../../.agents/skills/create-crud/SKILL.md) 及其 [交互参考](../../.agents/skills/create-crud/references/ui-conventions.md)，新增/树形列表预检需先看 V2 规范。

## 4. V2.0-B 开发任务与验收

| 顺序 | 预计触及 | 验收 |
|---|---|---|
| 选型后落实主题和容器 | `src/styles/tokens.css`、`semi-theme.css`、`base.css`、`src/app/layout/AdminLayout.tsx` / CSS、`Sidebar.tsx` / CSS | 按所选方案检查双主题、Portal、面包屑、侧栏折叠、收藏、最近访问、全局搜索及当前权限。用实际内容确认窄屏不会出现页面横溢 |
| 组合商品列表工具栏及默认布局 | `src/shared/directory/DirectoryHeader.tsx`、`DirectoryFilters.tsx`、`DirectoryTable.tsx`、`DirectorySortSelect.tsx`、`directory.css`、`src/features/products/ProductsPage.tsx` / `products.css` | 商品试点保留语义标题。工具分组准确，筛选草稿、生效条件、单项移除、重置与刷新、分页可复现。主按钮始终可访问，旧排序契约继续可用 |
| 拆出个人视图即时切换，保留列及密度 | `DirectoryViewSettings.tsx`、`directoryViewPreference.ts`、`useDirectoryWidth.ts` | 现有保存的数据能读取和应用。维持账号隔离、列与紧凑行高，超长视图名和浮层的键盘焦点可用 |
| 回归商品完整操作及状态 | `DirectoryRowActions.tsx`、`useRecordLocation.ts`、`DirectoryEditor.tsx`、`ProductEditor.tsx`、`ProductDetails.tsx`、现有商品和目录 E2E | 管理员、普通员工、只读身份的主次操作正确。深链、返回、重试、占位加载、跨页选择边界、行尾动作、回到焦点、上传、扩展字段和未保存保护通过 |
| 试点验收后移植到树形联动 | `CategoriesPage.tsx`、`DepartmentsPage.tsx` 和共享树列表布局 | 树有自己的语义标题与选中状态，页面无独立可见标题，列表工具栏随剩余宽度排布；未迁移页面的公共组件行为经全量回归 |

主要兼容风险包括现有偏好记录的字段语义、角色条件下工具栏的顺序与焦点回退、详情路由中的查询参数及返回时的滚动恢复、表格隐藏列和固定操作列、主题 Portal、查询占位期间的批量选择、由共享组件带来的其他模块视觉变化。试点可以保留旧组件入口并选择性装配新工具布局，扩散范围需通过后续验收。

## 5. V2.0-A 验证结果与阶段边界

- 现版 14 个场景 × 3 种尺寸 × 2 种主题，共 84 张截图。[几何测量](visual-baseline/geometry.json)
- A/B/C 每案三档桌面双主题截图，共 18 张默认图。另有筛选展开或生效截图。人工比对首行位置、主次操作、文本层级、表格对齐及浅深主题。默认布局在 1280、1440、1920、820、390px 做了 30 次实测，工具栏无重叠和整体横溢。手机宽度的宽表格在自己的容器内横向滚动。
- 6 次双主题键盘操作走查覆盖跳转主要内容、搜索、分类筛选、排序、列设置、保存与切换个人视图、批量下架、详情直达、编辑/新增焦点、Escape、分页和换肤。关键文字颜色跑了 4.5:1 对比度门槛。未用实际屏幕阅读器、触屏设备或其他浏览器复核。[原型验证记录](prototypes/qa.json)
- 原型商品写操作仅作用于原型会话。完整表单、正式权限和接口持久化以 V2.0-B 商品试点的真实页面回归为准。
