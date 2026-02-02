import React, { useState, useEffect } from 'react';
import { Briefcase, Sun, Moon, Upload, Download, Loader2, WifiOff, LayoutDashboard, PieChart } from 'lucide-react';
import Calendar from './components/Calendar';
import StatsPanel from './components/StatsPanel';
import RecordModal from './components/RecordModal';
import { Record } from './types';
import { STORAGE_KEYS, DEFAULT_HOURLY_RATE } from './constants';
import * as API from './services/api';
import { exportToExcel, parseImportFile } from './utils/helpers';

const App = () => {
  const [records, setRecords] = useState<Record[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [hourlyRate, setHourlyRate] = useState(DEFAULT_HOURLY_RATE);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [calendarScale, setCalendarScale] = useState(1.0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [editingRecord, setEditingRecord] = useState<Record | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  
  // Mobile Tab State
  const [activeMobileTab, setActiveMobileTab] = useState<'calendar' | 'stats'>('calendar');

  // Load data
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      const savedRate = localStorage.getItem(STORAGE_KEYS.RATE);
      const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
      const savedScale = localStorage.getItem(STORAGE_KEYS.SCALE);
      
      if (savedRate) setHourlyRate(Number(savedRate));
      if (savedScale) setCalendarScale(Number(savedScale));
      if (savedTheme === 'dark') { 
        setIsDarkMode(true); 
        document.documentElement.classList.add('dark'); 
      }

      try {
        const fetchedRecords = await API.fetchRecords();
        setRecords(fetchedRecords);
      } catch (e) {
        setIsOffline(true);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, []);

  // Persist
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.RATE, String(hourlyRate)); }, [hourlyRate]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.SCALE, String(calendarScale)); }, [calendarScale]);

  const toggleTheme = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    if (newMode) { 
      document.documentElement.classList.add('dark'); 
      localStorage.setItem(STORAGE_KEYS.THEME, 'dark'); 
    } else { 
      document.documentElement.classList.remove('dark'); 
      localStorage.setItem(STORAGE_KEYS.THEME, 'light'); 
    }
  };

  const adjustScale = (delta: number) => {
    setCalendarScale(prev => {
      const newVal = Math.max(0.8, Math.min(1.4, prev + delta));
      return parseFloat(newVal.toFixed(1));
    });
  };

  const handleDayClick = (date: Date) => {
    const existing = records.find(r => r.date === date.toISOString().split('T')[0]);
    setSelectedDate(date);
    setEditingRecord(existing);
    setIsModalOpen(true);
  };

  const handleSaveRecord = async (record: Record) => {
    setRecords(prev => {
      const filtered = prev.filter(r => r.id !== record.id && r.date !== record.date);
      return [...filtered, record];
    });

    try {
      if (editingRecord) await API.updateRecord(record);
      else await API.createRecord(record);
    } catch (error) {
      console.error("Failed to save to VPS", error);
      alert("保存失败：无法连接到服务器");
    }
  };

  const handleDeleteRecord = async (id: string) => {
    if (confirm("确认删除这条记录吗？")) {
      setRecords(prev => prev.filter(r => r.id !== id));
      try {
        await API.deleteRecord(id);
      } catch (error) {
        console.error("Failed to delete", error);
        alert("删除失败");
      }
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      try {
        const imported = await parseImportFile(e.target.files[0]);
        if (confirm(`发现 ${imported.length} 条记录。确定要将这些旧数据导入到服务器吗？`)) {
          setIsLoading(true);
          await API.bulkImportRecords(imported);
          const refreshed = await API.fetchRecords();
          setRecords(refreshed);
          setIsLoading(false);
          alert("导入成功！");
        }
      } catch (err) { 
        alert("导入失败"); 
        setIsLoading(false);
      }
    }
  };

  if (isLoading) {
    return (
      <div className="h-[100dvh] w-full flex items-center justify-center bg-slate-50 dark:bg-slate-900 text-slate-500">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="animate-spin" size={32} />
          <p>Connecting...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[100dvh] overflow-hidden bg-slate-50 dark:bg-slate-900 transition-colors duration-300">
      {/* Header */}
      <header className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-700 px-4 py-3 md:px-6 md:py-4 flex justify-between items-center z-10 shrink-0 sticky top-0 safe-area-top">
        <div className="flex items-center gap-2 md:gap-3">
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 dark:from-blue-600 dark:to-blue-700 p-2 rounded-xl text-white shadow-lg shadow-slate-900/10 scale-90 md:scale-100">
            <Briefcase size={22} />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-slate-800 dark:text-white leading-tight">Overtime Pro</h1>
            <div className="flex items-center gap-2">
              <p className="hidden md:block text-xs text-slate-500 dark:text-slate-400 font-medium">VPS Hosted Edition</p>
              {isOffline && (
                <span className="flex items-center gap-1 text-[10px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded-full font-bold">
                  <WifiOff size={10} /> Disconnected
                </span>
              )}
            </div>
          </div>
        </div>
        
        <div className="flex gap-1 md:gap-3 items-center">
           {/* Desktop Zoom Controls */}
           <div className="hidden md:flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-1 mr-2 border border-slate-200 dark:border-slate-700">
              <button onClick={() => adjustScale(-0.1)} className="p-1.5 px-3 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 rounded-md transition-all text-xs font-bold">A-</button>
              <div className="w-[1px] h-4 bg-slate-300 dark:bg-slate-600 mx-1"></div>
              <button onClick={() => adjustScale(0.1)} className="p-1.5 px-3 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 rounded-md transition-all text-sm font-bold">A+</button>
           </div>
           
           <button onClick={toggleTheme} className="p-2 md:p-2.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
             {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
           </button>
           
           <label className="flex items-center justify-center p-2 md:px-4 md:py-2 md:w-auto rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 md:bg-white md:dark:bg-slate-800 md:border border-slate-300 dark:border-slate-700 cursor-pointer transition-colors">
             <Upload size={20} className="md:w-4 md:h-4 md:mr-2" /> 
             <span className="hidden md:inline text-sm font-medium">导入</span>
             <input type="file" accept=".json" onChange={handleImport} className="hidden" />
           </label>
           
           <button onClick={() => exportToExcel(records)} className="flex items-center justify-center p-2 md:px-4 md:py-2 md:w-auto rounded-lg text-blue-600 md:text-white hover:bg-blue-50 md:bg-blue-600 md:hover:bg-blue-700 md:shadow-md transition-all">
             <Download size={20} className="md:w-4 md:h-4 md:mr-2" /> 
             <span className="hidden md:inline text-sm font-medium">导出</span>
           </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-hidden relative w-full max-w-[1600px] mx-auto">
        <div className="absolute inset-0 p-2 sm:p-4 md:p-6 flex flex-col md:flex-row gap-4 md:gap-6">
          
          {/* Calendar View - Visible on Desktop or Mobile 'Calendar' Tab */}
          <div className={`${activeMobileTab === 'calendar' ? 'flex' : 'hidden'} md:flex flex-1 md:flex-[2.5] overflow-hidden flex-col bg-slate-100/50 dark:bg-slate-900/50 rounded-2xl md:rounded-3xl border border-slate-200/60 dark:border-slate-800/60 p-1`}>
             <Calendar 
              currentDate={currentDate} 
              onDateChange={setCurrentDate} 
              records={records} 
              onDayClick={handleDayClick} 
              fontScale={calendarScale} 
            />
          </div>
          
          {/* Stats View - Visible on Desktop or Mobile 'Stats' Tab */}
          <div className={`${activeMobileTab === 'stats' ? 'flex' : 'hidden'} md:flex flex-1 md:flex-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl md:rounded-3xl p-1 overflow-hidden shadow-xl shadow-slate-200/50 dark:shadow-slate-900/50`}>
            <StatsPanel 
              records={records} 
              hourlyRate={hourlyRate} 
              setHourlyRate={setHourlyRate} 
              currentMonth={currentDate} 
            />
          </div>
        </div>
      </main>

      {/* Mobile Bottom Navigation - Hidden on md (768px) and up */}
      <div className="md:hidden shrink-0 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 pb-[env(safe-area-inset-bottom)]">
        <div className="flex justify-around items-center h-14 md:h-16">
          <button 
            onClick={() => setActiveMobileTab('calendar')}
            className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${activeMobileTab === 'calendar' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}`}
          >
            <LayoutDashboard size={22} className={activeMobileTab === 'calendar' ? 'fill-current opacity-20' : ''} />
            <span className="text-[10px] font-bold">日历</span>
          </button>
          
          <div className="w-[1px] h-6 bg-slate-100 dark:bg-slate-700"></div>

          <button 
            onClick={() => setActiveMobileTab('stats')}
            className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${activeMobileTab === 'stats' ? 'text-purple-600 dark:text-purple-400' : 'text-slate-400 dark:text-slate-500'}`}
          >
            <PieChart size={22} className={activeMobileTab === 'stats' ? 'fill-current opacity-20' : ''} />
            <span className="text-[10px] font-bold">统计</span>
          </button>
        </div>
      </div>

      <RecordModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSave={handleSaveRecord} 
        onDelete={handleDeleteRecord} 
        selectedDate={selectedDate} 
        existingRecord={editingRecord} 
      />
    </div>
  );
};

export default App;