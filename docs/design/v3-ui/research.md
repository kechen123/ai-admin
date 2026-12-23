# V3 设计调研与基线

## 观察方式

先检查工作区现有改动、AGENTS.md、依赖、路由、主题、目录组件、商品页面、MSW 和设计系统。用联网检索核对规范，再用本机 Chrome 打开公开示例及帮助页。只借鉴与中文后台高频操作有关的部分。未登录第三方企业租户。Context7 连接失败，Playwright 和 Vite 用法按仓库已有脚本、本机依赖和实跑结果核实。

| 实际查看 | 对商品工作台的取舍 |
| --- | --- |
| [Ant Design 字体](https://ant.design/docs/spec/font-cn/) 和 [Table](https://ant.design/components/table-cn/) | 正文 14px，普通行文约 22px，数字等宽。固定布局配合省略和列宽预算，避免数据撑宽。独立 v5 站在本机连接关闭，使用当前官网。 |
| [Ant Design Pro 查询表格](https://preview.pro.ant.design/list/table-list) 和 [ProLayout](https://procomponents.ant.design/components/layout) | 实际预览了分组侧栏、页头与末端操作。保留本项目的单行工具栏和右侧主操作，不复制独立查询卡片。 |
| [Element Plus Table](https://element-plus.org/zh-CN/component/table.html) 和 [Tag](https://element-plus.org/zh-CN/component/tag) | 多选和悬浮分开表达，轻底短标签、常用操作直接可点，删除需确认。 |
| [飞书管理后台 · 批量导出](https://www.feishu.cn/hc/zh-CN/articles/360049067524-管理员批量导出组织架构信息) | 通过官方操作说明和配图看组织架构、成员列表和批量菜单的层级。保留权限、组内入口、选择后出现的操作。 |
| [飞书多维表格 · 行高](https://www.feishu.cn/hc/zh-CN/articles/354147103247-设置多维表格行高) | 行高按视图整体设置，保留已有默认和紧凑两档，SKU 使用单独一行。 |
| [Arco 表格示例](https://arco.design/react/components/table) 和 [列表规范](https://arco.design/docs/spec/list) | 浅底表头、横向细分隔、右侧分页选中态、图文信息与行操作分区。 |
| [Vue Vben Admin 偏好配置](https://doc.vben.pro/guide/essentials/settings.html) | 分开控制侧栏、内容边距、主题和导航偏好，保留项目当前持久化边界。查看的是官方配置文档。 |

使用 local-development-workflow、ai-admin 核对项目边界，ui-ux-pro-max 检查表格对比度、焦点和悬浮。该技能推荐的营销页面结构与本任务无关，未采用。playwright 配合项目已有浏览器驱动方式实测。imagegen 内置工具生成演示图，见[配图说明](covers.md)。

## 原因与证据

- src/styles/tokens.css 的灰紫主色、深描边和灰色导航叠加。全局正文已是 14px，Semi 表格自带字体，Sidebar.css 又给非当前分组指定 12px。表头与普通行实际只高 37 / 51px。此前修改设计系统表格高度不会传到业务表。
- src/styles/base.css 和目录样式有多层宽度上限，products.css 对商品页单设 1760px。ProductsPage.tsx 在 1440px **表宽**才切换部分百分比列，其余情形用固定列，商品名接收余量。长文本还会改变自动表格布局。
- directory.css 中搜索框上限 234px，输入框与辅助按钮采用不同边框。操作列实际宽度受按钮内边距影响。商品种子没有封面，所有图片都走占位分支。
- 实测来自同一 Windows Chrome、独立管理员演示会话，DPR 和 visualViewport.scale 均为 1。页面为 /products?page=2&pageSize=20，另附默认首页和滚到底部分页。详细数据见 [改前](before/metrics.json) 与 [改后](after/metrics.json)。对比页按窗口缩放展示，原图未缩放。

| 视口 | 商品名列改前 → 改后（约 px） | 改后分类 / 售价 / 库存 / 状态 / 时间（px） |
| --- | --- | --- |
| 1366 × 768 | 376 → 254 | 128 / 117 / 150 / 89 / 182 |
| 1440 × 900 | 450 → 275 | 139 / 125 / 162 / 97 / 196 |
| 1920 × 1080 | 564 → 396 | 210 / 182 / 238 / 154 / 286 |
| 2048 × 1189 | 603 → 431 | 229 / 197 / 258 / 169 / 310 |
