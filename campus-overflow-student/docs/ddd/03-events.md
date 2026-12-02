# 03 领域事件清单

事件分两类：**领域事件**（上下文内部表达"发生了什么"）与**集成事件**（跨上下文传播、不可变、带全局唯一 `eventId` 的 `record`）。本表只列跨上下文的事件，即各上下文 `*-api` 模块中发布的 `*Event` 类型。

约定：

- 事件名一律用**过去式**（`QuestionPostedEvent`），表示已经发生的事实。
- 事件只带下游**够用**的字段，不带实体对象、不带个人隐私（如邮箱、学号）。
- 发布方式为事务性发件箱：与业务写入同事务落库，再由中继投递，消费者按 `eventId` 幂等（ADR-002）。
- 新增事件须在本表登记，并同步更新订阅方的处理逻辑；删除事件属于破坏性变更，须跨组评审。

## 3.1 事件目录

| 事件 | 发布者（触发用例） | 订阅者及处理 |
| --- | --- | --- |
| `UserRegisteredEvent` | Identity：注册 / 创建教职工 | Reputation：开立声誉账户并按角色发放初始悬赏积分 |
| `QuestionPostedEvent` | Q&A：发布问题 | Discovery：插入搜索投影 |
| `QuestionEditedEvent` | Q&A：编辑问题 | Discovery：更新投影文本与标签 |
| `AnswerSubmittedEvent` | Q&A：提交回答 | Reputation：授予"初来乍到"；Discovery：投影回答数 +1、通知提问者 |
| `AnswerAcceptedEvent` | Q&A：采纳 | Reputation：+15、徽章、悬赏结算；Discovery：标记已采纳、通知回答者 |
| `AnswerEndorsedEvent` | Q&A：教师认证 | Reputation：授予"名师认可"；Discovery：通知回答者 |
| `VoteCastEvent` | Q&A：投票 / 改投 / 撤销 | Reputation：按差值计分（受每日上限约束）；Discovery：问题得分同步 |
| `CommentPostedEvent` | Q&A：评论 | Discovery：解析 @提及并通知 |
| `ContentDeletedEvent` | Q&A：软删除问题 / 回答 | Discovery：标记投影删除 / 回答数 −1 |
| `ReputationChangedEvent` | Reputation：记账 | Reputation 排行榜：更新周/月/学期 ZSET（经 `ProcessedEventStore` 幂等） |
| `BadgeAwardedEvent` | Reputation：授予徽章 | Discovery：通知获得者 |
| `BountyOpenedEvent` | Reputation：悬赏发起 | Discovery：维护"悬赏中"标记 |
| `BountyAwardedEvent` | Reputation：悬赏结算 | Discovery：关闭"悬赏中"标记并通知获奖者 |
| `BountyClosedEvent` | Reputation：悬赏到期 / 取消 | Discovery：关闭"悬赏中"标记 |

## 3.2 事件字段最小约定

| 事件 | 必带字段（除 `eventId`、`occurredAt` 外） |
| --- | --- |
| `UserRegisteredEvent` | `userId`、`displayName`、`role` |
| `QuestionPostedEvent` / `QuestionEditedEvent` | `questionId`、`authorId`、`title`、`tagNames`、`courseId` |
| `AnswerSubmittedEvent` / `AnswerAcceptedEvent` / `AnswerEndorsedEvent` | `questionId`、`answerId`、`authorId`、`questionAuthorId`（仅采纳） |
| `VoteCastEvent` | `targetType`、`targetId`、`voterId`、`value`、`delta` |
| `CommentPostedEvent` | `commentId`、`targetType`、`targetId`、`authorId`、`body`（用于解析 @） |
| `ContentDeletedEvent` | `targetType`、`targetId`、`deletedBy` |
| `ReputationChangedEvent` | `userId`、`delta`、`reason`、`reputationAfter` |
| `Bounty*Event` | `bountyId`、`questionId`、`sponsorId`、`points`、`status` |

## 3.3 跨上下文调用的"读"接口

事件只解决"通知"，页面渲染与授权判断还需要同步查询：

| 接口 | 提供方 | 使用方 | 用途 |
| --- | --- | --- | --- |
| `IdentityApi.canManageCourse` | Identity | Q&A、Reputation | 判断课程管理者权限，结果转成 `Actor` 传入领域方法 |
| `IdentityApi.getUserSummary` | Identity | Q&A、Discovery | 展示用户名与头像，不含敏感字段 |
| `QaQueryApi.findQuestion` | Q&A | Reputation | 悬赏结算时读题目作者与采纳状态 |
