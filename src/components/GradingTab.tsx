import { useState, useMemo, FormEvent } from 'react';
import { AppData } from '../types';
import { Plus, Trash2, Check, Search, X, Award, Lock } from 'lucide-react';
import CuteIllustration from './CuteIllustration';
import CuteStudentAvatar from './CuteStudentAvatar';

interface GradingTabProps {
  appData: AppData;
  isAdmin: boolean;
  onAddAssignment: (assignment: { classId: string; name: string; maxScore: number }) => void;
  onDeleteAssignment: (id: string) => void;
  onUpdateScore: (classId: string, assignmentId: string, studentId: string, score: number) => void;
  addToast: (message: string, type: 'success' | 'error') => void;
}

export default function GradingTab({
  appData,
  isAdmin,
  onAddAssignment,
  onDeleteAssignment,
  onUpdateScore,
  addToast,
}: GradingTabProps) {
  const [selectedClassId, setSelectedClassId] = useState<string>(appData.classrooms[0]?.id || '');
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string>('');

  // New Assignment fields
  const [assignmentName, setAssignmentName] = useState('');
  const [maxScore, setMaxScore] = useState<string>('');
  const [showAddModal, setShowAddModal] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');

  // Delete confirmation state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteName, setConfirmDeleteName] = useState<string>('');

  if (selectedClassId === '' && appData.classrooms.length > 0) {
    setSelectedClassId(appData.classrooms[0].id);
    setSelectedAssignmentId('');
  }

  const classStudents = useMemo(() => {
    return appData.students
      .filter(s => s.classId === selectedClassId)
      .sort((a, b) => a.no - b.no);
  }, [appData.students, selectedClassId]);

  const classAssignments = useMemo(() => {
    return appData.assignments.filter(a => a.classId === selectedClassId);
  }, [appData.assignments, selectedClassId]);

  const activeAssignment = useMemo(() => {
    let active = classAssignments.find(a => a.id === selectedAssignmentId);
    if (!active && classAssignments.length > 0) {
      active = classAssignments[0];
    }
    return active;
  }, [classAssignments, selectedAssignmentId]);

  const scoreMap = useMemo(() => {
    const map: Record<string, number> = {};
    if (activeAssignment) {
      appData.scores
        .filter(s => s.classId === selectedClassId && s.assignmentId === activeAssignment.id)
        .forEach(record => {
          map[record.studentId] = record.score;
        });
    }
    return map;
  }, [appData.scores, selectedClassId, activeAssignment]);

  const filteredStudents = useMemo(() => {
    return classStudents.filter(
      s =>
        s.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.no.toString().includes(searchQuery)
    );
  }, [classStudents, searchQuery]);

  const handleAddAssignmentSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedClassId) {
      addToast('กรุณาเลือกชั้นเรียนก่อน', 'error');
      return;
    }
    if (!isAdmin) {
      addToast('สิทธิ์ผู้ใช้งานทั่วไป (User): ดูข้อมูลได้อย่างเดียว ไม่สามารถสร้างชิ้นงานได้', 'error');
      return;
    }
    if (!assignmentName.trim()) {
      addToast('กรุณากรอกชื่อชิ้นงาน', 'error');
      return;
    }
    const maxVal = parseFloat(maxScore);
    if (isNaN(maxVal) || maxVal <= 0) {
      addToast('คะแนนเต็มต้องมากกว่า 0', 'error');
      return;
    }

    onAddAssignment({
      classId: selectedClassId,
      name: assignmentName.trim(),
      maxScore: maxVal,
    });

    setAssignmentName('');
    setMaxScore('');
    setShowAddModal(false);
  };

  const handleDeleteAssignment = (id: string, name: string) => {
    if (!isAdmin) {
      addToast('เฉพาะผู้ดูแลระบบ (Admin) เท่านั้นที่สามารถลบชิ้นงานได้', 'error');
      return;
    }
    setConfirmDeleteId(id);
    setConfirmDeleteName(name);
  };

  const handleScoreChange = (studentId: string, valueStr: string, maxScoreVal: number) => {
    if (!isAdmin) {
      addToast('สิทธิ์ผู้ใช้งานทั่วไป (User): ดูข้อมูลได้อย่างเดียว ไม่สามารถแก้ไขคะแนนได้', 'error');
      return;
    }
    if (valueStr === '') {
      onUpdateScore(selectedClassId, activeAssignment!.id, studentId, 0);
      return;
    }

    const val = parseFloat(valueStr);
    if (isNaN(val)) return;

    if (val < 0) {
      addToast('คะแนนต้องไม่ต่ำกว่า 0', 'error');
      return;
    }

    if (val > maxScoreVal) {
      addToast(`คะแนนต้องไม่เกินคะแนนเต็ม (${maxScoreVal})`, 'error');
      onUpdateScore(selectedClassId, activeAssignment!.id, studentId, maxScoreVal);
      return;
    }

    onUpdateScore(selectedClassId, activeAssignment!.id, studentId, val);
  };

  const adjustScore = (studentId: string, currentScore: number, amount: number, maxScoreVal: number) => {
    if (!isAdmin) {
      addToast('สิทธิ์ผู้ใช้งานทั่วไป (User): ดูข้อมูลได้อย่างเดียว ไม่สามารถแก้ไขคะแนนได้', 'error');
      return;
    }
    const newScore = Math.max(0, Math.min(maxScoreVal, currentScore + amount));
    const rounded = Math.round(newScore * 100) / 100;
    onUpdateScore(selectedClassId, activeAssignment!.id, studentId, rounded);
  };

  return (
    <div className="space-y-5 font-sans">
      {/* Selector box */}
      <div className="bg-white kids-card border border-amber-100 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-[14px] bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <span className="block text-xs font-bold text-amber-600">คะแนนเก็บสะสม</span>
            <h2 className="text-lg sm:text-xl font-display font-bold text-slate-800">จัดการข้อมูลคะแนน</h2>
          </div>
        </div>

        <div className="w-full sm:w-72">
          {appData.classrooms.length === 0 ? (
            <p className="text-rose-500 text-sm font-semibold">กรุณาเพิ่มชั้นเรียนก่อน</p>
          ) : (
            <select
              value={selectedClassId}
              onChange={e => {
                setSelectedClassId(e.target.value);
                setSelectedAssignmentId('');
                setSearchQuery('');
              }}
              className="kids-input w-full px-4 py-2.5 border border-amber-200 text-sm focus:outline-none focus:border-amber-400 focus:ring-3 focus:ring-amber-100 bg-amber-50/30 font-semibold text-slate-700 cursor-pointer"
            >
              {appData.classrooms.map(c => (
                <option key={c.id} value={c.id}>
                  {c.subjectName} ({c.roomName})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {appData.classrooms.length > 0 && (
        <div className="space-y-5">
          {/* Assignment Tab Strip */}
          <div className="bg-white kids-card border border-amber-100 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 flex-wrap gap-3">
              <h3 className="text-base font-display font-bold text-slate-800 flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-500" />
                <span>ชิ้นงาน / งานที่มอบหมาย ({classAssignments.length})</span>
              </h3>

              {isAdmin && (
                <button
                  onClick={() => setShowAddModal(true)}
                  className="kids-btn bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold px-4 text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer shadow-sm shadow-amber-200"
                >
                  <Plus className="w-4 h-4" />
                  <span>เพิ่มชิ้นงานใหม่</span>
                </button>
              )}
            </div>

            {classAssignments.length === 0 ? (
              <div className="text-center py-10 border-2 border-dashed border-amber-100 rounded-[20px] space-y-3">
                <div className="w-32 h-32 rounded-[18px] overflow-hidden border border-amber-100 mx-auto">
                  <CuteIllustration variant="backpack" className="w-full h-full" />
                </div>
                <p className="text-slate-500 text-sm font-medium">ยังไม่มีการเพิ่มชิ้นงานในวิชานี้</p>
                {isAdmin && (
                  <button
                    onClick={() => setShowAddModal(true)}
                    className="kids-btn px-5 text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> เพิ่มชิ้นงานแรก
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1 scrollbar-none">
                {classAssignments.map(asg => {
                  const isSelected = activeAssignment?.id === asg.id;
                  return (
                    <div
                      key={asg.id}
                      onClick={() => setSelectedAssignmentId(asg.id)}
                      className={`kids-btn flex items-center gap-2.5 px-4 py-2 border text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer shrink-0 ${
                        isSelected
                          ? 'bg-amber-500 text-white border-amber-500 shadow-md shadow-amber-200/70'
                          : 'bg-amber-50/50 text-slate-700 hover:bg-amber-50 border-amber-200/80'
                      }`}
                    >
                      <span>{asg.name}</span>
                      <span className={`font-mono text-[11px] tabular-nums ${isSelected ? 'text-amber-100' : 'text-amber-700'}`}>
                        ({asg.maxScore} คะแนน)
                      </span>
                      {isAdmin && (
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            handleDeleteAssignment(asg.id, asg.name);
                          }}
                          className={`p-1 rounded-[8px] transition-colors ${
                            isSelected ? 'hover:bg-amber-600 text-amber-100 hover:text-white' : 'hover:bg-rose-50 text-slate-400 hover:text-rose-600'
                          }`}
                          title="ลบชิ้นงาน"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Score Input Matrix */}
          {activeAssignment && (
            <div className="bg-white kids-card border border-amber-100 p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                <div>
                  <h3 className="text-base sm:text-lg font-display font-bold text-slate-800">
                    {isAdmin ? 'กรอกคะแนน:' : 'ดูคะแนน:'}{' '}
                    <span className="text-amber-600">{activeAssignment.name}</span>
                  </h3>
                  {isAdmin ? (
                    <p className="text-xs text-slate-500 mt-0.5 font-medium tabular-nums">
                      คะแนนเต็ม <strong className="text-slate-700 font-mono">{activeAssignment.maxScore}</strong> คะแนน · ตรวจสอบคะแนนอัตโนมัติ
                    </p>
                  ) : (
                    <p className="text-xs text-amber-700 mt-0.5 font-semibold flex items-center gap-1 tabular-nums">
                      <Lock className="w-3.5 h-3.5 text-amber-600" />
                      สิทธิ์ทั่วไป (User): โหมดดูคะแนน (เต็ม {activeAssignment.maxScore} คะแนน)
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
                    className="kids-input w-full pl-10 pr-4 py-2.5 border border-amber-200 text-sm focus:outline-none focus:border-amber-400 focus:ring-3 focus:ring-amber-100 bg-amber-50/20 focus:bg-white"
                  />
                </div>
              </div>

              {filteredStudents.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed border-amber-100 rounded-[20px]">
                  <p className="text-slate-500 text-sm font-medium">ไม่พบรายชื่อนักเรียนตามที่ค้นหา</p>
                </div>
              ) : (
                <>
                  {/* MOBILE CARD VIEW (< md) */}
                  <div className="md:hidden space-y-3">
                    {filteredStudents.map(std => {
                      const currentScore = scoreMap[std.id] || 0;
                      const percent =
                        activeAssignment.maxScore > 0
                          ? Math.round((currentScore / activeAssignment.maxScore) * 100)
                          : 0;

                      return (
                        <div
                          key={std.id}
                          className="kids-card kids-card-hover bg-gradient-to-br from-white to-amber-50/30 border border-amber-100 p-4 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <CuteStudentAvatar seed={std.no} name={std.fullName} size="md" />
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-amber-700 tabular-nums">
                                  เลขที่ {std.no}
                                </div>
                                <div className="text-sm font-bold text-slate-800 truncate">
                                  {std.fullName}
                                </div>
                              </div>
                            </div>
                            <span className="text-xs font-mono font-bold text-amber-700 tabular-nums shrink-0">
                              {percent}%
                            </span>
                          </div>

                          <div className="w-full bg-amber-100/70 h-2.5 rounded-full overflow-hidden">
                            <div
                              className="bg-gradient-to-r from-amber-400 to-orange-500 h-full rounded-full transition-all duration-150"
                              style={{ width: `${Math.min(100, percent)}%` }}
                            />
                          </div>

                          {isAdmin ? (
                            <div className="grid grid-cols-5 gap-1.5 items-center pt-1">
                              <button
                                type="button"
                                onClick={() => adjustScore(std.id, currentScore, -1, activeAssignment.maxScore)}
                                className="kids-btn bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
                              >
                                -1
                              </button>
                              <button
                                type="button"
                                onClick={() => adjustScore(std.id, currentScore, -0.5, activeAssignment.maxScore)}
                                className="kids-btn bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 font-bold text-xs cursor-pointer"
                              >
                                -0.5
                              </button>
                              <input
                                type="number"
                                step="any"
                                value={scoreMap[std.id] !== undefined ? scoreMap[std.id] : ''}
                                onChange={e => handleScoreChange(std.id, e.target.value, activeAssignment.maxScore)}
                                className="kids-input w-full px-2 py-2 border border-amber-300 text-center font-bold text-slate-800 font-mono tabular-nums focus:outline-none focus:border-amber-500 bg-white [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                placeholder="0"
                                min="0"
                                max={activeAssignment.maxScore}
                              />
                              <button
                                type="button"
                                onClick={() => adjustScore(std.id, currentScore, 0.5, activeAssignment.maxScore)}
                                className="kids-btn bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 font-bold text-xs cursor-pointer"
                              >
                                +0.5
                              </button>
                              <button
                                type="button"
                                onClick={() => adjustScore(std.id, currentScore, 1, activeAssignment.maxScore)}
                                className="kids-btn bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 font-bold text-xs cursor-pointer"
                              >
                                +1
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between text-xs pt-1 border-t border-amber-100/70">
                              <span className="text-slate-500 font-semibold">คะแนนที่ได้</span>
                              <span className="font-mono font-bold text-base text-amber-700 tabular-nums">
                                {scoreMap[std.id] !== undefined ? scoreMap[std.id] : 0} / {activeAssignment.maxScore}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* DESKTOP / TABLET TABLE VIEW (md+) */}
                  <div className="hidden md:block overflow-x-auto rounded-[16px] border border-amber-100">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-amber-50/70 text-slate-700 text-xs font-bold">
                          <th className="py-3.5 px-4 w-20">เลขที่</th>
                          <th className="py-3.5 px-4">ชื่อ-นามสกุล</th>
                          <th className="py-3.5 px-4 text-center w-64">ความคืบหน้า</th>
                          <th className="py-3.5 px-4 text-right w-80">คะแนน (เต็ม {activeAssignment.maxScore})</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-amber-100/70 text-sm text-slate-700">
                        {filteredStudents.map(std => {
                          const currentScore = scoreMap[std.id] || 0;
                          const percent =
                            activeAssignment.maxScore > 0
                              ? Math.round((currentScore / activeAssignment.maxScore) * 100)
                              : 0;

                          return (
                            <tr key={std.id} className="hover:bg-amber-50/30 transition-colors">
                              <td className="py-3.5 px-4 font-bold text-slate-700 font-mono tabular-nums">{std.no}</td>
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-3">
                                  <CuteStudentAvatar seed={std.no} name={std.fullName} size="sm" />
                                  <span className="font-semibold text-slate-800">{std.fullName}</span>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-center">
                                <div className="flex items-center justify-center gap-2.5">
                                  <div className="w-28 bg-amber-100/70 h-2.5 rounded-full overflow-hidden">
                                    <div
                                      className="bg-gradient-to-r from-amber-400 to-orange-500 h-full rounded-full transition-all duration-150"
                                      style={{ width: `${Math.min(100, percent)}%` }}
                                    />
                                  </div>
                                  <span className="text-xs font-mono tabular-nums text-slate-600 font-bold w-10 text-right">
                                    {percent}%
                                  </span>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                {isAdmin ? (
                                  <div className="inline-flex items-center gap-2">
                                    <div className="flex border border-amber-200 rounded-[12px] overflow-hidden select-none">
                                      <button
                                        onClick={() => adjustScore(std.id, currentScore, -1, activeAssignment.maxScore)}
                                        className="px-2.5 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 font-bold text-xs cursor-pointer border-r border-amber-200"
                                        title="-1 คะแนน"
                                      >
                                        -1
                                      </button>
                                      <button
                                        onClick={() => adjustScore(std.id, currentScore, -0.5, activeAssignment.maxScore)}
                                        className="px-2 py-2 bg-slate-50 hover:bg-slate-100 text-slate-500 text-xs font-bold cursor-pointer border-r border-amber-200"
                                        title="-0.5 คะแนน"
                                      >
                                        -0.5
                                      </button>
                                      <button
                                        onClick={() => adjustScore(std.id, currentScore, 0.5, activeAssignment.maxScore)}
                                        className="px-2 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold cursor-pointer border-r border-amber-200"
                                        title="+0.5 คะแนน"
                                      >
                                        +0.5
                                      </button>
                                      <button
                                        onClick={() => adjustScore(std.id, currentScore, 1, activeAssignment.maxScore)}
                                        className="px-2.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-xs cursor-pointer"
                                        title="+1 คะแนน"
                                      >
                                        +1
                                      </button>
                                    </div>

                                    <input
                                      type="number"
                                      step="any"
                                      value={scoreMap[std.id] !== undefined ? scoreMap[std.id] : ''}
                                      onChange={e => handleScoreChange(std.id, e.target.value, activeAssignment.maxScore)}
                                      className="kids-input w-20 px-3 py-1.5 border border-amber-200 text-right font-bold text-slate-800 font-mono tabular-nums focus:outline-none focus:border-amber-400 bg-amber-50/20 focus:bg-white [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                      placeholder="0"
                                      min="0"
                                      max={activeAssignment.maxScore}
                                    />
                                  </div>
                                ) : (
                                  <span className="font-mono tabular-nums font-bold text-slate-800 text-sm">
                                    {scoreMap[std.id] !== undefined ? scoreMap[std.id] : 0}
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* Add Assignment Modal Dialog */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white kids-card max-w-sm w-full p-6 border border-amber-100 relative animate-gentle-pop">
            <button
              onClick={() => setShowAddModal(false)}
              className="absolute top-4 right-4 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-[12px] text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <form onSubmit={handleAddAssignmentSubmit} className="space-y-4 pt-1">
              <div className="flex items-center gap-2.5">
                <span className="p-2 bg-amber-50 text-amber-600 rounded-[12px] border border-amber-100">
                  <Award className="w-5 h-5" />
                </span>
                <h3 className="text-lg font-display font-bold text-slate-800">เพิ่มชิ้นงานใหม่</h3>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">ชื่อชิ้นงาน / รายการเก็บคะแนน</label>
                <input
                  type="text"
                  value={assignmentName}
                  onChange={e => setAssignmentName(e.target.value)}
                  placeholder="เช่น สอบกลางภาค, ใบงานที่ 1"
                  required
                  className="kids-input w-full px-4 py-2.5 border border-amber-200 text-sm focus:outline-none focus:border-amber-400 focus:ring-3 focus:ring-amber-100 bg-amber-50/20 focus:bg-white font-medium text-slate-700"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">คะแนนเต็ม</label>
                <input
                  type="number"
                  step="any"
                  value={maxScore}
                  onChange={e => setMaxScore(e.target.value)}
                  placeholder="เช่น 10, 20, 100"
                  required
                  min="0.1"
                  className="kids-input w-full px-4 py-2.5 border border-amber-200 text-sm focus:outline-none focus:border-amber-400 focus:ring-3 focus:ring-amber-100 bg-amber-50/20 focus:bg-white font-mono font-semibold text-slate-700"
                />
              </div>

              <div className="flex gap-2.5 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="kids-btn px-4 text-xs sm:text-sm text-slate-600 hover:bg-slate-100 cursor-pointer font-semibold"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="kids-btn px-5 text-xs sm:text-sm bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" /> สร้างชิ้นงาน
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Delete Assignment Confirmation Modal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 print:hidden">
          <div className="bg-white kids-card max-w-md w-full border border-rose-100 p-6 space-y-5 relative animate-gentle-pop">
            <div className="flex items-center gap-3 text-rose-600">
              <span className="p-3 bg-rose-50 text-rose-600 rounded-[16px] border border-rose-100">
                <Trash2 className="w-6 h-6" />
              </span>
              <div>
                <h3 className="text-lg font-display font-bold text-slate-800">ยืนยันการลบชิ้นงาน</h3>
                <p className="text-xs text-slate-500 font-medium">การดำเนินการนี้ไม่สามารถย้อนกลับได้</p>
              </div>
            </div>
            <div className="space-y-3">
              <p className="text-sm text-slate-600 leading-relaxed font-medium">
                คุณแน่ใจหรือไม่ที่จะลบชิ้นงาน <strong className="text-slate-900 font-bold">"{confirmDeleteName}"</strong>?
              </p>
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 p-3.5 rounded-[14px] font-semibold leading-relaxed">
                คำเตือน: การลบชิ้นงานนี้จะทำให้บันทึกคะแนนเก็บสะสมทั้งหมดของนักเรียนทุกคนภายใต้ชิ้นงานนี้ถูกลบอย่างถาวรทันที
              </p>
            </div>
            <div className="flex gap-3 pt-1">
              <button
                onClick={() => {
                  onDeleteAssignment(confirmDeleteId);
                  if (selectedAssignmentId === confirmDeleteId) {
                    setSelectedAssignmentId('');
                  }
                  setConfirmDeleteId(null);
                  setConfirmDeleteName('');
                }}
                className="kids-btn flex-1 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white font-bold px-4 text-xs sm:text-sm cursor-pointer"
              >
                ยืนยันการลบถาวร
              </button>
              <button
                onClick={() => {
                  setConfirmDeleteId(null);
                  setConfirmDeleteName('');
                }}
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
