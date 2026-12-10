import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import type { Course, Page, QuestionSummary, SearchResult } from '../types';

export function QuestionListPage() {
  const { me } = useAuth();
  const [data, setData] = useState<Page<QuestionSummary | SearchResult> | null>(null);
  const [tags, setTags] = useState<{ name: string; questionCount: number }[]>([]);
  const [keyword, setKeyword] = useState('');
  const [activeTag, setActiveTag] = useState<string | undefined>();
  const [sort, setSort] = useState('newest');
  const [unanswered, setUnanswered] = useState(false);
  const [courseId, setCourseId] = useState('');
  const [bountyOnly, setBountyOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [courses, setCourses] = useState<Course[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .popularTags()
      .then(setTags)
      .catch(() => undefined);
    // 课程筛选下拉直接拉取最新的“我的课程”，避免沿用登录快照导致后加入/后创建的课程选不到
    api
      .myCourses()
      .then(setCourses)
      .catch(() => undefined);
  }, []);

  const load = useCallback(() => {
    const searching =
      keyword.trim() !== '' || activeTag || unanswered || sort !== 'newest' || courseId !== '' || bountyOnly;
    const course = courseId ? Number(courseId) : undefined;
    const promise = searching
      ? api.search(keyword.trim(), { tag: activeTag, sort, unanswered, bounty: bountyOnly, courseId: course, page })
      : api.questions(page, course);
    promise
      .then((r) => {
        setData(r);
        setError('');
      })
      .catch((e) => setError(e instanceof Error ? e.message : '加载失败'))
      .finally(() => setLoading(false));
  }, [keyword, activeTag, sort, unanswered, courseId, bountyOnly, page]);

  const resetPage = () => setPage(1);
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.size)) : 1;

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="layout">
      <section>
        <div className="toolbar">
          <input
            placeholder="搜索问题（支持中文全文检索）"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              resetPage();
            }}
          />
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              resetPage();
            }}
          >
            <option value="newest">最新</option>
            <option value="active">最近活跃</option>
            <option value="hot">得分最高</option>
            <option value="relevance">相关度</option>
          </select>
          <select
            value={courseId}
            onChange={(e) => {
              setCourseId(e.target.value);
              resetPage();
            }}
          >
            <option value="">全部课程</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} {c.name}
              </option>
            ))}
          </select>
          <label className="check">
            <input
              type="checkbox"
              checked={unanswered}
              onChange={(e) => {
                setUnanswered(e.target.checked);
                resetPage();
              }}
            />
            仅看未回答
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={bountyOnly}
              onChange={(e) => {
                setBountyOnly(e.target.checked);
                resetPage();
              }}
            />
            仅看有悬赏
          </label>
          {me && (
            <Link className="primary" to="/ask">
              我要提问
            </Link>
          )}
        </div>

        {activeTag && (
          <p className="muted">
            标签筛选：<b>{activeTag}</b>{' '}
            <button
              onClick={() => {
                setActiveTag(undefined);
                resetPage();
              }}
            >
              清除
            </button>
          </p>
        )}
        {error && (
          <p className="error">
            {error}{' '}
            <button
              onClick={() => {
                setLoading(true);
                load();
              }}
            >
              重试
            </button>
          </p>
        )}

        {loading && (
          <ul className="qlist" aria-label="加载中">
            {[0, 1, 2, 3].map((i) => (
              <li key={i} className="skeleton">
                <div className="stats">
                  <span className="sk" />
                </div>
                <div className="qmain">
                  <span className="sk wide" />
                  <span className="sk" />
                </div>
              </li>
            ))}
          </ul>
        )}

        {!loading && (
          <ul className="qlist">
            {data?.items.map((q) => (
              <li key={q.id}>
                <div className="stats">
                  <span>
                    <b>{q.score}</b> 票
                  </span>
                  <span className={q.accepted ? 'accepted' : ''}>
                    <b>{q.answerCount}</b> 回答
                  </span>
                  <span>{q.viewCount} 浏览</span>
                </div>
                <div className="qmain">
                  <Link className="qtitle" to={`/questions/${q.id}`}>
                    {q.title}
                  </Link>
                  {'bountyOpen' in q && q.bountyOpen && <span className="bounty open">有悬赏</span>}
                  <p className="excerpt">{q.excerpt}</p>
                  <div className="tagrow">
                    {q.tags.map((t) => (
                      <button
                        key={t}
                        className="tag"
                        onClick={() => {
                          setActiveTag(t);
                          resetPage();
                        }}
                      >
                        {t}
                      </button>
                    ))}
                    <span className="muted">
                      <Link to={`/users/${q.author.id}`}>{q.author.displayName}</Link> ·{' '}
                      {new Date(q.createdAt).toLocaleString('zh-CN')}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        {!loading && data && data.items.length === 0 && (
          <p className="muted">没有匹配的问题，换个关键词试试。</p>
        )}
        {!loading && data && data.items.length > 0 && totalPages > 1 && (
          <div className="pager">
            <button disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              上一页
            </button>
            <span className="muted">
              第 {page} / {totalPages} 页
            </span>
            <button disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
              下一页
            </button>
          </div>
        )}
      </section>

      <aside>
        <h3>热门标签</h3>
        <div className="tagrow">
          {tags.map((t) => (
            <button
              key={t.name}
              className="tag"
              onClick={() => {
                setActiveTag(t.name);
                resetPage();
              }}
            >
              {t.name}
              <span className="count">{t.questionCount}</span>
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
}
