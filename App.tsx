
import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { QueueType, Patient, SortMetrics, AlgorithmType } from './types';
import { 
  mergeSort, 
  insertionSort, 
  timSort, 
  PriorityQueue,
  comparePatients
} from './services/sortingEngine';
import { 
  PlusCircle, UserCheck, Activity, Users, Clock, Info, ShieldAlert, 
  BarChart3, Database, X, AlertCircle, Hash, ChevronRight, ArrowRight,
  FlaskConical, Play, RefreshCw, CheckCircle2, AlertTriangle, Cpu, Layers,
  LayoutDashboard, HeartPulse
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

// --- SUB-COMPONENTS (Defined before App for TDZ Safety) ---

const Header: React.FC = () => (
  <header className="bg-white/80 backdrop-blur-md border-b border-slate-200 px-8 py-4 sticky top-0 z-[60] flex items-center justify-between shadow-sm">
    <div className="flex items-center gap-4">
      <div className="bg-indigo-600 p-2.5 rounded-2xl shadow-lg shadow-indigo-100 ring-4 ring-indigo-50">
        <HeartPulse className="text-white w-6 h-6" />
      </div>
      <div>
        <h1 className="text-xl font-black text-slate-900 tracking-tight leading-none">ER Triage Engine</h1>
        <p className="text-[10px] text-slate-400 font-bold mt-1.5 uppercase tracking-[0.2em]">Clinical Sorting Cluster v2.0</p>
      </div>
    </div>
    <div className="flex items-center gap-6">
      <div className="hidden md:flex items-center gap-3 bg-slate-50 px-5 py-2.5 rounded-full border border-slate-200">
        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
        <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Protocol Sync: Active</span>
      </div>
    </div>
  </header>
);

const PerformanceMetrics: React.FC<{ 
  total: number; 
  emergency: number; 
  normal: number; 
  observation: number 
}> = ({ total, emergency, normal, observation }) => {
  const cards = [
    { label: 'Total Admissions', value: total, icon: Users, color: 'text-slate-600', accent: 'bg-slate-500' },
    { label: 'Emergency (P1)', value: emergency, icon: ShieldAlert, color: 'text-rose-600', accent: 'bg-rose-500' },
    { label: 'Urgent (P2)', value: normal, icon: Activity, color: 'text-amber-600', accent: 'bg-amber-500' },
    { label: 'Observation (P3)', value: observation, icon: Clock, color: 'text-blue-600', accent: 'bg-blue-500' },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 px-8 pt-8 shrink-0">
      {cards.map((card, idx) => (
        <div 
          key={idx} 
          className="bg-white border border-slate-200 rounded-[2rem] p-6 flex items-center justify-between shadow-sm transition-all duration-300 hover:shadow-xl hover:-translate-y-1 group"
        >
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">{card.label}</span>
            <span className={`text-3xl font-black ${card.color} tracking-tighter`}>{card.value}</span>
          </div>
          <div className={`p-4 rounded-2xl ${card.accent} text-white shadow-lg transition-transform group-hover:scale-110`}>
            <card.icon className="w-6 h-6" />
          </div>
        </div>
      ))}
    </div>
  );
};

const PatientCard: React.FC<{ patient: Patient; onProcess?: () => void; compact?: boolean; highlightColor?: string }> = ({ 
  patient, onProcess, compact, highlightColor 
}) => {
  const getSeverityStyles = (score: number) => {
    if (score >= 9) return { 
      border: 'border-rose-100', 
      shadow: 'hover:shadow-rose-100',
      bg: 'bg-rose-50', 
      accent: 'bg-rose-500', 
      text: 'text-rose-700',
      tag: 'CRITICAL'
    };
    if (score >= 4) return { 
      border: 'border-amber-100', 
      shadow: 'hover:shadow-amber-100',
      bg: 'bg-amber-50', 
      accent: 'bg-amber-500', 
      text: 'text-amber-700',
      tag: 'URGENT'
    };
    return { 
      border: 'border-blue-100', 
      shadow: 'hover:shadow-blue-100',
      bg: 'bg-blue-50', 
      accent: 'bg-blue-500', 
      text: 'text-blue-700',
      tag: 'STABLE'
    };
  };

  const styles = getSeverityStyles(patient.severity_score);

  if (compact) {
    return (
      <div 
        className={`relative bg-white border ${highlightColor ? 'border-indigo-400 shadow-sm ring-2 ring-indigo-50' : 'border-slate-100'} rounded-2xl p-4 flex items-center justify-between gap-4 w-full transition-all duration-300 group/card animate-in`}
        style={highlightColor ? { borderLeftColor: highlightColor, borderLeftWidth: '6px' } : { borderLeftColor: styles.accent, borderLeftWidth: '6px' }}
      >
        <div className="flex items-center gap-4 overflow-hidden">
          <div className={`w-10 h-10 rounded-xl ${styles.bg} ${styles.text} flex flex-col items-center justify-center shrink-0 border border-current transition-all group-hover/card:scale-105`}>
            <span className="text-[12px] font-black leading-none">{patient.severity_score}</span>
            <span className="text-[7px] font-bold uppercase mt-0.5 opacity-60">SCORE</span>
          </div>
          <div className="overflow-hidden">
            <h4 className="text-xs font-bold text-slate-900 truncate leading-tight">{patient.displayName}</h4>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-[9px] font-mono text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100 flex items-center gap-1">
                <Hash className="w-2.5 h-2.5" />{patient.patient_id}
              </span>
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{patient.age}Y_OLD</span>
            </div>
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="text-[10px] font-mono font-bold text-indigo-600/80">
            {new Date(patient.arrival_time).toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' })}
          </p>
          <p className="text-[8px] font-black text-slate-300 uppercase tracking-widest mt-1">LOG_TS</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`group relative bg-white border ${styles.border} rounded-3xl p-6 transition-all duration-300 hover:shadow-2xl ${styles.shadow} hover:-translate-y-2 overflow-hidden w-full sm:w-[320px] h-[190px] flex flex-col justify-between animate-in`}>
      <div className={`absolute top-0 left-0 w-2 h-full ${styles.accent}`} />
      <div className="flex justify-between items-start">
        <div className="flex flex-col gap-2">
           <div className="flex items-center gap-2">
              <span className={`text-[10px] font-black px-3 py-1 rounded-full ${styles.bg} ${styles.text} border ${styles.border}`}>
                {styles.tag}
              </span>
              <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                <Hash className="w-3 h-3" />
                {patient.patient_id}
              </span>
           </div>
           <h4 className="text-md font-bold text-slate-900 group-hover:text-indigo-600 transition-colors leading-tight line-clamp-2">
            {patient.displayName}
          </h4>
        </div>
        <div className="flex flex-col items-center justify-center min-w-[50px] bg-slate-50 rounded-2xl p-2 border border-slate-100">
          <span className={`text-2xl font-black ${styles.text} leading-none`}>
            {patient.severity_score}
          </span>
          <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest mt-1">VAL</span>
        </div>
      </div>
      
      <div className="flex items-center justify-between mt-4">
        <div className="flex items-center gap-5 text-slate-500">
          <div className="flex items-center gap-1.5">
            <Users className="w-4 h-4 text-slate-300" />
            <span className="text-[11px] font-bold">{patient.age}y</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-slate-300" />
            <span className="text-[11px] font-bold">
              {new Date(patient.arrival_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </div>
        {onProcess && (
          <button 
            onClick={onProcess}
            className="bg-slate-900 hover:bg-emerald-600 text-white px-5 py-2.5 rounded-xl text-[10px] font-black tracking-widest uppercase transition-all flex items-center gap-2 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0"
          >
            RESOLVE <ArrowRight className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
};

const IntakeModal: React.FC<{ 
  isOpen: boolean; 
  onClose: () => void; 
  onAdd: (data: { name: string; age: number; severity: number }) => void 
}> = ({ isOpen, onClose, onAdd }) => {
  const [formData, setFormData] = useState({ name: '', age: 30, severity: 5 });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    onAdd(formData);
    setFormData({ name: '', age: 30, severity: 5 });
    onClose();
  };

  const getSeverityTheme = (val: number) => {
    if (val >= 9) return 'text-rose-600';
    if (val >= 4) return 'text-amber-600';
    return 'text-blue-600';
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md transition-all duration-300">
      <div className="bg-white w-full max-w-lg rounded-[3rem] shadow-2xl overflow-hidden transform transition-all animate-in scale-100 border border-slate-200">
        <div className="px-10 py-8 border-b border-slate-100 flex items-center justify-between bg-white">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-indigo-50 rounded-2xl">
              <PlusCircle className="w-8 h-8 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">Admit Patient</h2>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">New Clinical Entry</p>
            </div>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-slate-100 rounded-2xl text-slate-400 transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-10 space-y-8">
          <div className="space-y-6">
            <div>
              <label className="block text-[11px] font-black text-slate-400 uppercase mb-3 tracking-[0.15em]">Full Name / Alias</label>
              <input 
                autoFocus
                type="text"
                required
                placeholder="e.g. John Doe"
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-md text-slate-900 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all placeholder-slate-300"
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
              />
            </div>

            <div className="grid grid-cols-2 gap-6">
               <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase mb-3 tracking-[0.15em]">Patient Age</label>
                <input 
                  type="number"
                  min="0"
                  max="120"
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-md text-slate-900 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none"
                  value={formData.age}
                  onChange={e => setFormData({...formData, age: parseInt(e.target.value) || 0})}
                />
              </div>
              <div className="flex items-end pb-1">
                 <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 w-full flex items-center gap-3">
                    <Info className="w-4 h-4 text-indigo-400" />
                    <span className="text-[10px] font-bold text-indigo-600 uppercase leading-tight">Used for Tie-breaking</span>
                 </div>
              </div>
            </div>

            <div className="pt-4">
              <div className="flex justify-between items-end mb-6">
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-[0.15em]">Severity Index</label>
                <div className="flex items-center gap-2">
                  <span className={`text-4xl font-black ${getSeverityTheme(formData.severity)}`}>{formData.severity}</span>
                  <span className="text-[12px] font-bold text-slate-300 uppercase">/ 10</span>
                </div>
              </div>
              <div className="relative h-3 w-full bg-slate-100 rounded-full mb-8">
                <input 
                  type="range"
                  min="1"
                  max="10"
                  step="1"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  value={formData.severity}
                  onChange={e => setFormData({...formData, severity: parseInt(e.target.value)})}
                />
                <div 
                  className={`absolute left-0 top-0 h-full rounded-full transition-all duration-300 shadow-sm ${formData.severity >= 9 ? 'bg-rose-500' : formData.severity >= 4 ? 'bg-amber-500' : 'bg-blue-500'}`}
                  style={{ width: `${(formData.severity / 10) * 100}%` }}
                />
              </div>
              <div className="flex justify-between px-2">
                <span className="text-[10px] font-black text-slate-400 uppercase">Low Prio</span>
                <span className="text-[10px] font-black text-slate-400 uppercase">Delayed</span>
                <span className="text-[10px] font-black text-slate-400 uppercase">Immediate</span>
              </div>
            </div>
          </div>

          <div className="flex gap-4 pt-4">
            <button 
              type="button"
              onClick={onClose}
              className="flex-1 px-8 py-5 rounded-[1.5rem] border border-slate-200 font-bold text-slate-600 hover:bg-slate-50 transition-all text-sm uppercase tracking-widest"
            >
              Cancel
            </button>
            <button 
              type="submit"
              className="flex-[2] bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-black py-5 rounded-[1.5rem] shadow-xl shadow-indigo-100 transition-all flex items-center justify-center gap-3 text-sm uppercase tracking-[0.15em]"
            >
              <UserCheck className="w-6 h-6" />
              Commit Admission
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const StabilityLabModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const [testPatients, setTestPatients] = useState<Patient[]>([]);
  const [sortedPatients, setSortedPatients] = useState<Patient[]>([]);
  const [selectedAlgo, setSelectedAlgo] = useState<AlgorithmType>(AlgorithmType.MERGE_SORT);
  const [isStabilityVerified, setIsStabilityVerified] = useState<boolean | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  if (!isOpen) return null;

  const generateTestData = () => {
    setIsProcessing(true);
    setTimeout(() => {
      const baseTime = Date.now();
      const data: Patient[] = [
        { patient_id: 501, displayName: 'Patient Alpha (A)', severity_score: 10, age: 45, arrival_time: baseTime, queue_type: QueueType.EMERGENCY },
        { patient_id: 502, displayName: 'Patient Alpha (B)', severity_score: 10, age: 45, arrival_time: baseTime + 1000, queue_type: QueueType.EMERGENCY },
        { patient_id: 503, displayName: 'Patient Alpha (C)', severity_score: 10, age: 45, arrival_time: baseTime + 2000, queue_type: QueueType.EMERGENCY },
        { patient_id: 504, displayName: 'Critical Trauma D', severity_score: 8, age: 60, arrival_time: baseTime + 3000, queue_type: QueueType.NORMAL },
        { patient_id: 505, displayName: 'Observation E', severity_score: 2, age: 20, arrival_time: baseTime + 4000, queue_type: QueueType.OBSERVATION },
        { patient_id: 506, displayName: 'Urgent Rival (F)', severity_score: 5, age: 35, arrival_time: baseTime + 5000, queue_type: QueueType.NORMAL },
        { patient_id: 507, displayName: 'Urgent Rival (G)', severity_score: 5, age: 35, arrival_time: baseTime + 6000, queue_type: QueueType.NORMAL },
      ];
      
      const shuffled = [...data].sort(() => Math.random() - 0.5);
      setTestPatients(shuffled);
      setSortedPatients([]);
      setIsStabilityVerified(null);
      setIsProcessing(false);
    }, 400);
  };

  const runAnalysis = () => {
    if (testPatients.length === 0) return;
    setIsProcessing(true);
    
    setTimeout(() => {
      let result: Patient[] = [];
      switch (selectedAlgo) {
        case AlgorithmType.MERGE_SORT:
          result = mergeSort(testPatients).sorted;
          break;
        case AlgorithmType.INSERTION_SORT:
          result = insertionSort(testPatients).sorted;
          break;
        case AlgorithmType.TIM_SORT:
          result = timSort(testPatients).sorted;
          break;
        case AlgorithmType.HEAP_SORT:
          const pq = new PriorityQueue();
          testPatients.forEach(p => pq.push(p));
          result = pq.getSortedList();
          break;
      }

      setSortedPatients(result);
      setIsStabilityVerified(verifyStability(testPatients, result));
      setIsProcessing(false);
    }, 600);
  };

  const verifyStability = (original: Patient[], sorted: Patient[]): boolean => {
    const getPriorityKey = (p: Patient) => `${p.severity_score}-${p.age}`;
    const sortedIdenticalGroups: Record<string, Patient[]> = {};
    
    sorted.forEach(p => {
      const key = getPriorityKey(p);
      if (!sortedIdenticalGroups[key]) sortedIdenticalGroups[key] = [];
      sortedIdenticalGroups[key].push(p);
    });

    for (const key in sortedIdenticalGroups) {
      const group = sortedIdenticalGroups[key];
      if (group.length > 1) {
        for (let i = 0; i < group.length - 1; i++) {
          if (group[i].arrival_time > group[i+1].arrival_time) return false;
        }
      }
    }
    return true;
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xl transition-all duration-500">
      <div className="bg-white w-full max-w-7xl rounded-[3.5rem] shadow-2xl overflow-hidden flex flex-col h-[90vh] border border-white/20">
        <div className="px-12 py-8 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
          <div className="flex items-center gap-6">
            <div className="p-4 bg-indigo-600 rounded-[1.5rem] shadow-xl shadow-indigo-100">
              <FlaskConical className="w-8 h-8 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">Stability Lab</h2>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em] mt-1.5">FIFO Preservation Diagnostic Tool</p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-4 hover:bg-slate-50 rounded-3xl text-slate-300 hover:text-slate-900 transition-all border border-transparent hover:border-slate-100"
          >
            <X className="w-8 h-8" />
          </button>
        </div>

        <div className="flex-1 overflow-hidden flex flex-col lg:flex-row bg-slate-50/20">
          <div className="w-full lg:w-96 border-r border-slate-100 bg-white p-10 space-y-10 overflow-y-auto shrink-0">
            <div className="space-y-8">
              <div className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100">
                <h3 className="text-[10px] font-black text-slate-400 uppercase mb-6 tracking-[0.2em] flex items-center gap-3">
                  <Cpu className="w-4 h-4 text-indigo-500" />
                  Kernel Algorithm
                </h3>
                <div className="space-y-2">
                  {[AlgorithmType.MERGE_SORT, AlgorithmType.TIM_SORT, AlgorithmType.INSERTION_SORT, AlgorithmType.HEAP_SORT].map(algo => (
                    <button
                      key={algo}
                      onClick={() => setSelectedAlgo(algo)}
                      className={`w-full px-5 py-4 rounded-2xl text-left text-[12px] font-bold transition-all border flex items-center justify-between group ${
                        selectedAlgo === algo 
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xl' 
                          : 'bg-white text-slate-500 border-slate-200 hover:border-indigo-200 hover:bg-indigo-50/30'
                      }`}
                    >
                      {algo}
                      <ChevronRight className={`w-4 h-4 transition-transform ${selectedAlgo === algo ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0'}`} />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <button 
                  onClick={generateTestData}
                  disabled={isProcessing}
                  className="w-full flex items-center justify-center gap-3 bg-slate-900 hover:bg-emerald-600 text-white font-black py-5 rounded-[1.5rem] text-[11px] uppercase tracking-widest shadow-2xl shadow-slate-200 transition-all disabled:opacity-50"
                >
                  <RefreshCw className={`w-5 h-5 ${isProcessing ? 'animate-spin' : ''}`} />
                  Reset Sample Data
                </button>
                <button 
                  onClick={runAnalysis}
                  disabled={testPatients.length === 0 || isProcessing}
                  className="w-full flex items-center justify-center gap-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 disabled:text-slate-300 text-white font-black py-5 rounded-[1.5rem] text-[11px] uppercase tracking-widest shadow-2xl shadow-indigo-100 transition-all"
                >
                  <Play className="w-5 h-5 fill-current" />
                  Execute Sort
                </button>
              </div>
            </div>

            {isStabilityVerified !== null && (
              <div className={`p-8 rounded-[2.5rem] border-2 transition-all animate-in zoom-in-95 ${isStabilityVerified ? 'bg-emerald-50 border-emerald-100 text-emerald-900' : 'bg-rose-50 border-rose-100 text-rose-900'}`}>
                <div className="flex items-center gap-4 mb-4">
                  <div className={`p-3 rounded-2xl ${isStabilityVerified ? 'bg-emerald-500 text-white shadow-emerald-200' : 'bg-rose-500 text-white shadow-rose-200'} shadow-lg`}>
                    {isStabilityVerified ? <CheckCircle2 className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
                  </div>
                  <div>
                    <h4 className="text-[12px] font-black uppercase tracking-widest">
                      {isStabilityVerified ? 'Verified Stable' : 'Stability Breach'}
                    </h4>
                    <p className="text-[9px] font-bold opacity-60 uppercase tracking-tighter">Diagnostic Result</p>
                  </div>
                </div>
                <p className="text-[11px] leading-relaxed font-bold opacity-80">
                  {isStabilityVerified 
                    ? 'The algorithm successfully preserved the arrival order of patients with identical clinical markers.' 
                    : 'Critical failure: The original arrival sequence was corrupted during sorting. Priority was misallocated.'}
                </p>
              </div>
            )}
          </div>

          <div className="flex-1 p-12 flex flex-col gap-10 overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 flex-1 relative z-10">
              <div className="flex flex-col gap-6 h-full">
                <div className="flex items-center justify-between px-3">
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Input Queue (Buffer)</h3>
                  <span className="text-[9px] font-mono text-slate-300 uppercase">RAW_ARRIVE</span>
                </div>
                <div className="flex-1 bg-white border border-slate-200 rounded-[2.5rem] p-6 space-y-3 overflow-y-auto shadow-sm">
                  {testPatients.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-200 opacity-40">
                      <Layers className="w-16 h-16 mb-6 stroke-1" />
                      <p className="text-[11px] font-black uppercase tracking-widest">Awaiting Simulation</p>
                    </div>
                  ) : (
                    testPatients.map((p) => (
                      <PatientCard key={p.patient_id} patient={p} compact highlightColor={p.displayName.includes('Alpha') ? '#6366f1' : p.displayName.includes('Rival') ? '#f59e0b' : ''} />
                    ))
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-6 h-full">
                <div className="flex items-center justify-between px-3">
                  <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em]">Post-Processor Array</h3>
                  <span className="text-[9px] font-mono text-indigo-400 bg-indigo-50 px-3 py-1 rounded-full">SORT_COMPLETE</span>
                </div>
                <div className={`flex-1 border-2 rounded-[2.5rem] p-6 space-y-3 overflow-y-auto transition-all duration-500 ${sortedPatients.length > 0 ? 'bg-indigo-50/20 border-indigo-100 shadow-inner' : 'bg-white border-slate-200 border-dashed'}`}>
                  {sortedPatients.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-200 py-20">
                      <Activity className="w-16 h-16 mb-6 stroke-1" />
                      <p className="text-[11px] font-black uppercase tracking-widest">Processor Standby</p>
                    </div>
                  ) : (
                    sortedPatients.map((p) => (
                      <PatientCard key={p.patient_id} patient={p} compact highlightColor={p.displayName.includes('Alpha') ? '#6366f1' : p.displayName.includes('Rival') ? '#f59e0b' : ''} />
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const StabilityDemo: React.FC<{ patients: Patient[] }> = ({ patients }) => {
  return (
    <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white mb-10 shadow-2xl relative overflow-hidden group">
      <div className="relative z-10">
        <div className="flex items-center gap-4 mb-5">
          <div className="p-2.5 bg-indigo-600 rounded-xl">
            <Layers className="w-5 h-5 text-white" />
          </div>
          <h3 className="text-[11px] font-black uppercase tracking-[0.3em] opacity-60">Architectural Context</h3>
        </div>
        <p className="text-[12px] font-medium leading-relaxed mb-6 text-slate-300">
          In clinical triage, <span className="text-white font-black">Stability</span> is non-negotiable. If two patients present with identical trauma scores, the system must prioritize the patient who arrived first (FIFO).
        </p>
        <div className="flex items-center gap-3 text-[11px] font-black bg-white/5 py-3 px-5 rounded-2xl w-fit border border-white/10 group-hover:bg-indigo-600 group-hover:border-indigo-500 transition-all duration-500">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          Deterministic Sort Kernel Active
        </div>
      </div>
      <FlaskConical className="absolute -bottom-8 -right-8 w-40 h-40 opacity-[0.03] -rotate-12 transition-all duration-1000 group-hover:rotate-0 group-hover:opacity-[0.08]" />
    </div>
  );
};

// --- MAIN APP COMPONENT ---

export default function App() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [nextId, setNextId] = useState(101);
  const [metrics, setMetrics] = useState<SortMetrics[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLabOpen, setIsLabOpen] = useState(false);

  const handleAddPatient = (data: { name: string; age: number; severity: number }) => {
    const getQueueType = (score: number): QueueType => {
      if (score >= 9) return QueueType.EMERGENCY;
      if (score >= 4) return QueueType.NORMAL;
      return QueueType.OBSERVATION;
    };

    const newPatient: Patient = {
      patient_id: nextId,
      displayName: data.name,
      severity_score: data.severity,
      age: data.age,
      arrival_time: Date.now(),
      queue_type: getQueueType(data.severity)
    };

    setPatients(prev => [...prev, newPatient]);
    setNextId(prev => prev + 1);
  };

  const removePatient = (id: number) => {
    setPatients(prev => prev.filter(p => p.patient_id !== id));
  };

  const queues = useMemo(() => {
    const emergencyList = patients.filter(p => p.queue_type === QueueType.EMERGENCY);
    const normalList = patients.filter(p => p.queue_type === QueueType.NORMAL);
    const observationList = patients.filter(p => p.queue_type === QueueType.OBSERVATION);

    const pq = new PriorityQueue();
    emergencyList.forEach(p => pq.push(p));
    const sortedEmergency = pq.getSortedList();

    let sortedNormal: Patient[] = [];
    if (normalList.length > 0) {
      const result = normalList.length < 10 ? insertionSort(normalList) : timSort(normalList);
      sortedNormal = result.sorted;
    }

    const sortedObservation = mergeSort(observationList).sorted;

    return {
      emergency: sortedEmergency,
      normal: sortedNormal,
      observation: sortedObservation
    };
  }, [patients]);

  useEffect(() => {
    if (patients.length === 0) {
      setMetrics([]);
      return;
    }
    const m1 = mergeSort(patients);
    const m2 = insertionSort(patients);
    const m3 = timSort(patients);
    setMetrics([m1.metrics, m2.metrics, m3.metrics]);
  }, [patients]);

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc]">
      <Header />
      
      <IntakeModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onAdd={handleAddPatient} 
      />
      
      <StabilityLabModal 
        isOpen={isLabOpen} 
        onClose={() => setIsLabOpen(false)} 
      />

      <PerformanceMetrics 
        total={patients.length} 
        emergency={queues.emergency.length} 
        normal={queues.normal.length} 
        observation={queues.observation.length} 
      />

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-0 overflow-hidden">
        {/* SIDEBAR */}
        <section className="lg:col-span-3 border-r border-slate-200 bg-white p-10 overflow-y-auto hidden lg:block">
          <div className="sticky top-0 space-y-10">
            <button 
              onClick={() => setIsModalOpen(true)}
              className="w-full bg-slate-900 hover:bg-indigo-600 text-white font-black py-6 rounded-[2rem] shadow-2xl shadow-slate-200 transition-all flex items-center justify-center gap-4 group"
            >
              <PlusCircle className="w-6 h-6 group-hover:rotate-90 transition-transform duration-500" />
              <span className="text-md uppercase tracking-widest">Admit Patient</span>
            </button>

            <button 
              onClick={() => setIsLabOpen(true)}
              className="w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-black py-4 rounded-[1.5rem] transition-all flex items-center justify-center gap-3 border border-indigo-100 group"
            >
              <FlaskConical className="w-5 h-5 group-hover:scale-110 transition-transform" />
              <span className="text-[11px] uppercase tracking-[0.15em]">Algorithm Lab</span>
            </button>

            <div>
              <h3 className="text-[11px] font-black text-slate-400 uppercase mb-6 tracking-[0.2em] flex items-center gap-3">
                <Info className="w-4 h-4 text-emerald-500" />
                Admission Logic
              </h3>
              <div className="space-y-4">
                {[
                  { label: 'Emergency (9-10)', sub: 'Immediate', color: 'bg-rose-500' },
                  { label: 'Urgent (4-8)', sub: 'Delayed Care', color: 'bg-amber-500' },
                  { label: 'Stable (1-3)', sub: 'Observational', color: 'bg-blue-500' }
                ].map((item, i) => (
                  <div key={i} className="p-5 bg-slate-50 rounded-[1.5rem] border border-slate-100 flex items-center gap-4">
                    <div className={`w-3.5 h-3.5 rounded-full ${item.color} ring-4 ring-white shadow-sm`} />
                    <div>
                      <p className="text-[11px] font-black text-slate-800 uppercase tracking-tighter">{item.label}</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{item.sub}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* MAIN LANES */}
        <section className="lg:col-span-6 p-10 overflow-y-auto bg-slate-50/40">
          <div className="flex items-center justify-between mb-12">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-white shadow-sm rounded-2xl border border-slate-100">
                <LayoutDashboard className="text-slate-900 w-6 h-6" />
              </div>
              <div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">System Triage</h2>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em] mt-1">Live Clinical Prioritization</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-10">
            {/* EMERGENCY LANE */}
            <div className="bg-white border border-slate-200 rounded-[3rem] p-8 shadow-sm">
              <div className="flex items-center justify-between mb-8 px-2">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-rose-50 rounded-2xl border border-rose-100">
                    <ShieldAlert className="w-6 h-6 text-rose-600" />
                  </div>
                  <h3 className="text-lg font-black text-slate-800 uppercase tracking-widest">Emergency</h3>
                </div>
                <span className="bg-rose-500 text-white text-[11px] font-black px-4 py-1.5 rounded-full shadow-lg shadow-rose-100">{queues.emergency.length} ACTIVE</span>
              </div>
              <div className="flex flex-wrap gap-5 min-h-[160px]">
                {queues.emergency.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center grayscale opacity-10 py-12 border-2 border-dashed border-slate-200 rounded-[2rem]">
                    <Activity className="w-12 h-12 mb-3" />
                    <p className="text-[11px] font-black uppercase tracking-widest">Station Empty</p>
                  </div>
                ) : (
                  queues.emergency.map(p => (
                    <PatientCard key={p.patient_id} patient={p} onProcess={() => removePatient(p.patient_id)} />
                  ))
                )}
              </div>
            </div>

            {/* URGENT LANE */}
            <div className="bg-white border border-slate-200 rounded-[3rem] p-8 shadow-sm">
              <div className="flex items-center justify-between mb-8 px-2">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-amber-50 rounded-2xl border border-amber-100">
                    <Activity className="w-6 h-6 text-amber-600" />
                  </div>
                  <h3 className="text-lg font-black text-slate-800 uppercase tracking-widest">Urgent</h3>
                </div>
                <span className="bg-amber-500 text-white text-[11px] font-black px-4 py-1.5 rounded-full shadow-lg shadow-amber-100">{queues.normal.length} ACTIVE</span>
              </div>
              <div className="flex flex-wrap gap-5 min-h-[160px]">
                {queues.normal.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center grayscale opacity-10 py-12 border-2 border-dashed border-slate-200 rounded-[2rem]">
                    <Users className="w-12 h-12 mb-3" />
                    <p className="text-[11px] font-black uppercase tracking-widest">Station Empty</p>
                  </div>
                ) : (
                  queues.normal.map(p => (
                    <PatientCard key={p.patient_id} patient={p} onProcess={() => removePatient(p.patient_id)} />
                  ))
                )}
              </div>
            </div>

            {/* STABLE LANE */}
            <div className="bg-white border border-slate-200 rounded-[3rem] p-8 shadow-sm">
              <div className="flex items-center justify-between mb-8 px-2">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-blue-50 rounded-2xl border border-blue-100">
                    <Clock className="w-6 h-6 text-blue-600" />
                  </div>
                  <h3 className="text-lg font-black text-slate-800 uppercase tracking-widest">Observation</h3>
                </div>
                <span className="bg-blue-500 text-white text-[11px] font-black px-4 py-1.5 rounded-full shadow-lg shadow-blue-100">{queues.observation.length} ACTIVE</span>
              </div>
              <div className="flex flex-wrap gap-5 min-h-[160px]">
                {queues.observation.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center grayscale opacity-10 py-12 border-2 border-dashed border-slate-200 rounded-[2rem]">
                    <Info className="w-12 h-12 mb-3" />
                    <p className="text-[11px] font-black uppercase tracking-widest">Station Empty</p>
                  </div>
                ) : (
                  queues.observation.map(p => (
                    <PatientCard key={p.patient_id} patient={p} onProcess={() => removePatient(p.patient_id)} />
                  ))
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ANALYTICS */}
        <section className="lg:col-span-3 border-l border-slate-200 bg-white p-10 overflow-y-auto">
          <div className="flex items-center gap-4 mb-10">
            <div className="p-3 bg-indigo-50 rounded-2xl">
              <BarChart3 className="text-indigo-600 w-6 h-6" />
            </div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Intelligence</h2>
          </div>

          <StabilityDemo patients={patients} />

          <div className="space-y-10">
            {patients.length > 0 && (
              <div className="bg-slate-50 p-8 rounded-[2.5rem] border border-slate-200">
                <h3 className="text-[11px] font-black text-slate-400 uppercase mb-8 flex items-center gap-3">
                  <Database className="w-4 h-4" />
                  Algorithm Efficiency
                </h3>
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={metrics}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="algorithm" hide />
                      <YAxis hide />
                      <Tooltip 
                        cursor={{fill: 'rgba(0,0,0,0.02)'}}
                        contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 20px 50px rgba(0,0,0,0.1)', fontSize: '10px', fontWeight: '900' }}
                      />
                      <Bar dataKey="comparisons" radius={[6, 6, 0, 0]} barSize={40}>
                        {metrics.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={index === 0 ? '#6366f1' : index === 1 ? '#0f172a' : '#10b981'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-3 gap-3 mt-8">
                   {metrics.map((m, i) => (
                     <div key={i} className="text-center">
                       <p className="text-[8px] font-black uppercase text-slate-300 truncate tracking-widest mb-1">{m.algorithm.split(' ')[0]}</p>
                       <p className="text-[14px] font-black text-slate-800">{m.comparisons}</p>
                     </div>
                   ))}
                </div>
              </div>
            )}

            <div className="rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-sm">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-100">
                    <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Logic Model</th>
                    <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Stable</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {[
                    { name: 'Merge Sort', stable: true },
                    { name: 'Heap Sort', stable: false },
                    { name: 'Tim Sort', stable: true },
                    { name: 'Insertion', stable: true }
                  ].map((row, i) => (
                    <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-5 text-[11px] font-bold text-slate-700">{row.name}</td>
                      <td className={`px-6 py-5 text-[10px] font-black text-center ${row.stable ? 'text-emerald-500' : 'text-rose-400'}`}>
                        {row.stable ? 'YES' : 'NO'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-slate-900 text-slate-500 py-6 px-10 flex justify-between items-center text-[10px] font-black tracking-[0.3em] uppercase">
        <div className="flex items-center gap-10">
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.5)]" />
            Core Engine Secure
          </div>
          <div className="hidden sm:flex items-center gap-3">
             <span className="w-2 h-2 rounded-full bg-indigo-500" />
             Queue Buffer Synchronized
          </div>
        </div>
        <div className="flex items-center gap-3">
           <Activity className="w-4 h-4 text-emerald-600" />
           ER_v2.0_DEPLOYED
        </div>
      </footer>
    </div>
  );
}
