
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
  LayoutDashboard
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

// --- HELPER COMPONENTS ---

const Header: React.FC = () => (
  <header className="bg-white border-b border-slate-200 px-6 py-4 sticky top-0 z-50 flex items-center justify-between">
    <div className="flex items-center gap-3">
      <div className="bg-teal-600 p-2.5 rounded-xl shadow-lg shadow-teal-100">
        <Activity className="text-white w-5 h-5" />
      </div>
      <div>
        <h1 className="text-lg font-bold text-slate-900 tracking-tight leading-none">ER Triage Engine</h1>
        <p className="text-[10px] text-slate-400 font-bold mt-1 uppercase tracking-[0.1em]">Clinical Sorting System v2.0</p>
      </div>
    </div>
    <div className="flex items-center gap-4">
      <div className="hidden sm:flex items-center gap-2 bg-slate-50 px-4 py-2 rounded-full border border-slate-100">
        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Live System Sync</span>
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
    { label: 'Total Admissions', value: total, icon: Users, color: 'text-slate-600', bg: 'bg-slate-50', border: 'border-slate-100' },
    { label: 'Emergency (P1)', value: emergency, icon: ShieldAlert, color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-100' },
    { label: 'Urgent (P2)', value: normal, icon: Activity, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100' },
    { label: 'Observation (P3)', value: observation, icon: Clock, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100' },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 px-8 pt-8 shrink-0">
      {cards.map((card, idx) => (
        <div 
          key={idx} 
          className={`${card.bg} border ${card.border} rounded-3xl p-5 flex items-center justify-between shadow-sm transition-all duration-300 hover:shadow-md hover:-translate-y-0.5`}
        >
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">{card.label}</span>
            <span className={`text-2xl font-black ${card.color} tracking-tight`}>{card.value}</span>
          </div>
          <div className={`p-3 rounded-2xl bg-white shadow-sm border ${card.border}`}>
            <card.icon className={`w-5 h-5 ${card.color}`} />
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
      border: 'border-red-200', 
      shadow: 'hover:shadow-red-100',
      bg: 'bg-red-50/50', 
      accent: 'bg-red-500', 
      text: 'text-red-700',
      tag: 'CRITICAL'
    };
    if (score >= 4) return { 
      border: 'border-amber-200', 
      shadow: 'hover:shadow-amber-100',
      bg: 'bg-amber-50/50', 
      accent: 'bg-amber-500', 
      text: 'text-amber-700',
      tag: 'URGENT'
    };
    return { 
      border: 'border-blue-200', 
      shadow: 'hover:shadow-blue-100',
      bg: 'bg-blue-50/50', 
      accent: 'bg-blue-500', 
      text: 'text-blue-700',
      tag: 'STABLE'
    };
  };

  const styles = getSeverityStyles(patient.severity_score);

  if (compact) {
    return (
      <div 
        className={`relative bg-white border ${highlightColor ? 'border-indigo-400 shadow-sm ring-1 ring-indigo-100' : 'border-slate-100'} rounded-xl p-3 flex items-center justify-between gap-3 w-full transition-all duration-300 group/card`}
        style={highlightColor ? { borderLeftColor: highlightColor, borderLeftWidth: '4px' } : { borderLeftColor: styles.accent, borderLeftWidth: '4px' }}
      >
        <div className="flex items-center gap-3 overflow-hidden">
          <div className={`w-9 h-9 rounded-lg ${styles.bg} ${styles.text} flex flex-col items-center justify-center shrink-0 border border-current opacity-80 group-hover/card:opacity-100 transition-opacity`}>
            <span className="text-[10px] font-black leading-none">{patient.severity_score}</span>
            <span className="text-[6px] font-bold uppercase mt-0.5 opacity-60">SCR</span>
          </div>
          <div className="overflow-hidden">
            <h4 className="text-[11px] font-bold text-slate-900 truncate leading-tight">{patient.displayName}</h4>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[8px] font-mono text-slate-400 bg-slate-50 px-1 rounded flex items-center gap-0.5">
                <Hash className="w-2 h-2" />{patient.patient_id}
              </span>
              <span className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter">{patient.age}y</span>
            </div>
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="text-[9px] font-mono font-bold text-indigo-600/70">
            {new Date(patient.arrival_time).toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' })}
          </p>
          <p className="text-[7px] font-black text-slate-300 uppercase tracking-widest leading-none mt-1">TS_MARK</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`group relative bg-white border ${styles.border} rounded-2xl p-4 transition-all duration-300 hover:shadow-xl ${styles.shadow} hover:-translate-y-1 overflow-hidden w-full sm:w-[280px] h-[160px] flex flex-col justify-between`}>
      <div className={`absolute top-0 left-0 w-1.5 h-full ${styles.accent} opacity-80`} />
      <div>
        <div className="flex justify-between items-center mb-2 pl-2">
          <div className="flex items-center gap-2">
            <span className={`text-[9px] font-black px-2 py-0.5 rounded-md ${styles.bg} ${styles.text} border ${styles.border}`}>
              {styles.tag}
            </span>
            <span className="text-[9px] font-mono text-slate-400 flex items-center gap-0.5">
              <Hash className="w-2.5 h-2.5" />
              {patient.patient_id}
            </span>
          </div>
        </div>
        <div className="flex justify-between items-start pl-2">
          <div className="flex-1 pr-2">
            <h4 className="text-sm font-bold text-slate-900 group-hover:text-teal-600 transition-colors leading-tight line-clamp-2">
              {patient.displayName}
            </h4>
          </div>
          <div className="flex flex-col items-center justify-center min-w-[40px] border-l border-slate-100 pl-3">
            <span className={`text-xl font-black ${styles.text} leading-none`}>
              {patient.severity_score}
            </span>
            <span className="text-[7px] font-black text-slate-300 uppercase tracking-widest mt-0.5">SCORE</span>
          </div>
        </div>
      </div>
      <div>
        <div className="pl-2 flex items-center gap-4 text-slate-500 mb-1">
          <div className="flex items-center gap-1">
            <Users className="w-3 h-3 text-slate-300" />
            <span className="text-[10px] font-bold">{patient.age}y</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3 text-slate-300" />
            <span className="text-[10px] font-bold">
              {new Date(patient.arrival_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </div>
        {onProcess && (
          <button 
            onClick={onProcess}
            className="w-full mt-2 bg-slate-900 hover:bg-teal-600 text-white py-1.5 rounded-lg text-[9px] font-black tracking-widest uppercase transition-all flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0"
          >
            Process <ArrowRight className="w-2.5 h-2.5" />
          </button>
        )}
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
        { patient_id: 505, displayName: 'Stable Observation E', severity_score: 2, age: 20, arrival_time: baseTime + 4000, queue_type: QueueType.OBSERVATION },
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

  const getGroupColor = (p: Patient) => {
    const key = `${p.severity_score}-${p.age}`;
    if (key === '10-45') return '#6366f1'; 
    if (key === '5-35') return '#f59e0b'; 
    return '';
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-md transition-all animate-in fade-in duration-300">
      <div className="bg-white w-full max-w-6xl rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col h-[92vh] border border-slate-200">
        
        {/* Header Section */}
        <div className="px-10 py-7 border-b border-slate-100 flex items-center justify-between bg-white/80 backdrop-blur-md z-10 shrink-0">
          <div className="flex items-center gap-5">
            <div className="p-3.5 bg-indigo-600 rounded-2xl shadow-xl shadow-indigo-100">
              <FlaskConical className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-slate-900 tracking-tight">Sorting Stability Lab</h2>
                <span className="bg-indigo-50 text-indigo-600 text-[8px] font-black px-2 py-0.5 rounded border border-indigo-100 uppercase tracking-widest">Diagnostic Mode</span>
              </div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Verifying FIFO Determinism in Triage Logic</p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-3 hover:bg-slate-50 rounded-2xl text-slate-300 hover:text-slate-900 transition-all border border-transparent hover:border-slate-100"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-hidden flex flex-col lg:flex-row bg-slate-50/30">
          
          {/* LEFT PANEL: Controls */}
          <div className="w-full lg:w-80 border-r border-slate-100 bg-white p-8 space-y-8 overflow-y-auto shrink-0">
            <div className="space-y-6">
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100">
                <h3 className="text-[10px] font-black text-slate-400 uppercase mb-4 tracking-[0.15em] flex items-center gap-2">
                  <Cpu className="w-3.5 h-3.5 text-indigo-500" />
                  Algorithm Selection
                </h3>
                <div className="space-y-1.5">
                  {[AlgorithmType.MERGE_SORT, AlgorithmType.TIM_SORT, AlgorithmType.INSERTION_SORT, AlgorithmType.HEAP_SORT].map(algo => (
                    <button
                      key={algo}
                      onClick={() => setSelectedAlgo(algo)}
                      className={`w-full px-4 py-3 rounded-xl text-left text-[11px] font-bold transition-all border flex items-center justify-between group ${
                        selectedAlgo === algo 
                          ? 'bg-slate-900 text-white border-slate-900 shadow-lg' 
                          : 'bg-white text-slate-500 border-slate-200 hover:border-indigo-200 hover:bg-indigo-50/30'
                      }`}
                    >
                      {algo}
                      <ChevronRight className={`w-3 h-3 transition-transform ${selectedAlgo === algo ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0'}`} />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <button 
                  onClick={generateTestData}
                  disabled={isProcessing}
                  className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-teal-600 text-white font-black py-4 rounded-2xl text-[10px] uppercase tracking-widest shadow-xl shadow-slate-200 transition-all active:scale-[0.98] disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${isProcessing ? 'animate-spin' : ''}`} />
                  Generate Data Set
                </button>
                <button 
                  onClick={runAnalysis}
                  disabled={testPatients.length === 0 || isProcessing}
                  className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 disabled:text-slate-300 text-white font-black py-4 rounded-2xl text-[10px] uppercase tracking-widest shadow-xl shadow-indigo-100 transition-all active:scale-[0.98] disabled:shadow-none"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Run Stability Test
                </button>
              </div>
            </div>

            {isStabilityVerified !== null && (
              <div className={`p-6 rounded-[2rem] border-2 transition-all animate-in zoom-in-95 duration-500 ${isStabilityVerified ? 'bg-emerald-50 border-emerald-100 text-emerald-900' : 'bg-rose-50 border-rose-100 text-rose-900'}`}>
                <div className="flex items-center gap-3 mb-3">
                  <div className={`p-2 rounded-xl ${isStabilityVerified ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}`}>
                    {isStabilityVerified ? <CheckCircle2 className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
                  </div>
                  <h4 className="text-xs font-black uppercase tracking-widest">
                    {isStabilityVerified ? 'STABLE' : 'UNSTABLE'}
                  </h4>
                </div>
                <p className="text-[10px] leading-relaxed font-bold opacity-80">
                  {isStabilityVerified 
                    ? 'Engine successfully maintained FIFO arrival order for identical priorities.' 
                    : 'Relative order was corrupted during processing. Not recommended for triage.'}
                </p>
              </div>
            )}
          </div>

          {/* RIGHT PANEL: Laboratory Comparison View */}
          <div className="flex-1 p-10 flex flex-col gap-8 relative overflow-hidden">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.03] pointer-events-none">
              <FlaskConical className="w-96 h-96" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 flex-1 relative z-10">
              
              {/* BEFORE: Input Data */}
              <div className="flex flex-col gap-5 h-full">
                <div className="flex items-center justify-between px-2 shrink-0">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-slate-300" />
                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Initial Input (Shuffled)</h3>
                  </div>
                  <span className="text-[9px] font-mono text-slate-300">RAW_BUFFER</span>
                </div>
                <div className="flex-1 bg-white border border-slate-200 rounded-[2rem] p-5 space-y-2.5 overflow-y-auto shadow-sm">
                  {testPatients.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-300 opacity-60 italic">
                      <Layers className="w-12 h-12 mb-4 stroke-1" />
                      <p className="text-[10px] font-bold uppercase tracking-widest">Awaiting Buffer Fill</p>
                    </div>
                  ) : (
                    testPatients.map((p) => (
                      <PatientCard key={p.patient_id} patient={p} compact highlightColor={getGroupColor(p)} />
                    ))
                  )}
                </div>
              </div>

              {/* ENGINE CENTER INDICATOR (Visual Only) */}
              <div className="hidden lg:flex absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 bg-white rounded-full border border-slate-100 shadow-xl items-center justify-center z-20">
                <ArrowRight className="w-6 h-6 text-indigo-400" />
              </div>

              {/* AFTER: Engine Output */}
              <div className="flex flex-col gap-5 h-full">
                <div className="flex items-center justify-between px-2 shrink-0">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                    <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">Engine Processed</h3>
                  </div>
                  <span className="text-[9px] font-mono text-indigo-400 bg-indigo-50 px-2 py-0.5 rounded">SORTED_SYNC</span>
                </div>
                <div className={`flex-1 border-2 rounded-[2rem] p-5 space-y-2.5 overflow-y-auto transition-all duration-500 ${sortedPatients.length > 0 ? 'bg-indigo-50/20 border-indigo-100 shadow-inner' : 'bg-white border-slate-200 border-dashed'}`}>
                  {sortedPatients.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-200 py-20">
                      <Activity className="w-12 h-12 mb-4 stroke-1" />
                      <p className="text-[10px] font-bold uppercase tracking-widest">Engine Idle</p>
                    </div>
                  ) : (
                    sortedPatients.map((p) => (
                      <PatientCard key={p.patient_id} patient={p} compact highlightColor={getGroupColor(p)} />
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Legend / Footer */}
        <div className="px-10 py-5 bg-slate-900 text-slate-400 shrink-0 flex items-center justify-between z-10">
           <div className="flex items-center gap-8">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]" />
                <span className="text-[9px] font-black uppercase tracking-wider">Identical Group Alpha</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]" />
                <span className="text-[9px] font-black uppercase tracking-wider">Identical Group Beta</span>
              </div>
           </div>
           <div className="flex items-center gap-2 text-[8px] font-black tracking-[0.2em] uppercase opacity-40">
              <ShieldAlert className="w-3 h-3" />
              FIFO Compliance Required for Accreditation
           </div>
        </div>
      </div>
    </div>
  );
};

// --- ADDITIONAL COMPONENTS ---

/**
 * StabilityDemo Component: Visual context for sorting stability in clinical settings.
 */
const StabilityDemo: React.FC<{ patients: Patient[] }> = ({ patients }) => {
  return (
    <div className="bg-slate-900 rounded-[2rem] p-7 text-white mb-8 shadow-2xl shadow-slate-200 relative overflow-hidden group">
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-indigo-600 rounded-lg">
            <Layers className="w-4 h-4 text-white" />
          </div>
          <h3 className="text-[10px] font-black uppercase tracking-[0.25em] opacity-60">System Context</h3>
        </div>
        <p className="text-[11px] font-bold leading-relaxed mb-5 text-slate-300">
          Triage systems mandate <span className="text-white">Stability</span>. For patients with matching clinical markers, the system must honor the <span className="text-indigo-400">First-In-First-Out</span> principle.
        </p>
        <div className="flex items-center gap-2 text-[10px] font-black bg-white/5 py-2.5 px-4 rounded-xl w-fit border border-white/10 group-hover:bg-indigo-600 group-hover:border-indigo-500 transition-all cursor-default">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          Deterministic Processor Active
        </div>
      </div>
      <FlaskConical className="absolute -bottom-6 -right-6 w-32 h-32 opacity-[0.03] -rotate-12 group-hover:rotate-0 group-hover:opacity-[0.07] transition-all duration-700" />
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

  // Classification Logic
  const getQueueType = (score: number): QueueType => {
    if (score >= 9) return QueueType.EMERGENCY;
    if (score >= 4) return QueueType.NORMAL;
    return QueueType.OBSERVATION;
  };

  const handleAddPatient = (data: { name: string; age: number; severity: number }) => {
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

  // Queue Processing
  const queues = useMemo(() => {
    const emergencyList = patients.filter(p => p.queue_type === QueueType.EMERGENCY);
    const normalList = patients.filter(p => p.queue_type === QueueType.NORMAL);
    const observationList = patients.filter(p => p.queue_type === QueueType.OBSERVATION);

    // Emergency: Priority Queue
    const pq = new PriorityQueue();
    emergencyList.forEach(p => pq.push(p));
    const sortedEmergency = pq.getSortedList();

    // Normal: Batch Sorting
    let sortedNormal: Patient[] = [];
    if (normalList.length > 0) {
      const result = normalList.length < 10 ? insertionSort(normalList) : timSort(normalList);
      sortedNormal = result.sorted;
    }

    // Observation: Simple Merge Sort
    const sortedObservation = mergeSort(observationList).sorted;

    return {
      emergency: sortedEmergency,
      normal: sortedNormal,
      observation: sortedObservation
    };
  }, [patients]);

  // Handle Metrics Recording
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
    <div className="min-h-screen flex flex-col bg-slate-50/50">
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
        
        {/* LEFT: Dashboard Control */}
        <section className="lg:col-span-3 border-r border-slate-200 bg-white p-8 overflow-y-auto">
          <div className="sticky top-0">
            <button 
              onClick={() => setIsModalOpen(true)}
              className="w-full bg-slate-900 hover:bg-teal-600 text-white font-bold py-6 rounded-[2rem] shadow-2xl shadow-slate-200 transition-all flex items-center justify-center gap-3 mb-6 group"
            >
              <PlusCircle className="w-6 h-6 group-hover:rotate-90 transition-transform duration-300" />
              <span className="text-lg">Admit Patient</span>
            </button>

            <button 
              onClick={() => setIsLabOpen(true)}
              className="w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold py-4 rounded-[1.5rem] transition-all flex items-center justify-center gap-3 mb-10 border border-indigo-100 group"
            >
              <FlaskConical className="w-5 h-5 group-hover:scale-110 transition-transform" />
              <span className="text-sm">Stability Lab</span>
            </button>

            <div className="space-y-8">
              <div>
                <h3 className="text-[11px] font-black text-slate-400 uppercase mb-4 tracking-[0.15em] flex items-center gap-2">
                  <Info className="w-3.5 h-3.5 text-teal-500" />
                  Clinical Thresholds
                </h3>
                <div className="space-y-4">
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center gap-4">
                    <div className="w-3 h-3 rounded-full bg-red-500 shadow-sm" />
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase">Emergency (9-10)</p>
                      <p className="text-[11px] font-bold text-slate-700">Immediate Care</p>
                    </div>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center gap-4">
                    <div className="w-3 h-3 rounded-full bg-amber-500 shadow-sm" />
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase">Urgent (4-8)</p>
                      <p className="text-[11px] font-bold text-slate-700">Delayed Care</p>
                    </div>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center gap-4">
                    <div className="w-3 h-3 rounded-full bg-blue-500 shadow-sm" />
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase">Stable (1-3)</p>
                      <p className="text-[11px] font-bold text-slate-700">Routine Check</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6 bg-teal-600 rounded-[2rem] shadow-xl shadow-teal-100 text-white overflow-hidden relative">
                 <div className="relative z-10">
                   <h3 className="text-[10px] font-black uppercase opacity-60 tracking-[0.1em] mb-1">Queue Health</h3>
                   <div className="flex items-baseline gap-2">
                      <span className="text-5xl font-black tracking-tighter">{patients.length}</span>
                      <span className="text-[10px] font-bold opacity-60 uppercase tracking-widest">In Lane</span>
                   </div>
                 </div>
                 <Activity className="absolute -bottom-4 -right-4 w-24 h-24 opacity-10 rotate-12" />
              </div>
            </div>
          </div>
        </section>

        {/* CENTER: Clinical Lanes (Redesigned as Rows) */}
        <section className="lg:col-span-6 p-8 overflow-y-auto bg-slate-50/30">
          <div className="flex items-center justify-between mb-10">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white shadow-sm rounded-xl">
                <LayoutDashboard className="text-slate-900 w-5 h-5" />
              </div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">Active Triage</h2>
            </div>
            <div className="flex items-center gap-3">
               <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest bg-white px-4 py-2 rounded-full border border-slate-200/50 shadow-sm">Real-Time Processing</span>
            </div>
          </div>

          <div className="flex flex-col gap-10">
            {/* Lane 1: Emergency Row */}
            <div className="bg-red-50/30 border border-red-100 rounded-[2.5rem] p-6">
              <div className="flex items-center justify-between mb-6 px-2">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-red-100 rounded-xl">
                    <ShieldAlert className="w-5 h-5 text-red-600" />
                  </div>
                  <h3 className="text-lg font-black text-red-700 uppercase tracking-widest">Emergency</h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black text-red-400 uppercase tracking-widest">Priority 1 Queue</span>
                  <span className="bg-red-500 text-white text-[10px] font-black px-3 py-1 rounded-full shadow-lg shadow-red-200">{queues.emergency.length}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-4 min-h-[160px]">
                {queues.emergency.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center grayscale opacity-10 py-10">
                    <Activity className="w-10 h-10 mb-2" />
                    <p className="text-[10px] font-black uppercase tracking-widest text-center">No Priority 1 Cases</p>
                  </div>
                ) : (
                  queues.emergency.map(p => (
                    <PatientCard key={p.patient_id} patient={p} onProcess={() => removePatient(p.patient_id)} />
                  ))
                )}
              </div>
            </div>

            {/* Lane 2: Urgent Row */}
            <div className="bg-amber-50/30 border border-amber-100 rounded-[2.5rem] p-6">
              <div className="flex items-center justify-between mb-6 px-2">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-amber-100 rounded-xl">
                    <Activity className="w-5 h-5 text-amber-600" />
                  </div>
                  <h3 className="text-lg font-black text-amber-700 uppercase tracking-widest">Urgent</h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest">Priority 2 Queue</span>
                  <span className="bg-amber-500 text-white text-[10px] font-black px-3 py-1 rounded-full shadow-lg shadow-amber-200">{queues.normal.length}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-4 min-h-[160px]">
                {queues.normal.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center grayscale opacity-10 py-10">
                    <Users className="w-10 h-10 mb-2" />
                    <p className="text-[10px] font-black uppercase tracking-widest text-center">Urgent Lane Station Clear</p>
                  </div>
                ) : (
                  queues.normal.map(p => (
                    <PatientCard key={p.patient_id} patient={p} onProcess={() => removePatient(p.patient_id)} />
                  ))
                )}
              </div>
            </div>

            {/* Lane 3: Stable Row */}
            <div className="bg-blue-50/30 border border-blue-100 rounded-[2.5rem] p-6">
              <div className="flex items-center justify-between mb-6 px-2">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 rounded-xl">
                    <Clock className="w-5 h-5 text-blue-600" />
                  </div>
                  <h3 className="text-lg font-black text-blue-700 uppercase tracking-widest">Stable</h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Priority 3 Queue</span>
                  <span className="bg-blue-500 text-white text-[10px] font-black px-3 py-1 rounded-full shadow-lg shadow-blue-200">{queues.observation.length}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-4 min-h-[160px]">
                {queues.observation.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center grayscale opacity-10 py-10">
                    <Info className="w-10 h-10 mb-2" />
                    <p className="text-[10px] font-black uppercase tracking-widest text-center">Stable Observation Clear</p>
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

        {/* RIGHT: Analytical Insights */}
        <section className="lg:col-span-3 border-l border-slate-200 bg-white p-8 overflow-y-auto min-w-0">
          <div className="flex items-center gap-3 mb-10">
            <div className="p-2 bg-indigo-50 rounded-xl">
              <BarChart3 className="text-indigo-600 w-5 h-5" />
            </div>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">Intelligence</h2>
          </div>

          <StabilityDemo patients={patients} />

          <div className="space-y-10">
            {patients.length > 0 && (
              <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-200 min-w-0">
                <h3 className="text-[11px] font-black text-slate-400 uppercase mb-6 flex items-center gap-2">
                  <Database className="w-3.5 h-3.5" />
                  Algo Load Bench
                </h3>
                <div className="h-40 w-full relative min-w-0">
                  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <BarChart data={metrics}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="algorithm" hide />
                      <YAxis hide />
                      <Tooltip 
                        cursor={{fill: 'rgba(0,0,0,0.02)'}}
                        contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 40px rgba(0,0,0,0.05)', fontSize: '9px', fontWeight: '900' }}
                      />
                      <Bar dataKey="comparisons" radius={[4, 4, 0, 0]} barSize={32}>
                        {metrics.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={index === 0 ? '#0d9488' : index === 1 ? '#6366f1' : '#f59e0b'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-6">
                   {metrics.map((m, i) => (
                     <div key={i} className="text-center overflow-hidden">
                       <p className="text-[7px] font-black uppercase text-slate-300 truncate tracking-widest mb-1">{m.algorithm.split(' ')[0]}</p>
                       <p className="text-[12px] font-black text-slate-800">{m.comparisons}</p>
                     </div>
                   ))}
                </div>
              </div>
            )}

            <div className="overflow-hidden rounded-[2rem] border border-slate-100 shadow-sm">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80">
                    <th className="px-5 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Logic</th>
                    <th className="px-5 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest text-center">Stable</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  <tr>
                    <td className="px-5 py-4 text-[10px] font-bold text-slate-700">Merge Sort</td>
                    <td className="px-5 py-4 text-[10px] text-emerald-600 font-black text-center">YES</td>
                  </tr>
                  <tr>
                    <td className="px-5 py-4 text-[10px] font-bold text-slate-700">Heap Sort</td>
                    <td className="px-5 py-4 text-[10px] text-red-400 font-black text-center">NO</td>
                  </tr>
                   <tr>
                    <td className="px-5 py-4 text-[10px] font-bold text-slate-700">Tim Sort</td>
                    <td className="px-5 py-4 text-[10px] text-emerald-600 font-black text-center">YES</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-slate-900 text-slate-500 py-4 px-8 border-t border-slate-800 flex justify-between items-center text-[8px] font-black tracking-[0.25em] uppercase">
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]" />
            Core Processor Live
          </div>
          <div className="hidden sm:flex items-center gap-2">
             <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
             FIFO Buffer Sync
          </div>
        </div>
        <div className="flex items-center gap-2">
           <Activity className="w-3 h-3 text-teal-600" />
           ER Engine 2.0
        </div>
      </footer>
    </div>
  );
}

const IntakeModal: React.FC<{ 
  isOpen: boolean; 
  onClose: () => void; 
  onAdd: (data: { name: string; age: number; severity: number }) => void 
}> = ({ isOpen, onClose, onAdd }) => {
  const [formData, setFormData] = useState({ name: '', age: 30, severity: 5 });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;
    onAdd(formData);
    setFormData({ name: '', age: 30, severity: 5 });
    onClose();
  };

  const getSeverityTheme = (val: number) => {
    if (val >= 9) return 'text-red-600';
    if (val >= 4) return 'text-amber-600';
    return 'text-blue-600';
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm transition-all duration-300">
      <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl shadow-slate-900/40 overflow-hidden transform transition-all animate-in fade-in zoom-in duration-300">
        <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-white">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-teal-50 rounded-2xl">
              <PlusCircle className="w-6 h-6 text-teal-600" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">New Admission</h2>
          </div>
          <button onClick={onClose} className="p-2.5 hover:bg-slate-100 rounded-2xl text-slate-400 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div className="space-y-5">
            <div>
              <label className="block text-[11px] font-black text-slate-400 uppercase mb-2.5 tracking-[0.1em]">Patient Identity</label>
              <input 
                autoFocus
                type="text"
                required
                placeholder="Full Name"
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 text-sm text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition-all"
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
              />
            </div>

            <div>
              <label className="block text-[11px] font-black text-slate-400 uppercase mb-2.5 tracking-[0.1em]">Age Reference</label>
              <input 
                type="number"
                min="0"
                max="120"
                required
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 text-sm text-slate-900 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                value={formData.age}
                onChange={e => setFormData({...formData, age: parseInt(e.target.value) || 0})}
              />
            </div>

            <div className="pt-2">
              <div className="flex justify-between items-end mb-4">
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-[0.1em]">Severity Rating</label>
                <div className="flex items-center gap-1.5">
                  <span className={`text-3xl font-black ${getSeverityTheme(formData.severity)}`}>{formData.severity}</span>
                  <span className="text-[10px] font-bold text-slate-300 uppercase">/ 10</span>
                </div>
              </div>
              <div className="relative h-2 w-full bg-slate-100 rounded-full mb-6">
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
                  className={`absolute left-0 top-0 h-full rounded-full transition-all duration-300 ${formData.severity >= 9 ? 'bg-red-500' : formData.severity >= 4 ? 'bg-amber-500' : 'bg-blue-500'}`}
                  style={{ width: `${(formData.severity / 10) * 100}%` }}
                />
              </div>
              <div className="flex justify-between px-1">
                <span className="text-[9px] font-black text-slate-300 uppercase tracking-tighter">Minor</span>
                <span className="text-[9px] font-black text-slate-300 uppercase tracking-tighter">Urgent</span>
                <span className="text-[9px] font-black text-slate-300 uppercase tracking-tighter">Critical</span>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 rounded-2xl p-4 flex gap-4 border border-slate-100">
            <div className="p-2 bg-white rounded-xl shadow-sm h-fit">
              <AlertCircle className="w-4 h-4 text-slate-400" />
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Admission logic will automatically calculate priority weights and allocate patient to the corresponding clinical queue.
            </p>
          </div>

          <div className="flex gap-4 pt-2">
            <button 
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-4 rounded-2xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50 transition-all text-sm"
            >
              Cancel
            </button>
            <button 
              type="submit"
              className="flex-[1.5] bg-teal-600 hover:bg-teal-700 active:scale-[0.98] text-white font-bold py-4 rounded-2xl shadow-lg shadow-teal-200 transition-all flex items-center justify-center gap-2 text-sm"
            >
              <UserCheck className="w-5 h-5" />
              Complete Admission
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
