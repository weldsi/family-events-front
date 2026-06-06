export type EventTaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';

export type EventTaskRow = {
  id: string;
  eventId: string;
  title: string;
  description: string | null;
  status: string;
  dueAt: string | null;
  sortOrder: number;
};

export type ScheduleItemRow = {
  id: string;
  eventId: string;
  title: string;
  startsAt: string;
  endsAt: string;
  locationNote: string | null;
  sortIndex: number;
};
