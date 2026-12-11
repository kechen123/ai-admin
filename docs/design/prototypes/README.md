# 商品管理视觉原型

通过 `npm run dev` 后在浏览器中打开以下页面。也可以直接从磁盘打开 [index.html](index.html)，通过地址末尾的 `?v=a`、`?v=b` 或 `?v=c` 选择方案，添加 `&theme=dark` 使用深色。磁盘模式适合在商品页内评审，侧栏跳原应用需要运行开发服务。

| 方案 | 可交互页面 | 1440 × 900 浅色 | 1440 × 900 深色 |
|---|---|---|---|
| A · 现代 SaaS 紧凑 | [A](http://localhost:5173/docs/design/prototypes/index.html?v=a) | [浅色](screens/a-light-1440.png) | [深色](screens/a-dark-1440.png) |
| B · 专业企业后台高效率 | [B](http://localhost:5173/docs/design/prototypes/index.html?v=b) | [浅色](screens/b-light-1440.png) | [深色](screens/b-dark-1440.png) |
| C · SaaS 与企业后台融合 | [C](http://localhost:5173/docs/design/prototypes/index.html?v=c) | [浅色](screens/c-light-1440.png) | [深色](screens/c-dark-1440.png) |

[新旧对照](compare.html) 支持打开原图。[screens](screens/) 包含另外两档桌面尺寸和应用筛选后的截图。A 与 C 有独立的筛选打开截图。

原型使用从当前项目种子直接导出的 36 条演示商品，包括 SKU、分类、售价、库存、状态、备注和更新时间，见 [products.js](products.js)。执行 `node docs/design/prototypes/export-products.mjs` 可按当前仓库代码更新数据。商品新增、编辑、删除、批量和恢复为原型会话内模拟，个人保存视图及列偏好使用独立 localStorage 命名空间。正式权限、完整商品扩展字段、上传、持久化接口、最近访问、脏表单保护和查询返回行为由 V2.0-B 复用并验证。原型详情地址可直接打开记录，商品筛选基于内存种子。HTML、CSS 和脚本用于设计验证。

运行 `node docs/design/prototypes/verify.mjs` 可复跑布局测量、双主题、键盘路径及截图。结果在 [qa.json](qa.json)。
