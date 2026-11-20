# 交互参考

以 [项目交互规范](../../../../AGENTS.md#交互规范后续业务沿用) 与实际截图表现为准。使用项目的 Semi React 19 包和既有设计变量。

- [DirectoryList.tsx](../../../../src/pages/directory/DirectoryList.tsx) 提供 `DirectoryPage` 演示门控、`DirectoryHeader` 标题操作、`DirectoryFilterBar` 查询、`DirectoryTable` 分页，以及 `DirectoryEmpty`、`DirectoryStatus`、`DirectoryDate`、`RowActions`。`DirectoryTable` 包住业务自己的小尺寸 Semi Table，由共享组件管理外部分页。占位数据期间禁用行操作或选择，避免对上一页记录操作。
- [DirectoryEditor.tsx](../../../../src/pages/directory/DirectoryEditor.tsx) 与 [useDirectoryEditor.ts](../../../../src/pages/directory/useDirectoryEditor.ts) 提供新增编辑抽屉、校验错误回填、提交反馈、未保存提示与焦点恢复。参考现有编辑器使用 `DirectoryFormSelect`；传入的初始值字段名要与表单、Mock 错误字段一致。
- [DirectoryConfirmation.tsx](../../../../src/pages/directory/DirectoryConfirmation.tsx) 承担删除、恢复等二次确认。写清影响范围，确认期间防止重复提交，失败时保留弹窗并说明原因。
- 筛选提交回第 1 页，浏览器刷新及前进后退还原查询；保存和删除使用共享页码回退。保持加载时布局稳定，区分无数据、筛选无结果与服务失败，失败提供重试。
- 沿用现有短标签、显式可访问名称、状态文字和主次按钮。业务样式只补表格列宽或专属布局。长文本带完整内容提示，横向滚动限制在表格容器。参考 [directory.spec.ts](../../../../tests/e2e/directory.spec.ts) 检查代表性宽度、抽屉焦点与关闭后的恢复。宽表格应能滚动到行尾操作，页面主体保持在视口内。
