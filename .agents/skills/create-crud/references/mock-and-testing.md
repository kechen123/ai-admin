# Mock 与验证

## 接入

- 如 [usersApi.ts](../../../../src/features/users/usersApi.ts) 所示，请求复用 [apiClient.ts](../../../../src/app/api/apiClient.ts)，列表参数复用 [listSearchParams](../../../../src/shared/query/listQuery.ts)。本项目 Client 解析 JSON，删除也应返回 JSON。列表返回 `ListResult<T>` 并透传取消信号，详情 GET `/:id` 返回记录或 404。
- 参考 [userHandlers.ts](../../../../src/mocks/users/userHandlers.ts) 和 [productSeed.ts](../../../../src/mocks/products/productSeed.ts)。每个模块用独立的 [createDemoStore](../../../../src/mocks/store/demoStore.ts) 命名空间和确定性种子，`demoList` 负责空态/错误场景、筛选后排序与分页。使用 `store.mutate` 包住写入及权威校验，基于最新存储合并 PATCH、仅写允许的字段，使用 `mockError(message, status, field?)` 返回原因。POST `/reset` 恢复本模块种子，由页面的确认操作调用。
- 将模块 Handler 数组追加到 [handlers.ts](../../../../src/mocks/runtime/handlers.ts)，Handler 共享业务模型。演示数据页面在路由注册表声明 `demoDirectory`，由 [DemoDirectoryPage](../../../../src/mocks/runtime/DemoDirectoryPage.tsx) 等待 MSW 就绪。

## 验证

- 参考 [users.spec.ts](../../../../tests/e2e/users.spec.ts) 和 [products.spec.ts](../../../../tests/e2e/products.spec.ts)。从侧栏进入、用可访问名称定位，覆盖初始列表、筛选与分页、有效及无效提交、编辑、确认删除、刷新持久化、恢复种子、`scenario=empty|error` 及重试。Semi 表格的单元格使用 `gridcell`，按业务名称定位时精确匹配，避免同时选中名称相同的行操作。Semi 下拉选项的可访问名称可能含图标前缀，定位时可按标签后缀匹配。用独立浏览器上下文，通过请求断言或在浏览器内请求真实 MSW 端点检验详情读取与字段错误。
- 特殊操作补测动态字段切换后的提交与回显，或批量选择的作用范围及失败时数据保持一致。纯校验、条件解析或层级逻辑用现有 Vitest 测试风格覆盖边界。
- 使用 `npm run typecheck`、`npm run lint`、`npm run test`、`npm run build`、`npm run test:e2e`。涉及 Mock 的变更按项目规范补跑 `npm run test:e2e:demo`。Playwright 使用项目配置管理短时测试服务，确保命中当前测试工作区。记录命令、通过数、失败或跳过原因。
