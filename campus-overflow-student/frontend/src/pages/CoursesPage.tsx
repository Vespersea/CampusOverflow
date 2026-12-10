import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../auth';
import type { Course, CourseMember } from '../types';

const COURSE_ROLE_LABEL: Record<string, string> = {
  STUDENT: '学生',
  TA: '助教',
  TEACHER: '教师',
};
const COURSE_ROLE_OPTIONS = ['STUDENT', 'TA', 'TEACHER'];

export function CoursesPage() {
  const { me, refresh } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [membersByCourse, setMembersByCourse] = useState<Record<number, CourseMember[]>>({});
  const [openId, setOpenId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [term, setTerm] = useState('');

  const load = () =>
    api
      .courses()
      .then(setCourses)
      .catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, []);

  const toggleMembers = (courseId: number) => {
    if (openId === courseId) {
      setOpenId(null);
      return;
    }
    api
      .courseMembers(courseId)
      .then((members) => setMembersByCourse((m) => ({ ...m, [courseId]: members })))
      .catch(() => undefined);
    setOpenId(courseId);
  };

  const join = (courseId: number) =>
    api
      .joinCourse(courseId)
      .then(load)
      .then(() => refresh())
      .catch((e) => setError(e.message));

  const assignRole = (courseId: number, userId: number, role: string) =>
    api
      .assignCourseRole(courseId, userId, role)
      .then(() =>
        api.courseMembers(courseId).then((members) =>
          setMembersByCourse((m) => ({ ...m, [courseId]: members })),
        ),
      )
      .then(() => refresh())
      .catch((e) => setError(e.message));

  const createCourse = () =>
    api
      .createCourse({ code, name, term })
      .then(() => {
        setCreating(false);
        setCode('');
        setName('');
        setTerm('');
        load();
      })
      .catch((e) => setError(e.message));

  const canCreate = me?.role === 'TEACHER' || me?.role === 'ADMIN';

  return (
    <div className="form-page">
      <h1>课程</h1>
      {canCreate &&
        (creating ? (
          <div className="answer-form">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="课程号，如 CS2411"
            />
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="课程名称"
            />
            <input
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="学期，如 2026 秋"
            />
            <div className="actions">
              <button className="primary" onClick={createCourse}>
                创建课程
              </button>
              <button onClick={() => setCreating(false)}>取消</button>
            </div>
          </div>
        ) : (
          <button onClick={() => setCreating(true)}>创建课程</button>
        ))}

      {error && <p className="error">{error}</p>}

      <ul className="qlist">
        {courses.map((c) => {
          const members = membersByCourse[c.id] ?? [];
          const manager = c.myRole === 'TA' || c.myRole === 'TEACHER';
          return (
            <li key={c.id}>
              <div className="body">
                <div className="qtitle">
                  {c.code} · {c.name}
                </div>
                <p className="excerpt">
                  {c.term} · 教师 {c.teacherName}
                  {c.myRole && <span className="tag"> {COURSE_ROLE_LABEL[c.myRole] ?? c.myRole}</span>}
                </p>
                <div className="actions">
                  {!c.myRole && <button onClick={() => join(c.id)}>加入课程</button>}
                  <button className="link" onClick={() => toggleMembers(c.id)}>
                    {openId === c.id ? '收起成员' : '查看成员'}
                  </button>
                </div>
                {openId === c.id && (
                  <table className="board">
                    <thead>
                      <tr>
                        <th>成员</th>
                        <th>角色</th>
                      </tr>
                    </thead>
                    <tbody>
                      {members.map((m) => (
                        <tr key={m.userId}>
                          <td>{m.displayName}</td>
                          <td>
                            {manager ? (
                              <select
                                value={m.role}
                                onChange={(e) => assignRole(c.id, m.userId, e.target.value)}
                              >
                                {COURSE_ROLE_OPTIONS.map((r) => (
                                  <option key={r} value={r}>
                                    {COURSE_ROLE_LABEL[r]}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              COURSE_ROLE_LABEL[m.role] ?? m.role
                            )}
                          </td>
                        </tr>
                      ))}
                      {members.length === 0 && (
                        <tr>
                          <td className="muted">暂无成员</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                )}
              </div>
            </li>
          );
        })}
        {courses.length === 0 && <li className="muted">暂无课程。</li>}
      </ul>
    </div>
  );
}
