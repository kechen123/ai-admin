# 模块参考

路径以仓库根目录为准。用当前签名和调用方式拼装模块，文件职责按 [业务模块开发规范](../../../../docs/module-development.md)。

| 需求 | 从实际实现入手 |
| --- | --- |
| 标准列表与表单 | [UsersPage.tsx](../../../../src/pages/users/UsersPage.tsx)、[UserEditor.tsx](../../../../src/pages/users/UserEditor.tsx)、[usersApi.ts](../../../../src/pages/users/usersApi.ts)。业务页定义 `ColumnProps`，包含写入字段的类型与包含 `id`、`updatedAt` 的记录类型分别建模。业务要求的创建时间独立保存，编辑只更新 `updatedAt`。 |
| 额外筛选 | [productsApi.ts](../../../../src/pages/products/productsApi.ts) 的 `productCategorySelect`、`productConditions`。URL 解析和序列化复用 [demoList.ts](../../../../src/app/demoList.ts) 与 [useDirectoryList.ts](../../../../src/pages/directory/useDirectoryList.ts)。 |
| 批量状态 | [ProductsPage.tsx](../../../../src/pages/products/ProductsPage.tsx) 的 `toolbar`、`rowSelection` 与确认，配合 [productHandlers.ts](../../../../src/mocks/productHandlers.ts) 的 `batchStatus`。选择限于当前查询和页面，切换查询或成功后清空。确认时固定本次 ID 集合。写入前检查所选记录仍存在，再一次写入。 |
| 动态字段 | 在业务编辑器维护类型切换、条件校验与归一化。可通过 Semi 的 `useFieldState` 订阅类型字段，在提交时只组装当前类型的写入字段。Mock 校验合并后的目标状态，只持久化目标类型允许的字段。核对共享抽屉对初始值、未保存修改、未改动保存和 `ApiError.field` 的处理。 |
| 树或关联数据 | [CategoriesPage.tsx](../../../../src/pages/categories/CategoriesPage.tsx) 使用共用查询键前缀联动列表与树，[CategoryEditor.tsx](../../../../src/pages/categories/CategoryEditor.tsx) 与 [categoryHierarchy.ts](../../../../src/pages/categories/categoryHierarchy.ts) 处理有效上级。只在需求有对应层级语义时复用这一做法。 |

在 [appRoutes](../../../../src/app/routes.tsx) 登记页面和访问权限。默认侧栏在 [menuSeed](../../../../src/mocks/menuSeed.ts) 登记稳定 `routeId` 和 `parentId`。按需在 [permissions.ts](../../../../src/app/permissions.ts) 登记权限，在 [roleSeed](../../../../src/mocks/roleSeed.ts) 为约定的演示角色授权。各业务使用独立 TanStack Query 键前缀，保存、删除、批量更新、恢复种子后刷新对应缓存。列表和关联数据需同时刷新时共用前缀。
