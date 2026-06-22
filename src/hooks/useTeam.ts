import { useEffect } from 'react';
import { getMemberRole, getTeamPermissions, useTeamStore } from '../stores/teamStore';

export function useTeam() {
  const teams = useTeamStore((state) => state.teams);
  const applications = useTeamStore((state) => state.applications);
  const loading = useTeamStore((state) => state.loading);
  const loadTeams = useTeamStore((state) => state.loadTeams);
  const loadApplications = useTeamStore((state) => state.loadApplications);
  const createTeam = useTeamStore((state) => state.createTeam);
  const updateTeam = useTeamStore((state) => state.updateTeam);
  const disbandTeam = useTeamStore((state) => state.disbandTeam);
  const appointViceCaptain = useTeamStore((state) => state.appointViceCaptain);
  const dismissViceCaptain = useTeamStore((state) => state.dismissViceCaptain);
  const transferCaptain = useTeamStore((state) => state.transferCaptain);
  const approveApplication = useTeamStore((state) => state.approveApplication);
  const rejectApplication = useTeamStore((state) => state.rejectApplication);
  const createApplication = useTeamStore((state) => state.createApplication);
  useEffect(() => {
    if (teams.length === 0) void loadTeams();
    if (applications.length === 0) void loadApplications();
  }, [applications.length, loadApplications, loadTeams, teams.length]);
  return {
    teams,
    applications,
    loading,
    loadTeams,
    loadApplications,
    createTeam,
    updateTeam,
    disbandTeam,
    appointViceCaptain,
    dismissViceCaptain,
    transferCaptain,
    approveApplication,
    rejectApplication,
    createApplication,
    getMemberRole,
    getTeamPermissions,
  };
}
