# 设计参考与证据

2026-12-11 使用本机 Chromium 实际打开公开页面。截图保存于 [screens](screens/)，[observations.json](observations.json) 记录访问状态与可观察操作。登录后的工作区以公开资料替代，访问范围见各行。

| 来源与证据 | 可迁移模式 | ai-admin 的取舍 |
|---|---|---|
| [Linear Display options](https://linear.app/docs/display-options) · [官方界面图](screens/linear.png) | 列表上方集中管理排序和显示字段，次级工具在暗色背景上保持清晰 | 现版个人视图设置集中在标题区，排序位于结果区。把入口统一放在工具栏右侧。实际产品工作区未登录，截图为官方文档内示例 |
| [Stripe Dashboard](https://docs.stripe.com/dashboard/basics) · [商品目录小节](screens/stripe-catalog.png) | 目录归主导航，筛选应与当前资源绑定，资源搜索与全局导航分工 | 复用现有全局导航，把商品搜索留在工作区。仅访问官方文档，登录后的 Dashboard 表格和支付操作未体验 |
| [Vercel Geist Table](https://vercel.com/geist/table) · [基础表格](screens/vercel-table.png) · [展开代码](screens/vercel-code.png) | 中性行分隔、语义表头、金额栏右对齐。同屏可比较基础、斑马纹、交互表格 | 现版深色和浅色都用了较显眼的表格分隔。保留必要描边，将动作、状态色和行 Hover 拉开。已点击 Show code，观察到代码区域展开 |
| [飞书筛选](https://www.feishu.cn/hc/zh-CN/articles/360049067904) · [帮助中心](screens/feishu.png) · [筛选小节](screens/feishu-filter.png) | 条件按字段添加和移除，临时配置与保存视图分开 | 临时查询由条件条展示，个人保存视图由右侧下拉切换。公开帮助文档内的操作步骤可读，登录后的多维表格未实操 |
| [Ant Design Pro](https://preview.pro.ant.design/list/table-list/) · [ProTable 文档](https://procomponents.ant.design/components/table/) · [查询演示页面](screens/ant-query.png) | 搜索配置、表格操作、批量处理和表格主体可复用 | 将高频筛选常驻作为 B，保留已有共享列表。独立列表预览地址返回 HTML，但浏览器正文空白；复核官方 ProTable 的 Demos，点击后显示查询、批量、工具栏案例 |
| [Semi Table](https://semi.design/zh-CN/show/table) · [基础表格](screens/semi.png) · [翻到第 2 页](screens/semi-next.png) | 原组件直接提供表格、行选择、分页和状态组合 | 正式实现仍使用项目现有 Semi React 19 包。已点击公开示例分页，活动页显示 2 |

[采集脚本](capture.mjs) 可在项目根目录使用 `node docs/design/references/capture.mjs` 重新执行。公开页面内容与可用性会变化。
