import React, { useState, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useAttendance } from '../../context/AttendanceContext';
import { useTasks } from '../../context/TaskContext';
import LiveShiftDuration from '../attendance/LiveShiftDuration';
import { Link } from 'react-router-dom';
import {
  Laptop,
  Palette,
  Clock,
  CheckCircle2,
  CalendarCheck2,
  CheckSquare,
  Plus,
  FileText,
  Layers,
  ExternalLink,
  Link2,
  Sun,
  CalendarOff,
  ArrowUpRight,
} from 'lucide-react';

const getISTGreeting = () => {
  const hour = parseInt(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      hourCycle: 'h23',
      hour: 'numeric',
    }).format(new Date()),
    10
  );
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
};

export const EmployeeDashboardView = ({ onOpenPunchModal }) => {
  const { currentUser } = useAuth();
  const { todayRecord, hasPunchedIn, hasPunchedOut, isOnLeave } = useAttendance();
  const { accessibleTasks, createTask, toggleTaskStatus } = useTasks();

  const [filterStatus, setFilterStatus] = useState('ALL');
  const [quickTaskTitle, setQuickTaskTitle] = useState('');
  const [quickPriority, setQuickPriority] = useState('Medium');
  const [quickDeliverableUrl, setQuickDeliverableUrl] = useState('');
  const [showAddBox, setShowAddBox] = useState(false);

  const myTasks = Array.isArray(accessibleTasks) ? accessibleTasks : [];
  const greeting = useMemo(() => getISTGreeting(), []);
  const todayIST = useMemo(
    () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date()),
    []
  );

  const handleAddQuickTask = async (e) => {
    e.preventDefault();
    if (!quickTaskTitle.trim()) return;

    const res = await createTask({
      title: quickTaskTitle.trim(),
      priority: quickPriority,
      assignedTo: currentUser?._id,
      assignedToName: currentUser?.name,
      dueDate: todayIST,
      deliverableUrl: quickDeliverableUrl.trim() || undefined,
    });

    if (res.success) {
      setQuickTaskTitle('');
      setQuickDeliverableUrl('');
      setShowAddBox(false);
    }
  };

  const { pendingCount, inProgressCount, completedCount, sprintPct, filteredTasks } = useMemo(() => {
    let pending = 0;
    let inProg = 0;
    let done = 0;
    const list = [];

    for (const t of myTasks) {
      if (t.status === 'Pending') pending++;
      else if (t.status === 'In Progress') inProg++;
      else if (t.status === 'Completed') done++;
      if (filterStatus === 'ALL' || t.status === filterStatus) list.push(t);
    }

    return {
      pendingCount: pending,
      inProgressCount: inProg,
      completedCount: done,
      sprintPct: myTasks.length > 0 ? Math.round((done / myTasks.length) * 100) : 0,
      filteredTasks: list,
    };
  }, [myTasks, filterStatus]);

  const isDesigner =
    currentUser?.department?.toLowerCase().includes('design') ||
    currentUser?.designation?.toLowerCase().includes('designer');

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* IT Specialist Profile Hero Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#060E28] via-brand-navy to-[#183896] p-5 sm:p-7 text-white shadow-brand-lg border border-white/10">
        <div
          className="absolute -right-20 -top-20 w-96 h-96 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(41,119,253,0.32) 0%, transparent 70%)' }}
        />
        <div
          className="absolute left-1/3 -bottom-24 w-72 h-72 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(168,85,247,0.22) 0%, transparent 70%)' }}
        />

        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold text-blue-100">
                {isDesigner ? (
                  <Palette className="w-3.5 h-3.5 text-purple-300" />
                ) : (
                  <Laptop className="w-3.5 h-3.5 text-brand-accent" />
                )}
                <span>{currentUser?.department || 'IT Solutions Engineering'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-[11px] font-bold text-emerald-200">
                <span>{sprintPct}% Sprint Done</span>
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              {greeting}, {currentUser?.name}
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/80 max-w-xl leading-relaxed">
              <strong className="text-white">{currentUser?.designation || 'IT Specialist'}</strong> &bull; Manage your sprint deliverables, log shift hours, and submit daily EOD reports.
            </p>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={onOpenPunchModal}
              className={`flex-1 sm:flex-initial justify-center px-5 py-3 rounded-xl font-bold text-xs flex items-center gap-2 transition-all active:scale-95 shadow-brand ${
                isOnLeave
                  ? 'bg-purple-600 text-white hover:bg-purple-700'
                  : hasPunchedOut
                  ? 'bg-slate-700 text-white hover:bg-slate-600'
                  : hasPunchedIn
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  : 'bg-brand-accent hover:bg-brand-accent-hover text-white animate-pulse'
              }`}
            >
              {isOnLeave ? <CalendarOff className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
              <span>
                {isOnLeave ? (
                  'On Leave Today'
                ) : hasPunchedOut ? (
                  'Shift Completed'
                ) : hasPunchedIn ? (
                  <>
                    Punched In (<LiveShiftDuration format="hm" />)
                  </>
                ) : (
                  'Punch In Shift'
                )}
              </span>
            </button>

            <Link
              to="/tasks"
              className="px-4 py-3 rounded-xl font-bold text-xs bg-white/10 hover:bg-white/20 text-white border border-white/15 flex items-center gap-1.5 transition-all"
            >
              <CheckSquare className="w-4 h-4 text-blue-300" />
              <span>Task Board</span>
            </Link>

            <Link
              to="/attendance"
              className="px-4 py-3 rounded-xl font-bold text-xs bg-white/10 hover:bg-white/20 text-white border border-white/15 flex items-center gap-1.5 transition-all"
            >
              <CalendarCheck2 className="w-4 h-4 text-emerald-300" />
              <span>Attendance</span>
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {/* In-Progress */}
        <div className="group bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-sm hover:shadow-brand transition-all relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-brand-accent to-sky-400" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">In Progress</span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-brand-accent flex items-center justify-center border border-blue-100">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl sm:text-3xl font-black text-slate-900">{inProgressCount}</p>
            <p className="text-[11px] text-brand-accent font-semibold mt-1">Active sprint work</p>
          </div>
        </div>

        {/* Backlog */}
        <div className="group bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-sm hover:shadow-brand transition-all relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 to-orange-400" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Backlog</span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl sm:text-3xl font-black text-amber-700">{pendingCount}</p>
            <p className="text-[11px] text-amber-600 font-semibold mt-1">Pending pickup</p>
          </div>
        </div>

        {/* Completed */}
        <div className="group bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-sm hover:shadow-brand transition-all relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-400" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Completed</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 space-y-1.5">
            <div className="flex items-baseline gap-2">
              <p className="text-2xl sm:text-3xl font-black text-emerald-700">{completedCount}</p>
              <span className="text-[11px] font-bold text-emerald-600">{sprintPct}%</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${sprintPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Shift Clock */}
        <div
          onClick={onOpenPunchModal}
          className="bg-gradient-to-br from-slate-900 to-brand-navy rounded-2xl p-4 sm:p-5 text-white shadow-brand flex flex-col justify-between cursor-pointer hover:ring-2 hover:ring-brand-accent/60 transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-blue-200/80 uppercase tracking-wider">Shift Timer</span>
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                isOnLeave
                  ? 'bg-purple-500/20 text-purple-300'
                  : hasPunchedIn
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-amber-500/20 text-amber-300'
              }`}
            >
              <CalendarCheck2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-xl sm:text-2xl font-mono font-black text-white truncate">
              <LiveShiftDuration format={isOnLeave ? 'hms' : hasPunchedOut ? 'hms-short' : 'hms'} />
            </p>
            <div className="flex items-center justify-between mt-1">
              <span
                className={`text-[11px] font-semibold ${
                  isOnLeave ? 'text-purple-300' : hasPunchedIn ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {isOnLeave ? 'On Leave' : hasPunchedOut ? 'Completed' : hasPunchedIn ? 'Active Shift' : 'Punch In'}
              </span>
              <span className="text-[10px] text-blue-200 font-bold group-hover:underline">Clock &rarr;</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Assigned Sprint Deliverables */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-900">
                My Assigned Sprint Deliverables ({myTasks.length})
              </h3>
              <p className="text-xs text-slate-500">Click any task card to cycle status (Pending &rarr; In Progress &rarr; Completed)</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-xl bg-slate-100 p-1 text-[11px] font-semibold">
                {['ALL', 'In Progress', 'Pending', 'Completed'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setFilterStatus(tab)}
                    className={`px-2.5 py-1 rounded-lg transition-all ${
                      filterStatus === tab
                        ? 'bg-white text-brand-navy shadow-xs font-bold'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setShowAddBox(!showAddBox)}
                className="px-3 py-1.5 rounded-xl bg-brand-navy text-white text-xs font-bold flex items-center gap-1 hover:bg-brand-navy-light shadow-xs transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New</span>
              </button>
            </div>
          </div>

          {/* Quick Add Deliverable Form */}
          {showAddBox && (
            <form
              onSubmit={handleAddQuickTask}
              className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200 space-y-3 animate-in fade-in duration-150"
            >
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  required
                  placeholder="Enter new task or deliverable title..."
                  value={quickTaskTitle}
                  onChange={(e) => setQuickTaskTitle(e.target.value)}
                  className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-accent/30 focus:border-brand-accent bg-white"
                />
                <select
                  value={quickPriority}
                  onChange={(e) => setQuickPriority(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white font-semibold"
                >
                  <option value="Urgent">Urgent</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="url"
                  placeholder="Deliverable URL: GitHub PR / Figma Link / Staging Demo (optional)"
                  value={quickDeliverableUrl}
                  onChange={(e) => setQuickDeliverableUrl(e.target.value)}
                  className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-brand-accent hover:bg-brand-accent-hover text-white shadow-xs"
                >
                  Add Deliverable
                </button>
              </div>
            </form>
          )}

          {/* Tasks List */}
          <div className="space-y-2.5">
            {filteredTasks.length > 0 ? (
              filteredTasks.map((task) => {
                const dueDateFormatted = task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'Today';
                const isOverdue =
                  task.status !== 'Completed' &&
                  task.dueDate &&
                  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(task.dueDate)) <
                    todayIST;

                return (
                  <div
                    key={task._id}
                    onClick={() => toggleTaskStatus(task._id)}
                    className={`p-4 rounded-2xl border border-l-4 transition-all flex items-center justify-between gap-3 cursor-pointer group ${
                      task.status === 'Completed'
                        ? 'bg-emerald-50/40 border-emerald-200 border-l-emerald-500'
                        : task.status === 'In Progress'
                        ? 'bg-blue-50/40 border-blue-200 border-l-brand-accent hover:border-brand-accent'
                        : 'bg-slate-50/80 border-slate-200 border-l-slate-400 hover:bg-slate-100/70'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                          task.status === 'Completed'
                            ? 'bg-emerald-500 text-white'
                            : task.status === 'In Progress'
                            ? 'bg-brand-accent text-white'
                            : 'border-2 border-slate-300 group-hover:border-slate-400 bg-white'
                        }`}
                      >
                        {task.status === 'Completed' && <CheckCircle2 className="w-4 h-4" />}
                        {task.status === 'In Progress' && <span className="w-2 h-2 rounded-full bg-white animate-pulse" />}
                      </div>

                      <div className="min-w-0">
                        <p
                          className={`text-xs sm:text-sm font-bold truncate ${
                            task.status === 'Completed' ? 'text-slate-500 line-through' : 'text-slate-900'
                          }`}
                        >
                          {task.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-slate-500">
                          <span
                            className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                              task.priority === 'Urgent'
                                ? 'bg-rose-100 text-rose-700'
                                : task.priority === 'High'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {task.priority}
                          </span>
                          <span className={isOverdue ? 'text-rose-600 font-bold' : ''}>
                            Due: {dueDateFormatted}
                          </span>
                          {task.deliverableUrl && (
                            <a
                              href={
                                task.deliverableUrl.startsWith('http')
                                  ? task.deliverableUrl
                                  : `https://${task.deliverableUrl}`
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-brand-accent hover:underline bg-white px-2 py-0.5 rounded-md border border-blue-200"
                            >
                              <Link2 className="w-3 h-3" />
                              <span>Work Link</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0 ${
                        task.status === 'Completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : task.status === 'In Progress'
                          ? 'bg-blue-100 text-brand-accent'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {task.status}
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="py-10 text-center text-xs text-slate-400">
                <p className="font-semibold text-slate-600">No tasks under this filter.</p>
                <p className="text-[11px] mt-1">Click &ldquo;New&rdquo; above to add a deliverable.</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Col: EOD Daily Summary & Shift Policy */}
        <div className="space-y-6">
          {/* Today's Daily Summary */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-brand-accent flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Today&apos;s Daily Summary</h3>
                  <p className="text-[11px] text-slate-400">End-of-day shift log</p>
                </div>
              </div>
            </div>

            {todayRecord?.workSummary ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase text-emerald-700">Submitted Report</span>
                  <span className="text-[10px] font-semibold text-emerald-600">
                    {todayRecord.punchOut
                      ? `Out at ${new Date(todayRecord.punchOut).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}`
                      : 'Shift Log'}
                  </span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed font-medium">{todayRecord.workSummary}</p>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isOnLeave
                    ? 'You are marked On Leave today. Enjoy your time off!'
                    : hasPunchedIn
                    ? 'Your shift is active! Punch out at the end of the day to submit your EOD deliverables summary.'
                    : 'Punch in to start your shift and track today’s working hours.'}
                </p>
                {!isOnLeave && (
                  <button
                    onClick={onOpenPunchModal}
                    className="w-full py-2.5 px-3 rounded-xl text-xs font-bold bg-brand-navy hover:bg-brand-navy-light text-white shadow-xs flex items-center justify-center gap-2 transition-all active:scale-95"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>{hasPunchedIn ? 'Check Out & Submit EOD' : 'Punch In Now'}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Shift Schedule & Quick Workspace Links */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-3.5">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <Sun className="w-4 h-4 text-amber-500" />
              <h3 className="font-bold text-sm text-slate-900">Shift Rules &amp; Quick Access</h3>
            </div>
            <div className="text-xs text-slate-600 space-y-2">
              <div className="p-2.5 rounded-xl bg-blue-50/60 border border-blue-100 flex items-center justify-between">
                <span className="font-semibold text-slate-700">Office Shift</span>
                <span className="font-mono text-[11px] font-bold text-brand-navy">10:00 AM – 5:30 PM</span>
              </div>
              <div className="p-2.5 rounded-xl bg-amber-50/60 border border-amber-100 flex items-center justify-between">
                <span className="font-semibold text-slate-700">Late Cutoff</span>
                <span className="font-mono text-[11px] font-bold text-amber-700">After 11:30 AM</span>
              </div>
              <div className="pt-2 flex flex-col gap-1.5">
                <Link
                  to="/tasks"
                  className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/70 flex items-center justify-between font-semibold text-slate-700 transition-colors"
                >
                  <span>Full Kanban Task Board</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-brand-accent" />
                </Link>
                <Link
                  to="/followups"
                  className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/70 flex items-center justify-between font-semibold text-slate-700 transition-colors"
                >
                  <span>Client Follow-up Space</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-brand-accent" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployeeDashboardView;
