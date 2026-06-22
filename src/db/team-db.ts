import type { Team, TeamApplication } from '../types/team';
import { deleteRecord, getAllRecords, putManyRecords, putRecord } from './index';

export const teamDb = {
  getAll: () => getAllRecords<Team>('teams'),
  save: (team: Team) => putRecord('teams', team),
  saveMany: (teams: Team[]) => putManyRecords('teams', teams),
  remove: (id: string) => deleteRecord('teams', id),
};

export const teamApplicationDb = {
  getAll: () => getAllRecords<TeamApplication>('teamApplications'),
  save: (app: TeamApplication) => putRecord('teamApplications', app),
  saveMany: (apps: TeamApplication[]) => putManyRecords('teamApplications', apps),
  remove: (id: string) => deleteRecord('teamApplications', id),
};
