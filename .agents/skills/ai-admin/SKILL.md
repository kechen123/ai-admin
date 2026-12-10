---
name: ai-admin
description: 接手 ai-admin 后台工作台及基于它派生的项目。用于梳理项目入口、接入真实 API、迁移 Mock 模块、接入登录和权限、开发或修改后台页面与业务功能，以及验证集成结果。适用于已有 REST、OpenAPI、GraphQL 或其他 HTTP 契约的后端。
---

# 开发 ai-admin 后台工作台

1. 在目标仓库读取 [AGENTS.md](../../../AGENTS.md)，检查 `git status --short --branch`，确认用户要完成的业务和运行环境。以当前代码、接口契约及用户指令为准。
2. 按任务读最少必要材料。
   - **接真实后端、替换 Mock、接登录或权限**：[真实后端接入](references/backend-integration.md)。从一个可验收的业务流程开始，先明确接口、权限、成功和失败条件。
   - **新增业务功能或页面**：[业务模块开发规范](../../../docs/module-development.md)。标准列表和表单参考用户管理，只读列表和详情抽屉参考操作日志，批量操作参考商品，树与列表参考分类。按实际需求选用这些组合。需要完整实现基于演示数据的 CRUD 时，使用 [$create-crud](../create-crud/SKILL.md)。
   - **修改既有功能**：找到当前路由、页面、API 与对应测试，从入口走一遍，限定修改范围。UI 参考 `src/pages/design-system`，沿用 Semi 主题和项目变量。
3. 实现最小闭环。复用 `src/shared/directory` 中的列表、表单和确认交互。在 `src/features/<业务>/` 的 `*Model.ts` 定义数据契约与纯校验，在 `*Api.ts` 封装请求。保存后刷新受影响的列表、详情和关联查询。在 `src/app/routing/routeRegistry.ts` 登记页面 ID 与权限，在同目录 `AppRouter.tsx` 绑定动态入口。演示导航需要 `src/mocks/menus/menuSeed.ts` 的页面节点，按需更新权限与演示角色授权。
4. 跑与修改相对应的检查。基础命令为 `npm run typecheck`、`npm run lint`、`npm run test`。`npm run test:e2e -- tests/e2e/<模块>.spec.ts` 默认验证演示环境。为真实 API 验收选择对应运行配置和用户授权的测试环境，验证主流程、报错和权限。改应用入口、认证或共享边界时，补跑全量 E2E、普通构建和演示构建验证。
5. 汇报已完成流程、采用的契约或业务假设、实际通过的检查、仍需真实接口验证的部分。只有缺失信息会改变业务结果、权限或接口契约时才集中确认，其余按仓库现有约定推进。
