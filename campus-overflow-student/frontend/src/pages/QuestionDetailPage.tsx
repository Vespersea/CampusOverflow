import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import type { Answer, Bounty, Comment, QuestionDetail } from '../types';
import { BountyBadge, BountyDialog } from './BountyDialog';

export function QuestionDetailPage() {
  const { id } = useParams();
  const questionId = Number(id);
  const navigate = useNavigate();
  const { me } = useAuth();
  const [q, setQ] = useState<QuestionDetail | null>(null);
  const [related, setRelated] = useState<{ id: number; title: string }[]>([]);
  const [bounty, setBounty] = useState<Bounty | null>(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [bountyOpen, setBountyOpen] = useState(false);
  const [qEditing, setQEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editingAnswerId, setEditingAnswerId] = useState<number | null>(null);
  const [answerDraft, setAnswerDraft] = useState('');

  const load = useCallback(() => {
    api
      .question(questionId)
      .then(setQ)
      .catch((e) => setError(e.message));
  }, [questionId]);

  const loadBounty = useCallback(() => {
    // 无悬赏时后端返回 204，此时清空显示
    api
      .bountyLatest(questionId)
      .then((b) => setBounty(b ?? null))
      .catch(() => setBounty(null));
  }, [questionId]);

  useEffect(() => {
    load();
    loadBounty();
    api
      .related(questionId)
      .then(setRelated)
      .catch(() => undefined);
  }, [load, loadBounty, questionId]);

  const act = (fn: () => Promise<unknown>) =>
    fn()
      .then(() => {
        load();
        loadBounty();
      })
      .catch((e) => setError(e.message));

  if (!q) return <p className="muted">{error || '加载中…'}</p>;

  const splitTags = (raw: string) => raw.split(/[,，\s]+/).filter(Boolean);

  const startQEdit = () => {
    setEditTitle(q.title);
    setEditBody(q.body);
    setEditTags(q.tags.join(' '));
    setQEditing(true);
  };

  const saveQEdit = () =>
    act(async () => {
      await api.editQuestion(q.id, { title: editTitle, body: editBody, tags: splitTags(editTags) });
      setQEditing(false);
    });

  const removeQuestion = () => {
    if (!window.confirm('确定删除这个问题吗？删除后不可恢复。')) return;
    act(async () => {
      await api.deleteQuestion(q.id);
      navigate('/');
    });
  };

  const startAnswerEdit = (a: Answer) => {
    setEditingAnswerId(a.id);
    setAnswerDraft(a.body);
  };

  const saveAnswer = () =>
    act(async () => {
      if (editingAnswerId == null) return;
      await api.editAnswer(editingAnswerId, answerDraft);
      setEditingAnswerId(null);
    });

  const removeAnswer = (a: Answer) => {
    if (!window.confirm('确定删除这个回答吗？')) return;
    act(() => api.deleteAnswer(a.id));
  };

  const canManage = q.permissions.canManage;

  return (
    <div className="layout">
      <article>
        <h1>{q.title}</h1>
        <p className="muted">
          <Link to={`/users/${q.author.id}`}>{q.author.displayName}</Link> ·{' '}
          {new Date(q.createdAt).toLocaleString('zh-CN')} · {q.viewCount} 次浏览
          {q.course && <> · 课程 {q.course.name}</>}
          {bounty && <BountyBadge bounty={bounty} />}
        </p>

        <div className="post">
          <div className="votebox">
            <button
              disabled={!me}
              onClick={() => act(() => api.vote('QUESTION', q.id, q.myVote === 1 ? 0 : 1))}
            >
              ▲
            </button>
            <b>{q.score}</b>
            <button
              disabled={!me}
              onClick={() => act(() => api.vote('QUESTION', q.id, q.myVote === -1 ? 0 : -1))}
            >
              ▼
            </button>
          </div>
          <div className="body">
            {/* 正文由后端渲染并经 commonmark + OWASP Sanitizer 双重净化 */}
            <div dangerouslySetInnerHTML={{ __html: q.bodyHtml }} />
            <div className="tagrow">
              {q.tags.map((t) => (
                <span key={t} className="tag">
                  {t}
                </span>
              ))}
            </div>
            <CommentList
              comments={q.comments}
              targetType="QUESTION"
              targetId={q.id}
              onDone={load}
              canComment={!!me}
            />
            {qEditing ? (
              <div className="answer-form">
                <input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="标题"
                />
                <textarea
                  rows={8}
                  value={editBody}
                  onChange={(e) => setEditBody(e.target.value)}
                  placeholder="支持 Markdown，代码请使用 ``` 包裹"
                />
                <input
                  value={editTags}
                  onChange={(e) => setEditTags(e.target.value)}
                  placeholder="标签，空格或逗号分隔"
                />
                <div className="actions">
                  <button className="primary" onClick={saveQEdit}>
                    保存修改
                  </button>
                  <button onClick={() => setQEditing(false)}>取消</button>
                </div>
              </div>
            ) : (
              <div className="actions">
                {q.permissions.canEdit && <button onClick={startQEdit}>编辑问题</button>}
                {q.permissions.canDelete && (
                  <button className="danger" onClick={removeQuestion}>
                    删除问题
                  </button>
                )}
                {canManage && (
                  <button
                    className="link"
                    onClick={() => setBountyOpen(true)}
                    disabled={bounty?.status === 'OPEN'}
                  >
                    发起悬赏
                  </button>
                )}
              </div>
            )}
            {bountyOpen && (
              <BountyDialog
                onClose={() => setBountyOpen(false)}
                onSubmit={(points, days) => act(() => api.bounty(q.id, points, days))}
              />
            )}
          </div>
        </div>

        <h2>{q.answerCount} 个回答</h2>
        {q.answers.map((a) => (
          <div
            className={`post ${q.acceptedAnswerId === a.id ? 'is-accepted' : ''}`}
            key={a.id}
            id={`answer-${a.id}`}
          >
            <div className="votebox">
              <button
                disabled={!me}
                onClick={() => act(() => api.vote('ANSWER', a.id, a.myVote === 1 ? 0 : 1))}
              >
                ▲
              </button>
              <b>{a.score}</b>
              <button
                disabled={!me}
                onClick={() => act(() => api.vote('ANSWER', a.id, a.myVote === -1 ? 0 : -1))}
              >
                ▼
              </button>
              {q.acceptedAnswerId === a.id && (
                <span className="check-mark" title="已采纳">
                  ✔
                </span>
              )}
            </div>
            <div className="body">
              {editingAnswerId === a.id ? (
                <div className="answer-form">
                  <textarea
                    rows={8}
                    value={answerDraft}
                    onChange={(e) => setAnswerDraft(e.target.value)}
                    placeholder="支持 Markdown，代码请使用 ``` 包裹"
                  />
                  <div className="actions">
                    <button className="primary" onClick={saveAnswer}>
                      保存修改
                    </button>
                    <button onClick={() => setEditingAnswerId(null)}>取消</button>
                  </div>
                </div>
              ) : (
                <div dangerouslySetInnerHTML={{ __html: a.bodyHtml }} />
              )}
              <p className="muted">
                <Link to={`/users/${a.author.id}`}>{a.author.displayName}</Link>
                {a.endorsedBy && (
                  <span className="endorsed">教师认证 · {a.endorsedBy.displayName}</span>
                )}· {new Date(a.createdAt).toLocaleString('zh-CN')}
              </p>
              <div className="actions">
                {editingAnswerId !== a.id && a.canEdit && (
                  <button onClick={() => startAnswerEdit(a)}>编辑</button>
                )}
                {a.canEdit && (
                  <button className="danger" onClick={() => removeAnswer(a)}>
                    删除
                  </button>
                )}
                {q.permissions.canAccept && !q.acceptedAnswerId && (
                  <button onClick={() => act(() => api.accept(q.id, a.id))}>采纳此回答</button>
                )}
                {canManage && !a.endorsedBy && (
                  <button onClick={() => act(() => api.endorse(a.id))}>教师认证</button>
                )}
              </div>
              <CommentList
                comments={a.comments}
                targetType="ANSWER"
                targetId={a.id}
                onDone={load}
                canComment={!!me}
              />
            </div>
          </div>
        ))}

        {me ? (
          <section className="answer-form">
            <h3>写回答</h3>
            <textarea
              rows={8}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="支持 Markdown，代码请使用 ``` 包裹"
            />
            <button
              className="primary"
              onClick={() =>
                act(async () => {
                  await api.answer(q.id, draft);
                  setDraft('');
                })
              }
            >
              提交回答
            </button>
          </section>
        ) : (
          <p className="muted">
            <Link to="/login">登录</Link>后可以回答与投票。
          </p>
        )}
        {error && <p className="error">{error}</p>}
      </article>

      <aside>
        <h3>相关问题</h3>
        <ul className="plain">
          {related.map((r) => (
            <li key={r.id}>
              <Link to={`/questions/${r.id}`}>{r.title}</Link>
            </li>
          ))}
          {related.length === 0 && <li className="muted">暂无</li>}
        </ul>
      </aside>
    </div>
  );
}

function CommentList({
  comments,
  targetType,
  targetId,
  onDone,
  canComment,
}: {
  comments: Comment[];
  targetType: 'QUESTION' | 'ANSWER';
  targetId: number;
  onDone: () => void;
  canComment: boolean;
}) {
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);

  const roots = comments.filter((c) => !c.parentId);

  const postRoot = () =>
    api.comment(targetType, targetId, text).then(() => {
      setText('');
      setOpen(false);
      onDone();
    });

  return (
    <div className="comments">
      {roots.map((c) => (
        <CommentItem
          key={c.id}
          comment={c}
          all={comments}
          targetType={targetType}
          targetId={targetId}
          canComment={canComment}
          onDone={onDone}
          depth={0}
        />
      ))}
      {canComment &&
        (open ? (
          <div className="comment-form">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="评论，可用 @昵称 提醒他人"
            />
            <button onClick={postRoot}>发表</button>
          </div>
        ) : (
          <button className="link" onClick={() => setOpen(true)}>
            添加评论
          </button>
        ))}
    </div>
  );
}

