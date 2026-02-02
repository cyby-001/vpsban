export enum RecordCategory {
  OVERTIME = '加班',
  LEAVE = '请假'
}

export enum OvertimeType {
  WEEKDAY = '平日加班',
  WEEKEND = '周末加班',
  HOLIDAY = '节假日加班'
}

export enum LeaveType {
  COMPENSATORY = '调休',
  PERSONAL = '事假',
  SICK = '病假',
  ANNUAL = '年假',
  OTHER = '其他'
}

export interface Record {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  duration: number; // hours
  category: RecordCategory;
  type: OvertimeType | LeaveType;
  note: string;
}

export interface DayLabel {
  text: string;
  color: string;
}

export interface CalculationResult {
  weekdayOt: number;
  weekendOt: number;
  holidayOt: number;
  weightedOt: number;
  leave: number;
  total: string;
}