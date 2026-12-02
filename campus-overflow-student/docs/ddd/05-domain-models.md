# 05 各上下文的领域模型

本文给出四个限界上下文的构造块（聚合根、实体、值对象、领域服务、领域策略、仓储接口）与核心不变量。Identity 是完整实现，作为参照模板；其余三个是骨架，待实现方法见代码中的 TODO。

## 5.1 Identity（参照实现，供模仿）

| 构造块 | 类型 | 要点 |
| --- | --- | --- |
| `User` | 聚合根 | 工厂方法 `register`（学生）/ `createStaff`（教职工，须管理员）；`verify`、`changeRole`、`disable` 均先校验管理员身份；`reconstitute` 供持久化重建，不做校验 |
| `Course` / `CourseMember` | 聚合根 / 实体 | 只有教师或管理员能建课；课程教师的课程内角色不可被降级 |
| `PasswordPolicy` | 领域策略（静态） | 8–64 位、同时含字母与数字（ID-1004） |
| `UserRepository` / `CourseRepository` | 仓储接口 | 接口在领域层、实现在基础设施层（依赖倒置） |
| `UserRegistrationService` | 应用服务 | 经典编排模板：校验 → 工厂 → 查重 → 保存 → 发布事件 → 审计 |

## 5.2 Q&A 问答上下文

| 构造块 | 类型 | 状态 / 字段 | 待实现方法 |
| --- | --- | --- | --- |
| `Question` | 聚合根 | `title`、`body`、`tags`、`acceptedAnswerId`、`deletedAt`；计数器只读 | `post` `edit` `accept` `softDelete` `ensureOpenForAnswers` `ensureNotDeleted` |
| `Answer` | 聚合根 | `questionId`、`body`、`endorsedBy`、`deletedAt`（是否采纳由 Question 决定） | `submit` `edit` `endorse` `softDelete` `ensureNotDeleted` |
| `Vote` | 聚合 | `voterId`、`targetType`、`targetId`、`value`（−1 / +1） | `cast` `change` `checkValue` |
| `Comment` | 实体（独立聚合） | `targetType`、`targetId`、`questionId`、`parentId`、`body` | `post` |
| `Title` / `MarkdownBody` / `Tags` / `TagName` | 值对象（record） | 在构造时完成校验与规范化 | `MarkdownBody.of`、`Tags.names` |
| 4 个仓储接口 + `TagRepository` | 仓储接口 | 计数器用 `adjustScore` / `adjustAnswerCount` / `adjustUsage` 原子维护 | —（已由基础设施实现） |

核心不变量（来自 `Question` 类注释与领域测试，也是 Code Review 的检查点）：

1. 一个问题最多一个被采纳答案，采纳后不可更改（重复采纳 → 409 `QA-2002`）。
2. 只有提问者或课程管理者可以采纳（否则 403 `QA-3001`）；被采纳的回答必须属于本题且未删除（否则 422）。
3. 已删除的问题不能再被回答、编辑或采纳；提问者只能删除尚无回答的问题，课程管理者可删除任意问题。
4. 被采纳的回答不能由其作者删除（防"骗采纳再删除"），课程管理者可删除；路人不能编辑或删除他人内容（403）。
5. 不能给自己的内容投票（422 `QA-1015`）；评论回复只允许一层，且必须挂在同一目标上。

## 5.3 Reputation 声誉上下文

| 构造块 | 类型 | 要点 | 待实现方法 |
| --- | --- | --- | --- |
| `ReputationAccount` | 聚合根 | `reputation`（= 流水之和）、`availablePoints`、`frozenPoints`、`version` | `open` `applyReputation` `freezePoints` `spendFrozen` `refundFrozen` `ensureFrozen` `requirePositive` |
| `Bounty` | 聚合根（状态机） | `OPEN →`（采纳）`AWARDED`；`OPEN →`（到期 / 发起人自答被采纳）`EXPIRED`；终态不可变 | `open` `award` `close` `isDue` `ensureOpen` |
| `LedgerEntry` | 值对象（record） | 只追加流水；幂等键 `(eventId, userId, reason)` | — |
| `ReputationRuleBook` | 领域策略 | +15 / +10 / −2；差值计分；每日上限 200；开户积分 | `voteEffect` `voteDelta` `applyDailyCap` `initialPoints` |
| `BadgePolicy` | 领域策略（纯函数） | 按采纳数、声誉阈值决定应得徽章 | `forAcceptedCount` `forReputation` |
| `AcademicTerm` | 领域服务（静态） | 校园时区 Asia/Shanghai；学期 / ISO 周 / 月键 | `termKey` `weekKey` `monthKey` |

关键守恒关系：`reputation` 必须恒等于该账户全部 `LedgerEntry.delta` 之和（`ReconciliationService` 负责校验）；`availablePoints + frozenPoints` 只能通过转账与结算改变，不能凭空增减。

## 5.4 Discovery 内容发现上下文

| 构造块 | 类型 | 要点 | 待实现方法 |
| --- | --- | --- | --- |
| `SearchQuery` | 值对象 | 清洗全文检索运算符、≤50 字符、词项 ≥2 字符、≤5 个词项、默认排序推断 | `terms()`、`terms(String)` |
| `SearchDocument` / `SearchHit` | 值对象 | 搜索投影的写模型 / 读结果 | — |
| `RelatedQuestionPolicy` | 领域策略 | `J(A,B)=|A∩B|/|A∪B|`；同时分时得分高、已采纳优先 | `jaccard` `rank` |
| `Notification` | 聚合根 | 接收者、类型、标题、链接、来源事件、已读 | `create` `markRead` |
| `MentionParser` | 领域服务 | 正则提取 @昵称，去重保序，最多 5 个 | `extract` |
| `SearchPort` / `SearchIndex` / `NotificationRepository` | 端口 / 仓储接口 | MySQL FULLTEXT 与 LIKE 两个适配器可配置切换 | — |

Discovery 的定位是**纯下游**：所有投影数据都能由 03-events.md 中的事件重建，因此允许清空 `dis_search_doc` 后重放事件恢复，不影响 Q&A 与 Reputation 的任何数据。
