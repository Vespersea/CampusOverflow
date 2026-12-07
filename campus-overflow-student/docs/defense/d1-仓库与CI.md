# D1 仓库与持续集成

> 数据采集时间：2026-12-07 ｜ 仓库 `Vespersea/CampusOverflow`，默认分支 `develop`（最新提交 2026-12-02）

## 1. 仓库

| 项 | 内容 |
| --- | --- |
| 仓库地址 | https://github.com/Vespersea/CampusOverflow |
| 课程组织镜像 | `hbuas-se-2026fall/cs2411-team02-campus-overflow`（课程组织下的同名工程，内容以本仓库为准） |
| 默认分支 | `develop`（日常集成）；`main` 作为可交付分支 |
| 分支总数 | 9：`main`、`develop`、`feature1`–`feature3`、`docs/lab3-subdomains`、`zyxd336-patch-1/2`、`docs/defense-and-process-evidence` |
| 合并方式 | Pull Request；27 个 PR 全部经评审后合并，无直推 |
| 版本标签 | **尚未创建** `v1.0-final`（答辩前 7 天补，命令见 §5） |

## 2. 分支保护（截图已入库）

`docs/submissions/lab1-branch-protection.png`（2026-11-26 由 PR #22 合入）已包含三要素：

1. Branch name pattern：`develop` / `main`
2. `Require a pull request before merging`
3. `Require status checks to pass before merging`

成员首次 PR 合并截图已入库 3 张（`lab1-pr-merge-Vespersea.png`、`lab1-pr-merge-Vespersea-open.png`、`lab1-pr-merge-youngbv.png`），**还缺 ty666-lang、zyxd336 两张**。

## 3. 流水线结构

工作流文件：**仓库根目录** `.github/workflows/ci.yml`（另有 `wiki-sync.yml` 负责 Wiki 同步）。GitHub 只执行根目录工作流，工程实体在 `campus-overflow-student/`，用 `working-directory` 切换。

| 作业 | 触发 | 关键步骤 | 作用 |
| --- | --- | --- | --- |
| `backend` | 所有 push / PR | 编译 → 单元测试（66 个）→ ArchUnit（7 条规则）→ 覆盖率门禁（domain ≥ 0.70）→ 集成测试（5 个，Testcontainers） | 守住分层与不变量 |
| `frontend` | 所有 push / PR | `npm ci` → typecheck → build → lint | 守住类型与规范 |
| `images` | push 到 main/develop | 构建后端与前端镜像 | 验证 Dockerfile 可用 |
| `deploy` | push + `vars.DEPLOY_HOST` 非空 | 登录 registry → 推镜像 → SSH 部署 → Smoke Test（`/actuator/health`） | 一键上线 |

## 4. 运行记录（截至 2026-12-03）

| 指标 | 数值 | 说明 |
| --- | --- | --- |
| 运行总次数 | 46 | 覆盖 10 月至 12 月 |
| 成功 | 34 | 主体流程稳定 |
| 失败 | 9 | 集中在早期搭建与 DDD 文档期，属真实调试 |
| 取消 | 2 | `concurrency` 并发取消生效 |
| 首次建立 | 2026-10-27 | PR #16/#17 引入，`#18` 曾 revert 一次后重做 |
| 集成测试是否阻断 | **否** | 该步骤设置了 `continue-on-error: true`，失败不让流水线变红 |

## 5. 待修与待办

1. **集成测试改为硬门禁**：删除 `continue-on-error: true`（`ci.yml` 第 54–57 行）。修正后的完整文件见 `docs/defense/patches/ci.yml`（另增 JaCoCo 报告归档，便于 Lab 7 截图）。
2. **打标签**：

```bash
git checkout develop && git pull
git tag -a v1.0-final -m "课程答辩定稿"
git push origin v1.0-final
```

3. **补两张成员 PR 合并截图**：ty666-lang、zyxd336 各一张，存 `docs/submissions/lab1-pr-merge-<账号>.png`。
4. **补 Lab 8 流水线截图**：Actions → 最近一次全绿 run → 整屏截图，存 `docs/submissions/lab8-ci-success.png`。

## 6. 需要主动说明的两个短板

- 9 次失败没有对应 Issue 记录，失败原因只存在于运行日志里，事后无法复盘"当时怎么修的"；
- 集成测试长期非阻断，意味着跨上下文链路的回归实际上没有门禁，靠人工验证兜底。