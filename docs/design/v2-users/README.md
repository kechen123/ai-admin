# V2 用户管理 · 标准列表复用验收

用户管理沿用商品试点的 C 方案。筛选和生效条件复用 `DirectoryFilterBar`，结果区和分页复用 `DirectoryTable`。商品与用户共用 `DirectoryListActions` 安排个人视图、排序、列设置、更多与新增。新增扩展页面时，这套组合可直接接收业务搜索字段、排序选项、列定义和权限检查。

用户页保留语义标题，姓名和邮箱同列，邮箱仍可由个人列偏好控制。部门、角色、状态及更新时间照常展示。窄屏优先保留身份、状态和行操作，完整邮箱和关联信息可在详情中查看。删除和恢复演示数据进入更多菜单，原有权限、校验、保存结果和关联数据保留。

## 实际渲染

| 场景 | 浅色 | 深色 |
|---|---|---|
| 1280 × 800 | [查看](users-1280-light.png) | [查看](users-1280-dark.png) |
| 1440 × 900 | [查看](users-1440-light.png) | [查看](users-1440-dark.png) |
| 1920 × 1080 | [查看](users-1920-light.png) | [查看](users-1920-dark.png) |
| 820 × 820 | [查看](users-820-light.png) | [查看](users-820-dark.png) |
| 390 × 844 | [查看](users-390-light.png) | [查看](users-390-dark.png) |
| 展开筛选 | [查看](filters-open-light.png) | [查看](filters-open-dark.png) |
| 显示已应用条件 | [查看](filters-applied-light.png) | [查看](filters-applied-dark.png) |
| 用户详情 | [查看](detail-light.png) | [查看](detail-dark.png) |

1440 × 900 的用户首行从[现版基线](../visual-baseline/1440x900-light/users.png) 的 y=265 提前到 y=175。复跑 `node docs/design/v2-users/verify.mjs` 可验证工具栏排列、深浅主题、筛选应用和详情返回时的焦点。[浏览器实测](measurements.json)

类型检查、Lint、99 项单测、130 项开发模式全量 E2E、21 项演示构建相关 E2E 与生产构建通过。浏览器实测覆盖两种主题、五种尺寸及详情返回焦点。
