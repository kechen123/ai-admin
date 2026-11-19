# 后台工作台（ai-admin）

面向各类后台业务的通用前端底座。当前阶段：Phase 1 基础工程与 UI 设计系统（共用后台布局、主题变量、设计系统展示页与示例只读请求）。

技术栈：React 19 + TypeScript + Vite + Semi Design + React Router + TanStack Query + MSW + Vitest + Playwright。

```bash
npm install
npm run dev        # 开发服务（MSW 默认启用）http://localhost:5173
npm run test       # 单元测试
npm run test:e2e   # 端到端测试
npm run build      # 普通构建（禁用演示拦截）
npm run build:demo # 演示构建（启用演示拦截，配合 npm run preview 查看完整演示）
```

项目约定、目录职责、主题与交互规范见 [AGENTS.md](./AGENTS.md)。
