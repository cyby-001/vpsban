import React, { useState } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell 
} from 'recharts';
import { 
  Clock, CalendarDays, PieChart as PieIcon, TrendingUp, Calculator 
} from 'lucide-react';
import { Record, RecordCategory, OvertimeType, CalculationResult } from '../types';

interface StatsPanelProps {
  records: Record[];
  hourlyRate: number;
  setHourlyRate: (rate: number) => void;
  currentMonth: Date;
}

const StatsPanel: React.FC<StatsPanelProps> = ({ records, hourlyRate, setHourlyRate, currentMonth }) => {
  const [calcStart, setCalcStart] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
  });
  const [calcEnd, setCalcEnd] = useState(() => new Date().toISOString().split('T')[0]);
  const [calcRate, setCalcRate] = useState(hourlyRate);
  const [calcResult, setCalcResult] = useState<CalculationResult | null>(null);

  // Month data
  const year = currentMonth.getFullYear();
  const month = String(currentMonth.getMonth() + 1).padStart(2, '0');
  const currentMonthStr = `${year}-${month}`;
  
  const currentMonthRecords = records.filter(r => r.date.startsWith(currentMonthStr));
  
  const otRecords = currentMonthRecords.filter(r => r.category === RecordCategory.OVERTIME || !r.category);
  const leaveRecords = currentMonthRecords.filter(r => r.category === RecordCategory.LEAVE);
  const totalOtHours = otRecords.reduce((acc, curr) => acc + curr.duration, 0);
  const totalLeaveHours = leaveRecords.reduce((acc, curr) => acc + curr.duration, 0);

  // Pie Chart Data
  let otBreakdown = { weekday: 0, weekend: 0, holiday: 0 };
  otRecords.forEach(r => {
    if(r.type === OvertimeType.WEEKDAY) otBreakdown.weekday += r.duration;
    else if(r.type === OvertimeType.WEEKEND) otBreakdown.weekend += r.duration;
    else if(r.type === OvertimeType.HOLIDAY) otBreakdown.holiday += r.duration;
    else otBreakdown.weekday += r.duration; 
  });

  const pieData = [
    { name: '平日加班', value: parseFloat(otBreakdown.weekday.toFixed(1)) },
    { name: '周末加班', value: parseFloat(otBreakdown.weekend.toFixed(1)) },
    { name: '节假日加班', value: parseFloat(otBreakdown.holiday.toFixed(1)) }
  ].filter(item => item.value > 0);

  const pieColors = ['#3b82f6', '#f97316', '#ef4444'];

  // Bar Chart Data
  const getLast6MonthsData = () => {
    const data = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(currentMonth);
      d.setMonth(d.getMonth() - i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const monthStr = `${y}-${m}`;

      const label = d.toLocaleDateString('zh-CN', { month: 'short' });
      const monthRecords = records.filter(r => r.date.startsWith(monthStr));
      
      let ot = 0, leave = 0;
      monthRecords.forEach(r => {
        if (r.category === RecordCategory.LEAVE) leave += r.duration;
        else ot += r.duration;
      });
      data.push({ 
        name: label, 
        "加班": parseFloat(ot.toFixed(1)),
        "请假": parseFloat(leave.toFixed(1))
      });
    }
    return data;
  };
  const barData = getLast6MonthsData();

  const handleCalculate = () => {
    const targetRecords = records.filter(r => r.date >= calcStart && r.date <= calcEnd);
    let weekdayOt = 0, weekendOt = 0, holidayOt = 0, leave = 0;
    
    targetRecords.forEach(r => {
      if (r.category === RecordCategory.LEAVE) leave += r.duration;
      else {
        if (r.type === OvertimeType.WEEKDAY) weekdayOt += r.duration;
        else if (r.type === OvertimeType.WEEKEND) weekendOt += r.duration;
        else if (r.type === OvertimeType.HOLIDAY) holidayOt += r.duration;
        else weekdayOt += r.duration;
      }
    });
    
    const weightedOt = (weekdayOt * 1.5) + (weekendOt * 2.0) + (holidayOt * 3.0);
    const netHours = Math.max(0, weightedOt - leave);
    const total = netHours * calcRate;

    setCalcResult({
      weekdayOt: parseFloat(weekdayOt.toFixed(1)),
      weekendOt: parseFloat(weekendOt.toFixed(1)),
      holidayOt: parseFloat(holidayOt.toFixed(1)),
      weightedOt: parseFloat(weightedOt.toFixed(1)),
      leave: parseFloat(leave.toFixed(1)),
      total: total.toFixed(1) 
    });
    if (calcRate !== hourlyRate) setHourlyRate(calcRate);
  };

  return (
    <div className="h-full flex flex-col gap-5 overflow-y-auto pr-2 pb-6 scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-600">
      
      {/* Overview Cards */}
      <div className="shrink-0">
         <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-2">
            本月概览 ({currentMonth.toLocaleDateString('zh-CN', { month: 'long' })})
         </h3>
         <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
           <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-2xl flex flex-col gap-1 border border-blue-100 dark:border-blue-900/50 transition-transform hover:scale-[1.02]">
             <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                <Clock size={16} /> <span className="text-sm font-medium">加班时长</span>
             </div>
             <span className="text-2xl font-bold text-slate-800 dark:text-white">{totalOtHours.toFixed(1)} <span className="text-sm font-normal text-slate-500">h</span></span>
           </div>
           <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-2xl flex flex-col gap-1 border border-purple-100 dark:border-purple-900/50 transition-transform hover:scale-[1.02]">
             <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400">
                <CalendarDays size={16} /> <span className="text-sm font-medium">请假/调休</span>
             </div>
             <span className="text-2xl font-bold text-slate-800 dark:text-white">{totalLeaveHours.toFixed(1)} <span className="text-sm font-normal text-slate-500">h</span></span>
           </div>
         </div>
      </div>

      {/* Pie Chart */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm shrink-0">
         <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
            <PieIcon size={16} /> 本月工时构成
         </h3>
         <div className="h-[200px] w-full relative">
           {pieData.length > 0 ? (
             <ResponsiveContainer width="100%" height="100%">
               <PieChart>
                 <Pie
                   data={pieData}
                   cx="50%"
                   cy="50%"
                   innerRadius={60}
                   outerRadius={80}
                   paddingAngle={5}
                   dataKey="value"
                 >
                   {pieData.map((entry, index) => (
                     <Cell key={`cell-${index}`} fill={pieColors[index % pieColors.length]} />
                   ))}
                 </Pie>
                 <Tooltip contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.95)', borderRadius: '8px', fontSize: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                 <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '12px' }}/>
               </PieChart>
             </ResponsiveContainer>
           ) : (
             <div className="absolute inset-0 flex items-center justify-center text-slate-400 text-sm">暂无数据</div>
           )}
         </div>
      </div>

      {/* Bar Chart */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm shrink-0">
         <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
            <TrendingUp size={16} /> 近6个月趋势
         </h3>
         <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} barGap={4} margin={{top: 5, right: 5, bottom: 5, left: -20}}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#64748b'}} dy={5} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#64748b'}} />
                <Tooltip cursor={{fill: 'rgba(241, 245, 249, 0.5)'}} contentStyle={{ backgroundColor: '#fff', border: 'none', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', fontSize: '12px' }} />
                <Legend verticalAlign="top" height={36} iconType="rect" iconSize={10} wrapperStyle={{ fontSize: '12px' }} />
                <Bar name="加班" dataKey="加班" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={12} />
                <Bar name="请假" dataKey="请假" fill="#c084fc" radius={[4, 4, 0, 0]} barSize={12} />
              </BarChart>
            </ResponsiveContainer>
         </div>
      </div>

      {/* Calculator */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm shrink-0">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">
           <Calculator size={16} /> 加班费核算
        </h3>
        <div className="space-y-3">
           <div className="flex gap-2 items-center text-sm">
              <span className="w-16 text-slate-500 dark:text-slate-400">开始</span>
              <input type="date" value={calcStart} onChange={(e) => setCalcStart(e.target.value)} className="flex-1 border p-2 rounded-lg bg-slate-50 dark:bg-slate-900 dark:border-slate-600 dark:text-white outline-none focus:ring-1 focus:ring-blue-500" />
           </div>
           <div className="flex gap-2 items-center text-sm">
              <span className="w-16 text-slate-500 dark:text-slate-400">结束</span>
              <input type="date" value={calcEnd} onChange={(e) => setCalcEnd(e.target.value)} className="flex-1 border p-2 rounded-lg bg-slate-50 dark:bg-slate-900 dark:border-slate-600 dark:text-white outline-none focus:ring-1 focus:ring-blue-500" />
           </div>
           <div className="flex gap-2 items-center text-sm">
              <span className="w-16 text-slate-500 dark:text-slate-400">时薪</span>
              <input type="number" value={calcRate} onChange={(e) => setCalcRate(Number(e.target.value))} className="flex-1 border p-2 rounded-lg bg-slate-50 dark:bg-slate-900 dark:border-slate-600 dark:text-white outline-none focus:ring-1 focus:ring-blue-500" />
           </div>
           <button onClick={handleCalculate} className="w-full mt-2 bg-slate-800 hover:bg-slate-700 text-white py-2.5 rounded-lg text-sm font-medium transition-all shadow-md">
             开始计算
           </button>
        </div>
        
        {calcResult && (
          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-700 animate-fade-in">
            <div className="flex justify-between items-center bg-green-50 dark:bg-green-900/20 p-3 border border-green-100 dark:border-green-900/50 rounded-xl mb-4">
              <span className="font-medium text-green-700 dark:text-green-400 text-sm">预计发放</span>
              <span className="font-bold text-lg text-green-700 dark:text-green-400">¥{calcResult.total}</span>
            </div>
            
            <div className="bg-slate-50 dark:bg-slate-900/50 rounded-xl p-4 text-xs text-slate-600 dark:text-slate-400 space-y-2">
               <p className="font-bold mb-2 uppercase tracking-wide text-[10px] text-slate-400">计算明细</p>
               <div className="flex justify-between"><span>平日加班 (1.5倍)</span><span className="font-mono">{calcResult.weekdayOt}h</span></div>
               <div className="flex justify-between"><span>周末加班 (2.0倍)</span><span className="font-mono">{calcResult.weekendOt}h</span></div>
               <div className="flex justify-between"><span>节假加班 (3.0倍)</span><span className="font-mono">{calcResult.holidayOt}h</span></div>
               <div className="flex justify-between text-red-500 dark:text-red-400"><span>请假扣除</span><span className="font-mono">-{calcResult.leave}h</span></div>
               <div className="border-t border-slate-200 dark:border-slate-700 pt-2 mt-2 flex justify-between font-bold text-slate-800 dark:text-slate-200"><span>加权净工时</span><span className="font-mono">{Math.max(0, calcResult.weightedOt - calcResult.leave).toFixed(1)}h</span></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StatsPanel;