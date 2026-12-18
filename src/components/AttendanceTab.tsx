import { useState, useMemo, useEffect } from 'react';
import { AttendanceStatus, AppData } from '../types';
import {
  Calendar,
  RefreshCw,
  Trash2,
  Check,
  UserCheck,
  Search,
  Lock,
  BookText,
  Save,
  Clock,
  History,
} from 'lucide-react';
import CuteIllustration from './CuteIllustration';
import CuteStudentAvatar from './CuteStudentAvatar';

interface AttendanceTabProps {
  appData: AppData;
  isAdmin: boolean;
  isLoggedIn: boolean;
  onUpdateAttendance: (classId: string, date: string, studentId: string, status: AttendanceStatus) => void;
  onSetAllPresent: (classId: string, date: string) => void;
  onResetAttendance: (classId: string, date: string) => void;
  onDeleteAttendance: (classId: string, date: string) => void;
  onSaveTeachingNote: (classId: string, date: string, note: string) => void;
  addToast: (message: string, type: 'success' | 'error') => void;
}

const STATUSES: {
  value: AttendanceStatus;
  label: string;
  short: string;
  color: string;
  bg: string;
  border: string;
  text: string;
}[] = [
  {
    value: 'PRESENT',
    label: 'มา',
    short: '✓',
    color: 'bg-emerald-500 shadow-sm shadow-emerald-200',
    bg: 'bg-emerald-50/80 hover:bg-emerald-100',
    border: 'border-emerald-200',
    text: 'text-emerald-700',
  },
  {
    value: 'LATE',
    label: 'สาย',
    short: 'ส',
    color: 'bg-amber-500 shadow-sm shadow-amber-200',
    bg: 'bg-amber-50/80 hover:bg-amber-100',
    border: 'border-amber-200',
    text: 'text-amber-700',
  },
  {
    value: 'LEAVE',
    label: 'ลา',
    short: 'ล',
    color: 'bg-sky-500 shadow-sm shadow-sky-200',
    bg: 'bg-sky-50/80 hover:bg-sky-100',
    border: 'border-sky-200',
    text: 'text-sky-700',
  },
  {
    value: 'SICK',
    label: 'ป่วย',
    short: 'ป',
    color: 'bg-indigo-500 shadow-sm shadow-indigo-200',
    bg: 'bg-indigo-50/80 hover:bg-indigo-100',
    border: 'border-indigo-200',
    text: 'text-indigo-700',
  },
  {
    value: 'ABSENT',
    label: 'ขาด',
    short: '✕',
    color: 'bg-rose-500 shadow-sm shadow-rose-200',
    bg: 'bg-rose-50/80 hover:bg-rose-100',
    border: 'border-rose-200',
    text: 'text-rose-700',
  },
];

