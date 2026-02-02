import React, { useState, useEffect } from 'react';
import { X, Trash2, Save } from 'lucide-react';
import { Record, RecordCategory, OvertimeType, LeaveType } from '../types';
import { calculateDuration } from '../utils/helpers';

interface RecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (record: Record) => void;
  onDelete: (id: string) => void;
  selectedDate: Date;
  existingRecord?: Record;
}

const RecordModal: React.FC<RecordModalProps> = ({ 
  isOpen, onClose, onSave, onDelete, selectedDate, existingRecord 
}) => {
  const [category, setCategory] = useState<RecordCategory>(RecordCategory.OVERTIME);
  const [startTime, setStartTime] = useState('18:00');
  const [endTime, setEndTime] = useState('20:00');
  const [duration, setDuration] = useState(2.0);
  const [type, setType] = useState<string>(OvertimeType.WEEKDAY);
  const [note, setNote] = useState('');

  // Initialize form when opening
  useEffect(() => {
    if (isOpen) {
      if (existingRecord) {
        setCategory(existingRecord.category);
        setStartTime(existingRecord.startTime);
        setEndTime(existingRecord.endTime);
        setDuration(existingRecord.duration);
        setType(existingRecord.type);
        setNote(existingRecord.note || '');
      } else {
        const isWeekend = selectedDate.getDay() === 0 || selectedDate.getDay() === 6;
        setCategory(RecordCategory.OVERTIME);
        setStartTime('18:00'); 
        setEndTime('20:00');
        setDuration(2.0);
        setType(isWeekend ? OvertimeType.WEEKEND : OvertimeType.WEEKDAY);
        setNote('');
      }
    }
  }, [isOpen, existingRecord, selectedDate]);

  // Handle category switching logic
  useEffect(() => {
    if (!isOpen) return;
    if (category === RecordCategory.OVERTIME) {
       const isLeaveType = Object.values(LeaveType).includes(type as LeaveType);
       if (isLeaveType) setType(OvertimeType.WEEKDAY);
       if (startTime === '08:00' && endTime === '17:00') {
           setStartTime('18:00'); 
           setEndTime('20:00'); 
           setDuration(calculateDuration('18:00', '20:00'));
       }
    } else {
       const isOtType = Object.values(OvertimeType).includes(type as OvertimeType);
       if (isOtType) setType(LeaveType.COMPENSATORY);
       if (startTime === '18:00' && endTime === '20:00') {
           setStartTime('08:00'); 
           setEndTime('17:00'); 
           setDuration(calculateDuration('08:00', '17:00'));
       }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  const handleTimeChange = (field: 'start' | 'end', value: string) => {
    const newStart = field === 'start' ? value : startTime;
    const newEnd = field === 'end' ? value : endTime;
    if (field === 'start') setStartTime(value);
    if (field === 'end') setEndTime(value);
    setDuration(calculateDuration(newStart, newEnd));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const record: Record = {
      id: existingRecord?.id || crypto.randomUUID(),
      date: selectedDate.toISOString().split('T')[0],
      startTime, 
      endTime, 
      duration: Number(duration), 
      category, 
      type: type as OvertimeType | LeaveType, 
      note
    };
    onSave(record);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh] border border-slate-200 dark:border-slate-700 animate-in zoom-in-95 duration-200">
        <div className="bg-slate-50 dark:bg-slate-700/50 px-5 py-4 flex justify-between items-center border-b border-slate-100 dark:border-slate-600 shrink-0">
          <h2 className="text-lg font-bold text-slate-800 dark:text-white">
            {selectedDate.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })}
          </h2>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-5 overflow-y-auto overscroll-contain">
          {/* Category Toggle */}
          <div className="flex bg-slate-100 dark:bg-slate-700 rounded-lg p-1">
            <button 
              type="button" 
              onClick={() => setCategory(RecordCategory.OVERTIME)} 
              className={`flex-1 py-2.5 text-sm font-semibold rounded-md transition-all ${category === RecordCategory.OVERTIME ? 'bg-white dark:bg-slate-600 text-blue-600 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'}`}
            >
              加班
            </button>
            <button 
              type="button" 
              onClick={() => setCategory(RecordCategory.LEAVE)} 
              className={`flex-1 py-2.5 text-sm font-semibold rounded-md transition-all ${category === RecordCategory.LEAVE ? 'bg-white dark:bg-slate-600 text-purple-600 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'}`}
            >
              请假
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider">开始时间</label>
              <input type="time" required value={startTime} onChange={(e) => handleTimeChange('start', e.target.value)} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded-xl p-3 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider">结束时间</label>
              <input type="time" required value={endTime} onChange={(e) => handleTimeChange('end', e.target.value)} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded-xl p-3 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider">时长 (小时)</label>
            <input type="number" step="0.1" required value={duration} onChange={(e) => setDuration(parseFloat(e.target.value))} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded-xl p-3 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all font-mono text-lg" />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider">类型</label>
            <div className="relative">
              <select value={type} onChange={(e) => setType(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded-xl p-3 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all appearance-none">
                {category === RecordCategory.OVERTIME 
                  ? Object.values(OvertimeType).map(t => <option key={t} value={t}>{t}</option>) 
                  : Object.values(LeaveType).map(t => <option key={t} value={t}>{t}</option>)
                }
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider">备注</label>
            <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded-xl p-3 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none" placeholder="选填..." />
          </div>
        </form>

        <div className="p-5 border-t border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800 shrink-0 mt-auto">
          <div className="flex items-center gap-3">
             {existingRecord && (
               <button type="button" onClick={() => { onDelete(existingRecord.id); onClose(); }} className="p-3 border border-red-200 dark:border-red-900/50 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                 <Trash2 size={20} />
               </button>
             )}
            <button onClick={handleSubmit} type="button" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl flex items-center justify-center gap-2 font-bold shadow-lg shadow-blue-500/30 transition-all transform active:scale-[0.98]">
              <Save size={18} /> 保存
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecordModal;