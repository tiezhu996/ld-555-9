import { rankConfigs } from '../../constants/rank-configs';
import { TeamMemberRole } from '../../constants/enums';
import type { Player } from '../../types/player';

interface PlayerBadgeProps {
  player: Player;
  size?: 'sm' | 'md' | 'lg';
  role?: TeamMemberRole;
}

const roleLabels: Record<TeamMemberRole, string> = {
  [TeamMemberRole.CAPTAIN]: '队长',
  [TeamMemberRole.VICE_CAPTAIN]: '副队长',
  [TeamMemberRole.MEMBER]: '成员',
};

const roleColors: Record<TeamMemberRole, string> = {
  [TeamMemberRole.CAPTAIN]: '#f5c542',
  [TeamMemberRole.VICE_CAPTAIN]: '#60a5fa',
  [TeamMemberRole.MEMBER]: 'transparent',
};

export function PlayerBadge({ player, size = 'md', role }: PlayerBadgeProps) {
  const rank = rankConfigs[player.rank];
  return (
    <div className={`player-badge player-badge--${size}`}>
      <div className="avatar">{player.avatar}</div>
      <div className="player-badge__body">
        <strong>
          {player.username}
          {role && role !== TeamMemberRole.MEMBER && (
            <span className="role-tag" style={{ background: roleColors[role], color: role === TeamMemberRole.VICE_CAPTAIN ? '#fff' : '#1a1a1a' }}>
              {roleLabels[role]}
            </span>
          )}
        </strong>
        <span style={{ color: rank.color }}>{rank.icon} {rank.label} · {player.score}</span>
      </div>
      <i className={`status-dot status-dot--${player.onlineStatus}`} title={player.onlineStatus} />
    </div>
  );
}
