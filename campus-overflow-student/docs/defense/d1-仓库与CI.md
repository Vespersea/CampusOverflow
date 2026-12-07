# D1 仓库与持续集成

> 数据采集时间：2026-12-07 ｜ 对应提交：`main` @ `837f0ce`（2026-11-19）

## 1. 仓库

| 项 | 内容 |
| --- | --- |
| 仓库地址 | https://github.com/hbuas-se-2026fall/cs2411-team02-campus-overflow |
| 组织 | `hbuas-se-2026fall`（课程组织） |
| 主分支 | `main`（可交付）、`develop`（集成） |
| 分支总数 | 10（main、develop、feature/lab0–lab1、feature1–feature3、docs/ddd-ch3-completion、ty666-lang-patch-1/2、zyxd336-patch-1） |
| 合并方式 | Pull Request + 至少 1 名成员 LGTM，禁止直推 main |
| 版本标签 | **尚未创建** `v1.0-final`（答辩前 7 天补，命令见 §5） |

## 2. 分支保护（截图待补）

章程与 `docs/submissions/README.md` 声明已配置：`main` 禁止直推、PR 必须评审。**截图尚未入库**，需一名成员打开 `Settings → Branches` 截一张包含以下三要素的图：

1. Branch name pattern：`main`
2. 勾选 `Require a pull request before merging`（≥1 approval）
3. 勾选 `Require status checks to pass before merging`

若实际未勾选第 3 项，请在截图前补勾——CI 已有四个作业，具备条件。

## 3. 流水线结构

工作流文件：**仓库根目录** `.github/workflows/maven.yml`（GitHub 只执行根目录工作流，工程实体在 `campus-overflow-student/`，用 `working-directory` 切换）。

| 作业 | 触发 | 关键步骤 | 作用 |
| --- | --- | --- | --- |
| `backend` | 所有 push / PR | 编译 → 单元测试（66 个）→ ArchUnit（7 条规则）→ 覆盖率门禁（domain ≥ 0.70）→ 集成测试（5 个，Testcontainers） | 守住分层与不变量 |
| `frontend` | 所有 push / PR | `npm ci` → typecheck → build → lint | 守住类型与规范 |
| `images` | push 到 main/develop | 构建后端与前端镜像 | 验证 Dockerfile 可用 |
| `deploy` | push + `vars.DEPLOY_HOST` 非空 | 登录 registry → 推镜像 → SSH 部署 → Smoke Test（`/actuator/health`） | 一键上线 |

## 4. 运行记录（截至 2026-12-07）

| 指标 | 数值 | 说明 |
| --- | --- | --- |
| 运行总次数 | 7 | 全部 success |
| 时间分布 | 集中在 2026-11-19 | 工作流 11-19 才建立，此前提交无 CI 记录 |
| 失败次数 | 0 | 无红色运行 |
| 集成测试是否阻断 | **否** | 该步骤设置了 `continue-on-error: true`，失败不让流水线变红 |

## 5. 待修与待办

1. **集成测试改为硬门禁**：删除 `continue-on-error: true`。修正后的完整文件见仓库补丁 `patches/.github-workflows-maven.yml`（另增 JaCoCo 报告归档，便于 Lab 7 截图）。
2. **打标签**：

```bash
git checkout main && git pull
git tag -a v1.0-final -m "课程答辩定稿"
git push origin v1.0-final
```

3. **补 CI 截图**：Actions → 最新一次 run → 四个作业全绿整屏截图，存 `docs/submissions/lab8-ci-success.png`。

## 6. 需要主动说明的两个短板

- 流水线只有 7 次记录且集中在同一天，"持续集成"的"持续"没有体现，属于过程证据薄弱；
- 早期代码（10 月 22—23 日提交的问答、声誉、发现三个子域）没有经过任何 CI 校验，质量只能靠事后补测保障。
