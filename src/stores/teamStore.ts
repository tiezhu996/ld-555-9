import { create } from 'zustand';
import { ApplicationStatus, TeamMemberRole } from '../constants/enums';
import { teamApplicationDb, teamDb } from '../db/team-db';
import type { Team, TeamApplication, TeamPermissions } from '../types/team';
import { withFriendlyError } from '../utils/storage';

export function getMemberRole(team: Team, playerId: string): TeamMemberRole {
  if (team.captainId === playerId) return TeamMemberRole.CAPTAIN;
  if (team.viceCaptainIds.includes(playerId)) return TeamMemberRole.VICE_CAPTAIN;
  if (team.members.includes(playerId)) return TeamMemberRole.MEMBER;
  return TeamMemberRole.MEMBER;
}

export function getTeamPermissions(team: Team, playerId: string): TeamPermissions {
  const role = getMemberRole(team, playerId);
  const isCaptain = role === TeamMemberRole.CAPTAIN;
  const isViceCaptain = role === TeamMemberRole.VICE_CAPTAIN;
  return {
    canAppointViceCaptain: isCaptain,
    canDismissViceCaptain: isCaptain,
    canApproveApplication: isCaptain || isViceCaptain,
    canEditProfile: isCaptain || isViceCaptain,
    canTransferCaptain: isCaptain,
    canDisbandTeam: isCaptain,
  };
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

interface TeamState {
  teams: Team[];
  applications: TeamApplication[];
  loading: boolean;
  loadTeams: () => Promise<void>;
  loadApplications: () => Promise<void>;
  createTeam: (team: Team) => Promise<void>;
  updateTeam: (team: Team) => Promise<void>;
  disbandTeam: (id: string, operatorId: string) => Promise<{ ok: boolean; error?: string }>;
  appointViceCaptain: (teamId: string, playerId: string, operatorId: string) => Promise<{ ok: boolean; error?: string }>;
  dismissViceCaptain: (teamId: string, playerId: string, operatorId: string) => Promise<{ ok: boolean; error?: string }>;
  transferCaptain: (teamId: string, newCaptainId: string, operatorId: string) => Promise<{ ok: boolean; error?: string }>;
  approveApplication: (applicationId: string, operatorId: string) => Promise<{ ok: boolean; error?: string }>;
  rejectApplication: (applicationId: string, operatorId: string) => Promise<{ ok: boolean; error?: string }>;
  createApplication: (teamId: string, playerId: string) => Promise<void>;
}

export const useTeamStore = create<TeamState>((set, get) => ({
  teams: [],
  applications: [],
  loading: false,
  loadTeams: async () => {
    set({ loading: true });
    try {
      const teams = await withFriendlyError(() => teamDb.getAll());
      set({ teams, loading: false });
    } catch {
      set({ loading: false });
    }
  },
  loadApplications: async () => {
    try {
      const applications = await withFriendlyError(() => teamApplicationDb.getAll());
      set({ applications });
    } catch {
    }
  },
  createTeam: async (team) => {
    const saved = await withFriendlyError(() => teamDb.save(team));
    set((state) => ({ teams: [...state.teams, saved] }));
  },
  updateTeam: async (team) => {
    const saved = await withFriendlyError(() => teamDb.save(team));
    set((state) => ({ teams: state.teams.map((item) => (item.id === saved.id ? saved : item)) }));
  },
  disbandTeam: async (id, operatorId) => {
    const team = get().teams.find((t) => t.id === id);
    if (!team) return { ok: false, error: '战队不存在' };
    const permissions = getTeamPermissions(team, operatorId);
    if (!permissions.canDisbandTeam) return { ok: false, error: '只有队长可以解散战队' };
    await withFriendlyError(() => teamDb.remove(id));
    set((state) => ({ teams: state.teams.filter((t) => t.id !== id) }));
    return { ok: true };
  },
  appointViceCaptain: async (teamId, playerId, operatorId) => {
    const team = get().teams.find((t) => t.id === teamId);
    if (!team) return { ok: false, error: '战队不存在' };
    const permissions = getTeamPermissions(team, operatorId);
    if (!permissions.canAppointViceCaptain) return { ok: false, error: '只有队长可以任命副队长' };
    if (!team.members.includes(playerId)) return { ok: false, error: '该玩家不是战队成员' };
    if (team.captainId === playerId) return { ok: false, error: '队长不能被任命为副队长' };
    if (team.viceCaptainIds.includes(playerId)) return { ok: false, error: '该成员已是副队长' };
    const updated = { ...team, viceCaptainIds: [...team.viceCaptainIds, playerId] };
    const saved = await withFriendlyError(() => teamDb.save(updated));
    set((state) => ({ teams: state.teams.map((item) => (item.id === saved.id ? saved : item)) }));
    return { ok: true };
  },
  dismissViceCaptain: async (teamId, playerId, operatorId) => {
    const team = get().teams.find((t) => t.id === teamId);
    if (!team) return { ok: false, error: '战队不存在' };
    const permissions = getTeamPermissions(team, operatorId);
    if (!permissions.canDismissViceCaptain) return { ok: false, error: '只有队长可以撤销副队长' };
    if (!team.viceCaptainIds.includes(playerId)) return { ok: false, error: '该成员不是副队长' };
    const updated = { ...team, viceCaptainIds: team.viceCaptainIds.filter((id) => id !== playerId) };
    const saved = await withFriendlyError(() => teamDb.save(updated));
    set((state) => ({ teams: state.teams.map((item) => (item.id === saved.id ? saved : item)) }));
    return { ok: true };
  },
  transferCaptain: async (teamId, newCaptainId, operatorId) => {
    const team = get().teams.find((t) => t.id === teamId);
    if (!team) return { ok: false, error: '战队不存在' };
    const permissions = getTeamPermissions(team, operatorId);
    if (!permissions.canTransferCaptain) return { ok: false, error: '只有队长可以转让队长身份' };
    if (!team.members.includes(newCaptainId)) return { ok: false, error: '新队长必须是战队成员' };
    if (team.captainId === newCaptainId) return { ok: false, error: '不能转让给自己' };
    const updated: Team = {
      ...team,
      captainId: newCaptainId,
      viceCaptainIds: team.viceCaptainIds.filter((id) => id !== newCaptainId),
    };
    const saved = await withFriendlyError(() => teamDb.save(updated));
    set((state) => ({ teams: state.teams.map((item) => (item.id === saved.id ? saved : item)) }));
    return { ok: true };
  },
  approveApplication: async (applicationId, operatorId) => {
    const app = get().applications.find((a) => a.id === applicationId);
    if (!app) return { ok: false, error: '申请不存在' };
    const team = get().teams.find((t) => t.id === app.teamId);
    if (!team) return { ok: false, error: '战队不存在' };
    const permissions = getTeamPermissions(team, operatorId);
    if (!permissions.canApproveApplication) return { ok: false, error: '没有审批权限' };
    if (app.status !== ApplicationStatus.PENDING) return { ok: false, error: '该申请已处理' };
    const updatedApp: TeamApplication = { ...app, status: ApplicationStatus.APPROVED, reviewedAt: new Date().toISOString(), reviewedBy: operatorId };
    const updatedTeam: Team = { ...team, members: Array.from(new Set([...team.members, app.playerId])) };
    const savedApp = await withFriendlyError(() => teamApplicationDb.save(updatedApp));
    const savedTeam = await withFriendlyError(() => teamDb.save(updatedTeam));
    set((state) => ({
      applications: state.applications.map((item) => (item.id === savedApp.id ? savedApp : item)),
      teams: state.teams.map((item) => (item.id === savedTeam.id ? savedTeam : item)),
    }));
    return { ok: true };
  },
  rejectApplication: async (applicationId, operatorId) => {
    const app = get().applications.find((a) => a.id === applicationId);
    if (!app) return { ok: false, error: '申请不存在' };
    const team = get().teams.find((t) => t.id === app.teamId);
    if (!team) return { ok: false, error: '战队不存在' };
    const permissions = getTeamPermissions(team, operatorId);
    if (!permissions.canApproveApplication) return { ok: false, error: '没有审批权限' };
    if (app.status !== ApplicationStatus.PENDING) return { ok: false, error: '该申请已处理' };
    const updatedApp: TeamApplication = { ...app, status: ApplicationStatus.REJECTED, reviewedAt: new Date().toISOString(), reviewedBy: operatorId };
    const saved = await withFriendlyError(() => teamApplicationDb.save(updatedApp));
    set((state) => ({ applications: state.applications.map((item) => (item.id === saved.id ? saved : item)) }));
    return { ok: true };
  },
  createApplication: async (teamId, playerId) => {
    const newApp: TeamApplication = {
      id: generateId('app'),
      teamId,
      playerId,
      status: ApplicationStatus.PENDING,
      createdAt: new Date().toISOString(),
    };
    const saved = await withFriendlyError(() => teamApplicationDb.save(newApp));
    set((state) => ({ applications: [...state.applications, saved] }));
  },
}));
