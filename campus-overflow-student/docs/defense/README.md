# 答辩材料索引（D1–D9）

> 对应《团队项目答辩资料》要求。状态口径：**已入库** = 本目录内可直接查看；**待补** = 需人工截图/签字后放入。
> 最后核验：2026-12-07（对应 main HEAD `837f0ce`）。

## 状态总表

| 编号 | 材料 | 仓库内位置 | 状态 |
| --- | --- | --- | --- |
| D1 | 仓库与 CI 说明 | `docs/defense/d1-仓库与CI.md` | 已入库 |
| D2 | 部署与运行（本地 + 容器） | `docs/ops/operations-manual-v1.0.md` | 已入库（线上 URL 待补） |
| D3 | 架构与领域设计 | `docs/storming/*`、`docs/adr/*` | 已入库 |
| D4 | 测试报告 | `docs/defense/d4-测试报告.md` | 已入库（覆盖率需 CI 复跑截图） |
| D5 | Git 协作报告 | `docs/defense/d5-git协作报告.md` | 已入库 |
| D6 | 现场演示脚本 | `docs/submissions/demo-script.md` + 本目录勘误 | 已入库（需按勘误更正） |
| D7 | 源码、标签与部署清单 | `docs/defense/d1-仓库与CI.md` §5 | 已入库（`v1.0-final` 标签待打） |
| D8 | 个人贡献声明（4 份） | `docs/defense/individual/` | 1 份已填，3 份待本人填写 |
| D9 | 同伴互评表（4 份） | `docs/defense/peer-review/` | 模板已入库，待填写 |

## 演示与截图进度（截至 2026-12-03）

| 材料 | 归属 | 状态 |
| --- | --- | --- |
| `lab1-branch-protection.png` | Lab 1 | ✅ 已入库（PR #22） |
| `lab1-pr-merge-Vespersea.png`、`lab1-pr-merge-Vespersea-open.png`、`lab1-pr-merge-youngbv.png` | Lab 1 | ✅ 3 张已入库 |
| `lab1-pr-merge-ty666-lang.png`、`lab1-pr-merge-zyxd336.png` | Lab 1 | 待补，缺 2 张 |
| Lab 2 Sprint 1 Backlog 截图 | Lab 2 | ✅ 已入库（PR #24） |
| `lab5-demo-30s.mp4` | Lab 5 | 待录 |
| `lab6-sprint-review.mp4` | Lab 6 | 待录 |
| `lab7-sonarqube.png` | Lab 7 | 待补（需先部署服务端） |
| `lab8-ci-success.png` | Lab 8 | 待补（Actions 整屏截图，5 分钟） |
| `lab8-grafana.png`、线上 URL | Lab 8 | 待补（需测试服务器域名） |

截图统一放 `docs/submissions/`，并在 `docs/submissions/README.md` 的状态表里把 📸/🎥 改成 ✅。

## 提交约定

- 每人只提交自己那份声明与互评，commit 作者即本人（避免出现"一人代提全部"）。
- 材料命名：`<学号>-<姓名>-个人贡献声明.md`，学号必须真实（占位学号会被视为材料不实）。
