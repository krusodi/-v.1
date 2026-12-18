import { useState, useMemo } from 'react';
import { Student, AppData } from '../types';
import { Printer, Search, ClipboardList, TrendingUp, Calendar, FileText, AlertCircle, Sparkles, BarChart3, X } from 'lucide-react';
import CuteIllustration from './CuteIllustration';
import CuteStudentAvatar from './CuteStudentAvatar';

interface ReportsTabProps {
  appData: AppData;
  addToast: (message: string, type: 'success' | 'error') => void;
}

type ReportType = 'SCORES' | 'ATTENDANCE' | 'ABSENCES_LEAVES' | 'STUDENT_HISTORY';

export default function ReportsTab({ appData }: ReportsTabProps) {
  const [selectedClassId, setSelectedClassId] = useState<string>(appData.classrooms[0]?.id || '');
  const [reportType, setReportType] = useState<ReportType>('SCORES');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const [selectedDate, setSelectedDate] = useState<string>('ALL');

  // Extract unique months (YYYY-MM) in selected classroom's attendance records
  const availableMonths = useMemo(() => {
    const monthsSet = new Set<string>();
    appData.attendance
      .filter(a => a.classId === selectedClassId)
      .forEach(record => {
        if (record.date && record.date.length >= 7) {
          monthsSet.add(record.date.substring(0, 7));
        }
      });
    return Array.from(monthsSet).sort((a, b) => b.localeCompare(a));
  }, [appData.attendance, selectedClassId]);

  // Extract unique recorded dates (YYYY-MM-DD) for selected class & month
  const availableDates = useMemo(() => {
    const datesSet = new Set<string>();
    appData.attendance
      .filter(a => a.classId === selectedClassId)
      .forEach(record => {
        if (record.date) {
          if (selectedMonth === 'ALL' || record.date.startsWith(selectedMonth)) {
            datesSet.add(record.date);
          }
        }
      });
    return Array.from(datesSet).sort((a, b) => b.localeCompare(a));
  }, [appData.attendance, selectedClassId, selectedMonth]);

  const formatThaiMonthYear = (yearMonthStr: string) => {
    if (!yearMonthStr || yearMonthStr === 'ALL') return '';
    const [yearStr, monthStr] = yearMonthStr.split('-');
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);
    const thaiMonths = [
      'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
      'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
    ];
    return `${thaiMonths[month - 1]} ${year + 543}`;
  };

  const formatThaiDate = (dateStr: string, short = false) => {
    if (!dateStr || dateStr === 'ALL') return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const year = parseInt(parts[0], 10) + 543;
    const month = parseInt(parts[1], 10);
    const day = parseInt(parts[2], 10);
    const thaiMonthsShort = [
      'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
      'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'
    ];
    const thaiMonthsFull = [
      'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
      'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
    ];
    const mName = short ? thaiMonthsShort[month - 1] : thaiMonthsFull[month - 1];
    return `${day} ${mName} ${year}`;
  };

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
    return classStudents.filter(s =>
      s.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.no.toString().includes(searchQuery)
    );
  }, [classStudents, searchQuery]);

  const classAssignments = useMemo(() => {
    return appData.assignments.filter(a => a.classId === selectedClassId);
  }, [appData.assignments, selectedClassId]);

  const totalMaxScore = useMemo(() => {
    return classAssignments.reduce((sum, a) => sum + a.maxScore, 0);
  }, [classAssignments]);

  const activeStudent = useMemo(() => {
    let student = classStudents.find(s => s.id === selectedStudentId);
    if (!student && classStudents.length > 0) {
      student = classStudents[0];
    }
    return student;
  }, [classStudents, selectedStudentId]);

  // 1. SCORES REPORT
  const scoresReportData = useMemo(() => {
    return filteredStudents.map(std => {
      const studentScores: Record<string, number> = {};
      let totalScore = 0;

      classAssignments.forEach(asg => {
        const record = appData.scores.find(
          s => s.classId === selectedClassId && s.assignmentId === asg.id && s.studentId === std.id
        );
        const score = record ? record.score : 0;
        studentScores[asg.id] = score;
        totalScore += score;
      });

      const percentage = totalMaxScore > 0 ? (totalScore / totalMaxScore) * 100 : 0;

      let grade = 'ไม่ผ่าน';
      let gradeColor = 'text-rose-600 bg-rose-50 border-rose-200';

      if (percentage >= 80) {
        grade = 'ดี';
        gradeColor = 'text-emerald-700 bg-emerald-50 border-emerald-200';
      } else if (percentage >= 60) {
        grade = 'พอใจ';
        gradeColor = 'text-amber-700 bg-amber-50 border-amber-200';
      } else if (percentage >= 40) {
        grade = 'ปานกลาง';
        gradeColor = 'text-sky-700 bg-sky-50 border-sky-200';
      }

      return {
        student: std,
        scores: studentScores,
        total: totalScore,
        percentage: Math.round(percentage * 100) / 100,
        grade,
        gradeColor,
      };
    });
  }, [filteredStudents, classAssignments, appData.scores, selectedClassId, totalMaxScore]);

  // 2. ATTENDANCE REPORT
  const attendanceReportData = useMemo(() => {
    return filteredStudents.map(std => {
      let records = appData.attendance.filter(
        a => a.classId === selectedClassId && a.studentId === std.id
      );

      if (selectedMonth !== 'ALL') {
        records = records.filter(r => r.date.startsWith(selectedMonth));
      }

      const present = records.filter(r => r.status === 'PRESENT').length;
      const late = records.filter(r => r.status === 'LATE').length;
      const leave = records.filter(r => r.status === 'LEAVE').length;
      const sick = records.filter(r => r.status === 'SICK').length;
      const absent = records.filter(r => r.status === 'ABSENT').length;
      const totalDays = records.length;

      const percentAttendance = totalDays > 0 ? (present / totalDays) * 100 : 100;

      return {
        student: std,
        present,
        late,
        leave,
        sick,
        absent,
        total: totalDays,
        percentage: Math.round(percentAttendance * 10) / 10,
      };
    });
  }, [filteredStudents, appData.attendance, selectedClassId, selectedMonth]);

  // 3. ABSENCES / LEAVES LIST & DAILY FREQUENCY
  const absencesLeavesData = useMemo(() => {
    const logs: { student: Student; date: string; status: string; statusLabel: string; statusColor: string }[] = [];

    let filteredRecords = appData.attendance.filter(a => a.classId === selectedClassId && a.status !== 'PRESENT');

    if (selectedMonth !== 'ALL') {
      filteredRecords = filteredRecords.filter(r => r.date.startsWith(selectedMonth));
    }

    if (selectedDate !== 'ALL') {
      filteredRecords = filteredRecords.filter(r => r.date === selectedDate);
    }

    filteredRecords.forEach(record => {
      const student = classStudents.find(s => s.id === record.studentId);
      if (student) {
        const matchesSearch =
          student.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          student.no.toString().includes(searchQuery);

        if (!searchQuery || matchesSearch) {
          let label = 'ขาดเรียน';
          let color = 'text-rose-600 bg-rose-50 border-rose-200';

          if (record.status === 'LATE') {
            label = 'สาย';
            color = 'text-amber-700 bg-amber-50 border-amber-200';
          } else if (record.status === 'LEAVE') {
            label = 'ลากิจ';
            color = 'text-sky-700 bg-sky-50 border-sky-200';
          } else if (record.status === 'SICK') {
            label = 'ลาป่วย';
            color = 'text-indigo-700 bg-indigo-50 border-indigo-200';
          }

          logs.push({
            student,
            date: record.date,
            status: record.status,
            statusLabel: label,
            statusColor: color,
          });
        }
      }
    });

    return logs.sort((a, b) => b.date.localeCompare(a.date));
  }, [appData.attendance, selectedClassId, classStudents, searchQuery, selectedMonth, selectedDate]);

  const dailyFrequencyData = useMemo(() => {
    const freqMap: Record<string, {
      date: string;
      absentCount: number;
      leaveCount: number;
      sickCount: number;
      lateCount: number;
      totalFrequency: number;
      students: { no: number; fullName: string; label: string; color: string }[];
    }> = {};

    let records = appData.attendance.filter(
      a => a.classId === selectedClassId && a.status !== 'PRESENT'
    );

    if (selectedMonth !== 'ALL') {
      records = records.filter(r => r.date.startsWith(selectedMonth));
    }

    if (selectedDate !== 'ALL') {
      records = records.filter(r => r.date === selectedDate);
    }

    records.forEach(r => {
      if (!freqMap[r.date]) {
        freqMap[r.date] = {
          date: r.date,
          absentCount: 0,
          leaveCount: 0,
          sickCount: 0,
          lateCount: 0,
          totalFrequency: 0,
          students: [],
        };
      }
      const item = freqMap[r.date];
      item.totalFrequency += 1;
      let label = 'ขาดเรียน';
      let color = 'text-rose-600 bg-rose-50 border-rose-200';

      if (r.status === 'ABSENT') {
        item.absentCount += 1;
      } else if (r.status === 'LEAVE') {
        item.leaveCount += 1;
        label = 'ลากิจ';
        color = 'text-sky-700 bg-sky-50 border-sky-200';
      } else if (r.status === 'SICK') {
        item.sickCount += 1;
        label = 'ลาป่วย';
        color = 'text-indigo-700 bg-indigo-50 border-indigo-200';
      } else if (r.status === 'LATE') {
        item.lateCount += 1;
        label = 'สาย';
        color = 'text-amber-700 bg-amber-50 border-amber-200';
      }

      const std = classStudents.find(s => s.id === r.studentId);
      if (std) {
        item.students.push({
          no: std.no,
          fullName: std.fullName,
          label,
          color,
        });
      }
    });

    return Object.values(freqMap).sort((a, b) => b.date.localeCompare(a.date));
  }, [appData.attendance, selectedClassId, selectedMonth, selectedDate, classStudents]);

  const selectedDateFreq = useMemo(() => {
    if (selectedDate === 'ALL') return null;
    return (
      dailyFrequencyData.find(d => d.date === selectedDate) || {
        date: selectedDate,
        absentCount: 0,
        leaveCount: 0,
        sickCount: 0,
        lateCount: 0,
        totalFrequency: 0,
        students: [],
      }
    );
  }, [dailyFrequencyData, selectedDate]);

  // 4. INDIVIDUAL STUDENT HISTORY
  const studentHistoryData = useMemo(() => {
    if (!activeStudent) return [];

    let filteredRecords = appData.attendance.filter(
      a => a.classId === selectedClassId && a.studentId === activeStudent.id
    );

    if (selectedMonth !== 'ALL') {
      filteredRecords = filteredRecords.filter(r => r.date.startsWith(selectedMonth));
    }

    return filteredRecords
      .filter(record => record.status === 'ABSENT' || record.status === 'SICK')
      .map(record => {
        let label = 'ขาดเรียน';
        let color = 'text-rose-600 bg-rose-50 border-rose-200';

        if (record.status === 'SICK') {
          label = 'ลาป่วย';
          color = 'text-indigo-700 bg-indigo-50 border-indigo-200';
        }

        return {
          date: record.date,
          status: record.status,
          label,
          color,
        };
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [appData.attendance, selectedClassId, activeStudent, selectedMonth]);

  const handlePrint = () => {
    window.print();
  };

  const formattedPrintDate = useMemo(() => {
    const d = new Date();
    return d.toLocaleDateString('th-TH', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }, []);

  return (
    <div className="space-y-6 font-sans">
      {/* Control Panel */}
      <div className="print:hidden kids-card bg-white border border-sky-100 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-[16px] bg-gradient-to-br from-sky-100 to-indigo-100 border border-sky-200/80 flex items-center justify-center shrink-0">
            <FileText className="w-6 h-6 text-sky-600" />
          </div>
          <div className="space-y-0.5">
            <span className="block text-xs font-bold text-sky-600">รายงานสารสนเทศ</span>
            <h2 className="text-lg font-display font-bold text-slate-800">ออกรายงานและพิมพ์ (A4)</h2>
          </div>
        </div>

        <div className="w-full md:w-72">
          <select
            value={selectedClassId}
            onChange={e => {
              setSelectedClassId(e.target.value);
              setSearchQuery('');
              setSelectedStudentId('');
              setSelectedMonth('ALL');
              setSelectedDate('ALL');
            }}
            className="kids-input w-full px-4 py-2.5 border border-sky-200 text-base md:text-sm focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100 bg-sky-50/50 font-semibold text-slate-700 cursor-pointer"
          >
            {appData.classrooms.map(c => (
              <option key={c.id} value={c.id}>
                {c.subjectName} ({c.roomName})
              </option>
            ))}
          </select>
        </div>
      </div>

      {appData.classrooms.length === 0 ? (
        <div className="print:hidden kids-card bg-white border border-sky-100 p-8 sm:p-12 text-center flex flex-col items-center gap-4">
          <CuteIllustration variant="backpack" className="w-28 h-28 rounded-[20px] border border-pink-100 shadow-sm" />
          <p className="text-rose-500 text-sm font-bold">กรุณาเพิ่มชั้นเรียนในแท็บ &quot;ชั้นเรียน&quot; ก่อน</p>
        </div>
      ) : classStudents.length === 0 ? (
        <div className="print:hidden kids-card bg-white border border-sky-100 p-8 sm:p-12 text-center flex flex-col items-center gap-4">
          <CuteIllustration variant="backpack" className="w-28 h-28 rounded-[20px] border border-sky-100 shadow-sm" />
          <p className="text-slate-600 text-sm font-bold">ห้องนี้ยังไม่มีนักเรียน กรุณาเพิ่มรายชื่อนักเรียนก่อน</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Tab Selector & Filters */}
          <div className="print:hidden kids-card bg-white border border-sky-100 p-4 sm:p-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setReportType('SCORES')}
                className={`kids-btn px-4 py-2.5 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer border ${
                  reportType === 'SCORES'
                    ? 'bg-sky-500 text-white border-sky-500 shadow-md shadow-sky-100'
                    : 'bg-sky-50/70 text-sky-700 hover:bg-sky-100 border-sky-100'
                }`}
              >
                <TrendingUp className="w-4 h-4 shrink-0" />
                <span>คะแนน</span>
              </button>
              <button
                type="button"
                onClick={() => setReportType('ATTENDANCE')}
                className={`kids-btn px-4 py-2.5 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer border ${
                  reportType === 'ATTENDANCE'
                    ? 'bg-emerald-500 text-white border-emerald-500 shadow-md shadow-emerald-100'
                    : 'bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100 border-emerald-100'
                }`}
              >
                <ClipboardList className="w-4 h-4 shrink-0" />
                <span>มาเรียน</span>
              </button>
              <button
                type="button"
                onClick={() => setReportType('ABSENCES_LEAVES')}
                className={`kids-btn px-4 py-2.5 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer border ${
                  reportType === 'ABSENCES_LEAVES'
                    ? 'bg-rose-500 text-white border-rose-500 shadow-md shadow-rose-100'
                    : 'bg-rose-50/70 text-rose-700 hover:bg-rose-100 border-rose-100'
                }`}
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>ขาด/ลา</span>
              </button>
              <button
                type="button"
                onClick={() => setReportType('STUDENT_HISTORY')}
                className={`kids-btn px-4 py-2.5 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer border ${
                  reportType === 'STUDENT_HISTORY'
                    ? 'bg-violet-500 text-white border-violet-500 shadow-md shadow-violet-100'
                    : 'bg-violet-50/70 text-violet-700 hover:bg-violet-100 border-violet-100'
                }`}
              >
                <Calendar className="w-4 h-4 shrink-0" />
                <span>สรุปขาดเรียน</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 w-full xl:w-auto">
              {reportType !== 'STUDENT_HISTORY' && (
                <div className="relative w-full sm:w-52">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none">
                    <Search className="h-4 w-4 text-sky-400" />
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="ค้นชื่อหรือเลขที่..."
                    className="kids-input w-full pl-9 pr-3 py-2 border border-sky-200 text-sm focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100 bg-sky-50/40"
                  />
                </div>
              )}

              {reportType === 'STUDENT_HISTORY' && (
                <select
                  value={selectedStudentId || (classStudents[0]?.id || '')}
                  onChange={e => setSelectedStudentId(e.target.value)}
                  className="kids-input w-full sm:w-56 px-3.5 py-2 border border-violet-200 text-sm focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 bg-violet-50/40 font-bold text-slate-700 cursor-pointer"
                >
                  {classStudents.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.no}. {s.fullName}
                    </option>
                  ))}
                </select>
              )}

              {reportType !== 'SCORES' && (
                <div className="w-full sm:w-44">
                  <select
                    value={selectedMonth}
                    onChange={e => {
                      const newMonth = e.target.value;
                      setSelectedMonth(newMonth);
                      if (selectedDate !== 'ALL' && newMonth !== 'ALL' && !selectedDate.startsWith(newMonth)) {
                        setSelectedDate('ALL');
                      }
                    }}
                    className="kids-input w-full px-3.5 py-2 border border-sky-200 text-sm font-bold focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100 bg-sky-50/40 text-slate-700 cursor-pointer"
                  >
                    <option value="ALL">ทุกเดือน (ทั้งหมด)</option>
                    {availableMonths.map(m => (
                      <option key={m} value={m}>
                        {formatThaiMonthYear(m)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {reportType === 'ABSENCES_LEAVES' && (
                <div className="flex items-center gap-1.5 w-full sm:w-auto">
                  <select
                    value={selectedDate}
                    onChange={e => setSelectedDate(e.target.value)}
                    className="kids-input w-full sm:w-44 px-3.5 py-2 border border-rose-200 text-sm font-bold focus:outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100 bg-rose-50/30 text-slate-700 cursor-pointer"
                  >
                    <option value="ALL">ทุกวัน (ทั้งหมด)</option>
                    {availableDates.map(d => (
                      <option key={d} value={d}>
                        {formatThaiDate(d, true)}
                      </option>
                    ))}
                  </select>
                  {selectedDate !== 'ALL' && (
                    <button
                      type="button"
                      onClick={() => setSelectedDate('ALL')}
                      className="kids-btn px-3 bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 flex items-center justify-center cursor-pointer shrink-0"
                      title="ล้างตัวกรองวัน"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={handlePrint}
                className="kids-btn w-full sm:w-auto bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-5 py-2.5 text-sm flex items-center justify-center gap-2 shadow-md shadow-emerald-100 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>พิมพ์รายงาน A4</span>
              </button>
            </div>
          </div>

          {/* MAIN PRINTABLE CONTAINER */}
          <div className="kids-card bg-white border border-sky-100 p-5 sm:p-8 md:p-10 max-w-4xl mx-auto print:shadow-none print:border-0 print:p-0 print:rounded-none">
            {/* Report Header */}
            <div className="text-center space-y-2 border-b-2 border-slate-800 pb-5 mb-6 text-slate-800">
              <h1 className="text-xl font-display font-bold tracking-tight">
                {appData.settings.systemName || 'ระบบบริหารจัดการข้อมูลนักเรียน'}
              </h1>
              <h2 className="text-base font-semibold">
                {appData.settings.schoolName || 'โรงเรียนตัวอย่างวิทยา'}
              </h2>

              <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs font-semibold text-slate-600 pt-1">
                <span><strong>วิชา:</strong> {activeClassroom?.subjectName}</span>
                <span><strong>ชั้นเรียน:</strong> ห้อง {activeClassroom?.roomName}</span>
                <span><strong>ผู้สอน:</strong> {activeClassroom?.teacherName}</span>
                <span><strong>วันที่พิมพ์:</strong> {formattedPrintDate}</span>
              </div>

              <div className="inline-block mt-2 font-bold px-4 py-1.5 text-xs bg-sky-50 text-sky-900 rounded-full border border-sky-200 tracking-wide print:bg-transparent print:text-slate-800 print:border-slate-400">
                {reportType === 'SCORES' && 'สรุปคะแนนเก็บ'}
                {reportType === 'ATTENDANCE' && `การเข้าเรียนภาพรวม ${selectedMonth === 'ALL' ? '(ทั้งหมด)' : `ประจำเดือน ${formatThaiMonthYear(selectedMonth)}`}`}
                {reportType === 'ABSENCES_LEAVES' && (
                  selectedDate !== 'ALL'
                    ? `สถิติ ขาด/ลา ประจำวันที่ ${formatThaiDate(selectedDate)}`
                    : `สถิติ ขาด/ลา ${selectedMonth === 'ALL' ? '(ทั้งหมด)' : `ประจำเดือน ${formatThaiMonthYear(selectedMonth)}`}`
                )}
                {reportType === 'STUDENT_HISTORY' && `สรุปวันที่ ขาด,ลา,สาย: ${activeStudent?.fullName || ''} ${selectedMonth === 'ALL' ? '(ทั้งหมด)' : `ประจำเดือน ${formatThaiMonthYear(selectedMonth)}`}`}
              </div>
            </div>

            {/* 1. SCORES REPORT */}
            {reportType === 'SCORES' && (
              <div className="space-y-4">
                {classAssignments.length === 0 ? (
                  <div className="text-center py-10 flex flex-col items-center gap-3 text-slate-500 text-sm">
                    <CuteIllustration variant="backpack" className="w-24 h-24 rounded-[18px] border border-sky-100" />
                    <p className="font-semibold">ไม่มีคะแนนเก็บในห้องนี้ กรุณาเพิ่มชิ้นงานและกรอกคะแนนก่อน</p>
                  </div>
                ) : (
                  <>
                    {/* Mobile Student Score Cards */}
                    <div className="md:hidden print:hidden space-y-3">
                      {scoresReportData.map(row => (
                        <div
                          key={row.student.id}
                          className="rounded-[18px] border border-sky-100 bg-sky-50/35 p-4 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <CuteStudentAvatar seed={row.student.no} name={row.student.fullName} size="md" />
                              <div className="min-w-0">
                                <span className="inline-block text-[11px] font-bold font-mono text-sky-700 bg-sky-100 px-2 py-0.5 rounded-lg mb-0.5">
                                  เลขที่ {row.student.no}
                                </span>
                                <p className="text-sm font-bold text-slate-800 truncate">{row.student.fullName}</p>
                              </div>
                            </div>
                            <span className={`shrink-0 px-2.5 py-1 rounded-[10px] text-xs font-bold border ${row.gradeColor}`}>
                              {row.grade}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="bg-white rounded-[12px] border border-sky-100 px-3 py-2 flex items-center justify-between">
                              <span className="text-slate-500 font-semibold">รวมคะแนน</span>
                              <span className="font-mono font-bold text-slate-800 tabular-nums">{row.total}/{totalMaxScore}</span>
                            </div>
                            <div className="bg-white rounded-[12px] border border-sky-100 px-3 py-2 flex items-center justify-between">
                              <span className="text-slate-500 font-semibold">คิดเป็น</span>
                              <span className="font-mono font-bold text-sky-700 tabular-nums">{row.percentage}%</span>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {classAssignments.map(asg => (
                              <span
                                key={asg.id}
                                className="inline-flex items-center gap-1 bg-white border border-slate-200/80 rounded-[10px] px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                              >
                                <span className="truncate max-w-[110px] text-slate-500">{asg.name}:</span>
                                <span className="font-mono font-bold text-slate-800">{row.scores[asg.id] ?? 0}/{asg.maxScore}</span>
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Desktop & A4 Print Table */}
                    <div className="hidden md:block print:block overflow-x-auto border border-slate-800 rounded-md">
                      <table className="w-full text-left border-collapse font-sans text-xs">
                        <thead>
                          <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-800">
                            <th className="py-2.5 px-2 border-r border-slate-800 text-center w-14 sm:w-16 min-w-[50px] whitespace-nowrap">เลขที่</th>
                            <th className="py-2.5 px-3 border-r border-slate-800 min-w-[170px] sm:min-w-[200px] whitespace-nowrap">ชื่อ-นามสกุล</th>
                            {classAssignments.map(asg => (
                              <th key={asg.id} className="py-2 px-2 border-r border-slate-800 text-center min-w-[64px] whitespace-nowrap">
                                <div className="line-clamp-1" title={asg.name}>{asg.name}</div>
                                <div className="text-[10px] font-normal font-mono text-slate-500">({asg.maxScore})</div>
                              </th>
                            ))}
                            <th className="py-2.5 px-3 border-r border-slate-800 text-center font-bold w-24 min-w-[80px] whitespace-nowrap">รวม ({totalMaxScore})</th>
                            <th className="py-2.5 px-2 border-r border-slate-800 text-center font-bold w-14 min-w-[52px] whitespace-nowrap">%</th>
                            <th className="py-2.5 px-3 text-center font-bold w-24 min-w-[84px] whitespace-nowrap">เกรด</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-400">
                          {scoresReportData.map((row, idx) => (
                            <tr key={row.student.id} className={`${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'} hover:bg-slate-100 transition-colors`}>
                              <td className="py-2 px-2 border-r border-slate-300 text-center font-bold font-mono text-slate-700 whitespace-nowrap">{row.student.no}</td>
                              <td className="py-2 px-3 border-r border-slate-300 font-semibold text-slate-900 whitespace-nowrap">{row.student.fullName}</td>
                              {classAssignments.map(asg => (
                                <td key={asg.id} className="py-2 px-2 border-r border-slate-300 text-center font-mono whitespace-nowrap">
                                  {row.scores[asg.id] !== undefined ? row.scores[asg.id] : 0}
                                </td>
                              ))}
                              <td className="py-2 px-3 border-r border-slate-300 text-center font-bold font-mono text-slate-800 whitespace-nowrap">{row.total}</td>
                              <td className="py-2 px-2 border-r border-slate-300 text-center font-semibold font-mono whitespace-nowrap">{row.percentage}%</td>
                              <td className="py-2 px-2.5 text-center whitespace-nowrap">
                                <span className={`inline-flex items-center justify-center min-w-[64px] px-2.5 py-0.5 rounded-md text-[11px] font-bold border whitespace-nowrap ${row.gradeColor}`}>
                                  {row.grade}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* 2. ATTENDANCE SUMMARY REPORT */}
            {reportType === 'ATTENDANCE' && (
              <>
                {/* Mobile Attendance Cards */}
                <div className="md:hidden print:hidden space-y-3">
                  {attendanceReportData.map(row => (
                    <div
                      key={row.student.id}
                      className="rounded-[18px] border border-emerald-100 bg-emerald-50/30 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <CuteStudentAvatar seed={row.student.no} name={row.student.fullName} size="md" />
                          <div className="min-w-0">
                            <span className="inline-block text-[11px] font-bold font-mono text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-lg mb-0.5">
                              เลขที่ {row.student.no}
                            </span>
                            <p className="text-sm font-bold text-slate-800 truncate">{row.student.fullName}</p>
                          </div>
                        </div>
                        <span className="shrink-0 px-2.5 py-1 rounded-[10px] text-xs font-mono font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 tabular-nums">
                          {row.percentage}%
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5 text-center text-xs">
                        <div className="bg-white rounded-[10px] border border-emerald-100 py-1.5 px-1">
                          <span className="block text-[10px] text-emerald-700 font-bold">มา</span>
                          <span className="font-mono font-bold text-emerald-600 tabular-nums">{row.present}</span>
                        </div>
                        <div className="bg-white rounded-[10px] border border-amber-100 py-1.5 px-1">
                          <span className="block text-[10px] text-amber-700 font-bold">สาย</span>
                          <span className="font-mono font-bold text-amber-600 tabular-nums">{row.late}</span>
                        </div>
                        <div className="bg-white rounded-[10px] border border-sky-100 py-1.5 px-1">
                          <span className="block text-[10px] text-sky-700 font-bold">ลา</span>
                          <span className="font-mono font-bold text-sky-600 tabular-nums">{row.leave}</span>
                        </div>
                        <div className="bg-white rounded-[10px] border border-indigo-100 py-1.5 px-1">
                          <span className="block text-[10px] text-indigo-700 font-bold">ป่วย</span>
                          <span className="font-mono font-bold text-indigo-600 tabular-nums">{row.sick}</span>
                        </div>
                        <div className="bg-white rounded-[10px] border border-rose-100 py-1.5 px-1">
                          <span className="block text-[10px] text-rose-700 font-bold">ขาด</span>
                          <span className="font-mono font-bold text-rose-600 tabular-nums">{row.absent}</span>
                        </div>
                        <div className="bg-white rounded-[10px] border border-slate-200 py-1.5 px-1">
                          <span className="block text-[10px] text-slate-600 font-bold">รวมเช็ค</span>
                          <span className="font-mono font-bold text-slate-700 tabular-nums">{row.total}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop & A4 Print Table */}
                <div className="hidden md:block print:block overflow-x-auto border border-slate-800 rounded-md">
                  <table className="w-full text-left border-collapse text-xs font-sans">
                    <thead>
                      <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-800">
                        <th className="py-2.5 px-2 border-r border-slate-800 text-center w-14 sm:w-16 min-w-[50px] whitespace-nowrap">เลขที่</th>
                        <th className="py-2.5 px-3 border-r border-slate-800 min-w-[170px] sm:min-w-[200px] whitespace-nowrap">ชื่อ-นามสกุล</th>
                        <th className="py-2 px-2 border-r border-slate-800 text-center text-emerald-800 bg-emerald-50/50 w-16 min-w-[56px] whitespace-nowrap">มา (✓)</th>
                        <th className="py-2 px-2 border-r border-slate-800 text-center text-amber-800 bg-amber-50/50 w-16 min-w-[56px] whitespace-nowrap">สาย (ส)</th>
                        <th className="py-2 px-2 border-r border-slate-800 text-center text-blue-800 bg-blue-50/50 w-16 min-w-[56px] whitespace-nowrap">ลา (ล)</th>
                        <th className="py-2 px-2 border-r border-slate-800 text-center text-indigo-800 bg-indigo-50/50 w-16 min-w-[56px] whitespace-nowrap">ป่วย (ป)</th>
                        <th className="py-2 px-2 border-r border-slate-800 text-center text-rose-800 bg-rose-50/50 w-16 min-w-[56px] whitespace-nowrap">ขาด (✕)</th>
                        <th className="py-2 px-2 border-r border-slate-800 text-center font-bold w-16 min-w-[56px] whitespace-nowrap">รวมเช็ค</th>
                        <th className="py-2 px-3 text-center font-bold bg-indigo-50 text-indigo-800 w-24 min-w-[76px] whitespace-nowrap">% มาเรียน</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-400">
                      {attendanceReportData.map((row, idx) => (
                        <tr key={row.student.id} className={`${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'} hover:bg-slate-100 transition-colors`}>
                          <td className="py-2 px-2 border-r border-slate-300 text-center font-bold font-mono text-slate-700 whitespace-nowrap">{row.student.no}</td>
                          <td className="py-2 px-3 border-r border-slate-300 font-semibold text-slate-900 whitespace-nowrap">{row.student.fullName}</td>
                          <td className="py-2 px-2 border-r border-slate-300 text-center font-mono font-bold text-emerald-600 whitespace-nowrap">{row.present}</td>
                          <td className="py-2 px-2 border-r border-slate-300 text-center font-mono font-bold text-amber-600 whitespace-nowrap">{row.late}</td>
                          <td className="py-2 px-2 border-r border-slate-300 text-center font-mono font-bold text-blue-600 whitespace-nowrap">{row.leave}</td>
                          <td className="py-2 px-2 border-r border-slate-300 text-center font-mono font-bold text-indigo-600 whitespace-nowrap">{row.sick}</td>
                          <td className="py-2 px-2 border-r border-slate-300 text-center font-mono font-bold text-rose-600 whitespace-nowrap">{row.absent}</td>
                          <td className="py-2 px-2 border-r border-slate-300 text-center font-mono text-slate-600 font-semibold whitespace-nowrap">{row.total}</td>
                          <td className="py-2 px-3 text-center font-bold font-mono text-indigo-700 bg-indigo-50/20 whitespace-nowrap">{row.percentage}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {/* 3. ABSENCES & LEAVES LOG LIST */}
            {reportType === 'ABSENCES_LEAVES' && (
              <div className="space-y-6">
                {selectedDate !== 'ALL' && (
                  <div className="p-3.5 bg-sky-50 border border-sky-200 rounded-[14px] flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-sky-900 print:hidden">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>แสดงเฉพาะวันที่: <strong>{formatThaiDate(selectedDate)}</strong> ({absencesLeavesData.length} คน)</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedDate('ALL')}
                      className="px-3 py-1.5 bg-white hover:bg-sky-100 border border-sky-200 text-sky-700 rounded-[10px] text-xs font-bold transition-colors cursor-pointer"
                    >
                      แสดงทุกวัน
                    </button>
                  </div>
                )}

                {selectedDate !== 'ALL' && selectedDateFreq && (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <BarChart3 className="w-4 h-4 text-sky-600" />
                        <span>สรุปความถี่ ขาด/ลา เฉพาะวัน ({formatThaiDate(selectedDate)})</span>
                      </h4>
                    </div>

                    {/* Mobile Daily Frequency Card */}
                    <div className="md:hidden print:hidden rounded-[18px] border border-sky-100 bg-sky-50/40 p-4 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-700">{formatThaiDate(selectedDate)}</span>
                        <span className="font-bold text-sky-700 bg-white border border-sky-200 px-2.5 py-0.5 rounded-[10px]">
                          รวม {selectedDateFreq.totalFrequency} คน
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5 text-center text-xs">
                        <div className="bg-white rounded-[10px] border border-rose-100 py-1.5">
                          <span className="block text-[10px] text-rose-700 font-bold">ขาด</span>
                          <span className="font-mono font-bold text-rose-600">{selectedDateFreq.absentCount || '-'}</span>
                        </div>
                        <div className="bg-white rounded-[10px] border border-indigo-100 py-1.5">
                          <span className="block text-[10px] text-indigo-700 font-bold">ลาป่วย</span>
                          <span className="font-mono font-bold text-indigo-600">{selectedDateFreq.sickCount || '-'}</span>
                        </div>
                        <div className="bg-white rounded-[10px] border border-sky-100 py-1.5">
                          <span className="block text-[10px] text-sky-700 font-bold">ลากิจ</span>
                          <span className="font-mono font-bold text-sky-600">{selectedDateFreq.leaveCount || '-'}</span>
                        </div>
                        <div className="bg-white rounded-[10px] border border-amber-100 py-1.5">
                          <span className="block text-[10px] text-amber-700 font-bold">สาย</span>
                          <span className="font-mono font-bold text-amber-600">{selectedDateFreq.lateCount || '-'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Desktop & Print Daily Frequency Table */}
                    <div className="hidden md:block print:block overflow-x-auto border border-slate-700 rounded-md">
                      <table className="w-full text-left border-collapse text-xs font-sans">
                        <thead>
                          <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-700">
                            <th className="py-2 px-2 border-r border-slate-700 text-center w-12">ลำดับ</th>
                            <th className="py-2 px-3 border-r border-slate-700 min-w-[130px]">วันที่</th>
                            <th className="py-2 px-2 border-r border-slate-700 text-center font-bold w-24">ความถี่รวม</th>
                            <th className="py-2 px-2 border-r border-slate-700 text-center text-rose-700 bg-rose-50/50 w-20">ขาด</th>
                            <th className="py-2 px-2 border-r border-slate-700 text-center text-indigo-700 bg-indigo-50/50 w-20">ลาป่วย</th>
                            <th className="py-2 px-2 border-r border-slate-700 text-center text-blue-700 bg-blue-50/50 w-20">ลากิจ</th>
                            <th className="py-2 px-2 text-center text-amber-700 bg-amber-50/50 w-20">สาย</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-300">
                          <tr className="bg-white">
                            <td className="py-2.5 px-2 border-r border-slate-300 text-center font-mono text-slate-600 font-semibold">1</td>
                            <td className="py-2.5 px-3 border-r border-slate-300 font-semibold text-slate-900 whitespace-nowrap">
                              <div>{formatThaiDate(selectedDate)}</div>
                              <span className="text-[10px] font-mono text-slate-400 font-normal">{selectedDate}</span>
                            </td>
                            <td className="py-2.5 px-2 border-r border-slate-300 text-center font-mono font-bold text-slate-800">
                              <span className="inline-block px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800 font-bold text-xs">
                                {selectedDateFreq.totalFrequency} คน
                              </span>
                            </td>
                            <td className="py-2.5 px-2 border-r border-slate-300 text-center font-mono font-bold text-rose-600">
                              {selectedDateFreq.absentCount > 0 ? selectedDateFreq.absentCount : '-'}
                            </td>
                            <td className="py-2.5 px-2 border-r border-slate-300 text-center font-mono font-bold text-indigo-600">
                              {selectedDateFreq.sickCount > 0 ? selectedDateFreq.sickCount : '-'}
                            </td>
                            <td className="py-2.5 px-2 border-r border-slate-300 text-center font-mono font-bold text-blue-600">
                              {selectedDateFreq.leaveCount > 0 ? selectedDateFreq.leaveCount : '-'}
                            </td>
                            <td className="py-2.5 px-2 text-center font-mono font-bold text-amber-600">
                              {selectedDateFreq.lateCount > 0 ? selectedDateFreq.lateCount : '-'}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Detailed Student Records (เลขที่, ชื่อ-นามสกุล, สถานะ, วันที่บันทึก) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-rose-500" />
                      <span>รายการบันทึกนักเรียนที่ ขาด/ลา {selectedDate !== 'ALL' ? `(เฉพาะวันที่ ${formatThaiDate(selectedDate)})` : ''}</span>
                      <span className="text-[10px] font-normal text-slate-500">({absencesLeavesData.length} รายการ)</span>
                    </h4>
                  </div>

                  {absencesLeavesData.length === 0 ? (
                    <div className="text-center py-10 border-2 border-dashed border-sky-200 rounded-[18px] text-slate-500 text-xs flex flex-col items-center gap-3">
                      <CuteIllustration variant="attendance" className="w-20 h-20 rounded-[16px] border border-emerald-100" />
                      <span>
                        {selectedDate !== 'ALL'
                          ? `ไม่มีนักเรียน ขาด/ลา ในวันที่ ${formatThaiDate(selectedDate)}`
                          : 'ไม่มีบันทึกข้อมูลการ ขาด/ลา ในช่วงเวลาที่เลือก'}
                      </span>
                    </div>
                  ) : (
                    <>
                      {/* Mobile Cards for Absences/Leaves */}
                      <div className="md:hidden print:hidden space-y-2.5">
                        {absencesLeavesData.map(row => (
                          <div
                            key={`${row.student.id}-${row.date}`}
                            className="rounded-[18px] border border-rose-100 bg-rose-50/25 p-3.5 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <CuteStudentAvatar seed={row.student.no} name={row.student.fullName} size="sm" />
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-[11px] font-mono font-bold text-slate-600 bg-white border border-slate-200 px-1.5 py-0.5 rounded-md">
                                    เลขที่ {row.student.no}
                                  </span>
                                  <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${row.statusColor}`}>
                                    {row.statusLabel}
                                  </span>
                                </div>
                                <p className="text-sm font-bold text-slate-800 truncate mt-1">{row.student.fullName}</p>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="block text-xs font-bold text-slate-700">{formatThaiDate(row.date, true)}</span>
                              <span className="block text-[10px] font-mono text-slate-400">{row.date}</span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Desktop & Print Table (เลขที่, ชื่อ-นามสกุล, สถานะ, วันที่บันทึก) */}
                      <div className="hidden md:block print:block overflow-x-auto border border-slate-800 rounded-md">
                        <table className="w-full text-left border-collapse text-xs font-sans">
                          <thead>
                            <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-800">
                              <th className="py-2.5 px-2 border-r border-slate-800 text-center w-14 sm:w-16 min-w-[50px] whitespace-nowrap">เลขที่</th>
                              <th className="py-2.5 px-3 border-r border-slate-800 min-w-[170px] sm:min-w-[200px] whitespace-nowrap">ชื่อ-นามสกุล</th>
                              <th className="py-2.5 px-3 border-r border-slate-800 text-center w-28 min-w-[90px] whitespace-nowrap">สถานะ</th>
                              <th className="py-2.5 px-3 text-center w-36 min-w-[120px] whitespace-nowrap">วันที่บันทึก</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-400">
                            {absencesLeavesData.map((row, idx) => (
                              <tr key={`${row.student.id}-${row.date}`} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                                <td className="py-2 px-2 border-r border-slate-300 text-center font-bold font-mono text-slate-700 whitespace-nowrap">{row.student.no}</td>
                                <td className="py-2 px-3 border-r border-slate-300 font-semibold text-slate-900 whitespace-nowrap">{row.student.fullName}</td>
                                <td className="py-2 px-3 border-r border-slate-300 text-center whitespace-nowrap">
                                  <span className={`inline-flex items-center justify-center min-w-[64px] px-2.5 py-0.5 rounded-md text-[11px] font-bold border whitespace-nowrap ${row.statusColor}`}>
                                    {row.statusLabel}
                                  </span>
                                </td>
                                <td className="py-2 px-3 text-center font-semibold font-mono text-slate-600 whitespace-nowrap">
                                  <div>{formatThaiDate(row.date, true)}</div>
                                  <span className="text-[10px] text-slate-400 font-normal">({row.date})</span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* 4. INDIVIDUAL STUDENT HISTORY */}
            {reportType === 'STUDENT_HISTORY' && (
              <div className="space-y-4">
                {!activeStudent ? (
                  <div className="text-center py-10 text-slate-400 text-sm">ไม่พบประวัตินักเรียน</div>
                ) : (
                  <div className="space-y-5">
                    <div className="bg-violet-50/50 border border-violet-100 rounded-[18px] p-4 flex flex-col sm:flex-row justify-between sm:items-center gap-4 print:bg-transparent print:border-slate-400 print:border-t print:border-b print:rounded-none">
                      <div className="flex items-center gap-3.5">
                        <CuteStudentAvatar seed={activeStudent.no} name={activeStudent.fullName} size="lg" />
                        <div className="space-y-0.5">
                          <span className="text-[11px] font-bold text-violet-600 print:text-slate-500">โปรไฟล์นักเรียน</span>
                          <h4 className="text-base font-display font-bold text-slate-800">{activeStudent.fullName}</h4>
                          <p className="text-xs text-slate-600 font-medium">เลขที่ {activeStudent.no} • รหัสประจำตัว: {activeStudent.studentId || '-'}</p>
                        </div>
                      </div>

                      {(() => {
                        const stdRow = attendanceReportData.find(r => r.student.id === activeStudent.id);
                        if (!stdRow) return null;
                        return (
                          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 text-xs font-semibold text-slate-600">
                            <span className="text-center bg-white border border-rose-100 px-3 py-1.5 rounded-[12px] font-mono print:border-slate-400">
                              ขาด: <strong className="text-rose-600 font-bold">{stdRow.absent}</strong> วัน
                            </span>
                            <span className="text-center bg-white border border-indigo-100 px-3 py-1.5 rounded-[12px] font-mono print:border-slate-400">
                              ป่วย: <strong className="text-indigo-600 font-bold">{stdRow.sick}</strong> วัน
                            </span>
                            <span className="text-center bg-white border border-emerald-100 px-3 py-1.5 rounded-[12px] font-mono print:border-slate-400">
                              มา: <strong className="text-emerald-600 font-bold">{stdRow.present}</strong>/{stdRow.total}
                            </span>
                            <span className="text-center bg-white border border-violet-100 px-3 py-1.5 rounded-[12px] font-mono print:border-slate-400">
                              เข้าเรียน: <strong className="text-violet-700 font-bold">{stdRow.percentage}%</strong>
                            </span>
                          </div>
                        );
                      })()}
                    </div>

                    {studentHistoryData.length === 0 ? (
                      <div className="text-center py-10 border-2 border-dashed border-violet-200 rounded-[18px] text-slate-500 text-xs flex flex-col items-center gap-3">
                        <CuteIllustration variant="attendance" className="w-20 h-20 rounded-[16px] border border-emerald-100" />
                        <span>นักเรียนคนนี้ไม่มีประวัติการขาดเรียนหรือลาป่วยในรอบระยะเวลาที่เลือก</span>
                      </div>
                    ) : (
                      <>
                        {/* Mobile Timeline Cards */}
                        <div className="md:hidden print:hidden space-y-2">
                          {studentHistoryData.map((row, idx) => (
                            <div
                              key={row.date}
                              className="rounded-[14px] border border-slate-200 bg-white px-4 py-3 flex items-center justify-between"
                            >
                              <div className="flex items-center gap-3">
                                <span className="w-7 h-7 rounded-[10px] bg-violet-50 text-violet-700 font-mono font-bold text-xs flex items-center justify-center">
                                  {idx + 1}
                                </span>
                                <div>
                                  <span className="block text-sm font-bold text-slate-800">{formatThaiDate(row.date, true)}</span>
                                  <span className="block text-[11px] font-mono text-slate-400">{row.date}</span>
                                </div>
                              </div>
                              <span className={`px-2.5 py-1 rounded-[10px] text-xs font-bold border ${row.color}`}>
                                {row.label}
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Desktop & Print Table */}
                        <div className="hidden md:block print:block overflow-x-auto border border-slate-800 rounded-md">
                          <table className="w-full text-left border-collapse text-xs font-sans">
                            <thead>
                              <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-800">
                                <th className="py-2 px-4 border-r border-slate-800 text-center w-16">ลำดับ</th>
                                <th className="py-2 px-4 border-r border-slate-800 text-center w-48">วันที่ลงบันทึก</th>
                                <th className="py-2 px-4 text-center">สถานะที่บันทึก</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-400">
                              {studentHistoryData.map((row, idx) => (
                                <tr key={row.date} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                                  <td className="py-2.5 px-4 border-r border-slate-300 text-center font-bold font-mono text-slate-500">{idx + 1}</td>
                                  <td className="py-2.5 px-4 border-r border-slate-300 text-center font-semibold font-mono text-slate-700">
                                    {formatThaiDate(row.date, true)} ({row.date})
                                  </td>
                                  <td className="py-2.5 px-4 text-center">
                                    <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold border ${row.color}`}>
                                      {row.label}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* PRINTABLE SIGNATURE SECTION */}
            <div className="mt-8 sm:mt-12 pt-8 border-t border-slate-300 grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-6 text-xs text-slate-700 text-center print:border-slate-800">
              <div className="space-y-12">
                <p className="font-semibold">ลงชื่อ ............................................................ ครูผู้สอนประจำวิชา</p>
                <p className="font-medium">(&nbsp;{activeClassroom?.teacherName || '............................................................'}&nbsp;)</p>
                <p className="text-slate-500">ตำแหน่ง ครูประจำวิชา</p>
              </div>
              <div className="space-y-12">
                <p className="font-semibold">ลงชื่อ ............................................................ ผู้รับรอง</p>
                <p className="font-medium">(&nbsp;{appData.settings.academicHeadName || '............................................................'}&nbsp;)</p>
                <p className="text-slate-500">ตำแหน่ง หัวหน้าฝ่ายวิชาการ</p>
              </div>
              <div className="space-y-12">
                <p className="font-semibold">ลงชื่อ ............................................................ ผู้รับรอง</p>
                <p className="font-medium">(&nbsp;{appData.settings.directorName || '............................................................'}&nbsp;)</p>
                <p className="text-slate-500">ตำแหน่ง ผู้อำนวยการสถานศึกษา</p>
              </div>
            </div>

            {/* Print Note Info */}
            <div className="print:hidden mt-8 p-3.5 bg-sky-50 border border-sky-100 rounded-[14px] flex items-center gap-2.5 text-xs font-medium text-sky-800">
              <Sparkles className="w-4 h-4 text-sky-500 shrink-0" />
              <span>รายงานนี้รองรับการพิมพ์กระดาษ A4 แนวตั้งพร้อมช่องลงนามครบถ้วน</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
