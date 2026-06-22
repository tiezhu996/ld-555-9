import type { TeamApplication } from '../types/team';
import { deleteRecord, getAllRecords, putManyRecords, putRecord } from './index';

export const teamApplicationDb = {
  getAll: () => getAllRecords<TeamApplication>('teamApplications'),
  save: (application: TeamApplication) => putRecord('teamApplications', application),
  saveMany: (applications: TeamApplication[]) => putManyRecords('teamApplications', applications),
  remove: (id: string) => deleteRecord('teamApplications', id),
};