function CommentItem({
  comment,
  all,
  targetType,
  targetId,
  canComment,
  onDone,
  depth,
}: {
  comment: Comment;
  all: Comment[];
  targetType: 'QUESTION' | 'ANSWER';
  targetId: number;
  canComment: boolean;
  onDone: () => void;
  depth: number;
}) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const children = all.filter((c) => c.parentId === comment.id);

  const postReply = () =>
    api.comment(targetType, targetId, replyText, comment.id).then(() => {
      setReplyText('');
      setReplyOpen(false);
      onDone();
    });

  return (
    <div className="comment" style={{ marginLeft: depth * 16 }}>
      <span>{comment.body}</span>
      <span className="muted"> — {comment.author.displayName}</span>
      {canComment && (
        <button className="link" onClick={() => setReplyOpen((v) => !v)}>
          回复
        </button>
      )}
      {replyOpen && (
        <div className="comment-form">
          <input
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder={`回复 ${comment.author.displayName}`}
          />
          <button onClick={postReply}>回复</button>
        </div>
      )}
      {children.map((c) => (
        <CommentItem
          key={c.id}
          comment={c}
          all={all}
          targetType={targetType}
          targetId={targetId}
          canComment={canComment}
          onDone={onDone}
          depth={depth + 1}
        />
      ))}
    </div>
  );
}
