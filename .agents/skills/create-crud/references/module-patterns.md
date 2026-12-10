# 模块参考

路径以仓库根目录为准。用当前签名和调用方式拼装模块，文件职责按 [业务模块开发规范](../../../../docs/module-development.md)。

| 需求 | 从实际实现入手 |
| --- | --- |
| 标准列表与表单 | [UsersPage.tsx](../../../../src/features/users/UsersPage.tsx)、[UserEditor.tsx](../../../../src/features/users/UserEditor.tsx)、[usersApi.ts](../../../../src/features/users/usersApi.ts)。业务页定义 `ColumnProps`，包含写入字段的类型与包含 `id`、`updatedAt` 的记录类型分别建模。业务要求的创建时间独立保存，编辑只更新 `updatedAt`。 |
| 额外筛选 | [productModel.ts](../../../../src/features/products/productModel.ts) 的 `productCategorySelect`、`productConditions`。URL 解析和序列化复用 [listQuery.ts](../../../../src/shared/query/listQuery.ts) 与 [useDirectoryList.ts](../../../../src/shared/directory/useDirectoryList.ts)。 |
| 批量状态 | [ProductsPage.tsx](../../../../src/features/products/ProductsPage.tsx) 使用 `batchActions`、`rowSelection` 和确认弹窗，配合 [productHandlers.ts](../../../../src/mocks/products/productHandlers.ts) 的 `batchStatus`。选择限于当前查询和页面，切换查询或成功后清空。确认时固定本次 ID 集合，写入前验证所选记录，再一次更新。 |
| 动态字段 | 在业务编辑器维护类型切换、条件校验与归一化。可通过 Semi 的 `useFieldState` 订阅类型字段，在提交时只组装当前类型的写入字段。Mock 校验合并后的目标状态，只持久化目标类型允许的字段。核对共享抽屉对初始值、未保存修改、未改动保存和 `ApiError.field` 的处理。 |
| 树或关联数据 | [CategoriesPage.tsx](../../../../src/features/categories/CategoriesPage.tsx) 使用共用查询键前缀联动列表与树，[CategoryEditor.tsx](../../../../src/features/categories/CategoryEditor.tsx) 与 [categoryHierarchy.ts](../../../../src/features/categories/categoryHierarchy.ts) 处理有效上级。只在需求有对应层级语义时复用这一做法。 |

在 [路由注册表](../../../../src/app/routing/routeRegistry.ts) 登记路径、权限与稳定 ID，在 [AppRouter](../../../../src/app/routing/AppRouter.tsx) 绑定动态页面。默认侧栏在 [menuSeed](../../../../src/mocks/menus/menuSeed.ts) 登记 `routeId` 与 `parentId`。按需更新 [权限](../../../../src/app/auth/permissions.ts) 和 [演示角色](../../../../src/mocks/roles/roleSeed.ts)。列表和关联数据需一起刷新时共用查询键前缀。
