import { useState, FormEvent } from 'react';
import { Classroom, AppData } from '../types';
import { Plus, Trash2, Edit2, Users, QrCode, Search, Check, X, ArrowUp, ArrowDown, Layers, SortAsc, Lock, BookOpen } from 'lucide-react';
import CuteIllustration from './CuteIllustration';

export const SUBJECT_GROUPS = [
  { name: 'คณิตศาสตร์', color: 'rose', gradient: 'from-rose-50/70 to-pink-50/20', border: 'border-rose-200', text: 'text-rose-700', bullet: 'bg-rose-400' },
  { name: 'วิทยาศาสตร์และเทคโนโลยี', color: 'sky', gradient: 'from-sky-50/70 to-blue-50/20', border: 'border-sky-200', text: 'text-sky-700', bullet: 'bg-sky-400' },
  { name: 'ภาษาไทย', color: 'amber', gradient: 'from-amber-50/70 to-orange-50/20', border: 'border-amber-200', text: 'text-amber-700', bullet: 'bg-amber-400' },
  { name: 'ภาษาต่างประเทศ', color: 'purple', gradient: 'from-violet-50/70 to-fuchsia-50/20', border: 'border-violet-200', text: 'text-violet-700', bullet: 'bg-violet-400' },
  { name: 'สังคมศึกษา ศาสนา และวัฒนธรรม', color: 'emerald', gradient: 'from-emerald-50/70 to-teal-50/20', border: 'border-emerald-200', text: 'text-emerald-700', bullet: 'bg-emerald-400' },
  { name: 'สุขศึกษาและพลศึกษา', color: 'red', gradient: 'from-orange-50/70 to-rose-50/20', border: 'border-orange-200', text: 'text-orange-700', bullet: 'bg-orange-400' },
  { name: 'ศิลปะ', color: 'yellow', gradient: 'from-yellow-50/70 to-amber-50/20', border: 'border-yellow-200', text: 'text-yellow-700', bullet: 'bg-yellow-400' },
  { name: 'การงานอาชีพ', color: 'slate', gradient: 'from-teal-50/70 to-cyan-50/20', border: 'border-teal-200', text: 'text-teal-700', bullet: 'bg-teal-400' },
  { name: 'อื่นๆ / กิจกรรมพัฒนาผู้เรียน', color: 'zinc', gradient: 'from-indigo-50/60 to-sky-50/20', border: 'border-indigo-200', text: 'text-indigo-700', bullet: 'bg-indigo-400' },
];

export const getGroupStyle = (groupName?: string) => {
  const name = groupName || 'อื่นๆ / กิจกรรมพัฒนาผู้เรียน';
  const found = SUBJECT_GROUPS.find(g => g.name === name);
  return found || SUBJECT_GROUPS[SUBJECT_GROUPS.length - 1];
};

interface ClassroomsTabProps {
  appData: AppData;
  isAdmin: boolean;
  onAddClassroom: (classroom: Omit<Classroom, 'id'>) => void;
  onUpdateClassroom: (classroom: Classroom) => void;
  onDeleteClassroom: (id: string) => void;
  onReorderClassrooms?: (classrooms: Classroom[]) => void;
  addToast: (message: string, type: 'success' | 'error') => void;
}

