import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import type { Notification } from '../types';

const TYPE_LABEL: Record<string, string> = {
  ANSWER_RECEIVED: '新回答',
  ANSWER_ACCEPTED: '回答被采纳',
  ANSWER_ENDORSED: '教师认证',
  MENTIONED: '被提及',
  BOUNTY_AWARDED: '悬赏发放',
  BADGE_AWARDED: '获得徽章',
};

export function NotificationsPage() {
  const [items, setItems] = useState<Notification[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const load = useCallback((p: number) => {
    api
      .notifications(p)
      .then((res) => {
        setItems(res.items);
        setPage(res.page);
        setTotalPages(Math.max(1, Math.ceil(res.total / res.size)));
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    load(1);
  }, [load]);

  const markRead = (id: number) => {
    api
      .readNotification(id)
      .then(() => load(page))
      .catch(() => undefined);
  };

  return (
    <div className="form-page">
      <h1>通知</h1>
      <button onClick={() => api.readAll().then(() => load(page))}>全部标记为已读</button>
      <ul className="plain">
        {items.map((n) => (
          <li key={n.id} className={n.read ? 'muted' : 'notification-unread'}>
            <span className="tag">{TYPE_LABEL[n.type] ?? n.type}</span>{' '}
            <Link to={n.link.replace(/^\//, '/')}>{n.title}</Link>
            <span className="muted"> · {new Date(n.createdAt).toLocaleString('zh-CN')}</span>
            {!n.read && (
              <button className="link" onClick={() => markRead(n.id)}>
                标为已读
              </button>
            )}
          </li>
        ))}
        {items.length === 0 && <li className="muted">暂时没有通知。</li>}
      </ul>
      <div className="pager">
        <button disabled={page <= 1} onClick={() => load(page - 1)}>
          上一页
        </button>
        <span className="muted">
          第 {page} / {totalPages} 页
        </span>
        <button disabled={page >= totalPages} onClick={() => load(page + 1)}>
          下一页
        </button>
      </div>
    </div>
  );
}
