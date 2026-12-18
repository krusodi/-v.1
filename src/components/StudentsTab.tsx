import { useState, useMemo, FormEvent } from 'react';
import { Student, AppData } from '../types';
import { Plus, Trash2, Edit2, Users, FileSpreadsheet, Search, Check, X, AlertTriangle, Lock } from 'lucide-react';
import CuteIllustration from './CuteIllustration';
import CuteStudentAvatar from './CuteStudentAvatar';

interface StudentsTabProps {
  appData: AppData;
  isAdmin: boolean;
  onAddStudent: (student: Omit<Student, 'id'>) => boolean;
  onAddStudentsBulk: (classId: string, students: Omit<Student, 'id' | 'classId'>[]) => { added: number; duplicates: number };
  onUpdateStudent: (student: Student) => boolean;
  onDeleteStudent: (id: string) => void;
  addToast: (message: string, type: 'success' | 'error') => void;
}

export default function StudentsTab({
  appData,
  isAdmin,
  onAddStudent,
  onAddStudentsBulk,
  onUpdateStudent,
  onDeleteStudent,
  addToast,
}: StudentsTabProps) {
  const [selectedClassId, setSelectedClassId] = useState<string>(appData.classrooms[0]?.id || '');

  // Single Add form
  const [studentNo, setStudentNo] = useState<string>('');
  const [studentId, setStudentId] = useState<string>('');
  const [fullName, setFullName] = useState<string>('');

  // Bulk Add form
  const [bulkInput, setBulkInput] = useState<string>('');
  const [showBulkModal, setShowBulkModal] = useState(false);

  // Search filter
  const [searchQuery, setSearchQuery] = useState('');

  // Delete student confirmation state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteName, setConfirmDeleteName] = useState<string>('');

  // Editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNo, setEditNo] = useState<string>('');
  const [editStudentId, setEditStudentId] = useState<string>('');
  const [editFullName, setEditFullName] = useState<string>('');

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
        s.no.toString().includes(searchQuery) ||
        (s.studentId && s.studentId.includes(searchQuery))
    );
  }, [classStudents, searchQuery]);

  const handleSingleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      addToast('สิทธิ์ผู้ใช้งานทั่วไป (User): ดูข้อมูลได้อย่างเดียว ไม่สามารถเพิ่มนักเรียนได้', 'error');
      return;
    }
    if (!selectedClassId) {
      addToast('กรุณาเลือกชั้นเรียนก่อน', 'error');
      return;
    }
    const no = parseInt(studentNo, 10);
    if (isNaN(no) || no <= 0) {
      addToast('เลขที่ต้องเป็นตัวเลขมากกว่า 0', 'error');
      return;
    }
    if (!fullName.trim()) {
      addToast('กรุณากรอกชื่อ-นามสกุล', 'error');
      return;
    }

    const success = onAddStudent({
      classId: selectedClassId,
      no,
      studentId: studentId.trim() || undefined,
      fullName: fullName.trim(),
    });

    if (success) {
      setStudentNo('');
      setStudentId('');
      setFullName('');
    }
  };

  const handleBulkAdd = () => {
    if (!isAdmin) {
      addToast('สิทธิ์ผู้ใช้งานทั่วไป (User): ดูข้อมูลได้อย่างเดียว ไม่สามารถเพิ่มนักเรียนได้', 'error');
      return;
    }
    if (!selectedClassId) {
      addToast('กรุณาเลือกชั้นเรียนก่อน', 'error');
      return;
    }
    if (!bulkInput.trim()) {
      addToast('กรุณาวางข้อมูลรายชื่อ', 'error');
      return;
    }

    const lines = bulkInput.split('\n');
    const parsedStudents: Omit<Student, 'id' | 'classId'>[] = [];

    lines.forEach(line => {
      const trimmed = line.trim();
      if (!trimmed) return;

      const parts = trimmed.split('\t');

      if (parts.length >= 2) {
        const no = parseInt(parts[0].trim(), 10);
        if (isNaN(no)) return;

        if (parts.length === 2) {
          const name = parts[1].trim();
          if (name) {
            parsedStudents.push({ no, fullName: name });
          }
        } else if (parts.length >= 3) {
          const sId = parts[1].trim();
          const name = parts[2].trim();
          if (name) {
            parsedStudents.push({
              no,
              studentId: sId || undefined,
              fullName: name,
            });
          }
        }
      } else {
        const spaceParts = trimmed.split(/\s+/);
        if (spaceParts.length >= 2) {
          const no = parseInt(spaceParts[0], 10);
          if (!isNaN(no)) {
            const name = spaceParts.slice(1).join(' ').trim();
            parsedStudents.push({ no, fullName: name });
          }
        }
      }
    });

    if (parsedStudents.length === 0) {
      addToast('ไม่พบรูปแบบข้อมูลที่ถูกต้อง กรุณาตรวจสอบการคัดลอกจาก Excel', 'error');
      return;
    }

    const result = onAddStudentsBulk(selectedClassId, parsedStudents);

    if (result.added > 0) {
      addToast(
        `นำเข้าสำเร็จ ${result.added} คน` +
          (result.duplicates > 0 ? ` (ข้ามเลขที่ซ้ำ ${result.duplicates} คน)` : ''),
        'success'
      );
      setBulkInput('');
      setShowBulkModal(false);
    } else if (result.duplicates > 0) {
      addToast(`ไม่พบนร.ที่เพิ่มใหม่ เลขที่ทั้งหมดซ้ำกับที่มีอยู่เดิม (${result.duplicates} เลขที่)`, 'error');
    } else {
      addToast('เกิดข้อผิดพลาดในการนำเข้าข้อมูล', 'error');
    }
  };

  const handleStartEdit = (std: Student) => {
    if (!isAdmin) return;
    setEditingId(std.id);
    setEditNo(std.no.toString());
    setEditStudentId(std.studentId || '');
    setEditFullName(std.fullName);
  };

  const handleSaveEdit = (std: Student) => {
    if (!isAdmin) {
      addToast('สิทธิ์ผู้ใช้งานทั่วไป (User): ดูข้อมูลได้อย่างเดียว ไม่สามารถแก้ไขข้อมูลได้', 'error');
      return;
    }
    const no = parseInt(editNo, 10);
    if (isNaN(no) || no <= 0) {
      addToast('เลขที่ต้องเป็นตัวเลขมากกว่า 0', 'error');
      return;
    }
    if (!editFullName.trim()) {
      addToast('กรุณากรอกชื่อ-นามสกุล', 'error');
      return;
    }

    const success = onUpdateStudent({
      ...std,
      no,
      studentId: editStudentId.trim() || undefined,
      fullName: editFullName.trim(),
    });

    if (success) {
      setEditingId(null);
    }
  };

  const handleDelete = (id: string, name: string) => {
    if (!isAdmin) {
      addToast('เฉพาะผู้ดูแลระบบ (Admin) เท่านั้นที่สามารถลบข้อมูลได้', 'error');
      return;
    }
    setConfirmDeleteId(id);
    setConfirmDeleteName(name);
  };

  return (
    <div className="space-y-5 font-sans">
      {/* Read-Only Notice for User */}
      {!isAdmin && (
        <div className="p-4 bg-amber-50/80 border border-amber-200 rounded-[16px] flex items-center gap-3 text-xs text-amber-800 font-semibold">
          <Lock className="w-4 h-4 text-amber-600 shrink-0" />
          <span>สิทธิ์ผู้ใช้งานทั่วไป (User): ดูข้อมูลรายชื่อนักเรียนได้เท่านั้น ไม่สามารถเพิ่ม แก้ไข หรือลบข้อมูลนักเรียนได้</span>
        </div>
      )}

      {/* Dropdown Select Class */}
      <div className="bg-white kids-card border border-violet-100 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-[14px] bg-violet-50 text-violet-600 border border-violet-200 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <span className="block text-xs font-bold text-violet-600">รายชื่อนักเรียน</span>
            <h2 className="text-lg sm:text-xl font-display font-bold text-slate-800">จัดการข้อมูลนักเรียน</h2>
          </div>
        </div>
        <div className="w-full sm:w-72">
          {appData.classrooms.length === 0 ? (
            <p className="text-rose-500 text-sm font-semibold">กรุณาเพิ่มชั้นเรียนในเมนู "ชั้นเรียน" ก่อน</p>
          ) : (
            <select
              value={selectedClassId}
              onChange={e => {
                setSelectedClassId(e.target.value);
                setSearchQuery('');
              }}
              className="kids-input w-full px-4 py-2.5 border border-violet-200 text-sm focus:outline-none focus:border-violet-400 focus:ring-3 focus:ring-violet-100 bg-violet-50/40 font-semibold text-slate-700 cursor-pointer"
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
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {/* Add Student Pane (Admin Only) */}
          {isAdmin && (
            <div className="lg:col-span-1 space-y-5">
              {/* Single Add Box */}
              <div className="bg-white kids-card border border-violet-100 p-5 sm:p-6">
                <h3 className="text-base font-display font-bold text-slate-800 mb-4 flex items-center gap-2.5">
                  <span className="p-2 bg-violet-50 text-violet-600 rounded-[12px] border border-violet-100">
                    <Plus className="w-4 h-4" />
                  </span>
                  <span>เพิ่มนักเรียนรายคน</span>
                </h3>
                <form onSubmit={handleSingleAdd} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">เลขที่</label>
                    <input
                      type="number"
                      value={studentNo}
                      onChange={e => setStudentNo(e.target.value)}
                      placeholder="เช่น 1, 2"
                      required
                      min="1"
                      className="kids-input w-full px-4 py-2.5 border border-violet-200 text-sm focus:outline-none focus:border-violet-400 focus:ring-3 focus:ring-violet-100 bg-violet-50/20 focus:bg-white font-medium text-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">รหัสประจำตัว (ไม่บังคับ)</label>
                    <input
                      type="text"
                      value={studentId}
                      onChange={e => setStudentId(e.target.value)}
                      placeholder="เช่น 12345"
                      className="kids-input w-full px-4 py-2.5 border border-violet-200 text-sm focus:outline-none focus:border-violet-400 focus:ring-3 focus:ring-violet-100 bg-violet-50/20 focus:bg-white font-medium text-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">ชื่อ-นามสกุล</label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      placeholder="เด็กชายวิชาการ ขยันเรียน"
                      required
                      className="kids-input w-full px-4 py-2.5 border border-violet-200 text-sm focus:outline-none focus:border-violet-400 focus:ring-3 focus:ring-violet-100 bg-violet-50/20 focus:bg-white font-medium text-slate-700"
                    />
                  </div>
                  <button
                    type="submit"
                    className="kids-btn w-full bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white font-bold px-4 text-sm flex items-center justify-center gap-2 shadow-sm shadow-violet-200 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>เพิ่มนักเรียน</span>
                  </button>
                </form>
              </div>

              {/* Bulk Add Button Box */}
              <div className="bg-white kids-card border border-emerald-100 p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-[14px] border border-emerald-100 shrink-0">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-display font-bold text-slate-800">นำเข้าหลายคนจาก Excel</h4>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      คัดลอกรายชื่อจาก Excel หรือ Google Sheets แล้ววางได้ทันที
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowBulkModal(true)}
                  className="kids-btn w-full bg-emerald-50/80 hover:bg-emerald-100/80 border border-emerald-200 text-emerald-800 font-bold px-4 text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  <span>เปิดช่องนำเข้า Excel</span>
                </button>
              </div>
            </div>
          )}

          {/* Student List Pane */}
          <div className={isAdmin ? 'lg:col-span-2 space-y-4' : 'col-span-3 space-y-4'}>
            <div className="bg-white kids-card border border-violet-100 p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                <div>
                  <h3 className="text-base sm:text-lg font-display font-bold text-slate-800">
                    รายชื่อนักเรียนห้อง {activeClassroom?.roomName}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 font-medium tabular-nums">
                    เรียงตามเลขที่ · รวมทั้งหมด {classStudents.length} คน
                  </p>
                </div>

                <div className="relative sm:max-w-xs w-full">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none">
                    <Search className="h-4 w-4 text-slate-400" />
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="ค้นตามชื่อ / เลขที่ / รหัส..."
                    className="kids-input w-full pl-10 pr-4 py-2.5 border border-violet-200 text-sm focus:outline-none focus:border-violet-400 focus:ring-3 focus:ring-violet-100 bg-violet-50/30 focus:bg-white"
                  />
                </div>
              </div>

              {filteredStudents.length === 0 ? (
                <div className="text-center py-10 border-2 border-dashed border-violet-100 rounded-[20px] space-y-3">
                  <div className="w-32 h-32 rounded-[18px] overflow-hidden border border-violet-100 mx-auto">
                    <CuteIllustration variant="backpack" className="w-full h-full" />
                  </div>
                  <p className="text-slate-500 text-sm font-semibold">ไม่พบข้อมูลนักเรียนในห้องนี้</p>
                </div>
              ) : (
                <>
                  {/* MOBILE CARD VIEW (< md) */}
                  <div className="md:hidden space-y-3">
                    {filteredStudents.map(std => (
                      <div
                        key={std.id}
                        className="kids-card kids-card-hover bg-gradient-to-br from-white to-violet-50/30 border border-violet-100 p-4"
                      >
                        {editingId === std.id ? (
                          <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-2.5">
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-500 mb-1">เลขที่</label>
                                <input
                                  type="number"
                                  value={editNo}
                                  onChange={e => setEditNo(e.target.value)}
                                  className="kids-input w-full px-3 py-2 border border-violet-200 text-sm bg-white"
                                  min="1"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-500 mb-1">รหัสประจำตัว</label>
                                <input
                                  type="text"
                                  value={editStudentId}
                                  onChange={e => setEditStudentId(e.target.value)}
                                  className="kids-input w-full px-3 py-2 border border-violet-200 text-sm bg-white"
                                  placeholder="รหัส"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-500 mb-1">ชื่อ-นามสกุล</label>
                              <input
                                type="text"
                                value={editFullName}
                                onChange={e => setEditFullName(e.target.value)}
                                className="kids-input w-full px-3 py-2 border border-violet-200 text-sm bg-white"
                                placeholder="ชื่อ-นามสกุล"
                              />
                            </div>
                            <div className="flex gap-2 pt-1">
                              <button
                                onClick={() => setEditingId(null)}
                                className="kids-btn flex-1 bg-slate-100 text-slate-700 font-semibold text-xs flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <X className="w-4 h-4" /> ยกเลิก
                              </button>
                              <button
                                onClick={() => handleSaveEdit(std)}
                                className="kids-btn flex-1 bg-emerald-500 text-white font-semibold text-xs flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <Check className="w-4 h-4" /> บันทึก
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <CuteStudentAvatar seed={std.no} name={std.fullName} size="md" />
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 text-xs text-violet-700 font-semibold tabular-nums">
                                  <span>เลขที่ {std.no}</span>
                                  {std.studentId && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-mono text-slate-500">รหัส {std.studentId}</span>
                                    </>
                                  )}
                                </div>
                                <div className="text-sm font-bold text-slate-800 truncate mt-0.5">
                                  {std.fullName}
                                </div>
                              </div>
                            </div>

                            {isAdmin && (
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  onClick={() => handleStartEdit(std)}
                                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-sky-600 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-[14px] cursor-pointer"
                                  title="แก้ไขนักเรียน"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDelete(std.id, std.fullName)}
                                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-[14px] cursor-pointer"
                                  title="ลบนักเรียน"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* DESKTOP / TABLET TABLE VIEW (md+) */}
                  <div className="hidden md:block overflow-x-auto rounded-[16px] border border-violet-100">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-violet-50/70 text-slate-700 text-xs font-bold">
                          <th className="py-3.5 px-4 w-20">เลขที่</th>
                          <th className="py-3.5 px-4 w-32">รหัสประจำตัว</th>
                          <th className="py-3.5 px-4">ชื่อ-นามสกุล</th>
                          {isAdmin && <th className="py-3.5 px-4 w-28 text-right">การจัดการ</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-violet-100/80 text-sm text-slate-700">
                        {filteredStudents.map(std => (
                          <tr key={std.id} className="hover:bg-violet-50/30 transition-colors">
                            {editingId === std.id ? (
                              <>
                                <td className="py-2.5 px-3">
                                  <input
                                    type="number"
                                    value={editNo}
                                    onChange={e => setEditNo(e.target.value)}
                                    className="kids-input w-full px-2.5 py-1.5 border border-violet-200 focus:outline-none focus:border-violet-400 text-xs"
                                    min="1"
                                  />
                                </td>
                                <td className="py-2.5 px-3">
                                  <input
                                    type="text"
                                    value={editStudentId}
                                    onChange={e => setEditStudentId(e.target.value)}
                                    className="kids-input w-full px-2.5 py-1.5 border border-violet-200 focus:outline-none focus:border-violet-400 text-xs"
                                    placeholder="รหัส"
                                  />
                                </td>
                                <td className="py-2.5 px-3">
                                  <input
                                    type="text"
                                    value={editFullName}
                                    onChange={e => setEditFullName(e.target.value)}
                                    className="kids-input w-full px-2.5 py-1.5 border border-violet-200 focus:outline-none focus:border-violet-400 text-xs"
                                    placeholder="ชื่อ-สกุล"
                                  />
                                </td>
                                <td className="py-2.5 px-3 text-right">
                                  <div className="flex items-center justify-end gap-1.5">
                                    <button
                                      onClick={() => setEditingId(null)}
                                      className="p-2 text-slate-500 hover:bg-slate-100 rounded-[12px] cursor-pointer"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                    <button
                                      onClick={() => handleSaveEdit(std)}
                                      className="p-2 text-emerald-600 bg-emerald-50 hover:bg-emerald-100 rounded-[12px] cursor-pointer"
                                    >
                                      <Check className="w-4 h-4" />
                                    </button>
                                  </div>
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="py-3.5 px-4 font-bold text-slate-700 font-mono tabular-nums">{std.no}</td>
                                <td className="py-3.5 px-4 font-mono tabular-nums text-slate-500 text-xs">{std.studentId || '-'}</td>
                                <td className="py-3.5 px-4">
                                  <div className="flex items-center gap-3">
                                    <CuteStudentAvatar seed={std.no} name={std.fullName} size="sm" />
                                    <span className="font-semibold text-slate-800">{std.fullName}</span>
                                  </div>
                                </td>
                                {isAdmin && (
                                  <td className="py-3.5 px-4 text-right">
                                    <div className="flex items-center justify-end gap-1.5">
                                      <button
                                        onClick={() => handleStartEdit(std)}
                                        className="p-2 text-slate-500 hover:text-sky-600 hover:bg-sky-50 rounded-[12px] cursor-pointer transition-colors"
                                        title="แก้ไขนักเรียน"
                                      >
                                        <Edit2 className="w-4 h-4" />
                                      </button>
                                      <button
                                        onClick={() => handleDelete(std.id, std.fullName)}
                                        className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-[12px] cursor-pointer transition-colors"
                                        title="ลบนักเรียน"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </td>
                                )}
                              </>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bulk Import Modal Dialog */}
      {showBulkModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white kids-card max-w-xl w-full p-6 border border-emerald-100 relative flex flex-col max-h-[90vh] animate-gentle-pop">
            <button
              onClick={() => setShowBulkModal(false)}
              className="absolute top-4 right-4 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-[12px] text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-4 flex-1 overflow-y-auto pr-1">
              <div className="flex items-center gap-2.5 pt-1">
                <span className="p-2 bg-emerald-50 text-emerald-600 rounded-[12px]">
                  <FileSpreadsheet className="w-5 h-5" />
                </span>
                <h3 className="text-lg font-display font-bold text-slate-800">วางรายชื่อนำเข้าจาก Excel</h3>
              </div>

              <div className="bg-amber-50/80 border border-amber-200 rounded-[16px] p-4 text-amber-900 text-xs space-y-1.5">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  คำแนะนำรูปแบบข้อมูล:
                </p>
                <p>1. ข้อมูลต้องแยกคอลัมน์ด้วย TAB (คัดลอกจาก Excel หรือ Google Sheets โดยตรง)</p>
                <p>2. รูปแบบที่รองรับ:</p>
                <ul className="list-disc list-inside pl-2 space-y-0.5 font-mono text-[11px] bg-white/80 p-2.5 rounded-[12px] mt-1 border border-amber-200">
                  <li>เลขที่[TAB]รหัสประจำตัว[TAB]ชื่อ-นามสกุล</li>
                  <li>เลขที่[TAB]ชื่อ-นามสกุล (รหัสประจำตัวจะว่าง)</li>
                </ul>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">วางข้อมูลตรงนี้:</label>
                <textarea
                  value={bulkInput}
                  onChange={e => setBulkInput(e.target.value)}
                  placeholder="เช่น:&#10;1&#9;10001&#9;เด็กชายสมบัติ มีทอง&#10;2&#9;10002&#9;เด็กหญิงสมรัก สุขใจ&#10;3&#9;เด็กชายกิตติ มีชัย"
                  className="kids-input w-full h-56 px-4 py-3 border border-violet-200 text-xs font-mono focus:outline-none focus:border-violet-400 bg-violet-50/20 focus:bg-white"
                />
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 mt-4 flex items-center justify-end gap-3 shrink-0">
              <button
                onClick={() => setShowBulkModal(false)}
                className="kids-btn px-5 text-sm text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                onClick={handleBulkAdd}
                className="kids-btn px-5 text-sm bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-bold shadow-sm flex items-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>นำเข้าข้อมูลทั้งหมด</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Delete Student Confirmation Modal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 print:hidden">
          <div className="bg-white kids-card max-w-md w-full border border-rose-100 p-6 space-y-5 relative animate-gentle-pop">
            <div className="flex items-center gap-3 text-rose-600">
              <span className="p-3 bg-rose-50 text-rose-600 rounded-[16px] border border-rose-100">
                <Trash2 className="w-6 h-6" />
              </span>
              <div>
                <h3 className="text-lg font-display font-bold text-slate-800">ยืนยันการลบข้อมูลนักเรียน</h3>
                <p className="text-xs text-slate-500 font-medium">การดำเนินการนี้ไม่สามารถย้อนกลับได้</p>
              </div>
            </div>
            <div className="space-y-3">
              <p className="text-sm text-slate-600 leading-relaxed font-medium">
                คุณแน่ใจหรือไม่ที่จะลบข้อมูลของ <strong className="text-slate-900 font-bold">"{confirmDeleteName}"</strong>?
              </p>
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 p-3.5 rounded-[14px] font-semibold leading-relaxed">
                คำเตือน: ข้อมูลนักเรียน ประวัติเช็คชื่อทั้งหมด และบันทึกคะแนนสะสมทั้งหมดของนักเรียนคนนี้จะถูกลบอย่างถาวรทันที
              </p>
            </div>
            <div className="flex gap-3 pt-1">
              <button
                onClick={() => {
                  onDeleteStudent(confirmDeleteId);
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
