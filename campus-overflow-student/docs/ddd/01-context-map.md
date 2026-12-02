# 01 子域划分与上下文映射

本文档回答两个问题：平台的业务被切成哪几块（子域）、这些块之间怎么通信（上下文映射）。所有模块边界都以本文为准，`docs/adr/ADR-001` 中的"模块化单体"是它的技术落地方式。

## 1.1 子域划分

按"平台为什么存在、哪部分规则最复杂、哪部分可以被替换"三个问题划分：

| 子域 | 类型 | 对应上下文 | 判断依据 |
| --- | --- | --- | --- |
| 课程问答 | 核心域 | Q&A | 平台存在的理由；"只能采纳一次""已删除不可回答"等规则最复杂、最体现差异化，是本校课程场景真正定制的部分 |
| 激励与声誉 | 核心域 | Reputation | 决定社区能否持续活跃；账本、悬赏、反作弊规则是本校定制的"游戏规则"，无法外购 |
| 身份与课程 | 支撑子域 | Identity | 必要但不独特；校园身份认证、课程成员关系是授权依据，可用统一认证替换 |
| 内容发现 | 通用/支撑子域 | Discovery | 搜索、推荐、通知是通用能力，可替换为 Elasticsearch 或独立搜索服务，是 ADR-001 演进路径中的第一个拆分候选 |

划分结果直接决定投入优先级：Q&A 与 Reputation 的领域规则必须自己写、自己测（Sprint 1、Sprint 2 的主战场）；Identity 参照完整实现模仿；Discovery 先做可替换的适配器实现，不追求算法最优。

## 1.2 上下文映射图

```mermaid
flowchart LR
    ID["Identity 身份与课程<br/>支撑子域 · 上游 OHS/PL"]
    QA["Q&A 问答<br/>核心域 · OHS/PL"]
    RP["Reputation 声誉与激励<br/>核心域"]
    DS["Discovery 内容发现<br/>通用/支撑子域 · 遵奉者"]

    ID -->|"查询 IdentityApi<br/>发布 UserRegisteredEvent"| QA
    ID -->|"查询 + UserRegistered"| RP
    ID -->|"查询 IdentityApi"| DS
    QA -->|"事件（客户/供应商）<br/>+ 查询 QaQueryApi"| RP
    QA -->|"事件（遵奉者）"| DS
    RP -->|"事件（遵奉者）"| DS

    subgraph SK["co-shared-kernel 共享内核"]
        K["领域异常 · Guard · Actor<br/>IntegrationEvent · 分页"]
    end
```

箭头指向下游；橙色边（QA→RP、QA→DS、RP→DS）为异步集成事件，其余为同步查询或上游发布语言。

## 1.3 集成关系表

| 上游 → 下游 | 关系模式 | 集成方式 | 说明 |
| --- | --- | --- | --- |
| Identity → Q&A / Reputation / Discovery | 开放主机服务 + 发布语言（OHS/PL） | 同步查询 `IdentityApi`；异步 `UserRegisteredEvent` | 下游只拿到 `UserSummary`（不含学号、邮箱等个人信息），避免个人数据外泄到多个库 |
| Q&A → Reputation | 客户/供应商（Customer/Supplier） | 异步 `Answer*`/`VoteCast` 事件；同步 `QaQueryApi.findQuestion` | Reputation 结算悬赏时需要题目作者与采纳状态，这些字段由 Q&A 在事件中一并提供 |
| Q&A → Discovery | 遵奉者（Conformist） | 异步 `Question*`/`Answer*`/`Vote`/`Comment`/`ContentDeleted` 事件 | Discovery 把事件折叠为自己的 `SearchDocument` 投影，不反向依赖 Q&A |
| Reputation → Discovery | 遵奉者（Conformist） | 异步 `Bounty*`/`BadgeAwarded` 事件 | 用于"悬赏中"筛选与悬赏/徽章通知 |
| 全部上下文 | 共享内核（Shared Kernel） | Maven 依赖 `co-shared-kernel` | 修改共享内核须全组评审（影响所有上下文） |

## 1.4 硬约束

1. 跨上下文**只能**通过对方的 `*-api` 模块通信：查询接口 + DTO + 事件。禁止 `import` 其他上下文的 `-domain`、`-application`、`-infrastructure` 类。
2. 跨上下文数据一致性靠**事务性发件箱 + 幂等订阅**（ADR-002），不使用分布式事务，也不允许同步回调下游写库。
3. 下游对上游事件的**字段结构**负责兼容：事件一旦发布视为对外契约，新增字段走兼容演进，删除字段须跨组确认。
4. 共享内核只放"所有上下文都认可、且改动代价可评估"的东西（异常体系、`Guard`、`Actor`、`IntegrationEvent`、分页），不放任何一个上下文的业务概念（如 `Question`、`Reputation`）。
