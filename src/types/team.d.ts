import type { ApplicationStatus, GameTitle, TeamMemberRole } from '../constants/enums';

export interface Team {
  id: string;
  name: string;
  logo: string;
  game: GameTitle;
  members: string[];
  captainId: string;
  viceCaptainIds: string[];
  rank: number;
  wins: number;
  losses: number;
  bio: string;
  createdAt: string;
}

export interface TeamApplication {
  id: string;
  teamId: string;
  playerId: string;
  status: ApplicationStatus;
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface TeamPermissions {
  canAppointViceCaptain: boolean;
  canDismissViceCaptain: boolean;
  canApproveApplication: boolean;
  canEditProfile: boolean;
  canTransferCaptain: boolean;
  canDisbandTeam: boolean;
}

export type TeamProfileUpdate = Pick<Team, 'name' | 'logo' | 'bio' | 'game'>;
