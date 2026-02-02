import { utils, writeFile } from 'xlsx';
import { Solar, HolidayUtil } from 'lunar-javascript';
import { Record } from '../types';

export const exportToExcel = (records: Record[]) => {
  if (records.length === 0) {
    alert("暂无记录可导出。");
    return;
  }
  const dataToExport = records.map(record => {
    const dateObj = new Date(record.date);
    const dayOfWeek = dateObj.toLocaleDateString('zh-CN', { weekday: 'long' });
    return {
      "日期": record.date,
      "星期": dayOfWeek,
      "分类": record.category,
      "类型": record.type,
      "开始时间": record.startTime,
      "结束时间": record.endTime,
      "时长(小时)": record.duration,
      "备注": record.note
    };
  });
  const ws = utils.json_to_sheet(dataToExport);
  const wb = utils.book_new();
  utils.book_append_sheet(wb, ws, "考勤记录");
  const today = new Date().toISOString().split('T')[0];
  writeFile(wb, `考勤记录_备份_${today}.xlsx`);
};

export const parseImportFile = (file: File): Promise<Record[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        if (typeof data === 'string') {
          const parsed = JSON.parse(data);
          if (Array.isArray(parsed)) {
            const migrated = parsed.map((p: any) => ({
              ...p,
              category: p.category || '加班',
              type: p.type || '平日加班',
              // Ensure ID exists
              id: p.id || crypto.randomUUID()
            }));
            resolve(migrated);
          } else {
            reject(new Error("无效的 JSON 格式"));
          }
        }
      } catch (err) { reject(err); }
    };
    reader.onerror = (err) => reject(err);
    reader.readAsText(file);
  });
};

export const getLunarInfo = (date: Date): string => {
  const solar = Solar.fromYmd(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const lunar = solar.getLunar();
  let info = `农历${lunar.getYearInGanZhi()}年 ${lunar.getMonthInChinese()}月${lunar.getDayInChinese()} · ${lunar.getYearShengXiao()}年`;
  const jieQi = lunar.getJieQi();
  if (jieQi) info += ` · ${jieQi}`;
  const festivals = [...solar.getFestivals(), ...lunar.getFestivals()];
  if (festivals.length > 0) info += ` · ${festivals.join(' ')}`;
  const holiday = HolidayUtil.getHoliday(date.getFullYear(), date.getMonth() + 1, date.getDate());
  if (holiday) info += ` · ${holiday.getName()} ${holiday.isWork() ? '(班)' : '(休)'}`;
  return info;
};

export const getDayLabel = (date: Date, day: number): { text: string; color: string } => {
  const solar = Solar.fromYmd(date.getFullYear(), date.getMonth() + 1, day);
  const lunar = solar.getLunar();
  const holiday = HolidayUtil.getHoliday(date.getFullYear(), date.getMonth() + 1, day);
  
  if (holiday && !holiday.isWork()) return { text: holiday.getName(), color: 'text-red-500 font-bold' };
  if (holiday && holiday.isWork()) return { text: '班', color: 'text-gray-400' };
  
  const solarFestivals = solar.getFestivals();
  if (solarFestivals.length > 0) return { text: solarFestivals[0], color: 'text-red-500' };
  
  const lunarFestivals = lunar.getFestivals();
  if (lunarFestivals.length > 0) return { text: lunarFestivals[0], color: 'text-red-500' };
  
  const jieQi = lunar.getJieQi();
  if (jieQi) return { text: jieQi, color: 'text-green-600 dark:text-green-400' };
  
  const d = lunar.getDayInChinese();
  const m = lunar.getMonthInChinese();
  return { text: d === '初一' ? `${m}月` : d, color: 'text-gray-400 dark:text-gray-500' };
};

export const calculateDuration = (start: string, end: string): number => {
  const [startH, startM] = start.split(':').map(Number);
  const [endH, endM] = end.split(':').map(Number);
  let startMin = startH * 60 + startM;
  let endMin = endH * 60 + endM;
  
  if (endMin < startMin) endMin += 24 * 60;
  
  let diffHours = (endMin - startMin) / 60;
  
  // Deduction Rules
  const restPeriods = [
    [12 * 60, 13 * 60, 1], // Lunch: 12:00-13:00, deduct 1h
    [17 * 60, 18 * 60, 1]  // Dinner: 17:00-18:00, deduct 1h
  ];

  let totalRestHours = 0;
  restPeriods.forEach(([restStart, restEnd, deductHours]) => {
     // Check overlap
     const isCoversRest = startMin < restEnd && endMin > restStart;
     if (isCoversRest) {
       totalRestHours += deductHours; 
    }
  });

  diffHours = Math.max(diffHours - totalRestHours, 0);
  return parseFloat(diffHours.toFixed(1));
};