export default function ClassroomsTab({
  appData,
  isAdmin,
  onAddClassroom,
  onUpdateClassroom,
  onDeleteClassroom,
  onReorderClassrooms,
  addToast,
}: ClassroomsTabProps) {
  const [subjectName, setSubjectName] = useState('');
  const [roomName, setRoomName] = useState('');
  const [teacherName, setTeacherName] = useState('');
  const [subjectGroup, setSubjectGroup] = useState('อื่นๆ / กิจกรรมพัฒนาผู้เรียน');
  const [searchQuery, setSearchQuery] = useState('');

  const [viewMode, setViewMode] = useState<'custom' | 'grouped'>('custom');

  // Edit mode state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editSubject, setEditSubject] = useState('');
  const [editRoom, setEditRoom] = useState('');
  const [editTeacher, setEditTeacher] = useState('');
  const [editSubjectGroup, setEditSubjectGroup] = useState('อื่นๆ / กิจกรรมพัฒนาผู้เรียน');

  // QR Code Modal State
  const [qrClass, setQrClass] = useState<Classroom | null>(null);

  // Delete confirmation modal state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteName, setConfirmDeleteName] = useState<string>('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!subjectName.trim() || !roomName.trim() || !teacherName.trim()) {
      addToast('กรุณากรอกข้อมูลให้ครบถ้วน', 'error');
      return;
    }
    onAddClassroom({
      subjectName: subjectName.trim(),
      roomName: roomName.trim(),
      teacherName: teacherName.trim(),
      subjectGroup,
    });
    setSubjectName('');
    setRoomName('');
    setTeacherName('');
    setSubjectGroup('อื่นๆ / กิจกรรมพัฒนาผู้เรียน');
  };

  const handleStartEdit = (cls: Classroom) => {
    setEditingId(cls.id);
    setEditSubject(cls.subjectName);
    setEditRoom(cls.roomName);
    setEditTeacher(cls.teacherName);
    setEditSubjectGroup(cls.subjectGroup || 'อื่นๆ / กิจกรรมพัฒนาผู้เรียน');
  };

  const handleSaveEdit = (id: string) => {
    if (!editSubject.trim() || !editRoom.trim() || !editTeacher.trim()) {
      addToast('กรุณากรอกข้อมูลให้ครบถ้วน', 'error');
      return;
    }
    onUpdateClassroom({
      id,
      subjectName: editSubject.trim(),
      roomName: editRoom.trim(),
      teacherName: editTeacher.trim(),
      subjectGroup: editSubjectGroup,
    });
    setEditingId(null);
  };

  const handleMove = (id: string, direction: 'UP' | 'DOWN') => {
    if (!onReorderClassrooms) return;
    const list = [...appData.classrooms];
    const index = list.findIndex(c => c.id === id);
    if (index === -1) return;

    if (direction === 'UP' && index > 0) {
      const temp = list[index];
      list[index] = list[index - 1];
      list[index - 1] = temp;
      onReorderClassrooms(list);
      addToast('เลื่อนลำดับห้องเรียนขึ้นเรียบร้อย', 'success');
    } else if (direction === 'DOWN' && index < list.length - 1) {
      const temp = list[index];
      list[index] = list[index + 1];
      list[index + 1] = temp;
      onReorderClassrooms(list);
      addToast('เลื่อนลำดับห้องเรียนลงเรียบร้อย', 'success');
    }
  };

  const handleDelete = (id: string, name: string) => {
    setConfirmDeleteId(id);
    setConfirmDeleteName(name);
  };

  const getStudentCount = (classId: string) => {
    return appData.students.filter(s => s.classId === classId).length;
  };

  const filteredClassrooms = appData.classrooms.filter(
    c =>
      c.subjectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.roomName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.teacherName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderClassroomCard = (cls: Classroom) => {
    const isFirst = appData.classrooms.findIndex(c => c.id === cls.id) === 0;
    const isLast = appData.classrooms.findIndex(c => c.id === cls.id) === appData.classrooms.length - 1;
    const groupStyle = getGroupStyle(cls.subjectGroup);

    return (
      <div
        key={cls.id}
        className={`kids-card kids-card-hover bg-gradient-to-br ${groupStyle.gradient} bg-white border ${groupStyle.border} p-5 flex flex-col justify-between`}
      >
        <div className="space-y-3">
          {editingId === cls.id ? (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">ชื่อวิชา</label>
                <input
                  type="text"
                  value={editSubject}
                  onChange={e => setEditSubject(e.target.value)}
                  className="kids-input w-full px-3 py-2 text-sm bg-white border border-indigo-200 focus:outline-none focus:border-indigo-400"
                  placeholder="ชื่อวิชา"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">กลุ่มสาระ</label>
                <select
                  value={editSubjectGroup}
                  onChange={e => setEditSubjectGroup(e.target.value)}
                  className="kids-input w-full px-3 py-2 text-sm bg-white border border-indigo-200 focus:outline-none focus:border-indigo-400 cursor-pointer font-medium text-slate-700"
                >
                  {SUBJECT_GROUPS.map(g => (
                    <option key={g.name} value={g.name}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">ห้องเรียน / ชั้นปี</label>
                <input
                  type="text"
                  value={editRoom}
                  onChange={e => setEditRoom(e.target.value)}
                  className="kids-input w-full px-3 py-2 text-sm bg-white border border-indigo-200 focus:outline-none focus:border-indigo-400"
                  placeholder="ห้องเรียน"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">ครูผู้สอน</label>
                <input
                  type="text"
                  value={editTeacher}
                  onChange={e => setEditTeacher(e.target.value)}
                  className="kids-input w-full px-3 py-2 text-sm bg-white border border-indigo-200 focus:outline-none focus:border-indigo-400"
                  placeholder="ครูผู้สอน"
                />
              </div>
              <div className="flex gap-2 justify-end pt-1">
                <button
                  onClick={() => setEditingId(null)}
                  className="kids-btn px-4 text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-4 h-4" /> ยกเลิก
                </button>
                <button
                  onClick={() => handleSaveEdit(cls.id)}
                  className="kids-btn px-4 text-xs bg-emerald-500 hover:bg-emerald-600 text-white font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-4 h-4" /> บันทึก
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span className="text-indigo-700">ห้อง {cls.roomName}</span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className={`truncate ${groupStyle.text}`}>{groupStyle.name}</span>
                </div>
                <h3 className="text-base sm:text-lg font-display font-bold text-slate-800 line-clamp-1">
                  {cls.subjectName}
                </h3>
                <p className="text-xs text-slate-600 font-medium">
                  ครูผู้สอน: <span className="text-slate-800 font-semibold">{cls.teacherName}</span>
                </p>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
                <span className="flex items-center gap-1.5 font-semibold">
                  <Users className="w-4 h-4 text-indigo-500" />
                  นักเรียน <strong className="text-indigo-700 tabular-nums">{getStudentCount(cls.id)}</strong> คน
                </span>
              </div>
            </>
          )}
        </div>

        {editingId !== cls.id && (
          <div className="flex items-center justify-between border-t border-slate-200/60 mt-4 pt-3.5 gap-2">
            <button
              onClick={() => setQrClass(cls)}
              className="kids-btn text-xs text-indigo-700 bg-white/90 hover:bg-indigo-50 border border-indigo-200 font-bold flex items-center gap-1.5 px-3.5 cursor-pointer"
            >
              <QrCode className="w-4 h-4" />
              <span>QR Code</span>
            </button>

            <div className="flex items-center gap-1.5">
              {isAdmin && viewMode === 'custom' && !searchQuery.trim() && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleMove(cls.id, 'UP')}
                    disabled={isFirst}
                    className={`min-w-[38px] min-h-[38px] flex items-center justify-center rounded-[12px] border transition-colors ${
                      isFirst
                        ? 'text-slate-300 border-slate-100 bg-white/40 cursor-not-allowed'
                        : 'text-slate-600 border-slate-200 bg-white hover:text-indigo-600 hover:border-indigo-200 cursor-pointer'
                    }`}
                    title="เลื่อนขึ้น"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleMove(cls.id, 'DOWN')}
                    disabled={isLast}
                    className={`min-w-[38px] min-h-[38px] flex items-center justify-center rounded-[12px] border transition-colors ${
                      isLast
                        ? 'text-slate-300 border-slate-100 bg-white/40 cursor-not-allowed'
                        : 'text-slate-600 border-slate-200 bg-white hover:text-indigo-600 hover:border-indigo-200 cursor-pointer'
                    }`}
                    title="เลื่อนลง"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {isAdmin && (
                <>
                  <button
                    onClick={() => handleStartEdit(cls)}
                    className="min-w-[38px] min-h-[38px] flex items-center justify-center text-sky-600 bg-white hover:bg-sky-50 border border-sky-200 rounded-[12px] cursor-pointer transition-colors"
                    title="แก้ไขชั้นเรียน"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(cls.id, cls.subjectName)}
                    className="min-w-[38px] min-h-[38px] flex items-center justify-center text-rose-600 bg-white hover:bg-rose-50 border border-rose-200 rounded-[12px] cursor-pointer transition-colors"
                    title="ลบชั้นเรียน"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5 font-sans">
      {!isAdmin && (
        <div className="p-4 bg-amber-50/80 border border-amber-200 rounded-[16px] flex items-center gap-3 text-xs text-amber-800 font-semibold">
          <Lock className="w-4 h-4 text-amber-600 shrink-0" />
          <span>สิทธิ์ผู้ใช้งานทั่วไป (User): ดูข้อมูลชั้นเรียนและ QR Code ได้เท่านั้น ไม่สามารถเพิ่ม แก้ไข จัดลำดับ หรือลบชั้นเรียนได้</span>
        </div>
      )}

      {/* Add Class Form (Admin Only) */}
      {isAdmin && (
        <div className="bg-white kids-card border border-indigo-100 p-5 sm:p-6">
          <h2 className="text-lg font-display font-bold text-slate-800 mb-4 flex items-center gap-2.5">
            <span className="p-2 bg-indigo-50 text-indigo-600 rounded-[12px] border border-indigo-100">
              <BookOpen className="w-5 h-5" />
            </span>
            <span>เพิ่มชั้นเรียนใหม่</span>
          </h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-end">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">ชื่อวิชา</label>
              <input
                type="text"
                value={subjectName}
                onChange={e => setSubjectName(e.target.value)}
                placeholder="เช่น คณิตศาสตร์ ป.4"
                className="kids-input w-full px-3.5 py-2.5 border border-indigo-200 text-sm focus:outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-100 bg-indigo-50/20 focus:bg-white font-medium text-slate-700"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">กลุ่มสาระ</label>
              <select
                value={subjectGroup}
                onChange={e => setSubjectGroup(e.target.value)}
                className="kids-input w-full px-3 py-2.5 border border-indigo-200 text-sm focus:outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-100 bg-indigo-50/20 font-semibold text-slate-700 cursor-pointer"
              >
                {SUBJECT_GROUPS.map(g => (
                  <option key={g.name} value={g.name}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">ห้องเรียน / ชั้นปี</label>
              <input
                type="text"
                value={roomName}
                onChange={e => setRoomName(e.target.value)}
                placeholder="เช่น ป.4/1"
                className="kids-input w-full px-3.5 py-2.5 border border-indigo-200 text-sm focus:outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-100 bg-indigo-50/20 focus:bg-white font-medium text-slate-700"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">ครูผู้สอน</label>
              <input
                type="text"
                value={teacherName}
                onChange={e => setTeacherName(e.target.value)}
                placeholder="เช่น ครูสมใจ"
                className="kids-input w-full px-3.5 py-2.5 border border-indigo-200 text-sm focus:outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-100 bg-indigo-50/20 focus:bg-white font-medium text-slate-700"
              />
            </div>
            <button
              type="submit"
              className="kids-btn w-full bg-gradient-to-r from-indigo-500 to-sky-500 hover:from-indigo-600 hover:to-sky-600 text-white font-bold px-4 text-sm flex items-center justify-center gap-2 shadow-sm shadow-indigo-200 cursor-pointer sm:col-span-2 lg:col-span-1"
            >
              <Plus className="w-4 h-4" />
              <span>สร้างชั้นเรียน</span>
            </button>
          </form>
        </div>
      )}

      {/* Classroom List & Search */}
      <div className="bg-white kids-card border border-indigo-100 p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <h2 className="text-lg font-display font-bold text-slate-800">
            รายชื่อชั้นเรียนทั้งหมด ({appData.classrooms.length})
          </h2>
          <div className="relative max-w-md w-full">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none">
              <Search className="h-4 w-4 text-slate-400" />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="ค้นหาตามชื่อวิชา, ห้องเรียน, ครูผู้สอน..."
              className="kids-input w-full pl-10 pr-4 py-2.5 border border-indigo-200 text-sm focus:outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-100 bg-indigo-50/20 focus:bg-white"
            />
          </div>
        </div>

        {/* Toggle View Options */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-indigo-50/40 border border-indigo-100 p-3.5 rounded-[16px] mb-5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setViewMode('custom')}
              className={`kids-btn px-4 text-xs font-bold flex items-center gap-2 cursor-pointer ${
                viewMode === 'custom'
                  ? 'bg-white text-indigo-700 shadow-xs border border-indigo-200'
                  : 'text-slate-600 hover:bg-white/60 border border-transparent'
              }`}
            >
              <SortAsc className="w-4 h-4" />
              <span>เรียงลำดับเอง</span>
            </button>
            <button
              onClick={() => setViewMode('grouped')}
              className={`kids-btn px-4 text-xs font-bold flex items-center gap-2 cursor-pointer ${
                viewMode === 'grouped'
                  ? 'bg-white text-indigo-700 shadow-xs border border-indigo-200'
                  : 'text-slate-600 hover:bg-white/60 border border-transparent'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>แยกตามกลุ่มสาระ</span>
            </button>
          </div>

          <div className="text-xs text-slate-500 font-medium">
            {viewMode === 'custom'
              ? 'ใช้ปุ่มลูกศรบนการ์ดเพื่อสลับลำดับชั้นเรียนได้ทันที'
              : 'จัดกลุ่มห้องเรียนตามกลุ่มสาระการเรียนรู้และสีพาสเทลประจำวิชา'}
          </div>
        </div>

        {filteredClassrooms.length === 0 ? (
          <div className="text-center py-10 border-2 border-dashed border-indigo-100 rounded-[20px] space-y-3">
            <div className="w-32 h-32 rounded-[18px] overflow-hidden border border-indigo-100 mx-auto">
              <CuteIllustration variant="backpack" className="w-full h-full" />
            </div>
            <p className="text-slate-500 text-sm font-semibold">ไม่พบข้อมูลชั้นเรียน</p>
          </div>
        ) : viewMode === 'grouped' ? (
          <div className="space-y-7">
            {(() => {
              const groupsWithClassrooms = SUBJECT_GROUPS.map(group => {
                const classrooms = filteredClassrooms.filter(c => {
                  const cGroup = c.subjectGroup || 'อื่นๆ / กิจกรรมพัฒนาผู้เรียน';
                  return cGroup === group.name;
                });
                return { ...group, classrooms };
              }).filter(g => g.classrooms.length > 0);

              if (groupsWithClassrooms.length === 0) {
                return (
                  <div className="text-center py-12 border-2 border-dashed border-indigo-100 rounded-[20px]">
                    <p className="text-slate-500 text-sm font-semibold">ไม่พบข้อมูลชั้นเรียนในกลุ่มนี้</p>
                  </div>
                );
              }

              return groupsWithClassrooms.map(group => (
                <div key={group.name} className="space-y-3.5 pb-6 border-b border-slate-100 last:border-0 last:pb-0">
                  <div className="flex items-center gap-2.5">
                    <span className={`w-3 h-3 rounded-full ${group.bullet}`} />
                    <h3 className="text-sm font-display font-bold text-slate-800">
                      {group.name} · <span className="text-slate-500 font-medium">{group.classrooms.length} ชั้นเรียน</span>
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                    {group.classrooms.map(cls => renderClassroomCard(cls))}
                  </div>
                </div>
              ));
            })()}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {filteredClassrooms.map(cls => renderClassroomCard(cls))}
          </div>
        )}
      </div>

      {/* QR Code Modal Dialog */}
      {qrClass && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white kids-card max-w-sm w-full p-6 border border-indigo-100 relative animate-gentle-pop">
            <button
              onClick={() => setQrClass(null)}
              className="absolute top-4 right-4 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-[12px] text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-3 pt-2">
              <div className="text-xs font-bold text-indigo-600">ห้อง {qrClass.roomName}</div>
              <h3 className="text-lg font-display font-bold text-slate-800">{qrClass.subjectName}</h3>
              <p className="text-xs text-slate-500">ครูผู้สอน: {qrClass.teacherName}</p>

              <div className="bg-indigo-50/40 p-4 rounded-[18px] inline-block border border-indigo-100 my-2">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(qrClass.id)}`}
                  alt={`QR Code สำหรับ ${qrClass.subjectName}`}
                  referrerPolicy="no-referrer"
                  className="w-48 h-48 mx-auto rounded-[10px]"
                />
              </div>

              <div className="text-[11px] font-mono text-slate-500 bg-slate-50 py-2 px-3 rounded-[12px]">
                ID: {qrClass.id}
              </div>

              <p className="text-xs text-slate-500">ใช้สแกนเพื่อเข้าถึงชั้นเรียนหรือระบุตัวตนในการเช็คชื่อ</p>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 print:hidden">
          <div className="bg-white kids-card max-w-md w-full border border-rose-100 p-6 space-y-5 relative animate-gentle-pop">
            <div className="flex items-center gap-3 text-rose-600">
              <span className="p-3 bg-rose-50 text-rose-600 rounded-[16px] border border-rose-100">
                <Trash2 className="w-6 h-6" />
              </span>
              <div>
                <h3 className="text-lg font-display font-bold text-slate-800">ยืนยันการลบชั้นเรียน</h3>
                <p className="text-xs text-slate-500 font-medium">การดำเนินการนี้ไม่สามารถย้อนกลับได้</p>
              </div>
            </div>
            <div className="space-y-3">
              <p className="text-sm text-slate-600 leading-relaxed font-medium">
                คุณแน่ใจหรือไม่ที่จะลบชั้นเรียน <strong className="text-slate-900 font-bold">"{confirmDeleteName}"</strong>?
              </p>
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 p-3.5 rounded-[14px] font-semibold leading-relaxed">
                คำเตือน: การลบห้องเรียนจะทำให้รายชื่อนักเรียน ประวัติเช็คชื่อ และคะแนนทั้งหมดในห้องนี้ถูกลบอย่างถาวรทันที
              </p>
            </div>
            <div className="flex gap-3 pt-1">
              <button
                onClick={() => {
                  onDeleteClassroom(confirmDeleteId);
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
