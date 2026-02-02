import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import { Record, RecordCategory, OvertimeType } from '../types';
import { getLunarInfo, getDayLabel } from '../utils/helpers';

interface CalendarProps {
  currentDate: Date;
  onDateChange: (date: Date) => void;
  records: Record[];
  onDayClick: (date: Date) => void;
  fontScale: number;
}

const Calendar: React.FC<CalendarProps> = ({ currentDate, onDateChange, records, onDayClick, fontScale }) => {
  const [selectedLunarInfo, setSelectedLunarInfo] = useState('');

  useEffect(() => {
    const today = new Date();
    const targetDate = (currentDate.getMonth() === today.getMonth() && currentDate.getFullYear() === today.getFullYear()) 
      ? today 
      : new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    setSelectedLunarInfo(getLunarInfo(targetDate));
  }, [currentDate]);

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    return { daysInMonth, firstDayOfMonth };
  };

  const { daysInMonth, firstDayOfMonth } = getDaysInMonth(currentDate);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const blanks = Array.from({ length: firstDayOfMonth }, (_, i) => i);

  const getRecordForDay = (day: number) => {
    const dateStr = new Date(currentDate.getFullYear(), currentDate.getMonth(), day).toISOString().split('T')[0];
    return records.find(r => r.date === dateStr);
  };

  // Modern pill styles for records
  const getRecordStyle = (record: Record) => {
    // Mobile optimized: reduced padding, tighter layout
    const baseStyle = "mt-1 sm:mt-2 px-1 py-0.5 sm:px-2.5 sm:py-1.5 rounded md:rounded-lg flex flex-col justify-center shadow-sm border transition-all hover:shadow-md h-full sm:h-auto min-h-[20px] sm:min-h-0";
    
    if (record.category === RecordCategory.LEAVE) 
      return `${baseStyle} bg-purple-50 border-purple-100 text-purple-700 dark:bg-purple-900/40 dark:border-purple-800 dark:text-purple-200`;
      
    switch (record.type) {
      case OvertimeType.WEEKDAY: 
        return `${baseStyle} bg-blue-50 border-blue-100 text-blue-700 dark:bg-blue-900/40 dark:border-blue-800 dark:text-blue-200`;
      case OvertimeType.WEEKEND: 
        return `${baseStyle} bg-orange-50 border-orange-100 text-orange-700 dark:bg-orange-900/40 dark:border-orange-800 dark:text-orange-200`;
      case OvertimeType.HOLIDAY: 
        return `${baseStyle} bg-red-50 border-red-100 text-red-700 dark:bg-red-900/40 dark:border-red-800 dark:text-red-200`;
      default: 
        return `${baseStyle} bg-gray-50 border-gray-100 text-gray-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300`;
    }
  };

  return (
    <div className="h-full flex flex-col bg-transparent">
      {/* Modern Header - Adjusted breakpoints to md */}
      <div className="flex justify-between items-center mb-2 md:mb-4 lg:mb-6 px-2 md:pt-2 shrink-0">
        <div>
          <div className="hidden md:block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Current Month</div>
          <h2 className="text-xl md:text-2xl lg:text-3xl font-extrabold text-slate-800 dark:text-white tracking-tight flex items-center gap-2 md:gap-3">
            {currentDate.toLocaleDateString('zh-CN', { month: 'long', year: 'numeric' })}
            <CalendarIcon className="hidden md:block text-slate-300 dark:text-slate-600 mb-1" size={24} />
          </h2>
        </div>
        <div className="flex gap-1 md:gap-2 bg-white dark:bg-slate-800 p-1 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <button 
            onClick={() => onDateChange(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))} 
            className="p-1.5 md:p-2.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-all text-slate-600 dark:text-slate-300 active:scale-95"
          >
            <ChevronLeft size={20} strokeWidth={2.5} />
          </button>
          <button 
            onClick={() => onDateChange(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))} 
            className="p-1.5 md:p-2.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-all text-slate-600 dark:text-slate-300 active:scale-95"
          >
            <ChevronRight size={20} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* Week Header - Increased px to match grid padding */}
      <div className="grid grid-cols-7 mb-2 md:mb-4 px-2 shrink-0">
        {['日', '一', '二', '三', '四', '五', '六'].map((day, i) => (
          <div key={day} className={`text-center text-[10px] md:text-xs font-bold uppercase tracking-wider ${i === 0 || i === 6 ? 'text-orange-500/80' : 'text-slate-400'}`}>
            {day}
          </div>
        ))}
      </div>

      {/* Modern Card Grid - Increased padding to prevent highlight clipping */}
      <div className="grid grid-cols-7 flex-1 auto-rows-fr gap-1 sm:gap-2 md:gap-3 p-2 overflow-y-auto">
        {blanks.map((_, i) => <div key={`blank-${i}`} className="bg-transparent" />)}
        {days.map(day => {
          const record = getRecordForDay(day);
          const isToday = day === new Date().getDate() && currentDate.getMonth() === new Date().getMonth() && currentDate.getFullYear() === new Date().getFullYear();
          const labelInfo = getDayLabel(currentDate, day);
          const currentDayDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
          const isWeekend = currentDayDate.getDay() === 0 || currentDayDate.getDay() === 6;
          
          return (
            <div 
              key={day} 
              onClick={() => {
                setSelectedLunarInfo(getLunarInfo(currentDayDate)); 
                onDayClick(currentDayDate);
              }} 
              className={`
                relative flex flex-col p-1 sm:p-2 lg:p-3 rounded-lg md:rounded-xl lg:rounded-2xl transition-all duration-200 cursor-pointer group border
                ${isToday 
                  ? 'bg-white dark:bg-slate-800 ring-1 md:ring-2 ring-blue-500 ring-offset-1 md:ring-offset-2 dark:ring-offset-slate-900 border-transparent shadow-lg z-10 scale-[1.02]' 
                  : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700/50 hover:border-blue-200 dark:hover:border-blue-800/50 hover:shadow-xl hover:-translate-y-0.5'
                }
                ${!isToday && isWeekend ? 'bg-slate-50/80 dark:bg-slate-800/50' : ''}
              `}
            >
              {/* Date Header */}
              <div className="flex flex-col sm:flex-row justify-between items-center sm:items-start shrink-0">
                <span style={{ fontSize: `${1.1 * fontScale}rem` }} className={`font-bold leading-none tracking-tight ${isToday ? 'text-blue-600' : 'text-slate-700 dark:text-slate-200'} text-sm md:text-base`}>
                  {day}
                </span>
                <span style={{ fontSize: `${0.75 * fontScale}rem` }} className={`${labelInfo.color} font-medium opacity-80 text-[10px] sm:text-xs mt-0.5 sm:mt-0`}>
                  {labelInfo.text}
                </span>
              </div>
              
              {/* Event Pill */}
              {record && (
                <div className={getRecordStyle(record)}>
                  <div className="flex flex-col sm:flex-row items-center sm:items-baseline sm:justify-between text-center sm:text-left">
                    <span style={{ fontSize: `${0.9 * fontScale}rem` }} className="font-bold leading-none text-xs sm:text-sm">
                      {record.duration}<span className="text-[0.6em] opacity-70 ml-0.5 hidden sm:inline">h</span>
                    </span>
                    <span style={{ fontSize: `${0.65 * fontScale}rem` }} className="font-bold uppercase tracking-wider opacity-60 text-[8px] sm:text-[10px] mt-0.5 sm:mt-0">
                      {record.category === RecordCategory.LEAVE ? '休' : '班'}
                    </span>
                  </div>
                  {record.note && (
                    <div className="hidden sm:block mt-1.5 pt-1.5 border-t border-current border-opacity-10 truncate opacity-80 font-medium" style={{ fontSize: `${0.65 * fontScale}rem` }}>
                      {record.note}
                    </div>
                  )}
                  {/* Mobile Dot for Note */}
                  {record.note && (
                    <div className="sm:hidden w-1 h-1 rounded-full bg-current opacity-50 mt-1 mx-auto"></div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-2 lg:mt-4 flex items-center justify-center shrink-0 pb-2 lg:pb-0">
        <div className="px-3 py-1.5 lg:px-5 lg:py-2 bg-white/60 dark:bg-slate-800/60 backdrop-blur-sm rounded-full text-[10px] lg:text-xs font-medium text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 shadow-sm truncate max-w-full">
           {selectedLunarInfo || "选择日期查看农历信息"}
        </div>
      </div>
    </div>
  );
};

export default Calendar;