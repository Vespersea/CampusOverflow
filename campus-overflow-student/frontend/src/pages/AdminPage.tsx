import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import type { AdminUser, ReputationMismatch, Role } from '../types';

const ROLE_LABEL: Record<Role, string> = {
  STUDENT: '学生',
  TA: '助教',
  TEACHER: '教师',
  ADMIN: '管理员',
};
const ROLE_OPTIONS: Role[] = ['STUDENT', 'TA', 'TEACHER', 'ADMIN'];

export function AdminPage() {
  const [verified, setVerified] = useState(false);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [mismatches, setMismatches] = useState<ReputationMismatch[]>([]);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    username: '',
    displayName: '',
    email: '',
    password: '',
    role: 'STUDENT' as Role,
    college: '',
  });

  const load = useCallback(
    () => {
      api
        .adminUsers(verified)
        .then((p) => setUsers(p.items))
        .catch((e) => setError(e.message));
      api
        .adminReconciliation()
        .then((list) => setMismatches(list))
        .catch((e) => setError(e.message));
    },
    [verified],
  );

  useEffect(() => {
    load();
  }, [load]);

  const verify = (userId: number) =>
    api
      .verifyUser(userId)
      .then(load)
      .catch((e) => setError(e.message));

  const changeRole = (userId: number, role: Role) =>
    api
      .changeRole(userId, role)
      .then(load)
      .catch((e) => setError(e.message));

  const createStaff = () =>
    api
      .createStaff(form)
      .then(() => {
        setCreating(false);
        setForm({ username: '', displayName: '', email: '', password: '', role: 'STUDENT', college: '' });
        load();
      })
      .catch((e) => setError(e.message));

  return (
    <div className="form-page">
      <h1>用户管理</h1>

      <div className="tabs">
        <button className={verified ? '' : 'active'} onClick={() => setVerified(false)}>
          待认证
        </button>
        <button className={verified ? 'active' : ''} onClick={() => setVerified(true)}>
          已认证
        </button>
      </div>

      <button onClick={() => setCreating((v) => !v)}>创建教职工账号</button>
      {creating && (
        <div className="answer-form">
          <input
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            placeholder="学号 / 工号"
          />
          <input
            value={form.displayName}
            onChange={(e) => setForm({ ...form, displayName: e.target.value })}
            placeholder="姓名"
          />
          <input
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="邮箱"
          />
          <input
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="初始密码"
          />
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
          >
            {ROLE_OPTIONS.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </select>
          <input
            value={form.college}
            onChange={(e) => setForm({ ...form, college: e.target.value })}
            placeholder="学院（可选）"
          />
          <div className="actions">
            <button className="primary" onClick={createStaff}>
              创建
            </button>
            <button onClick={() => setCreating(false)}>取消</button>
          </div>
        </div>
      )}

      {error && <p className="error">{error}</p>}

      <table className="board">
        <thead>
          <tr>
            <th>账号</th>
            <th>姓名</th>
            <th>角色</th>
            <th>学院</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td>{u.maskedUsername}</td>
              <td>{u.displayName}</td>
              <td>
                <select value={u.role} onChange={(e) => changeRole(u.id, e.target.value as Role)}>
                  {ROLE_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABEL[r]}
                    </option>
                  ))}
                </select>
              </td>
              <td>{u.college ?? '—'}</td>
              <td>
                {!u.verified && (
                  <button onClick={() => verify(u.id)}>通过认证</button>
                )}
              </td>
            </tr>
          ))}
          {users.length === 0 && (
            <tr>
              <td className="muted">暂无用户。</td>
            </tr>
          )}
        </tbody>
      </table>

      <h2>声誉对账</h2>
      <table className="board">
        <thead>
          <tr>
            <th>用户 ID</th>
            <th>账户声誉</th>
            <th>流水合计</th>
            <th>差额</th>
          </tr>
        </thead>
        <tbody>
          {mismatches.map((m) => (
            <tr key={m.userId}>
              <td>{m.userId}</td>
              <td>{m.accountReputation}</td>
              <td>{m.ledgerSum}</td>
              <td>{m.ledgerSum - m.accountReputation}</td>
            </tr>
          ))}
          {mismatches.length === 0 && (
            <tr>
              <td className="muted">声誉与流水一致，无差异。</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
