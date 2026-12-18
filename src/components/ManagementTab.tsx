import { useState, useEffect, FormEvent } from 'react';
import { AppData, SystemSettings } from '../types';
import { Settings, BarChart3, Download, Upload, Trash2, ArrowUpCircle, AlertTriangle, Check, ShieldCheck, Cloud, Sparkles } from 'lucide-react';

interface ManagementTabProps {
  appData: AppData;
  googleUser: any;
  isSyncing: boolean;
  onGoogleLogin: () => Promise<void>;
  onGoogleLogout: () => Promise<void>;
  onSaveToFirebase?: () => Promise<void>;
  onPullFromFirebase?: () => Promise<void>;
  firebaseProjectName?: string;
  realtimeStatus?: 'connected' | 'connecting' | 'disconnected';
  lastSyncTime?: string;
  onUpdateSettings: (settings: SystemSettings) => void;
  onImportData: (data: AppData) => void;
  onDeleteAllStudents: () => void;
  onPromoteClassrooms: () => void;
  addToast: (message: string, type: 'success' | 'error') => void;
}

export default function ManagementTab({
  appData,
  googleUser,
  isSyncing,
  onSaveToFirebase,
  onPullFromFirebase,
  firebaseProjectName = 'data69-school',
  realtimeStatus = 'connected',
  lastSyncTime,
  onUpdateSettings,
  onImportData,
  onDeleteAllStudents,
  onPromoteClassrooms,
  addToast,
}: ManagementTabProps) {
  const [systemName, setSystemName] = useState(appData.settings.systemName);
  const [schoolName, setSchoolName] = useState(appData.settings.schoolName);
  const [adminPin, setAdminPin] = useState(appData.settings.adminPin);
  const [userPin, setUserPin] = useState(appData.settings.userPin);
  const [maxStudentsLimit, setMaxStudentsLimit] = useState(appData.settings.maxStudentsLimit ?? 999);
  const [isUnlimitedQuota, setIsUnlimitedQuota] = useState(appData.settings.isUnlimitedQuota ?? true);
  const [academicHeadName, setAcademicHeadName] = useState(appData.settings.academicHeadName ?? '');
  const [directorName, setDirectorName] = useState(appData.settings.directorName ?? '');

  useEffect(() => {
    setSystemName(appData.settings.systemName);
    setSchoolName(appData.settings.schoolName);
    setAdminPin(appData.settings.adminPin);
    setUserPin(appData.settings.userPin);
    setMaxStudentsLimit(appData.settings.maxStudentsLimit ?? 999);
    setIsUnlimitedQuota(appData.settings.isUnlimitedQuota ?? true);
    setAcademicHeadName(appData.settings.academicHeadName ?? '');
    setDirectorName(appData.settings.directorName ?? '');
  }, [appData.settings]);

  const [pastedJson, setPastedJson] = useState('');
  const [showImportArea, setShowImportArea] = useState(false);

  const [confirmAction, setConfirmAction] = useState<'DELETE_ALL_STUDENTS' | 'PROMOTE_CLASSROOMS' | null>(null);
  const [confirmStep, setConfirmStep] = useState<number>(1);

  const totalClassrooms = appData.classrooms.length;
  const totalStudents = appData.students.length;
  const totalAttendance = appData.attendance.length;
  const totalScores = appData.scores.length;

  const handleSettingsSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!systemName.trim() || !schoolName.trim() || !adminPin.trim() || !userPin.trim()) {
      addToast('กรุณากรอกข้อมูลตั้งค่าให้ครบถ้วน', 'error');
      return;
    }

    if (adminPin.length < 4 || userPin.length < 4) {
      addToast('รหัส PIN ต้องมีอย่างน้อย 4 ตัวอักษร', 'error');
      return;
    }

    onUpdateSettings({
      systemName: systemName.trim(),
      schoolName: schoolName.trim(),
      adminPin: adminPin.trim(),
      userPin: userPin.trim(),
      maxStudentsLimit,
      isUnlimitedQuota,
      academicHeadName: academicHeadName.trim(),
      directorName: directorName.trim(),
    });
  };

  const handleExportJSON = () => {
    try {
      const dataStr = JSON.stringify(appData, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
      const exportFileDefaultName = `classroom_backup_${new Date().toISOString().slice(0, 10)}.json`;

      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();

      addToast('ส่งออกข้อมูลสำรองเสร็จสิ้น', 'success');
    } catch {
      addToast('ไม่สามารถส่งออกข้อมูลได้', 'error');
    }
  };

  const handleImportJSON = () => {
    if (!pastedJson.trim()) {
      addToast('กรุณากรอกหรือวางโค้ดข้อมูลสำรอง', 'error');
      return;
    }

    try {
      const parsed = JSON.parse(pastedJson);

      if (
        parsed.settings &&
        Array.isArray(parsed.classrooms) &&
        Array.isArray(parsed.students) &&
        Array.isArray(parsed.attendance) &&
        Array.isArray(parsed.assignments) &&
        Array.isArray(parsed.scores)
      ) {
        onImportData(parsed);
        setPastedJson('');
        setShowImportArea(false);
        setSystemName(parsed.settings.systemName);
        setSchoolName(parsed.settings.schoolName);
        setAdminPin(parsed.settings.adminPin);
        setUserPin(parsed.settings.userPin);
        setAcademicHeadName(parsed.settings.academicHeadName ?? '');
        setDirectorName(parsed.settings.directorName ?? '');
      } else {
        addToast('โครงสร้างไฟล์ JSON ไม่ถูกต้องสำหรับแอปนี้', 'error');
      }
    } catch {
      addToast('รูปแบบโค้ด JSON ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง', 'error');
    }
  };

  const handleDeleteAllStudents = () => {
    setConfirmAction('DELETE_ALL_STUDENTS');
    setConfirmStep(1);
  };

  const handlePromoteClassrooms = () => {
    setConfirmAction('PROMOTE_CLASSROOMS');
    setConfirmStep(1);
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Overview stats panel */}
      <div className="kids-card bg-white border border-sky-100 p-5 sm:p-7">
        <h3 className="text-base sm:text-lg font-display font-bold text-slate-800 mb-5 flex items-center gap-2.5">
          <span className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-[14px]">
            <BarChart3 className="w-5 h-5" />
          </span>
          ภาพรวมสถิติระบบ
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          <div className="kids-card-hover bg-sky-50/70 p-4 sm:p-5 rounded-[18px] border border-sky-100 text-center">
            <span className="block text-xs text-sky-700 font-bold mb-1">จำนวนชั้นเรียน</span>
            <span className="text-xl font-extrabold font-mono text-slate-800 tabular-nums">{totalClassrooms} ห้อง</span>
          </div>

          <div className="kids-card-hover bg-emerald-50/70 p-4 sm:p-5 rounded-[18px] border border-emerald-100 text-center">
            <span className="block text-xs text-emerald-700 font-bold mb-1">นักเรียนทั้งหมด</span>
            <span className="text-xl font-extrabold font-mono text-slate-800 tabular-nums">{totalStudents} คน</span>
          </div>

          <div className="kids-card-hover bg-amber-50/70 p-4 sm:p-5 rounded-[18px] border border-amber-100 text-center">
            <span className="block text-xs text-amber-700 font-bold mb-1">รายการเช็คชื่อ</span>
            <span className="text-xl font-extrabold font-mono text-slate-800 tabular-nums">{totalAttendance} แถว</span>
          </div>

          <div className="kids-card-hover bg-violet-50/70 p-4 sm:p-5 rounded-[18px] border border-violet-100 text-center">
            <span className="block text-xs text-violet-700 font-bold mb-1">รายการป้อนคะแนน</span>
            <span className="text-xl font-extrabold font-mono text-slate-800 tabular-nums">{totalScores} รายการ</span>
          </div>
        </div>

        {/* Capacity Warning Bar */}
        <div className="mt-6 border-t border-sky-100 pt-5">
          <div className="flex flex-wrap justify-between items-center gap-2 text-xs text-slate-600 font-bold mb-2.5">
            <span>โควตาพื้นที่ฐานข้อมูลนักเรียน</span>
            {appData.settings.isUnlimitedQuota ? (
              <span className="text-emerald-700 font-bold flex items-center gap-1.5 bg-emerald-50 px-3 py-1 rounded-[10px] border border-emerald-200 tabular-nums">
                <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                ใช้งานจริง {totalStudents} คน / ไม่จำกัด (Unlimited)
              </span>
            ) : (
              <span className={`tabular-nums ${totalStudents >= (appData.settings.maxStudentsLimit ?? 999) * 0.9 ? 'text-rose-600 font-bold' : 'text-slate-700 font-bold'}`}>
                {totalStudents} / {appData.settings.maxStudentsLimit ?? 999} คน
              </span>
            )}
          </div>
          <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
            {appData.settings.isUnlimitedQuota ? (
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-400 to-sky-400 transition-all duration-300"
                style={{ width: '100%' }}
              />
            ) : (
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  totalStudents >= (appData.settings.maxStudentsLimit ?? 999) * 0.9
                    ? 'bg-rose-500'
                    : totalStudents >= (appData.settings.maxStudentsLimit ?? 999) * 0.75
                    ? 'bg-amber-400'
                    : 'bg-sky-500'
                }`}
                style={{ width: `${Math.min(100, (totalStudents / (appData.settings.maxStudentsLimit ?? 999)) * 100)}%` }}
              />
            )}
          </div>
          {appData.settings.isUnlimitedQuota ? (
            <div className="mt-3 p-3.5 bg-emerald-50/70 border border-emerald-100 rounded-[14px] flex items-center gap-2.5 text-emerald-800 text-xs font-semibold">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>เปิดใช้งานโควตาฐานข้อมูลระบบคลาวด์แบบไม่จำกัด ร่วมกับ Firebase Firestore เรียบร้อยแล้ว</span>
            </div>
          ) : (
            totalStudents >= (appData.settings.maxStudentsLimit ?? 999) * 0.9 && (
              <div className="mt-3 p-3.5 bg-rose-50 border border-rose-200 rounded-[14px] flex items-center gap-2.5 text-rose-800 text-xs font-semibold">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>แจ้งเตือน: จำนวนนักเรียนใกล้เต็มจำนวนจำกัด ({appData.settings.maxStudentsLimit ?? 999} คน) สามารถเปิดใช้งานโควตาไม่จำกัดได้ที่การตั้งค่าระบบด้านล่าง</span>
              </div>
            )
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* System settings form */}
        <div className="kids-card bg-white border border-sky-100 p-5 sm:p-7">
          <h3 className="text-base sm:text-lg font-display font-bold text-slate-800 mb-5 flex items-center gap-2.5">
            <span className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-[14px]">
              <Settings className="w-5 h-5" />
            </span>
            ตั้งค่าระบบแอปพลิเคชัน
          </h3>

          <form onSubmit={handleSettingsSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">ชื่อระบบ (หัวรายงาน)</label>
              <input
                type="text"
                value={systemName}
                onChange={e => setSystemName(e.target.value)}
                placeholder="เช่น ระบบบริหารจัดการชั้นเรียนออนไลน์"
                className="kids-input w-full px-4 py-2.5 border border-sky-200 text-sm focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100 bg-sky-50/30 text-slate-700 font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">ชื่อโรงเรียน / สถาบัน</label>
              <input
                type="text"
                value={schoolName}
                onChange={e => setSchoolName(e.target.value)}
                placeholder="เช่น โรงเรียนสามัญศึกษา"
                className="kids-input w-full px-4 py-2.5 border border-sky-200 text-sm focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100 bg-sky-50/30 text-slate-700 font-medium"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">ชื่อหัวหน้าฝ่ายวิชาการ</label>
                <input
                  type="text"
                  value={academicHeadName}
                  onChange={e => setAcademicHeadName(e.target.value)}
                  placeholder="เช่น นายรักเรียน ดีเด่น"
                  className="kids-input w-full px-4 py-2.5 border border-sky-200 text-sm focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100 bg-sky-50/30 text-slate-700 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">ชื่อผู้อำนวยการสถานศึกษา</label>
                <input
                  type="text"
                  value={directorName}
                  onChange={e => setDirectorName(e.target.value)}
                  placeholder="เช่น นางสาวใจดี พัฒนา"
                  className="kids-input w-full px-4 py-2.5 border border-sky-200 text-sm focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100 bg-sky-50/30 text-slate-700 font-medium"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">รหัส PIN ผู้ดูแล (Admin)</label>
                <input
                  type="text"
                  maxLength={10}
                  value={adminPin}
                  onChange={e => setAdminPin(e.target.value)}
                  placeholder="รหัสผ่าน Admin"
                  className="kids-input w-full px-4 py-2.5 border border-sky-200 text-sm focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100 bg-sky-50/30 text-slate-700 font-mono font-bold text-center"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">รหัส PIN ทั่วไป (User)</label>
                <input
                  type="text"
                  maxLength={10}
                  value={userPin}
                  onChange={e => setUserPin(e.target.value)}
                  placeholder="รหัสผ่านผู้ใช้งาน"
                  className="kids-input w-full px-4 py-2.5 border border-sky-200 text-sm focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100 bg-sky-50/30 text-slate-700 font-mono font-bold text-center"
                />
              </div>
            </div>

            {/* Student Quota Configuration */}
            <div className="bg-sky-50/50 rounded-[16px] p-4 border border-sky-100 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700">โควตาแบบไม่จำกัด (Unlimited Quota)</label>
                  <span className="text-[11px] text-slate-500">ปลดล็อคข้อจำกัดพื้นที่เก็บข้อมูลนักเรียน</span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={isUnlimitedQuota}
                    onChange={(e) => setIsUnlimitedQuota(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-12 h-7 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-5 peer-checked:after:border-white after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500" />
                </label>
              </div>

              {!isUnlimitedQuota && (
                <div className="pt-3 border-t border-sky-100">
                  <label className="block text-xs font-semibold text-slate-600 mb-2">จำนวนจำกัดนักเรียนสูงสุด (คน)</label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      min={10}
                      max={100000}
                      value={maxStudentsLimit}
                      onChange={(e) => setMaxStudentsLimit(Number(e.target.value))}
                      className="kids-input flex-1 min-w-[90px] px-3 py-2 border border-sky-200 text-sm focus:outline-none focus:border-sky-400 bg-white text-slate-700 font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() => setMaxStudentsLimit(prev => prev + 500)}
                      className="kids-btn px-3.5 py-2 bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-700 font-bold text-xs shrink-0 cursor-pointer"
                    >
                      +500 คน
                    </button>
                    <button
                      type="button"
                      onClick={() => setMaxStudentsLimit(prev => prev + 1000)}
                      className="kids-btn px-3.5 py-2 bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-700 font-bold text-xs shrink-0 cursor-pointer"
                    >
                      +1000 คน
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              className="kids-btn w-full bg-indigo-500 hover:bg-indigo-600 text-white font-bold py-3 px-4 text-sm flex items-center justify-center gap-2 shadow-md shadow-indigo-100 cursor-pointer mt-2"
            >
              <Check className="w-4 h-4" />
              <span>บันทึกการตั้งค่าทันที</span>
            </button>
          </form>
        </div>

        {/* Data backup and bulk management actions */}
        <div className="space-y-6">
          {/* Firebase Cloud Database Box */}
          <div className="kids-card bg-white border border-amber-100 p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h3 className="text-base sm:text-lg font-display font-bold text-slate-800 flex items-center gap-2.5">
                <span className="p-2 bg-amber-50 text-amber-600 border border-amber-100 rounded-[14px]">
                  <Cloud className="w-5 h-5 text-amber-500" />
                </span>
                ฐานข้อมูลคลาวด์ Firebase
              </h3>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                  realtimeStatus === 'connected'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : realtimeStatus === 'connecting'
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    realtimeStatus === 'connected'
                      ? 'bg-emerald-500'
                      : realtimeStatus === 'connecting'
                      ? 'bg-amber-500'
                      : 'bg-slate-400'
                  }`}
                />
                {realtimeStatus === 'connected' ? 'ซิงค์ออนไลน์' : realtimeStatus === 'connecting' ? 'กำลังเชื่อมต่อ...' : 'ออฟไลน์'}
              </span>
            </div>

            <p className="text-xs text-slate-600 font-medium mb-4 leading-relaxed">
              ระบบเชื่อมต่อฐานข้อมูล <strong>{firebaseProjectName}</strong> แบบ Real-time ข้ามอุปกรณ์อัตโนมัติทั้งคอมพิวเตอร์ แท็บเล็ต และสมาร์ทโฟน
            </p>

            <div className="p-4 bg-amber-50/50 border border-amber-100 rounded-[16px] space-y-2 mb-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 font-semibold">โปรเจกต์ Firebase:</span>
                <span className="font-mono font-bold text-amber-800 bg-amber-100/70 px-2.5 py-0.5 rounded-lg">{firebaseProjectName}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 font-semibold">คอลเลกชันที่จัดเก็บ:</span>
                <span className="font-mono text-slate-700 font-medium bg-white px-2.5 py-0.5 rounded-lg border border-amber-100">
                  schools/{firebaseProjectName}
                </span>
              </div>
              {lastSyncTime && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-semibold">เวลาซิงค์ล่าสุด:</span>
                  <span className="font-mono text-slate-700 font-bold">{lastSyncTime}</span>
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 font-semibold">ผู้ใช้งาน / บัญชี:</span>
                <span className="font-semibold text-slate-700 truncate max-w-[200px]">
                  {googleUser ? (googleUser.email || googleUser.displayName) : 'krusodi.ns@gmail.com'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onSaveToFirebase}
                disabled={isSyncing}
                className="kids-btn bg-amber-500 hover:bg-amber-600 text-white font-bold py-2.5 px-3 text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer shadow-sm shadow-amber-100 disabled:opacity-50"
              >
                <Upload className="w-4 h-4 shrink-0" />
                <span>บันทึกไปคลาวด์</span>
              </button>

              <button
                type="button"
                onClick={onPullFromFirebase}
                disabled={isSyncing}
                className="kids-btn bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 font-bold py-2.5 px-3 text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-4 h-4 text-amber-600 shrink-0" />
                <span>ดึงข้อมูลล่าสุด</span>
              </button>
            </div>
          </div>

          {/* Export / Import Box */}
          <div className="kids-card bg-white border border-sky-100 p-5 sm:p-7">
            <h3 className="text-base sm:text-lg font-display font-bold text-slate-800 mb-5 flex items-center gap-2.5">
              <span className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-[14px]">
                <Download className="w-5 h-5" />
              </span>
              สำรองและกู้คืนข้อมูล (JSON)
            </h3>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleExportJSON}
                className="kids-btn flex-1 bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-800 font-bold py-3 px-4 text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4 text-sky-600 shrink-0" />
                <span>ดาวน์โหลด JSON สำรอง</span>
              </button>

              <button
                type="button"
                onClick={() => setShowImportArea(!showImportArea)}
                className="kids-btn flex-1 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-bold py-3 px-4 text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>นำเข้ากู้คืน JSON</span>
              </button>
            </div>

            {showImportArea && (
              <div className="mt-4 space-y-3 pt-4 border-t border-sky-100 animate-gentle-pop">
                <p className="text-xs text-slate-500 font-medium leading-relaxed">
                  วางข้อความ JSON สำรองที่เคยดาวน์โหลดเก็บไว้ เพื่อนำเข้าแทนที่ฐานข้อมูลปัจจุบัน
                </p>
                <textarea
                  value={pastedJson}
                  onChange={e => setPastedJson(e.target.value)}
                  placeholder='วางข้อมูล JSON ตรงนี้ (โครงสร้าง: {"settings": ..., "classrooms": ...})'
                  className="kids-input w-full h-32 px-4 py-3 border border-sky-200 text-xs font-mono focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100 bg-sky-50/30"
                />
                <button
                  type="button"
                  onClick={handleImportJSON}
                  className="kids-btn w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 px-4 text-sm flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-emerald-100"
                >
                  <Check className="w-4 h-4" />
                  <span>ยืนยันการนำเข้า (แทนที่ข้อมูลเดิม)</span>
                </button>
              </div>
            )}
          </div>

          {/* Bulk actions */}
          <div className="kids-card bg-white border border-rose-100 p-5 sm:p-7">
            <h3 className="text-base sm:text-lg font-display font-bold text-rose-800 mb-5 flex items-center gap-2.5">
              <span className="p-2 bg-rose-50 text-rose-600 border border-rose-100 rounded-[14px]">
                <Trash2 className="w-5 h-5" />
              </span>
              การจัดการข้อมูลรายปีการศึกษา
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <button
                type="button"
                onClick={handlePromoteClassrooms}
                className="kids-card-hover rounded-[16px] bg-indigo-50/60 hover:bg-indigo-100/70 border border-indigo-200 text-indigo-800 font-bold py-4 px-4 text-xs transition-all flex flex-col items-center justify-center text-center gap-2 cursor-pointer min-h-[104px]"
              >
                <ArrowUpCircle className="w-6 h-6 text-indigo-600" />
                <span className="text-sm">เลื่อนระดับชั้นปี +1</span>
                <span className="text-[11px] font-medium text-indigo-600/80">เช่น ป.5/1 เป็น ป.6/1</span>
              </button>

              <button
                type="button"
                onClick={handleDeleteAllStudents}
                className="kids-card-hover rounded-[16px] bg-rose-50/60 hover:bg-rose-100/70 border border-rose-200 text-rose-800 font-bold py-4 px-4 text-xs transition-all flex flex-col items-center justify-center text-center gap-2 cursor-pointer min-h-[104px]"
              >
                <Trash2 className="w-6 h-6 text-rose-600" />
                <span className="text-sm">ลบนักเรียนทั้งหมด</span>
                <span className="text-[11px] font-medium text-rose-600/80">ลบรายชื่อและคะแนนทุกห้อง</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Multi-step Confirmation Modal */}
      {confirmAction && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 print:hidden">
          <div className="kids-card bg-white max-w-md w-full border border-sky-100 p-6 space-y-5 relative animate-gentle-pop">
            <div className="flex items-center gap-3">
              {confirmAction === 'DELETE_ALL_STUDENTS' ? (
                <span className="p-3 bg-rose-50 text-rose-600 border border-rose-100 rounded-[16px] shrink-0">
                  <Trash2 className="w-6 h-6" />
                </span>
              ) : (
                <span className="p-3 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-[16px] shrink-0">
                  <ArrowUpCircle className="w-6 h-6" />
                </span>
              )}
              <div>
                <h3 className="text-lg font-display font-bold text-slate-800">
                  {confirmAction === 'DELETE_ALL_STUDENTS' ? 'ลบข้อมูลนักเรียนทั้งหมด' : 'เลื่อนระดับชั้นเรียน +1'}
                </h3>
                <p className="text-xs text-slate-500 font-semibold">ขั้นตอนยืนยันความปลอดภัย {confirmStep} จาก 2</p>
              </div>
            </div>

            {confirmAction === 'DELETE_ALL_STUDENTS' && confirmStep === 1 && (
              <div className="space-y-4">
                <p className="text-sm text-slate-700 leading-relaxed font-semibold">
                  คุณต้องการลบข้อมูลนักเรียนทั้งหมดในระบบใช่หรือไม่?
                </p>
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 p-3.5 rounded-[14px] font-semibold leading-relaxed">
                  การดำเนินการนี้จะลบรายชื่อนักเรียน ประวัติการเช็คชื่อ และคะแนนเก็บทั้งหมดทันที และไม่สามารถกู้คืนได้
                </p>
                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setConfirmStep(2)}
                    className="kids-btn flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 px-4 text-xs sm:text-sm cursor-pointer"
                  >
                    ยืนยัน, ขั้นตอนถัดไป
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAction(null)}
                    className="kids-btn flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 px-4 text-xs sm:text-sm cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                </div>
              </div>
            )}

            {confirmAction === 'DELETE_ALL_STUDENTS' && confirmStep === 2 && (
              <div className="space-y-4">
                <p className="text-sm text-slate-800 leading-relaxed font-bold">
                  ยืนยันการลบข้อมูลทั้งหมดเป็นครั้งสุดท้าย
                </p>
                <p className="text-xs text-rose-700 bg-rose-100/70 border border-rose-200 p-4 rounded-[14px] font-bold leading-relaxed">
                  เมื่อกดยืนยัน ข้อมูลรายชื่อนักเรียน การเข้าเรียน และคะแนนทั้งหมดจะถูกลบจากอุปกรณ์นี้และคลาวด์ทันที
                </p>
                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteAllStudents();
                      setConfirmAction(null);
                    }}
                    className="kids-btn flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 px-4 text-xs sm:text-sm shadow-md shadow-rose-100 cursor-pointer"
                  >
                    ยืนยันลบข้อมูลถาวร
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAction(null)}
                    className="kids-btn flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 px-4 text-xs sm:text-sm cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                </div>
              </div>
            )}

            {confirmAction === 'PROMOTE_CLASSROOMS' && confirmStep === 1 && (
              <div className="space-y-4">
                <p className="text-sm text-slate-700 leading-relaxed font-semibold">
                  ต้องการเลื่อนระดับชั้นเรียนขึ้น 1 ระดับชั้น (+1) ใช่หรือไม่?
                </p>
                <p className="text-xs text-indigo-800 bg-indigo-50 border border-indigo-100 p-3.5 rounded-[14px] font-medium leading-relaxed">
                  ระบบจะค้นหาตัวเลขแรกในชื่อชั้นเรียนแล้วบวกเพิ่ม 1 โดยอัตโนมัติสำหรับทุกห้องเรียน
                  <br /><br />
                  <strong>ตัวอย่าง:</strong> ป.5/1 เป็น ป.6/1, ม.1/1 เป็น ม.2/1
                </p>
                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setConfirmStep(2)}
                    className="kids-btn flex-1 bg-indigo-500 hover:bg-indigo-600 text-white font-bold py-2.5 px-4 text-xs sm:text-sm cursor-pointer"
                  >
                    ยืนยัน, ขั้นตอนถัดไป
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAction(null)}
                    className="kids-btn flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 px-4 text-xs sm:text-sm cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                </div>
              </div>
            )}

            {confirmAction === 'PROMOTE_CLASSROOMS' && confirmStep === 2 && (
              <div className="space-y-4">
                <p className="text-sm text-slate-800 leading-relaxed font-bold">
                  ยืนยันการเลื่อนระดับชั้นเรียน (+1)
                </p>
                <p className="text-xs text-indigo-800 bg-indigo-50 border border-indigo-100 p-4 rounded-[14px] font-medium leading-relaxed">
                  ชื่อชั้นเรียนทุกห้องจะถูกปรับเพิ่มระดับชั้นปีทันที เหมาะสำหรับขึ้นปีการศึกษาใหม่
                </p>
                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onPromoteClassrooms();
                      setConfirmAction(null);
                    }}
                    className="kids-btn flex-1 bg-indigo-500 hover:bg-indigo-600 text-white font-bold py-2.5 px-4 text-xs sm:text-sm shadow-md shadow-indigo-100 cursor-pointer"
                  >
                    ยืนยันดำเนินการทันที
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAction(null)}
                    className="kids-btn flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 px-4 text-xs sm:text-sm cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