export default function AttendanceTab({
  appData,
  isAdmin,
  onUpdateAttendance,
  onSetAllPresent,
  onResetAttendance,
  onDeleteAttendance,
  onSaveTeachingNote,
  addToast,
}: AttendanceTabProps) {
  const [selectedClassId, setSelectedClassId] = useState<string>(appData.classrooms[0]?.id || '');
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const d = new Date();
    const tzOffset = d.getTimezoneOffset() * 60000;
    return new Date(Date.now() - tzOffset).toISOString().slice(0, 10);
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [noteDraft, setNoteDraft] = useState('');
  const [showNoteHistory, setShowNoteHistory] = useState(false);

  // Custom confirmation state
  const [confirmActionType, setConfirmActionType] = useState<'RESET' | 'DELETE' | null>(null);

  if (selectedClassId === '' && appData.classrooms.length > 0) {
    setSelectedClassId(appData.classrooms[0].id);
  }

  const activeClassroom = useMemo(() => {
    return appData.classrooms.find(c => c.id === selectedClassId);
  }, [appData.classrooms, selectedClassId]);

  const classStudents = useMemo(() => {
    return appData.students
      .filter(s => s.classId === selectedClassId)
      .sort((a, b) => a.no - b.no);
  }, [appData.students, selectedClassId]);

  const filteredStudents = useMemo(() => {
    return classStudents.filter(
      s =>
        s.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.no.toString().includes(searchQuery)
    );
  }, [classStudents, searchQuery]);

  const attendanceMap = useMemo(() => {
    const map: Record<string, AttendanceStatus> = {};
    appData.attendance
      .filter(a => a.classId === selectedClassId && a.date === selectedDate)
      .forEach(record => {
        map[record.studentId] = record.status;
      });
    return map;
  }, [appData.attendance, selectedClassId, selectedDate]);

  const summary = useMemo(() => {
    const counts = { PRESENT: 0, LATE: 0, LEAVE: 0, SICK: 0, ABSENT: 0, NOT_CHECKED: 0 };
    classStudents.forEach(s => {
      const status = attendanceMap[s.id];
      if (status) {
        counts[status]++;
      } else {
        counts.NOT_CHECKED++;
      }
    });
    return counts;
  }, [classStudents, attendanceMap]);

  const currentTeachingNote = useMemo(() => {
    return (appData.teachingNotes || []).find(
      n => n.classId === selectedClassId && n.date === selectedDate
    );
  }, [appData.teachingNotes, selectedClassId, selectedDate]);

  const classTeachingNotes = useMemo(() => {
    return (appData.teachingNotes || [])
      .filter(n => n.classId === selectedClassId && n.note.trim() !== '')
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [appData.teachingNotes, selectedClassId]);

  useEffect(() => {
    setNoteDraft(currentTeachingNote?.note || '');
  }, [currentTeachingNote, selectedClassId, selectedDate]);

  const hasUnsavedNote = noteDraft.trim() !== (currentTeachingNote?.note || '').trim();

  const handleSaveNoteSubmit = () => {
    if (!isAdmin) {
      addToast('สิทธิ์ผู้ใช้งานทั่วไป (User): ดูข้อมูลได้อย่างเดียว ไม่สามารถบันทึกหลังสอนได้', 'error');
      return;
    }
    if (!selectedClassId) {
      addToast('กรุณาเลือกชั้นเรียนก่อนบันทึก', 'error');
      return;
    }
    onSaveTeachingNote(selectedClassId, selectedDate, noteDraft);
  };

  const handleClearNote = () => {
    if (!isAdmin) {
      addToast('สิทธิ์ผู้ใช้งานทั่วไป (User): ดูข้อมูลได้อย่างเดียว ไม่สามารถลบบันทึกหลังสอนได้', 'error');
      return;
    }
    setNoteDraft('');
    if (currentTeachingNote) {
      onSaveTeachingNote(selectedClassId, selectedDate, '');
    }
  };

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    if (!isAdmin) {
      addToast('สิทธิ์ผู้ใช้งานทั่วไป (User): ดูข้อมูลได้อย่างเดียว ไม่สามารถเช็คชื่อหรือแก้ไขข้อมูลได้', 'error');
      return;
    }
    onUpdateAttendance(selectedClassId, selectedDate, studentId, status);
  };

  const handleSetAllPresent = () => {
    if (!isAdmin) {
      addToast('สิทธิ์ผู้ใช้งานทั่วไป (User): ดูข้อมูลได้อย่างเดียว ไม่สามารถเช็คชื่อได้', 'error');
      return;
    }
    if (classStudents.length === 0) {
      addToast('ไม่มีนักเรียนในชั้นเรียนนี้', 'error');
      return;
    }
    onSetAllPresent(selectedClassId, selectedDate);
    addToast('เช็คชื่อเป็น "มาเรียน" สำหรับทุกคนสำเร็จ', 'success');
  };

  const handleResetToday = () => {
    if (!isAdmin) {
      addToast('เฉพาะผู้ดูแลระบบ (Admin) เท่านั้นที่สามารถรีเซ็ตข้อมูลได้', 'error');
      return;
    }
    if (classStudents.length === 0) return;
    setConfirmActionType('RESET');
  };

  const handleDeleteToday = () => {
    if (!isAdmin) {
      addToast('เฉพาะผู้ดูแลระบบ (Admin) เท่านั้นที่สามารถลบข้อมูลได้', 'error');
      return;
    }
    if (classStudents.length === 0) return;
    setConfirmActionType('DELETE');
  };

  return (
    <div className="space-y-5 font-sans">
      {/* Selector bar */}
      <div className="bg-white kids-card border border-emerald-100 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-[16px] overflow-hidden border border-emerald-100 shrink-0 shadow-2xs">
            <CuteIllustration variant="attendance" className="w-full h-full" />
          </div>
          <div className="space-y-0.5">
            <span className="block text-xs font-bold text-emerald-600">เช็คชื่อรายวัน</span>
            <h2 className="text-lg sm:text-xl font-display font-bold text-slate-800">
              สมุดลงเวลาเข้าเรียน
            </h2>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          {/* Select class */}
          <div className="w-full sm:w-64">
            <select
              value={selectedClassId}
              onChange={e => {
                setSelectedClassId(e.target.value);
                setSearchQuery('');
              }}
              className="kids-input w-full px-4 py-2.5 border border-sky-200 text-sm focus:outline-none focus:border-emerald-400 focus:ring-3 focus:ring-emerald-100 bg-sky-50/40 font-semibold text-slate-700 cursor-pointer"
            >
              {appData.classrooms.map(c => (
                <option key={c.id} value={c.id}>
                  {c.subjectName} ({c.roomName})
                </option>
              ))}
            </select>
          </div>

          {/* Date Picker */}
          <div className="w-full sm:w-48 relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-emerald-500">
              <Calendar className="w-4 h-4" />
            </span>
            <input
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className="kids-input w-full pl-10 pr-4 py-2.5 border border-sky-200 text-sm focus:outline-none focus:border-emerald-400 focus:ring-3 focus:ring-emerald-100 bg-sky-50/40 font-semibold text-slate-700 cursor-pointer"
            />
          </div>
        </div>
      </div>

      {appData.classrooms.length === 0 ? (
        <div className="bg-white kids-card border border-sky-100 p-10 text-center space-y-4">
          <div className="w-36 h-36 rounded-[20px] overflow-hidden border border-sky-100 mx-auto shadow-sm">
            <CuteIllustration variant="backpack" className="w-full h-full" />
          </div>
          <p className="text-rose-500 text-sm font-semibold">
            กรุณาเพิ่มชั้นเรียนในเมนู "ชั้นเรียน" ก่อนเริ่มเช็คชื่อ
          </p>
        </div>
      ) : classStudents.length === 0 ? (
        <div className="bg-white kids-card border border-sky-100 p-10 text-center space-y-4">
          <div className="w-36 h-36 rounded-[20px] overflow-hidden border border-sky-100 mx-auto shadow-sm">
            <CuteIllustration variant="backpack" className="w-full h-full" />
          </div>
          <p className="text-slate-600 text-sm font-semibold">
            ห้องเรียนนี้ยังไม่มีรายชื่อนักเรียน กรุณาเพิ่มรายชื่อในเมนู "นักเรียน" ก่อน
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 items-start">
          {/* Real-time Summary Panel */}
          <div className="lg:col-span-1 space-y-5">
            <div className="bg-white kids-card border border-emerald-100 p-5 space-y-4">
              <h3 className="text-base font-display font-bold text-slate-800 border-b border-slate-100 pb-3 flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-emerald-500" />
                  <span>สรุปวันนี้</span>
                </span>
                <span className="text-xs font-semibold text-slate-500 tabular-nums">
                  {classStudents.length} คน
                </span>
              </h3>

              <div className="grid grid-cols-2 lg:grid-cols-1 gap-2.5">
                <div className="flex items-center justify-between text-xs bg-emerald-50/80 p-3 rounded-[14px] border border-emerald-100">
                  <span className="font-bold text-emerald-800">มาเรียน</span>
                  <span className="font-bold text-emerald-800 text-sm tabular-nums">{summary.PRESENT} คน</span>
                </div>

                <div className="flex items-center justify-between text-xs bg-amber-50/80 p-3 rounded-[14px] border border-amber-100">
                  <span className="font-bold text-amber-800">สาย</span>
                  <span className="font-bold text-amber-800 text-sm tabular-nums">{summary.LATE} คน</span>
                </div>

                <div className="flex items-center justify-between text-xs bg-sky-50/80 p-3 rounded-[14px] border border-sky-100">
                  <span className="font-bold text-sky-800">ลา</span>
                  <span className="font-bold text-sky-800 text-sm tabular-nums">{summary.LEAVE} คน</span>
                </div>

                <div className="flex items-center justify-between text-xs bg-indigo-50/80 p-3 rounded-[14px] border border-indigo-100">
                  <span className="font-bold text-indigo-800">ป่วย</span>
                  <span className="font-bold text-indigo-800 text-sm tabular-nums">{summary.SICK} คน</span>
                </div>

                <div className="flex items-center justify-between text-xs bg-rose-50/80 p-3 rounded-[14px] border border-rose-100">
                  <span className="font-bold text-rose-800">ขาด</span>
                  <span className="font-bold text-rose-800 text-sm tabular-nums">{summary.ABSENT} คน</span>
                </div>

                <div className="flex items-center justify-between text-xs bg-slate-50 p-3 rounded-[14px] border border-slate-200/80">
                  <span className="font-semibold text-slate-600">ยังไม่เช็ค</span>
                  <span className="font-bold text-slate-700 text-sm tabular-nums">{summary.NOT_CHECKED} คน</span>
                </div>
              </div>

              {/* Quick operations */}
              {isAdmin ? (
                <div className="border-t border-slate-100 pt-4 space-y-2.5">
                  <button
                    onClick={handleSetAllPresent}
                    className="kids-btn w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-bold px-4 text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm shadow-emerald-200 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>มาทั้งหมดวันนี้</span>
                  </button>
                  <div className="grid grid-cols-2 lg:grid-cols-1 gap-2.5">
                    <button
                      onClick={handleResetToday}
                      className="kids-btn w-full bg-white hover:bg-amber-50 border border-amber-200 text-amber-800 font-semibold px-3 text-xs flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-amber-600" />
                      <span>รีเซ็ตวันนี้</span>
                    </button>
                    <button
                      onClick={handleDeleteToday}
                      className="kids-btn w-full bg-white hover:bg-rose-50 border border-rose-200 text-rose-700 font-semibold px-3 text-xs flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                      <span>ลบวันนี้ออก</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="border-t border-slate-100 pt-4">
                  <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-[14px] text-center space-y-1">
                    <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-amber-800">
                      <Lock className="w-3.5 h-3.5 text-amber-600" />
                      <span>โหมดดูข้อมูล</span>
                    </div>
                    <p className="text-[11px] text-amber-700/90 font-medium leading-relaxed">
                      สิทธิ์ทั่วไป (User) ดูข้อมูลการเข้าเรียนได้อย่างเดียว
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Student attendance list + Post-teaching log */}
          <div className="lg:col-span-3 space-y-5">
            <div className="bg-white kids-card border border-sky-100 p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                <div>
                  <h3 className="text-base sm:text-lg font-display font-bold text-slate-800">
                    รายชื่อนักเรียน · วันที่ {selectedDate}
                  </h3>
                  {isAdmin ? (
                    <p className="text-xs text-slate-500 mt-0.5 font-medium">
                      แตะปุ่มสถานะเพื่อเช็คชื่อนักเรียนแบบเรียลไทม์
                    </p>
                  ) : (
                    <p className="text-xs text-amber-700 mt-0.5 font-semibold flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5 text-amber-600" />
                      สิทธิ์ทั่วไป (User): แสดงสถานะการเข้าเรียน (อ่านอย่างเดียว)
                    </p>
                  )}
                </div>

                <div className="relative sm:max-w-xs w-full">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none">
                    <Search className="h-4 w-4 text-slate-400" />
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="ค้นตามชื่อ หรือ เลขที่..."
                    className="kids-input w-full pl-10 pr-4 py-2.5 border border-sky-200 text-sm focus:outline-none focus:border-emerald-400 focus:ring-3 focus:ring-emerald-100 bg-sky-50/40 focus:bg-white"
                  />
                </div>
              </div>

              {/* MOBILE CARD VIEW (< md) */}
              <div className="md:hidden space-y-3">
                {filteredStudents.map(std => {
                  const currentStatus = attendanceMap[std.id];
                  const activeStatusObj = STATUSES.find(s => s.value === currentStatus);
                  return (
                    <div
                      key={std.id}
                      className="kids-card kids-card-hover bg-gradient-to-br from-white to-sky-50/30 border border-sky-100 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <CuteStudentAvatar seed={std.no} name={std.fullName} size="md" />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-sky-700 tabular-nums">
                              เลขที่ {std.no}
                            </div>
                            <div className="text-sm font-bold text-slate-800 truncate">
                              {std.fullName}
                            </div>
                          </div>
                        </div>
                        <span className={`text-xs font-bold shrink-0 ${activeStatusObj ? activeStatusObj.text : 'text-slate-400'}`}>
                          {activeStatusObj ? activeStatusObj.label : 'ยังไม่เช็ค'}
                        </span>
                      </div>

                      <div className="grid grid-cols-5 gap-1.5">
                        {STATUSES.map(st => {
                          const isSelected = currentStatus === st.value;
                          if (!isAdmin) {
                            return (
                              <div
                                key={st.value}
                                className={`min-h-[44px] rounded-[14px] text-xs font-bold flex flex-col items-center justify-center border select-none ${
                                  isSelected
                                    ? `${st.color} text-white border-transparent`
                                    : 'opacity-40 bg-slate-50 text-slate-400 border-slate-200'
                                }`}
                              >
                                <span>{st.label}</span>
                              </div>
                            );
                          }
                          return (
                            <button
                              key={st.value}
                              type="button"
                              onClick={() => handleStatusChange(std.id, st.value)}
                              className={`kids-btn min-h-[44px] text-xs font-bold flex flex-col items-center justify-center border cursor-pointer select-none ${
                                isSelected
                                  ? `${st.color} text-white border-transparent`
                                  : `${st.bg} ${st.text} ${st.border}`
                              }`}
                            >
                              <span>{st.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* DESKTOP / TABLET TABLE VIEW (md+) */}
              <div className="hidden md:block overflow-x-auto rounded-[16px] border border-sky-100">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-sky-50/70 text-slate-700 text-xs font-bold">
                      <th className="py-3.5 px-4 w-20">เลขที่</th>
                      <th className="py-3.5 px-4">ชื่อ-นามสกุล</th>
                      <th className="py-3.5 px-4 text-center w-96">สถานะการเข้าเรียน</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sky-100/80 text-sm text-slate-700">
                    {filteredStudents.map(std => {
                      const currentStatus = attendanceMap[std.id];
                      return (
                        <tr key={std.id} className="hover:bg-sky-50/30 transition-colors">
                          <td className="py-3.5 px-4 font-bold text-slate-700 font-mono tabular-nums">{std.no}</td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <CuteStudentAvatar seed={std.no} name={std.fullName} size="sm" />
                              <span className="font-semibold text-slate-800">{std.fullName}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center justify-center gap-1.5">
                              {STATUSES.map(st => {
                                const isSelected = currentStatus === st.value;
                                if (!isAdmin) {
                                  return (
                                    <span
                                      key={st.value}
                                      className={`px-3 py-2 rounded-[14px] text-xs font-bold flex items-center justify-center gap-1 border select-none ${
                                        isSelected
                                          ? `${st.color} text-white border-transparent`
                                          : 'opacity-35 bg-slate-50 text-slate-400 border-slate-200'
                                      }`}
                                    >
                                      <span>{st.short}</span>
                                      <span>{st.label}</span>
                                    </span>
                                  );
                                }
                                return (
                                  <button
                                    key={st.value}
                                    type="button"
                                    onClick={() => handleStatusChange(std.id, st.value)}
                                    className={`kids-btn px-3.5 py-2 text-xs font-bold flex items-center justify-center gap-1 border cursor-pointer select-none ${
                                      isSelected
                                        ? `${st.color} text-white border-transparent`
                                        : `${st.bg} ${st.text} ${st.border}`
                                    }`}
                                  >
                                    <span>{st.short}</span>
                                    <span>{st.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* บันทึกหลังสอน (Post-teaching reflection) — last section */}
            <div className="bg-white kids-card border border-emerald-100 p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-[14px] bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center shrink-0">
                    <BookText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-display font-bold text-slate-800">
                      บันทึกหลังสอน
                    </h3>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                      {activeClassroom ? `${activeClassroom.subjectName} (${activeClassroom.roomName}) · ` : ''}
                      วันที่ {selectedDate}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {currentTeachingNote?.updatedAt && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                      <Clock className="w-3.5 h-3.5" />
                      บันทึกล่าสุด:{' '}
                      {new Date(currentTeachingNote.updatedAt).toLocaleString('th-TH', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </span>
                  )}

                  {classTeachingNotes.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowNoteHistory(prev => !prev)}
                      className="kids-btn inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-sky-700 bg-sky-50/70 hover:bg-sky-100/70 border border-sky-200 px-3.5 py-2 cursor-pointer"
                    >
                      <History className="w-4 h-4" />
                      <span>ประวัติบันทึก ({classTeachingNotes.length})</span>
                    </button>
                  )}
                </div>
              </div>

              {isAdmin ? (
                <div className="space-y-3">
                  <textarea
                    rows={4}
                    value={noteDraft}
                    onChange={e => setNoteDraft(e.target.value)}
                    placeholder="บันทึกผลการจัดการเรียนรู้ กิจกรรมที่ดำเนินการ ปัญหา/อุปสรรค และแนวทางแก้ไขเพิ่มเติมสำหรับคาบเรียนนี้..."
                    className="kids-input w-full border border-emerald-200 bg-emerald-50/20 focus:bg-white p-4 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-emerald-400 focus:ring-3 focus:ring-emerald-100 resize-y leading-relaxed"
                  />

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs font-medium text-slate-500 flex items-center gap-2 tabular-nums">
                      <span>{noteDraft.length} ตัวอักษร</span>
                      {hasUnsavedNote && (
                        <span className="text-amber-600 font-bold">· มีข้อความที่ยังไม่ได้บันทึก</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5 justify-end">
                      {(currentTeachingNote || noteDraft.trim() !== '') && (
                        <button
                          type="button"
                          onClick={handleClearNote}
                          className="kids-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>ล้างข้อความ</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleSaveNoteSubmit}
                        className="kids-btn inline-flex items-center gap-2 px-5 py-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-sm shadow-emerald-200 cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        <span>บันทึกหลังสอน</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-[16px] border border-amber-200 bg-amber-50/40 p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
                    <Lock className="w-3.5 h-3.5 text-amber-600" />
                    <span>สิทธิ์ทั่วไป (User): แสดงบันทึกหลังสอน (อ่านอย่างเดียว)</span>
                  </div>
                  {currentTeachingNote?.note ? (
                    <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed bg-white rounded-[12px] p-3.5 border border-amber-100">
                      {currentTeachingNote.note}
                    </p>
                  ) : (
                    <p className="text-xs text-slate-500 font-medium py-2">
                      ยังไม่มีข้อมูลบันทึกหลังสอนสำหรับวันที่เลือก
                    </p>
                  )}
                </div>
              )}

              {showNoteHistory && classTeachingNotes.length > 0 && (
                <div className="pt-3 border-t border-slate-100 space-y-2.5">
                  <h4 className="text-xs font-bold text-slate-600">
                    บันทึกหลังสอนที่ผ่านมา ({activeClassroom?.subjectName})
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
                    {classTeachingNotes.map(item => {
                      const isActive = item.date === selectedDate;
                      return (
                        <button
                          key={`${item.classId}-${item.date}`}
                          type="button"
                          onClick={() => setSelectedDate(item.date)}
                          className={`kids-card-hover text-left p-3.5 rounded-[16px] border transition-all cursor-pointer ${
                            isActive
                              ? 'bg-emerald-50/80 border-emerald-300 ring-1 ring-emerald-200'
                              : 'bg-sky-50/40 hover:bg-sky-50 border-sky-100'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-xs font-bold text-slate-700 font-mono tabular-nums">{item.date}</span>
                            {isActive && (
                              <span className="text-[11px] font-bold text-emerald-700">
                                วันที่เลือก
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{item.note}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Custom Confirmation Modal */}
      {confirmActionType && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 print:hidden">
          <div className="bg-white kids-card max-w-md w-full border border-sky-100 p-6 space-y-5 relative animate-gentle-pop">
            <div className="flex items-center gap-3">
              <span className={`p-3 rounded-[16px] ${confirmActionType === 'DELETE' ? 'bg-rose-50 text-rose-600 border border-rose-100' : 'bg-amber-50 text-amber-600 border border-amber-100'}`}>
                <Trash2 className="w-6 h-6" />
              </span>
              <div>
                <h3 className="text-lg font-display font-bold text-slate-800">
                  {confirmActionType === 'DELETE' ? 'ยืนยันการลบประวัติการเช็คชื่อ' : 'ยืนยันการล้างข้อมูลเช็คชื่อ'}
                </h3>
                <p className="text-xs text-slate-500 font-medium">การดำเนินการนี้ไม่สามารถย้อนกลับได้</p>
              </div>
            </div>
            <div className="space-y-3">
              <p className="text-sm text-slate-600 leading-relaxed font-medium">
                {confirmActionType === 'DELETE'
                  ? 'คุณต้องการลบข้อมูลประวัติการเข้าเรียนทั้งหมดของวันนี้ใช่หรือไม่?'
                  : 'คุณต้องการล้างสถานะการเข้าเรียนทั้งหมดของวันนี้ใช่หรือไม่?'}
              </p>
              <p className={`text-xs p-3.5 rounded-[14px] font-semibold leading-relaxed border ${
                confirmActionType === 'DELETE'
                  ? 'text-rose-700 bg-rose-50 border-rose-200'
                  : 'text-amber-800 bg-amber-50 border-amber-200'
              }`}>
                {confirmActionType === 'DELETE'
                  ? 'คำเตือน: ประวัติการเข้าเช็คชื่อทั้งหมดของวันที่เลือกนี้จะถูกลบออกจากฐานข้อมูลอย่างถาวรทันที'
                  : 'ข้อมูลเช็คชื่อวันนี้จะเปลี่ยนเป็น "ไม่ได้เช็ค" ทั้งหมดเพื่อเริ่มเช็คใหม่'}
              </p>
            </div>
            <div className="flex gap-3 pt-1">
              <button
                onClick={() => {
                  if (confirmActionType === 'DELETE') {
                    onDeleteAttendance(selectedClassId, selectedDate);
                    addToast('ลบข้อมูลการเข้าเรียนของวันนี้เรียบร้อยแล้ว', 'success');
                  } else {
                    onResetAttendance(selectedClassId, selectedDate);
                    addToast('ล้างข้อมูลเช็คชื่อเรียบร้อยแล้ว', 'success');
                  }
                  setConfirmActionType(null);
                }}
                className={`kids-btn flex-1 font-bold px-4 text-xs sm:text-sm cursor-pointer text-white shadow-sm ${
                  confirmActionType === 'DELETE'
                    ? 'bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600'
                    : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600'
                }`}
              >
                {confirmActionType === 'DELETE' ? 'ยืนยันการลบถาวร' : 'ยืนยันการล้างข้อมูล'}
              </button>
              <button
                onClick={() => setConfirmActionType(null)}
                className="kids-btn flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-4 text-xs sm:text-sm cursor-pointer"
              >
                ยกเลิก
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
