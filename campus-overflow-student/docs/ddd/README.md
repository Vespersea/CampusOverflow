# CampusOverflow 领域驱动设计（DDD）文档

本目录是 Sprint 0 事件风暴工作坊（T0-06，PB-03）的产出，用于统一团队的沟通语言与编码边界。内容对照《实验指导书》第 3 章组织，从战略设计（子域、上下文、统一语言）到战术设计（聚合、事件、编码约定、错误码）逐层收敛。

## 目录

| 文件 | 内容 |
| --- | --- |
| [01-context-map.md](01-context-map.md) | 子域划分、限界上下文、上下文映射图与集成关系 |
| [02-ubiquitous-language.md](02-ubiquitous-language.md) | 统一语言词汇表（术语 / 代码名 / 定义与规则） |
| [03-events.md](03-events.md) | 领域事件清单：发布者、订阅者、集成方式、最小字段约定 |
| [04-event-storming.md](04-event-storming.md) | 事件风暴过程记录：事件→命令→聚合→策略→边界 |
| [05-domain-models.md](05-domain-models.md) | 四个上下文的领域模型、构造块与核心不变量 |
| [06-conventions.md](06-conventions.md) | 战术设计编码约定、应用服务编排骨架、分层职责边界 |
| [07-error-codes.md](07-error-codes.md) | 错误码编号规则与错误码表（含待补充项） |

## 使用约定

- 代码中的类名、方法名、错误信息、Issue 标题、站会发言，一律使用 [02-ubiquitous-language.md](02-ubiquitous-language.md) 中的词汇；发现新词先补文档再写代码。
- 跨上下文只允许依赖对方的 `*-api` 模块（查询接口 + DTO + 事件），禁止 `import` 其他上下文的 `domain` / `application` / `infrastructure` 类。
- 修改 `co-shared-kernel` 需全组评审。
- 本文档在 S0 出初版、S3 定稿；每次结构调整（新增聚合、新增事件、调整上下文边界）都要同步更新并走 PR。
- `docs/storming/` 保留工作坊当天的便签与草图，本目录是收敛后的正式结论；两者表述冲突时以本目录为准。

## 变更记录

| 版本 | 时间 | 内容 |
| --- | --- | --- |
| v0.1 | Sprint 0 | 初版，对照指导书第 3 章完成 |
| v0.2 | Sprint 0 | 补齐 05 领域模型、06 编码约定、07 错误码，并重整目录索引 |
