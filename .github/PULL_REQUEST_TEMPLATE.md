## 变更点

<!-- 这个 PR 改了什么，按模块列 2–5 条，不要贴 diff -->

-

## 为什么

<!-- 关联的故事或缺陷：Closes #<issue> / 对应 US-XX -->

-

## 验证方式

<!-- 评委和 reviewer 关心"你怎么知道它是对的" -->

- [ ] 单元测试：`mvn -f backend/pom.xml test -pl <module> -am`
- [ ] 集成测试：`mvn -f backend/pom.xml verify -Dsurefire.skip=true`（需 Docker）
- [ ] 前端：`npm run lint && npm run typecheck && npm run build`
- [ ] 手工验证路径：<页面 → 操作 → 预期>

## 风险与回滚

<!-- 影响面：数据库迁移？接口破坏性变更？跨上下文契约变化？ -->

- 影响面：
- 回滚方式：

## 自检

- [ ] 未直接修改他人上下文的表或 domain 类
- [ ] 新增错误码已在文档登记
- [ ] 新增表已写 Flyway 迁移
- [ ] 提交信息符合 Conventional Commits
