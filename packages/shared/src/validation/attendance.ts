import { z } from 'zod';

const ATTENDANCE_ACTIONS = ['CONFIRMED', 'DECLINED'] as const;

export const updateAttendanceSchema = z.object({
  status: z.enum(ATTENDANCE_ACTIONS),
});

export type UpdateAttendanceInput = z.infer<typeof updateAttendanceSchema>;
