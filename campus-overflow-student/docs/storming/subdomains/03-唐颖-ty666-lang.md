# 子域划分初稿 · 唐颖（ty666-lang）

> 《软件工程》L7 课后作业 · CampusOverflow 校园问答平台 · 2026-12-03
> 角色：Developer（co-qa 主要实现者）· 视角：从"代码怎么分包"看域怎么切

## 一、结论：三域一览（落到包名）

| 子域类型 | 包含内容 | 顶层包 | 子里面的分层 |
|---|---|---|---|
| 核心域 | Question、Answer、Vote、Comment | `co.qa` | `domain`（聚合/值对象/领域事件）、`application`（用例/端口）、`adapter.in.web`、`adapter.out.persistence` |
| 核心域 | ReputationAccount、LedgerEntry、Bounty、BadgeAward | `co.reputation` | 同上，跨域只暴露事件与查询端口 |
| 支撑域 | User、Course | `co.identity` | `domain` + `adapter`，对外只发 `UserRegistered`、`TeacherVerified` 两类事件 |
| 支撑域 | Notification | `co.discovery` | 纯消费者：订阅事件 → 落库 → 投递适配器 |
| 支撑域 | SearchDocument（读模型） | `co.discovery` | 只有 `adapter.out` 与索引服务，没有聚合 |
| 通用域 | 鉴权、邮件、存储、审计 | `infra` | `infra.auth`、`infra.mail`、`infra.storage`、`infra.audit`，只实现端口，不认识业务类型 |

顶层还留两个非业务包：`co.shared.kernel`（共享内核：UserId、CourseId、领域事件基类、异常基类）和 `co.bootstrap`（组合根：装配 Spring Bean、Flyway、事务边界）。**业务代码不许出现在这两个包里**，它们只做胶水。

## 二、划分理由

1. **一个上下就是一个 Maven 模块，一个上下就是一个 Java 包**。物理分包如果和限界上下文不一致，代码会自发地互相 import，最后边界只剩文档里写着。这是我在实现时最怕的事，所以宁可在 pom 里多拆两个 module。
2. **`co.shared.kernel` 只放"被两个以上上下文共用、且语义稳定"的东西**：UserId、CourseId、`DomainEvent` 基类、`BusinessException`。放进来的东西越多，共享内核就越像垃圾场，所以我给它设了硬门槛：**只有两个以上上下文都在用时才允许进**。
3. **通用域用适配器实现端口，业务域不 import `infra`**。`co.qa` 里定义 `NotificationPort`，`infra.mail` 去实现它。方向永远是业务 → 端口 ← 适配器，反过来就变成业务依赖技术细节。
4. **读模型单独放，不混进聚合包**。SearchDocument 没有不变式、可随时重建，它和聚合的生命周期完全不同，混在一起会让"能不能删"这个问题变得无法回答。

## 三、边界规则（实现视角）

- **聚合之间只能通过 ID 引用，不许持有对方对象**。`Answer` 里存 `questionId`，不存 `Question`。这样聚合边界才是真的边界，而不是"看起来分开了"。
- **跨上下文禁止直接 `@Autowired` 对方的 ApplicationService**，只能注入对方的 Port 接口，或订阅事件。ArchUnit 加一条规则就能卡住：`co.qa` 不得依赖 `co.identity.adapter`。
- **`infra` 不得被任何业务包 import**（只允许 `co.bootstrap` 引用它来完成装配）。

## 四、待定，需要大家拍板

1. **Answer 是 Question 内的实体还是独立聚合**：我现在按"Question 聚合内的实体"实现（`aggregates.md` 就是这么写的），好处是"被采纳后不能软删除"这个不变式好保证；坏处是 Answer 一多，Question 聚合会变大。要不要改成独立聚合 + 领域服务协调？
2. **Vote 值不值得独立成聚合**：投票本质是"用户对某对象的 +1/-1"，如果不独立，它就只是 Answer/Question 上的一个计数字段；一旦要防刷、要审计每次投票，就必须独立。H-1 反作弊要求每日上限，我判断必须独立。
3. **Maven 模块粒度**：四个上下文四个 module，还是核心域两个、支撑域合并成一个？我倾向四个，但构建时间会变长。
