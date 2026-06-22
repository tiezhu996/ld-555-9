import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { EmptyState } from '../components/common/EmptyState';
import { GameTag } from '../components/common/GameTag';
import { PlayerBadge } from '../components/common/PlayerBadge';
import { TeamMemberRole, ApplicationStatus, GameTitle } from '../constants/enums';
import { usePlayer } from '../hooks/usePlayer';
import { useTeam } from '../hooks/useTeam';
import { useMatchStore } from '../stores/matchStore';
import { useTournamentStore } from '../stores/tournamentStore';
import type { Team, TeamProfileUpdate } from '../types/team';
import { winRate } from '../utils/format';

export function TeamDetail() {
  const { id } = useParams();
  const {
    teams,
    updateTeam,
    disbandTeam,
    appointViceCaptain,
    dismissViceCaptain,
    transferCaptain,
    approveApplication,
    rejectApplication,
    createApplication,
    applications,
    getMemberRole,
    getTeamPermissions,
  } = useTeam();
  const { players, currentPlayerId } = usePlayer();
  const matches = useMatchStore((state) => state.matches);
  const tournaments = useTournamentStore((state) => state.tournaments);
  const team = teams.find((item) => item.id === id);

  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<TeamProfileUpdate>({ name: '', logo: '', bio: '', game: GameTitle.LOL });
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [transferTarget, setTransferTarget] = useState<string>('');

  const notify = (ok: boolean, text: string) => {
    setToast({ type: ok ? 'ok' : 'err', text });
    setTimeout(() => setToast(null), 2200);
  };

  if (!team) return <div className="page"><EmptyState title="战队不存在" detail="请返回战队广场重新选择。" /></div>;

  const members = players.filter((player) => team.members.includes(player.id));
  const history = tournaments.filter((item) => item.teams.includes(team.id));
  const currentRole = getMemberRole(team, currentPlayerId);
  const permissions = getTeamPermissions(team, currentPlayerId);
  const isInTeam = team.members.includes(currentPlayerId);
  const pendingApps = applications.filter((app) => app.teamId === team.id && app.status === ApplicationStatus.PENDING);

  const startEdit = () => {
    setEditForm({ name: team.name, logo: team.logo, bio: team.bio, game: team.game });
    setEditing(true);
  };

  const saveProfile = async () => {
    if (!permissions.canEditProfile) {
      notify(false, '没有编辑权限');
      return;
    }
    const updated: Team = { ...team, ...editForm };
    await updateTeam(updated);
    setEditing(false);
    notify(true, '战队资料已更新');
  };

  const onAppoint = async (playerId: string) => {
    const r = await appointViceCaptain(team.id, playerId, currentPlayerId);
    notify(r.ok, r.ok ? '已任命副队长' : r.error || '操作失败');
  };

  const onDismiss = async (playerId: string) => {
    const r = await dismissViceCaptain(team.id, playerId, currentPlayerId);
    notify(r.ok, r.ok ? '已撤销副队长' : r.error || '操作失败');
  };

  const onTransfer = async () => {
    if (!transferTarget) return;
    const r = await transferCaptain(team.id, transferTarget, currentPlayerId);
    setTransferTarget('');
    notify(r.ok, r.ok ? '队长身份已转让' : r.error || '操作失败');
  };

  const onDisband = async () => {
    if (!confirm('确定解散战队？此操作不可撤销。')) return;
    const r = await disbandTeam(team.id, currentPlayerId);
    if (r.ok) {
      notify(true, '战队已解散');
      setTimeout(() => (window.location.hash = '#/teams'), 600);
    } else {
      notify(false, r.error || '操作失败');
    }
  };

  const onApprove = async (appId: string) => {
    const r = await approveApplication(appId, currentPlayerId);
    notify(r.ok, r.ok ? '已通过申请' : r.error || '操作失败');
  };

  const onReject = async (appId: string) => {
    const r = await rejectApplication(appId, currentPlayerId);
    notify(r.ok, r.ok ? '已拒绝申请' : r.error || '操作失败');
  };

  const onApply = async () => {
    await createApplication(team.id, currentPlayerId);
    notify(true, '已提交入队申请');
  };

  return (
    <div className="page detail-page">
      {toast && <div className={`toast toast--${toast.type}`}>{toast.text}</div>}

      <section className="team-hero">
        <div className="team-card__mark">{team.logo}</div>
        <div>
          <GameTag game={team.game} />
          <h1>{team.name}</h1>
          <p>{team.bio}</p>
          <strong>{team.wins}W / {team.losses}L · 胜率 {winRate(team.wins, team.losses)}%</strong>
          <div>
            {isInTeam && (
              <span className="role-badge" style={{
                background: currentRole === TeamMemberRole.CAPTAIN ? '#f5c542' : currentRole === TeamMemberRole.VICE_CAPTAIN ? '#60a5fa' : '#666',
                color: currentRole === TeamMemberRole.CAPTAIN ? '#1a1a1a' : '#fff',
              }}>
                {currentRole === TeamMemberRole.CAPTAIN ? '我是队长' : currentRole === TeamMemberRole.VICE_CAPTAIN ? '我是副队长' : '战队成员'}
              </span>
            )}
          </div>
        </div>
        <div className="hero-actions">
          {!isInTeam && <button className="button button--primary" onClick={onApply}>申请入队</button>}
          {permissions.canEditProfile && !editing && <button className="button" onClick={startEdit}>编辑资料</button>}
          {editing && (
            <>
              <button className="button" onClick={() => setEditing(false)}>取消</button>
              <button className="button button--primary" onClick={saveProfile}>保存</button>
            </>
          )}
        </div>
      </section>

      {editing && (
        <section className="panel edit-panel">
          <h2>编辑战队资料</h2>
          <div className="form-grid">
            <label>战队名称<input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} /></label>
            <label>战队 Logo<input value={editForm.logo} onChange={(e) => setEditForm({ ...editForm, logo: e.target.value })} /></label>
            <label>主要游戏
              <select value={editForm.game} onChange={(e) => setEditForm({ ...editForm, game: e.target.value as GameTitle })}>
                <option value={GameTitle.LOL}>LOL</option>
                <option value={GameTitle.CSGO}>CSGO</option>
                <option value={GameTitle.DOTA2}>DOTA2</option>
                <option value={GameTitle.VALORANT}>VALORANT</option>
                <option value={GameTitle.PUBG}>PUBG</option>
              </select>
            </label>
            <label className="full">战队简介<textarea rows={3} value={editForm.bio} onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })} /></label>
          </div>
        </section>
      )}

      <section className="panel">
        <h2>队员列表</h2>
        <div className="player-list">
          {members.map((player) => {
            const role = getMemberRole(team, player.id);
            return (
              <div key={player.id} className="player-row">
                <PlayerBadge player={player} role={role} />
                {permissions.canAppointViceCaptain && role === TeamMemberRole.MEMBER && (
                  <button className="button button--sm" onClick={() => onAppoint(player.id)}>任命副队长</button>
                )}
                {permissions.canDismissViceCaptain && role === TeamMemberRole.VICE_CAPTAIN && (
                  <button className="button button--sm button--danger" onClick={() => onDismiss(player.id)}>撤销副队长</button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {permissions.canTransferCaptain && (
        <section className="panel">
          <h2>转让队长</h2>
          <div className="transfer-row">
            <select value={transferTarget} onChange={(e) => setTransferTarget(e.target.value)}>
              <option value="">选择新队长…</option>
              {members.filter((p) => p.id !== team.captainId).map((p) => (
                <option key={p.id} value={p.id}>{p.username}</option>
              ))}
            </select>
            <button className="button button--primary" onClick={onTransfer}>确认转让</button>
          </div>
        </section>
      )}

      {permissions.canDisbandTeam && (
        <section className="panel danger-panel">
          <h2>解散战队</h2>
          <p>战队解散后所有成员将被移出，此操作不可撤销。</p>
          <button className="button button--danger" onClick={onDisband}>解散战队</button>
        </section>
      )}

      {permissions.canApproveApplication && pendingApps.length > 0 && (
        <section className="panel">
          <h2>入队申请（{pendingApps.length}）</h2>
          <div className="application-list">
            {pendingApps.map((app) => {
              const applicant = players.find((p) => p.id === app.playerId);
              return (
                <div key={app.id} className="application-row">
                  {applicant && <PlayerBadge player={applicant} size="sm" />}
                  <small>申请时间：{new Date(app.createdAt).toLocaleString()}</small>
                  <div className="app-actions">
                    <button className="button button--sm button--primary" onClick={() => onApprove(app.id)}>通过</button>
                    <button className="button button--sm button--danger" onClick={() => onReject(app.id)}>拒绝</button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="timeline">
        <h2>赛事参与历史</h2>
        {history.map((item) => <div className="timeline-item" key={item.id}>{item.name}<span>{item.status}</span></div>)}
        {history.length === 0 && <EmptyState compact title="暂无赛事记录" />}
      </section>
    </div>
  );
}
