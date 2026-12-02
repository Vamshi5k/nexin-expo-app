// TODO(backend): #27. The blueprint says 1 = completed, 2 = in progress; the old app treated 0
// as in progress and anything else as failed. Until confirmed, 0 and 2 both count as active.
export const SESSION_STATUS = {
  completed: [1],
  active: [0, 2],
} as const;

export type SessionCodeStatus = 'completed' | 'active' | 'failed';

export function sessionStatusOf(code: number): SessionCodeStatus {
  if ((SESSION_STATUS.completed as readonly number[]).includes(code)) return 'completed';
  if ((SESSION_STATUS.active as readonly number[]).includes(code)) return 'active';
  return 'failed';
}
