# V2 分类管理 · 树形联动试点

分类管理沿用 C 方案。桌面左侧是独立滚动的分类树，右侧结果区复用标准列表的搜索、可展开筛选、个人视图下拉、排序、列设置及新增。页名由面包屑和当前导航体现，页面保留语义标题。

窄屏默认折叠分类树，入口显示当前范围。使用键盘打开时焦点进入树选中项，选中或按 Escape 后收起并回到入口。树节点切换与列表筛选各自回到第一页。重置列表条件保留树范围，清除树范围保留关键词和状态。树与列表继续独立加载、报错及重试，原有深链、无效节点回退、父子校验、权限与个人视图继续通过现有接口处理。部门管理保持现有布局。

## 浏览器实测

| 场景 | 浅色 | 深色 |
|---|---|---|
| 1280 × 800 | [查看](categories-1280-light.png) | [查看](categories-1280-dark.png) |
| 1440 × 900 | [查看](categories-1440-light.png) | [查看](categories-1440-dark.png) |
| 1920 × 1080 | [查看](categories-1920-light.png) | [查看](categories-1920-dark.png) |
| 820 × 820 | [查看](categories-820-light.png) | [查看](categories-820-dark.png) |
| 390 × 844 | [查看](categories-390-light.png) | [查看](categories-390-dark.png) |
| 窄屏展开分类树 | [查看](mobile-tree-open-light.png) | [查看](mobile-tree-open-dark.png) |
| 打开列表筛选 | [查看](filters-open-light.png) | [查看](filters-open-dark.png) |
| 筛选生效且保留树范围 | [查看](filters-applied-light.png) | [查看](filters-applied-dark.png) |

在 Chromium 的五种宽度、双主题下，工具栏无重叠，主内容区无横向溢出。运行 `node docs/design/v2-categories/verify.mjs` 可复跑截图、键盘焦点、范围切换及筛选重置检查。[几何测量](measurements.json)

类型检查、Lint、99 项单测及生产构建通过。开发模式全量 131 项和演示构建的分类专项 24 项 E2E 均通过。
