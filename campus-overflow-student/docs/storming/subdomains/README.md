# L7 课后作业：子域划分初稿（全员）

本目录是 Lab 3 事件风暴的**前置输入**。课程方案的「环境与前置准备」要求"所有成员已完成 L7 课后的子域划分初稿"，四人各交一页，结论统一、视角各异。

## 四人初稿一览

| 序号 | 成员 | 账号 | 角色 | 这一页的视角 | 文件 |
|---|---|---|---|---|---|
| 01 | 蔡锦莉 | Vespersea | PO | 产品价值：核心域只放"答案可信度" | `01-蔡锦莉-Vespersea.md` |
| 02 | 张玉馨 | zyxd336 | SM | 排期容量：每个域落在哪个 Sprint、多少人日 | `02-张玉馨-zyxd336.md` |
| 03 | 唐颖 | ty666-lang | Developer | 物理分包：上下文 → Maven 模块 → 包名 | `03-唐颖-ty666-lang.md` |
| 04 | 吴超阳 | youngbv | Developer + QA | 一致性边界：强一致 / 最终一致 / 可重建 | `04-吴超阳-youngbv.md` |

## 四人一致的结论

- **核心域**：`co-qa`（Question、Answer、Vote、Comment）+ `co-reputation`（ReputationAccount、LedgerEntry、Bounty、BadgeAward），两个上下文、八个聚合。
- **支撑域**：`co-identity`（User、Course）、`co-discovery`（Notification、SearchDocument 读模型）。
- **通用域**：登录鉴权、邮件发送、文件存储、审计日志，统一放 `infra` 适配层，不占业务上下文。

## 与后续产出的对应关系

- 聚合清单见 `../aggregates.md`（12 个聚合、四个上下文）；
- 上下文映射见 `../context-map.md` 与 `../submissions/lab3-context-map.png`；
- 领域事件见 `../event-storming.md` 与 `../submissions/lab3-event-storming-board.png`；
- 统一语言见 `../ubiquitous-language-v1.0.md`。

各页末尾的「待定」项是**尚未定稿的真问题**，将在 Lab 4 写代码前由团队评审确认；确认后回填到对应文档，不在本目录改动历史结论。
