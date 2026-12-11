# V2.0-B · 商品管理试点

方案 C 已在正式 `/products` 页面实现。本阶段使用现有 Semi Design 和实际的项目演示数据接口。商品以外的页面继续使用原有布局，共享组件的新增入口只由商品页使用。

## 实施与兼容

- 页名由侧栏和面包屑定位。页面保留视觉隐藏的语义标题。搜索和可展开筛选放在左侧，个人视图、排序、列设置、更多与新增放在右侧，窄屏顺序换行。筛选草稿在应用前不改列表，结果区显示可逐项移除或统一重置的条件。
- 个人视图从下拉应用。保留原有按账号存储的查询、排序、显示列和紧凑行高。列设置与视图管理可分别打开。批量区仅在有选中记录时出现。恢复演示数据仍按权限提供，并在更多菜单中操作。
- 商品名与 SKU 同列，库存数字与状态提示分开对齐。桌面保留分类、售价和更新时间等辅助列，窄屏优先保留商品名称、SKU、状态和行尾操作。已有详情深链继续提供完整字段。
- 沿用当前查询、权限、批量上下架、持久化、表单校验以及详情、编辑的关闭和焦点恢复路径。库存按已有接口支持排序及状态展示，表头排序和库存筛选维持原排期与契约范围。

## 实际渲染

| 场景 | 浅色 | 深色 |
|---|---|---|
| 1280 × 800 | [查看](products-1280-light.png) | [查看](products-1280-dark.png) |
| 1440 × 900 | [查看](products-1440-light.png) | [查看](products-1440-dark.png) |
| 1920 × 1080 | [查看](products-1920-light.png) | [查看](products-1920-dark.png) |
| 820 × 820 | [查看](products-820-light.png) | [查看](products-820-dark.png) |
| 390 × 844 | [查看](products-390-light.png) | [查看](products-390-dark.png) |
| 展开筛选 | [查看](filters-open-light.png) | [查看](filters-open-dark.png) |
| 生效条件 | [查看](filters-applied-light.png) | [查看](filters-applied-dark.png) |
| 个人视图下拉 | [查看](personal-views-light.png) | [查看](personal-views-dark.png) |
| 商品详情 | [查看](detail-light.png) | [查看](detail-dark.png) |
| 商品编辑 | [查看](edit-light.png) | [查看](edit-dark.png) |
| 空状态 | [查看](empty-light.png) | [查看](empty-dark.png) |
| 错误状态 | [查看](error-light.png) | [查看](error-dark.png) |

1440 × 900 时首条商品从[现版基线](../visual-baseline/1440x900-light/products.png) 的 y=265 上移到 y=175，桌面行高 51px。两种主题和五种宽度下未出现工具栏重叠或页面横向溢出。运行 `npm run dev` 后执行 `node docs/design/v2-products/verify.mjs` 可以复跑截图和交互，见 [实测记录](measurements.json)。

## 回归结果

类型检查、Lint、99 项单测和生产构建通过。开发模式全量 130 项 E2E 通过。随后在演示构建定位并修复了键盘激活删除菜单后默认按键误触「取消」的问题，修复后开发模式相关 30 项、演示构建相关 18 项全部通过。仍使用项目演示接口验收，真实后端接入不属于本次试点。
