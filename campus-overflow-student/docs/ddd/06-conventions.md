# 06 战术设计编码约定

以下约定均可在 Identity 参照实现中找到原型。所有 PR 的 Code Review 按本表逐条检查；违反约定且未在 PR 中说明理由的，不予合并。

| 约定 | 做法 | 反例 |
| --- | --- | --- |
| 工厂方法创建聚合 | `Question.post(...)`、`Answer.submit(...)`、`Bounty.open(...)`：在工厂中完成全部业务校验，创建时 `id` 为 null | 在应用服务里 `new` 一个"半成品"再逐个 `set` |
| 重建不校验 | `reconstitute(...)` 只供仓储使用，原样还原状态 | 在 `reconstitute` 中重复业务校验导致历史数据无法加载 |
| 值对象自校验 | `record` 的紧凑构造器内完成规范化 + 校验（参考 `Title`、`TagName`） | 把长度校验散落在控制器和服务里 |
| 显式传入操作者 | 领域方法接收 `Actor` 或 `actorManagesCourse`，由应用服务查 `IdentityApi` 后传入 | 领域层调用 `SecurityContextHolder` 或注入 `IdentityApi` |
| 异常带错误码 | `throw new ForbiddenException("QA-3001", "只有提问者或课程教师/助教可以采纳")` | 抛 `IllegalArgumentException` 或返回 boolean |
| 计数器不回写 | `score` / `answerCount` / `viewCount` 只读；变化由 `adjustXxx` 原子 SQL 完成（ADR-008） | `question.setAnswerCount(question.answerCount() + 1)` 然后 `save` |
| 时间可测试 | 应用服务通过注入的 `Clock` 取 `clock.instant()`，传入领域方法 `now` | 领域层直接 `Instant.now()` |
| 应用服务编排模板 | 加载 →（查授权）→ 领域方法 → 保存 → 原子计数 → 发布事件 → 失效缓存 → 审计 | 在应用服务里写 if-else 业务规则（"贫血模型"） |

## 6.1 编排骨架（以采纳为例）

```java
@Transactional
public void accept(Actor actor, long questionId, long answerId) {
    Question question = loadQuestion(questionId);          // 1 加载聚合（不存在 → 404）
    Answer answer = loadAnswer(answerId);
    boolean manages = identity.canManageCourse(actor.userId(), question.courseId()); // 2 查授权
    question.accept(answer, actor, manages);               // 3 领域规则在聚合内
    questions.save(question);                              // 4 保存
    events.publish(new AnswerAcceptedEvent(EventIds.next(), clock.instant(), /* ... */)); // 5 发件箱
    audit.record("ANSWER_ACCEPTED", actor.userId(), "ANSWER", String.valueOf(answerId), null); // 6 审计
    listCache.invalidateAll();                             // 7 失效缓存
}
```

## 6.2 分层职责边界

| 层 | 允许做的事 | 不允许做的事 |
| --- | --- | --- |
| `-domain` | 聚合、值对象、领域策略、仓储接口、领域异常 | 依赖 Spring、JPA、HTTP、`IdentityApi`；直接读时间/随机数 |
| `-application` | 事务边界、编排、调仓储与端口、发布事件、审计 | 写业务 if-else 规则；直接拼 SQL |
| `-infrastructure` | JPA 实体与仓储实现、Redis、`clock`、`SearchPort` 适配器 | 承载业务规则；被其他上下文 `import` |
| `-interfaces` | 控制器、DTO 转换、参数校验、`Actor` 组装 | 直接调领域对象做多步业务操作 |
| `-api` | 查询接口、DTO、集成事件 | 暴露实体或仓储；引入对方实现类 |

## 6.3 测试约定

1. 领域规则用**领域测试**覆盖：不启动 Spring，直接 new 聚合与 Fake 仓储。
2. 应用层用**用例测试**：Mock 端口，断言"发生了什么"（保存、发布事件、审计），而非断言内部调用顺序。
3. 每次修复业务缺陷，先写一条失败的领域测试（红），再改实现（绿），最后重构；禁止删除或修改已有测试断言来"通过"。
4. 覆盖率门禁：领域层 ≥70%，`co-shared-kernel` 与 `-application` 关键路径必须覆盖异常分支。
