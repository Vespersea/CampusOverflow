# 贡献指南（CONTRIBUTING）

> 本文件是团队协作的唯一规范来源。`docs/team/charter-v1.0.md` 是章程（价值观与治理），本文件是可执行的工程约定。

## 1. 分支模型

| 分支 | 用途 | 谁能推 |
| --- | --- | --- |
| `main` | 可交付版本，每次答辩/评审从这里出 | 仅通过 PR 合并，禁止直推 |
| `develop` | 集成分支，日常合并目标 | 通过 PR |
| `feature/<上下文>-<简述>` | 特性开发，如 `feature/qa-vote-idempotent` | 开发者本人 |
| `docs/<主题>` | 文档类改动，如 `docs/defense` | 任何人 |
| `fix/<简述>` | 缺陷修复 | 任何人 |

命名一律小写加连字符，不出现中文与拼音缩写以外的个人标识。

## 2. 提交信息（Conventional Commits）

```
<type>(<scope>): <subject>

<body 可选：为什么改，而不是改了什么>
```

| type | 用途 | 示例 |
| --- | --- | --- |
| `feat` | 新功能 | `feat(qa): 支持采纳后自动关闭悬赏` |
| `fix` | 缺陷修复 | `fix(reputation): 修正投票上限的 UTC 日边界` |
| `refactor` | 不改变行为的重构 | `refactor(shared): 抽出 ProblemDetail 工厂` |
| `test` | 只改测试 | `test(qa): 补 Question 聚合边界用例` |
| `docs` | 只改文档 | `docs(adr): 补 ADR-009 后果段` |
| `build` / `ci` | 构建与流水线 | `ci: 集成测试改为硬门禁` |
| `chore` | 杂项 | `chore: 升级 Flyway 到 10.x` |

禁止的提交信息：`修正优化`、`。`、`test`、`update`、`1`。历史里有这类提交，后续不再新增（可作为复盘素材，但不要美化）。

## 3. Pull Request

- 标题与提交信息同格式；描述必须回答三段：**变更点 / 验证方式 / 风险**（模板已固化在 `.github/PULL_REQUEST_TEMPLATE.md`）。
- 至少 1 名非作者的成员 review + LGTM；作者不得自行合并。
- CI 必须全绿（后端编译、单元测试、ArchUnit、覆盖率门禁、前端 typecheck/lint/build）。
- 单个 PR 控制在 400 行以内；跨上下文改动必须拆成多个 PR，避免"一次合并两个子域"。

## 4. 代码约定

- 依赖方向：`interfaces → application → domain`，`infrastructure` 实现 `domain` 的端口；跨上下文只允许走 `api` 包或领域事件，禁止直连对方 `domain`（ArchUnit FF-1~FF-6 在 CI 拦截）。
- 领域层不出现 Spring 注解、不依赖 JPA；实体 Setter 私有化，通过工厂方法或聚合方法维护不变量。
- 错误响应统一 `ProblemDetail`（RFC 9457）+ 业务码：`AUTH-*`、`QA-*`、`REP-*`、`DIS-*`、`SYS-*`。
- 新增表必须写 Flyway 迁移（`V<n>__<desc>.sql`），不得手改库结构。
- 提交前本地跑：`mvn -f backend/pom.xml verify -DskipITs` 与 `npm run lint && npm run typecheck`。

## 5. 完成定义（DoD）

一条故事只有同时满足以下条件才算"完成"：

1. Gherkin 场景有对应自动化测试（单元或集成），且能独立跑通；
2. 接口有契约（springdoc 可见），错误码已登记；
3. 前端有可点击入口，页面可完成该故事的主流程（只有接口没有入口，记为"部分完成"）；
4. 文档同步：涉及设计决策的补 ADR，涉及接口的补 Postman 或前端类型；
5. 合并到 `main` 后，在演示环境能复现。
