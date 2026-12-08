import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import type { LedgerEntry, ReputationProfile } from '../types';

const REF_TYPE_LABEL: Record<string, string> = {
  ANSWER: '回答',
  QUESTION: '问题',
  BOUNTY: '悬赏',
};

export function ProfilePage() {
  const { userId } = useParams();
  const targetId = Number(userId);
  const { me } = useAuth();
  const isSelf = !!me && me.id === targetId;

  const [profile, setProfile] = useState<ReputationProfile | null>(null);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [ledgerPage, setLedgerPage] = useState(1);
  const [ledgerTotal, setLedgerTotal] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    api
      .reputation(targetId)
      .then((p) => {
        if (cancelled) return;
        setProfile(p);
        if (me && me.id === targetId) {
          api
            .reputationLedger(targetId, ledgerPage)
            .then((page) => {
              if (cancelled) return;
              setLedger(page.items);
              setLedgerTotal(page.total);
            })
            .catch(() => !cancelled && setLedger([]));
        }
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : '加载失败'))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [targetId, me, ledgerPage]);

  const ledgerSize = 20;
  const ledgerPages = Math.max(1, Math.ceil(ledgerTotal / ledgerSize));

  if (loading) return <p className="muted">加载中…</p>;
  if (error || !profile) return <p className="error">{error || '用户不存在'}</p>;

  return (
    <div className="profile-page">
      <section className="profile-card">
        <div className="profile-head">
          <h1>{profile.displayName}</h1>
          {isSelf && <span className="muted">（我的主页）</span>}
        </div>
        <div className="profile-stats">
          <div className="stat">
            <b className="stat-num">{profile.reputation}</b>
            <span className="muted">声誉值</span>
          </div>
          {isSelf && profile.availablePoints !== undefined && (
            <div className="stat">
              <b className="stat-num">{profile.availablePoints}</b>
              <span className="muted">可用积分</span>
            </div>
          )}
          {isSelf && profile.frozenPoints !== undefined && (
            <div className="stat">
              <b className="stat-num">{profile.frozenPoints}</b>
              <span className="muted">冻结积分</span>
            </div>
          )}
        </div>
      </section>

      <section className="profile-card">
        <h2>徽章（{profile.badges.length}）</h2>
        {profile.badges.length === 0 ? (
          <p className="muted">还没有获得徽章，去回答问题、获得采纳吧。</p>
        ) : (
          <div className="badge-grid">
            {profile.badges.map((b) => (
              <div className="badge-card" key={b.code}>
                <div className="badge-card-name">{b.name}</div>
                <div className="badge-card-desc">{b.description}</div>
                <div className="badge-card-date muted">
                  获得于 {new Date(b.awardedAt).toLocaleDateString('zh-CN')}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {isSelf && (
        <section className="profile-card">
          <h2>声誉流水</h2>
          {ledger.length === 0 ? (
            <p className="muted">暂时没有声誉记录。</p>
          ) : (
            <>
            <table className="board">
              <thead>
                <tr>
                  <th>时间</th>
                  <th>原因</th>
                  <th>变动</th>
                  <th>关联</th>
                </tr>
              </thead>
              <tbody>
                {ledger.map((e) => (
                  <tr key={e.id}>
                    <td>{new Date(e.createdAt).toLocaleString('zh-CN')}</td>
                    <td>{e.reasonLabel}</td>
                    <td className={e.delta >= 0 ? 'delta-up' : 'delta-down'}>
                      {e.delta >= 0 ? `+${e.delta}` : e.delta}
                    </td>
                    <td className="muted">
                      {REF_TYPE_LABEL[e.refType] ?? e.refType} #{e.refId}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {ledgerPages > 1 && (
              <div className="pager">
                <button
                  disabled={ledgerPage <= 1}
                  onClick={() => setLedgerPage((p) => Math.max(1, p - 1))}
                >
                  上一页
                </button>
                <span className="muted">
                  第 {ledgerPage} / {ledgerPages} 页
                </span>
                <button
                  disabled={ledgerPage >= ledgerPages}
                  onClick={() => setLedgerPage((p) => Math.min(ledgerPages, p + 1))}
                >
                  下一页
                </button>
              </div>
            )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
