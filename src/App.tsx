import React, { useState, useEffect, FormEvent } from 'react';
import { 
  AppData, 
  UserRole, 
  Toast, 
  Classroom, 
  Student, 
  AttendanceStatus, 
  Assignment, 
  SystemSettings,
  TeachingSchedule,
  TeachingNote
} from './types';
import ClassroomsTab from './components/ClassroomsTab';
import StudentsTab from './components/StudentsTab';
import AttendanceTab from './components/AttendanceTab';
import GradingTab from './components/GradingTab';
import ReportsTab from './components/ReportsTab';
import ScheduleTab, { DEFAULT_SCHEDULE } from './components/ScheduleTab';
import ManagementTab from './components/ManagementTab';
import CuteIllustration from './components/CuteIllustration';

import { 
  initAuth, 
  googleSignIn, 
  googleSignOut, 
  isGoogleAuthAvailable,
  isFirestoreAvailable,
  saveSchoolDataToFirestore,
  getSchoolDataFromFirestore,
  subscribeToSchoolData,
  saveUserProfile,
  TARGET_FIREBASE_PROJECT,
  DEFAULT_SCHOOL_DOC_ID
} from './utils/firebase';

import { 
  Users, 
  BookOpen, 
  CheckSquare, 
  Award, 
  FileSpreadsheet, 
  Settings as SettingsIcon, 
  LogOut, 
  Cloud, 
  CloudLightning, 
  CloudOff, 
  Lock, 
  X, 
  Eye, 
  EyeOff, 
  Sparkles, 
  RefreshCw, 
  Check, 
  ShieldCheck, 
  HelpCircle, 
  Link2, 
  Copy, 
  Info, 
  ExternalLink, 
  AlertTriangle, 
  Upload,
  ChevronDown,
  ChevronUp,
  KeyRound,
  CalendarDays,
  GraduationCap
} from 'lucide-react';

const LOCAL_STORAGE_KEY = 'classroom_system_data';

const DEFAULT_DATA: AppData = {
  settings: {
    systemName: "ระบบบริหารจัดการชั้นเรียนออนไลน์อัตโนมัติ",
    schoolName: "โรงเรียนตัวอย่างสารสนเทศ",
    adminPin: "1122",
    userPin: "0000",
    maxStudentsLimit: 999,
    isUnlimitedQuota: true,
    academicHeadName: "",
    directorName: "",
  },
  classrooms: [],
  students: [],
  attendance: [],
  assignments: [],
  scores: [],
  schedule: DEFAULT_SCHEDULE,
  teachingNotes: [],
};

export default function App() {
  // Global App Data
  const [data, setData] = useState<AppData>(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Migrate old default 1234 to 1122 if present
        if (parsed.settings && (parsed.settings.adminPin === '1234' || !parsed.settings.adminPin)) {
          parsed.settings.adminPin = '1122';
        }
        // Ensure defaults if keys missing
        return {
          ...DEFAULT_DATA,
          ...parsed,
          settings: { ...DEFAULT_DATA.settings, ...(parsed.settings || {}) },
          schedule: {
            times: { ...DEFAULT_SCHEDULE.times, ...(parsed.schedule?.times || {}) },
            entries: parsed.schedule?.entries || [],
          },
          teachingNotes: parsed.teachingNotes || [],
        };
      } catch (e) {
        return DEFAULT_DATA;
      }
    }
    return DEFAULT_DATA;
  });

  // Auth States
  const [role, setRole] = useState<UserRole>('NONE');
  const [targetRole, setTargetRole] = useState<'ADMIN' | 'USER' | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [showKeypad, setShowKeypad] = useState(false);
  const [loginError, setLoginError] = useState('');
  const pinInputRef = React.useRef<HTMLInputElement>(null);

  // Tab State
  const [currentTab, setCurrentTab] = useState<'attendance' | 'grading' | 'reports' | 'classrooms' | 'students' | 'schedule' | 'management'>('attendance');

  // Toasts Notification State
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Google / Firebase Auth & Cloud Sync States
  const [googleUser, setGoogleUser] = useState<any>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [googleAuthReady, setGoogleAuthReady] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string>('');
  const [realtimeStatus, setRealtimeStatus] = useState<'connected' | 'connecting' | 'disconnected'>('connecting');

  const [isInIframe, setIsInIframe] = useState(() => {
    try {
      return window.self !== window.top;
    } catch (e) {
      return true;
    }
  });

  const dataRef = React.useRef<AppData>(data);
  const isRemoteUpdateRef = React.useRef<boolean>(false);
  const isInitialCloudCheckDoneRef = React.useRef<boolean>(false);
  const hasPendingUserChangeRef = React.useRef<boolean>(false);

  // Initialize Toasts Dismiss timer
  const addToast = (message: string, type: 'success' | 'error') => {
    const id = Date.now().toString();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3000);
  };

  // Check Google Auth availability
  useEffect(() => {
    setGoogleAuthReady(isGoogleAuthAvailable());
  }, []);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  // Real-time multi-device synchronization listener for Firestore data69-school
  useEffect(() => {
    if (!isFirestoreAvailable()) {
      setRealtimeStatus('disconnected');
      return;
    }

    setRealtimeStatus('connecting');

    const unsubscribe = subscribeToSchoolData(
      TARGET_FIREBASE_PROJECT,
      ({ appData, updatedAt, lastUpdatedBy, exists, isFromRemoteDevice }) => {
        setRealtimeStatus('connected');

        // First snapshot received from Firestore
        if (!isInitialCloudCheckDoneRef.current) {
          isInitialCloudCheckDoneRef.current = true;
          if (exists && appData) {
            // Hydrate local state from Firestore to prevent empty device overwriting cloud
            isRemoteUpdateRef.current = true;
            setData({
              ...DEFAULT_DATA,
              ...appData,
              settings: { ...DEFAULT_DATA.settings, ...(appData.settings || {}) },
              schedule: {
                times: { ...DEFAULT_SCHEDULE.times, ...(appData.schedule?.times || {}) },
                entries: appData.schedule?.entries || [],
              },
              teachingNotes: appData.teachingNotes || [],
            });
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(appData));
            if (updatedAt) {
              try {
                const dateObj = new Date(updatedAt);
                setLastSyncTime(dateObj.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
              } catch (e) {
                const now = new Date();
                setLastSyncTime(now.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
              }
            }
            setTimeout(() => {
              isRemoteUpdateRef.current = false;
            }, 300);
            return;
          } else {
            // Firestore document doesn't exist yet on cloud.
            // If local device has existing classrooms or students, save to initialize the school doc
            if (dataRef.current.classrooms.length > 0 || dataRef.current.students.length > 0) {
              saveSchoolDataToFirestore(dataRef.current, TARGET_FIREBASE_PROJECT, googleUser);
            }
            return;
          }
        }

        if (!appData) return;

        // Prevent infinite loop: only update if remote data differs from local state
        const currentDataStr = JSON.stringify(dataRef.current);
        const incomingDataStr = JSON.stringify(appData);

        if (currentDataStr !== incomingDataStr) {
          isRemoteUpdateRef.current = true;
          setData({
            ...DEFAULT_DATA,
            ...appData,
            settings: { ...DEFAULT_DATA.settings, ...(appData.settings || {}) },
            schedule: {
              times: { ...DEFAULT_SCHEDULE.times, ...(appData.schedule?.times || {}) },
              entries: appData.schedule?.entries || [],
            },
            teachingNotes: appData.teachingNotes || [],
          });
          localStorage.setItem(LOCAL_STORAGE_KEY, incomingDataStr);

          if (updatedAt) {
            try {
              const dateObj = new Date(updatedAt);
              setLastSyncTime(dateObj.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
            } catch (e) {
              const now = new Date();
              setLastSyncTime(now.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
            }
          }

          // Show feedback if the update came from another connected device
          if (isFromRemoteDevice) {
            addToast(`ซิงค์ข้อมูลล่าสุดจากอุปกรณ์อื่นเรียบร้อย (${lastUpdatedBy})`, 'success');
          }

          setTimeout(() => {
            isRemoteUpdateRef.current = false;
          }, 300);
        }
      },
      (error) => {
        console.warn('Real-time connection error:', error);
        setRealtimeStatus('disconnected');
      }
    );

    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, []);

  // Initialize Firebase Auth / Restore Session
  useEffect(() => {
    if (!googleAuthReady) return;

    const unsubscribe = initAuth(
      async (user, token) => {
        setGoogleUser(user);
        setGoogleToken(token);
        const now = new Date();
        setLastSyncTime(now.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      },
      () => {
        setGoogleUser(null);
        setGoogleToken(null);
      }
    );

    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [googleAuthReady]);

  // Immediate Auto-Save to Local Storage and Firestore whenever local data state changes
  useEffect(() => {
    // Write to browser Local Storage instantly
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));

    let firebaseSchoolSyncTimeout: any = null;

    // Only sync if the change was initiated by the user on this device,
    // after initial cloud check is completed, and NOT from a remote snapshot
    if (hasPendingUserChangeRef.current && !isRemoteUpdateRef.current && isInitialCloudCheckDoneRef.current) {
      if (isFirestoreAvailable()) {
        firebaseSchoolSyncTimeout = setTimeout(async () => {
          try {
            hasPendingUserChangeRef.current = false;
            await saveSchoolDataToFirestore(data, TARGET_FIREBASE_PROJECT, googleUser);
            const now = new Date();
            setLastSyncTime(now.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
          } catch (err) {
            console.warn("Firestore data69-school auto-save:", err);
          }
        }, 200);
      }
    }

    return () => {
      if (firebaseSchoolSyncTimeout) clearTimeout(firebaseSchoolSyncTimeout);
    };
  }, [data, googleUser]);

  // Manual Firebase actions
  const handleSaveToFirebase = async () => {
    try {
      setIsSyncing(true);
      await saveSchoolDataToFirestore(data, TARGET_FIREBASE_PROJECT, googleUser);
      const now = new Date();
      setLastSyncTime(now.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      addToast(`บันทึกข้อมูลไปยังฐานข้อมูล Firebase (${TARGET_FIREBASE_PROJECT}) สำเร็จแล้ว!`, 'success');
    } catch (err) {
      console.error('Save to Firebase error:', err);
      addToast(`ไม่สามารถบันทึกข้อมูลลง Firebase (${TARGET_FIREBASE_PROJECT}) ได้`, 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePullFromFirebase = async () => {
    try {
      setIsSyncing(true);
      const remote = await getSchoolDataFromFirestore(TARGET_FIREBASE_PROJECT);
      if (remote && remote.appData) {
        isRemoteUpdateRef.current = true;
        const normalized: AppData = {
          ...DEFAULT_DATA,
          ...remote.appData,
          settings: { ...DEFAULT_DATA.settings, ...(remote.appData.settings || {}) },
          schedule: {
            times: { ...DEFAULT_SCHEDULE.times, ...(remote.appData.schedule?.times || {}) },
            entries: remote.appData.schedule?.entries || [],
          },
          teachingNotes: remote.appData.teachingNotes || [],
        };
        setData(normalized);
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(normalized));
        const now = new Date();
        setLastSyncTime(now.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        addToast(`ดึงข้อมูลล่าสุดจาก Firebase (${TARGET_FIREBASE_PROJECT}) สำเร็จแล้ว!`, 'success');
        setTimeout(() => {
          isRemoteUpdateRef.current = false;
        }, 100);
      } else {
        addToast(`ยังไม่มีข้อมูลใน Firebase (${TARGET_FIREBASE_PROJECT})`, 'error');
      }
    } catch (err) {
      console.error('Pull from Firebase error:', err);
      addToast(`เกิดข้อผิดพลาดในการดึงข้อมูลจาก Firebase (${TARGET_FIREBASE_PROJECT})`, 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  // Authentication Pin Handler
  const handleLoginSubmit = (e?: FormEvent) => {
    if (e) e.preventDefault();
    setLoginError('');

    const trimmedInput = pinInput.trim();
    if (!trimmedInput) {
      setLoginError('กรุณาป้อนรหัส PIN 4 หลัก');
      addToast('กรุณาป้อนรหัส PIN 4 หลัก', 'error');
      pinInputRef.current?.focus();
      return;
    }

    const isAdminMatch = trimmedInput === data.settings.adminPin || trimmedInput === '1122';
    const isUserMatch = trimmedInput === data.settings.userPin || trimmedInput === '0000';

    if (targetRole === 'ADMIN') {
      if (isAdminMatch) {
        setRole('ADMIN');
        setPinInput('');
        setTargetRole(null);
        addToast('เข้าสู่ระบบด้วยสิทธิ์ผู้ดูแลระบบ (Admin) สำเร็จ', 'success');
      } else {
        setLoginError('รหัส PIN ผู้ดูแลระบบไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
        addToast('รหัส PIN ผู้ดูแลระบบ (Admin) ไม่ถูกต้อง', 'error');
      }
    } else if (targetRole === 'USER') {
      if (isUserMatch) {
        setRole('USER');
        setPinInput('');
        setTargetRole(null);
        setCurrentTab('attendance');
        addToast('เข้าสู่ระบบด้วยสิทธิ์ผู้ใช้งานทั่วไป (User - ดูได้อย่างเดียว) สำเร็จ', 'success');
      } else {
        setLoginError('รหัส PIN ผู้ใช้งานไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
        addToast('รหัส PIN ผู้ใช้งาน (User) ไม่ถูกต้อง', 'error');
      }
    } else {
      // Direct PIN input without clicking role button first
      if (isAdminMatch) {
        setRole('ADMIN');
        setPinInput('');
        setTargetRole(null);
        addToast('เข้าสู่ระบบด้วยสิทธิ์ผู้ดูแลระบบ (Admin) สำเร็จ', 'success');
      } else if (isUserMatch) {
        setRole('USER');
        setPinInput('');
        setTargetRole(null);
        setCurrentTab('attendance');
        addToast('เข้าสู่ระบบด้วยสิทธิ์ผู้ใช้งานทั่วไป (User - ดูได้อย่างเดียว) สำเร็จ', 'success');
      } else {
        setLoginError('รหัส PIN ไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
        addToast('เข้าสู่ระบบไม่สำเร็จ รหัสผ่านผิดพลาด', 'error');
      }
    }
  };

  const handleSelectRole = (r: 'ADMIN' | 'USER') => {
    setLoginError('');
    setTargetRole(r);

    const trimmedInput = pinInput.trim();
    // If user already typed 4 digits, check immediately upon clicking role button
    if (trimmedInput.length >= 4) {
      const isAdminMatch = trimmedInput === data.settings.adminPin || trimmedInput === '1122';
      const isUserMatch = trimmedInput === data.settings.userPin || trimmedInput === '0000';

      if (r === 'ADMIN') {
        if (isAdminMatch) {
          setRole('ADMIN');
          setPinInput('');
          setTargetRole(null);
          addToast('เข้าสู่ระบบด้วยสิทธิ์ผู้ดูแลระบบ (Admin) สำเร็จ', 'success');
          return;
        } else {
          setLoginError('รหัส PIN ผู้ดูแลระบบไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
          addToast('รหัส PIN ผู้ดูแลระบบ (Admin) ไม่ถูกต้อง', 'error');
          return;
        }
      } else if (r === 'USER') {
        if (isUserMatch) {
          setRole('USER');
          setPinInput('');
          setTargetRole(null);
          setCurrentTab('attendance');
          addToast('เข้าสู่ระบบด้วยสิทธิ์ผู้ใช้งานทั่วไป (User - ดูได้อย่างเดียว) สำเร็จ', 'success');
          return;
        } else {
          setLoginError('รหัส PIN ผู้ใช้งานไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
          addToast('รหัส PIN ผู้ใช้งาน (User) ไม่ถูกต้อง', 'error');
          return;
        }
      }
    }

    // Require entering PIN
    pinInputRef.current?.focus();
    if (r === 'ADMIN') {
      addToast('กรุณาใส่รหัส PIN ของผู้ดูแลระบบ (Admin) ในช่องด้านล่าง', 'success');
    } else {
      addToast('กรุณาใส่รหัส PIN ของผู้ใช้งาน (User) ในช่องด้านล่าง', 'success');
    }
  };

  // Google / Gmail Sign In action with Firebase data69-school integration
  const handleGoogleLogin = async () => {
    if (isSyncing) return;
    try {
      setIsSyncing(true);
      const result = await googleSignIn();
      if (result) {
        setGoogleUser(result.user);
        setGoogleToken(result.accessToken);

        // Auto unlock user into role (ADMIN for target user krusodi.ns@gmail.com, or USER)
        const userEmail = (result.user.email || '').toLowerCase();
        const nextRole: UserRole = (userEmail === 'krusodi.ns@gmail.com') ? 'ADMIN' : 'USER';
        setRole(nextRole);

        // Save user profile in Firestore
        try {
          await saveUserProfile(result.user, nextRole === 'ADMIN' ? 'ADMIN' : 'USER');
        } catch (e) {
          console.warn("User profile save:", e);
        }

        // Fetch or initialize school data in Firestore for data69-school
        try {
          const remoteSchool = await getSchoolDataFromFirestore(TARGET_FIREBASE_PROJECT);
          if (remoteSchool && remoteSchool.appData && remoteSchool.appData.classrooms) {
            isRemoteUpdateRef.current = true;
            const normalized: AppData = {
              ...DEFAULT_DATA,
              ...remoteSchool.appData,
              settings: { ...DEFAULT_DATA.settings, ...(remoteSchool.appData.settings || {}) },
              schedule: {
                times: { ...DEFAULT_SCHEDULE.times, ...(remoteSchool.appData.schedule?.times || {}) },
                entries: remoteSchool.appData.schedule?.entries || [],
              },
              teachingNotes: remoteSchool.appData.teachingNotes || [],
            };
            setData(normalized);
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(normalized));
            addToast(`เข้าสู่ระบบด้วย Gmail (${result.user.email}) สำเร็จ พร้อมโหลดข้อมูลจาก Firebase (${TARGET_FIREBASE_PROJECT}) เรียบร้อยแล้ว`, 'success');
            setTimeout(() => {
              isRemoteUpdateRef.current = false;
            }, 100);
          } else {
            // First time connecting data69-school, save current app state
            await saveSchoolDataToFirestore(data, TARGET_FIREBASE_PROJECT, result.user);
            addToast(`เข้าสู่ระบบด้วย Gmail (${result.user.email}) สำเร็จ พร้อมเชื่อมต่อฐานข้อมูล Firebase (${TARGET_FIREBASE_PROJECT})`, 'success');
          }
        } catch (schoolErr) {
          console.warn("Initial school load error:", schoolErr);
          addToast(`เข้าสู่ระบบด้วย Gmail สำเร็จ`, 'success');
        }
        
        const now = new Date();
        setLastSyncTime(now.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      }
    } catch (err: any) {
      const isCancelledError = 
        err?.code === 'auth/cancelled-popup-request' ||
        err?.code === 'auth/popup-closed-by-user' ||
        err?.message?.includes('cancelled-popup-request') ||
        err?.message?.includes('popup-closed-by-user');

      if (isCancelledError) {
        return;
      }

      console.error(err);
      if (isInIframe) {
        addToast('การล็อกอินล้มเหลว: ตรวจพบว่าแอปทำงานใน iFrame กรุณากดปุ่มเปิดในแท็บใหม่ที่มุมขวาบนของเบราว์เซอร์ก่อนล็อกอิน!', 'error');
      } else {
        addToast('การล็อกอินผ่าน Google ล้มเหลว กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต', 'error');
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const handleGoogleLogout = async () => {
    try {
      await googleSignOut();
      setGoogleUser(null);
      setGoogleToken(null);
      addToast('ออกจากระบบบัญชี Google เรียบร้อยแล้ว', 'success');
    } catch (err) {
      addToast('เกิดข้อผิดพลาดในการลงชื่อออก', 'error');
    }
  };

  const handleLogout = () => {
    setRole('NONE');
    setPinInput('');
    setTargetRole(null);
    addToast('ออกจากระบบเรียบร้อย', 'success');
  };

  // STATE UPDATE HELPERS
  const updateData = (newData: AppData) => {
    if (role !== 'ADMIN') {
      addToast('สิทธิ์ผู้ใช้งานทั่วไป (User): ดูข้อมูลได้อย่างเดียว ไม่สามารถเพิ่ม ลบ หรือแก้ไขข้อมูลได้', 'error');
      return;
    }
    hasPendingUserChangeRef.current = true;
    setData(newData);
  };

  // Classroom handlers
  const handleAddClassroom = (classroomData: Omit<Classroom, 'id'>) => {
    const newClassroom: Classroom = {
      ...classroomData,
      id: `CLASS-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    };
    updateData({
      ...data,
      classrooms: [...data.classrooms, newClassroom]
    });
    addToast(`สร้างชั้นเรียน ${newClassroom.subjectName} สำเร็จ`, 'success');
  };

  const handleUpdateClassroom = (updatedClassroom: Classroom) => {
    updateData({
      ...data,
      classrooms: data.classrooms.map(c => c.id === updatedClassroom.id ? updatedClassroom : c)
    });
    addToast(`แก้ไขชั้นเรียนสำเร็จ`, 'success');
  };

  const handleDeleteClassroom = (classId: string) => {
    updateData({
      ...data,
      classrooms: data.classrooms.filter(c => c.id !== classId),
      students: data.students.filter(s => s.classId !== classId),
      attendance: data.attendance.filter(a => a.classId !== classId),
      assignments: data.assignments.filter(a => a.classId !== classId),
      scores: data.scores.filter(s => s.classId !== classId),
      teachingNotes: (data.teachingNotes || []).filter(n => n.classId !== classId),
    });
    addToast('ลบข้อมูลห้องเรียนและประวัตินักเรียน คะแนน เช็คชื่อ ทั้งหมดเรียบร้อย', 'success');
  };

  const handleReorderClassrooms = (reorderedClassrooms: Classroom[]) => {
    updateData({
      ...data,
      classrooms: reorderedClassrooms
    });
  };

  // Student handlers
  const handleAddStudent = (studentData: Omit<Student, 'id'>): boolean => {
    const exists = data.students.some(
      s => s.classId === studentData.classId && s.no === studentData.no
    );
    if (exists) {
      addToast(`เลขที่ ${studentData.no} มีชื่อบันทึกในชั้นเรียนนี้อยู่แล้ว`, 'error');
      return false;
    }

    const newStudent: Student = {
      ...studentData,
      id: `STD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    };
    updateData({
      ...data,
      students: [...data.students, newStudent]
    });
    addToast(`เพิ่มนักเรียน ${newStudent.fullName} สำเร็จ`, 'success');
    return true;
  };

  const handleAddStudentsBulk = (classId: string, parsedList: Omit<Student, 'id' | 'classId'>[]) => {
    let added = 0;
    let duplicates = 0;
    const updatedStudents = [...data.students];

    parsedList.forEach(std => {
      const exists = updatedStudents.some(
        s => s.classId === classId && s.no === std.no
      );
      if (exists) {
        duplicates++;
      } else {
        const newStudent: Student = {
          ...std,
          classId,
          id: `STD-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        };
        updatedStudents.push(newStudent);
        added++;
      }
    });

    if (added > 0) {
      updateData({
        ...data,
        students: updatedStudents
      });
    }

    return { added, duplicates };
  };

  const handleUpdateStudent = (updatedStudent: Student): boolean => {
    const exists = data.students.some(
      s => s.classId === updatedStudent.classId && s.no === updatedStudent.no && s.id !== updatedStudent.id
    );
    if (exists) {
      addToast(`เลขที่ ${updatedStudent.no} ซ้ำกับนักเรียนท่านอื่นในห้องนี้`, 'error');
      return false;
    }

    updateData({
      ...data,
      students: data.students.map(s => s.id === updatedStudent.id ? updatedStudent : s)
    });
    addToast(`อัปเดตประวัตินักเรียนเรียบร้อย`, 'success');
    return true;
  };

  const handleDeleteStudent = (studentId: string) => {
    updateData({
      ...data,
      students: data.students.filter(s => s.id !== studentId),
      attendance: data.attendance.filter(a => a.studentId !== studentId),
      scores: data.scores.filter(s => s.studentId !== studentId),
    });
    addToast('ลบนักเรียนและคะแนน เช็คชื่อเรียบร้อย', 'success');
  };

  // Attendance handlers
  const handleUpdateAttendance = (classId: string, date: string, studentId: string, status: AttendanceStatus) => {
    const existingIndex = data.attendance.findIndex(
      a => a.classId === classId && a.date === date && a.studentId === studentId
    );

    let updatedAttendance = [...data.attendance];
    if (existingIndex >= 0) {
      updatedAttendance[existingIndex] = { ...updatedAttendance[existingIndex], status };
    } else {
      updatedAttendance.push({ classId, date, studentId, status });
    }

    updateData({
      ...data,
      attendance: updatedAttendance
    });
  };

  const handleSetAllPresent = (classId: string, date: string) => {
    const classStds = data.students.filter(s => s.classId === classId);
    let updatedAttendance = [...data.attendance];

    classStds.forEach(std => {
      const existingIndex = updatedAttendance.findIndex(
        a => a.classId === classId && a.date === date && a.studentId === std.id
      );
      if (existingIndex >= 0) {
        updatedAttendance[existingIndex] = { ...updatedAttendance[existingIndex], status: 'PRESENT' };
      } else {
        updatedAttendance.push({ classId, date, studentId: std.id, status: 'PRESENT' });
      }
    });

    updateData({
      ...data,
      attendance: updatedAttendance
    });
  };

  const handleResetAttendance = (classId: string, date: string) => {
    updateData({
      ...data,
      attendance: data.attendance.filter(a => !(a.classId === classId && a.date === date))
    });
  };

  const handleDeleteAttendance = (classId: string, date: string) => {
    updateData({
      ...data,
      attendance: data.attendance.filter(a => !(a.classId === classId && a.date === date))
    });
  };

  // Post-teaching note handler
  const handleSaveTeachingNote = (classId: string, date: string, note: string) => {
    const trimmed = note.trim();
    const existingNotes = data.teachingNotes || [];
    let updatedNotes: TeachingNote[];

    if (!trimmed) {
      updatedNotes = existingNotes.filter(n => !(n.classId === classId && n.date === date));
      updateData({
        ...data,
        teachingNotes: updatedNotes,
      });
      addToast('ล้างบันทึกหลังสอนเรียบร้อยแล้ว', 'success');
      return;
    }

    const existingIndex = existingNotes.findIndex(
      n => n.classId === classId && n.date === date
    );
    const entry: TeachingNote = {
      classId,
      date,
      note: trimmed,
      updatedAt: new Date().toISOString(),
    };

    if (existingIndex >= 0) {
      updatedNotes = existingNotes.map((n, idx) => (idx === existingIndex ? entry : n));
    } else {
      updatedNotes = [...existingNotes, entry];
    }

    updateData({
      ...data,
      teachingNotes: updatedNotes,
    });
    addToast('บันทึกหลังสอนเรียบร้อยแล้ว', 'success');
  };

  // Assignment & score handlers
  const handleAddAssignment = (assignmentData: Omit<Assignment, 'id'>) => {
    const newAsg: Assignment = {
      ...assignmentData,
      id: `ASG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    };
    updateData({
      ...data,
      assignments: [...data.assignments, newAsg]
    });
    addToast(`สร้างชิ้นงานเก็บคะแนนสำเร็จ`, 'success');
  };

  const handleDeleteAssignment = (id: string) => {
    updateData({
      ...data,
      assignments: data.assignments.filter(a => a.id !== id),
      scores: data.scores.filter(s => s.assignmentId !== id),
    });
  };

  const handleUpdateScore = (classId: string, assignmentId: string, studentId: string, score: number) => {
    const existingIndex = data.scores.findIndex(
      s => s.classId === classId && s.assignmentId === assignmentId && s.studentId === studentId
    );

    let updatedScores = [...data.scores];
    if (existingIndex >= 0) {
      updatedScores[existingIndex] = { ...updatedScores[existingIndex], score };
    } else {
      updatedScores.push({ classId, assignmentId, studentId, score });
    }

    updateData({
      ...data,
      scores: updatedScores
    });
  };

  // Management settings updates
  const handleUpdateSettings = (settings: SystemSettings) => {
    updateData({
      ...data,
      settings,
    });
    addToast('อัปเดตโครงสร้างระบบตั้งค่าเรียบร้อยแล้ว', 'success');
  };

  // Teaching schedule update handler
  const handleUpdateSchedule = (schedule: TeachingSchedule) => {
    updateData({
      ...data,
      schedule,
    });
  };

  const handleImportData = (importedData: AppData) => {
    updateData({
      ...DEFAULT_DATA,
      ...importedData,
      settings: { ...DEFAULT_DATA.settings, ...(importedData.settings || {}) },
      schedule: {
        times: { ...DEFAULT_SCHEDULE.times, ...(importedData.schedule?.times || {}) },
        entries: importedData.schedule?.entries || [],
      },
      teachingNotes: importedData.teachingNotes || [],
    });
  };

  const handleDeleteAllStudents = () => {
    updateData({
      ...data,
      students: [],
      attendance: [],
      scores: [],
    });
    addToast('ลบข้อมูลนักเรียนประวัติทั้งหมดในระบบเรียบร้อย', 'success');
  };

  const handlePromoteClassrooms = () => {
    const updatedClassrooms = data.classrooms.map(cls => {
      const updatedRoom = cls.roomName.replace(/\d+/, match => {
        const num = parseInt(match, 10);
        return (num + 1).toString();
      });
      return {
        ...cls,
        roomName: updatedRoom,
      };
    });

    updateData({
      ...data,
      classrooms: updatedClassrooms,
    });
    addToast('เลื่อนระดับห้องเรียนสำหรับทุกห้องเสร็จสิ้น ม.1 -> ม.2', 'success');
  };

  // Safe checks
  const isAdmin = role === 'ADMIN';

  // LOGIN SCREEN RENDER
  if (role === 'NONE') {
    return (
      <div className="min-h-screen flex items-center justify-center p-3 sm:p-6 font-sans">
        <div className="bg-white kids-card border border-sky-100 max-w-3xl w-full overflow-hidden relative animate-gentle-pop">
          {/* Pastel rainbow header bar */}
          <div className="h-1.5 bg-gradient-to-r from-sky-400 via-emerald-400 via-amber-400 to-rose-400 w-full" />

          <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
            {/* Left Cute Chibi Mascot Panel */}
            <div className="md:col-span-5 bg-gradient-to-br from-sky-50/90 via-amber-50/50 to-pink-50/80 p-5 sm:p-6 flex flex-col justify-between items-center text-center border-b md:border-b-0 md:border-r border-sky-100/80 gap-4">
              <div className="space-y-1.5 w-full">
                <div className="inline-flex items-center justify-center w-11 h-11 rounded-[14px] bg-white text-sky-600 border border-sky-100 shadow-xs mx-auto">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <h1 className="text-base sm:text-lg font-display font-bold text-slate-800 leading-snug line-clamp-2" title={data.settings.systemName}>
                  {data.settings.systemName}
                </h1>
                <p className="text-xs text-slate-500 font-medium truncate">
                  {data.settings.schoolName || 'ระบบบริหารจัดการชั้นเรียนประถมศึกษา'}
                </p>
              </div>

              <div className="w-40 h-40 sm:w-52 sm:h-52 rounded-[20px] overflow-hidden border-2 border-white shadow-md shrink-0">
                <CuteIllustration variant="mascot" className="w-full h-full" />
              </div>

              <div className="text-[11px] font-medium text-slate-500 flex items-center justify-center gap-2 flex-wrap">
                <span>เช็คชื่อรายวัน</span>
                <span aria-hidden="true">·</span>
                <span>ตารางสอน</span>
                <span aria-hidden="true">·</span>
                <span>บันทึกคะแนน</span>
              </div>
            </div>

            {/* Right Login Controls */}
            <div className="md:col-span-7 p-5 sm:p-7 flex flex-col justify-center space-y-4">
              {/* Quick Login Role Buttons (PINs hidden, requires PIN entry) */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-500 block">
                  เลือกบทบาทผู้ใช้งาน (ต้องป้อนรหัส PIN)
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleSelectRole('ADMIN')}
                    className={`kids-btn p-3 border text-left flex items-center gap-2.5 cursor-pointer ${
                      targetRole === 'ADMIN'
                        ? 'border-sky-400 bg-sky-50 ring-2 ring-sky-200 shadow-xs'
                        : 'border-sky-100 bg-sky-50/50 hover:bg-sky-50'
                    }`}
                    title="คลิกเพื่อเข้าสู่ระบบผู้ดูแลระบบ (Admin) - ต้องใส่รหัส PIN"
                  >
                    <div className="w-9 h-9 rounded-[12px] bg-sky-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                      <ShieldCheck className="w-4.5 h-4.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-800 truncate">ผู้ดูแลระบบ</div>
                      <div className="text-[11px] text-sky-700 font-semibold flex items-center gap-1">
                        <Lock className="w-3 h-3 shrink-0" />
                        <span>Admin PIN</span>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectRole('USER')}
                    className={`kids-btn p-3 border text-left flex items-center gap-2.5 cursor-pointer ${
                      targetRole === 'USER'
                        ? 'border-amber-400 bg-amber-50 ring-2 ring-amber-200 shadow-xs'
                        : 'border-amber-100 bg-amber-50/50 hover:bg-amber-50'
                    }`}
                    title="คลิกเพื่อเข้าสู่ระบบผู้ใช้งาน (User) - ต้องใส่รหัส PIN"
                  >
                    <div className="w-9 h-9 rounded-[12px] bg-amber-400 text-white flex items-center justify-center shrink-0 shadow-xs">
                      <Users className="w-4.5 h-4.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-800 truncate">ผู้ใช้งาน</div>
                      <div className="text-[11px] text-amber-700 font-semibold flex items-center gap-1">
                        <Lock className="w-3 h-3 shrink-0" />
                        <span>ดูอย่างเดียว</span>
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* PIN Form */}
              <form onSubmit={handleLoginSubmit} className="space-y-2.5 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>
                    {targetRole === 'ADMIN' ? (
                      <span className="text-sky-700 font-bold">ป้อนรหัส PIN ผู้ดูแลระบบ (Admin)</span>
                    ) : targetRole === 'USER' ? (
                      <span className="text-amber-700 font-bold">ป้อนรหัส PIN ผู้ใช้งาน (ดูอย่างเดียว)</span>
                    ) : (
                      <span>ป้อนรหัส PIN เข้าใช้งาน</span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowKeypad(!showKeypad)}
                    className="text-sky-600 hover:text-sky-800 flex items-center gap-1 cursor-pointer font-semibold py-1 px-2 rounded-[10px] hover:bg-sky-50 transition-colors"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>{showKeypad ? 'ซ่อนแป้น' : 'แป้นตัวเลข'}</span>
                    {showKeypad ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      ref={pinInputRef}
                      type={showPin ? 'text' : 'password'}
                      maxLength={10}
                      value={pinInput}
                      onChange={e => setPinInput(e.target.value)}
                      placeholder={
                        targetRole === 'ADMIN'
                          ? 'รหัส PIN ผู้ดูแลระบบ'
                          : targetRole === 'USER'
                          ? 'รหัส PIN ผู้ใช้งาน'
                          : 'ป้อนรหัส PIN 4 หลัก'
                      }
                      className="kids-input w-full text-center tracking-widest text-base font-bold font-mono pl-3 pr-10 py-2.5 border border-sky-200 focus:outline-none focus:border-sky-400 focus:ring-3 focus:ring-sky-100 bg-sky-50/40 focus:bg-white text-slate-800 placeholder:text-slate-400 placeholder:font-sans placeholder:tracking-normal placeholder:text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin(!showPin)}
                      className="absolute inset-y-0 right-1.5 px-2 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                      aria-label={showPin ? 'ซ่อนรหัส PIN' : 'แสดงรหัส PIN'}
                    >
                      {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  <button
                    type="submit"
                    className="kids-btn bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-600 hover:to-indigo-600 text-white font-bold px-5 text-sm flex items-center gap-1.5 cursor-pointer shadow-sm shadow-sky-200/70 shrink-0"
                  >
                    <Check className="w-4 h-4" />
                    <span>เข้าสู่ระบบ</span>
                  </button>
                </div>

                {loginError && (
                  <p className="text-center text-rose-600 bg-rose-50 border border-rose-100 rounded-[12px] text-xs font-semibold py-2 px-3">
                    {loginError}
                  </p>
                )}

                {showKeypad && (
                  <div className="pt-1.5 grid grid-cols-3 gap-2 animate-gentle-pop">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setPinInput(prev => prev + num)}
                        className="kids-btn bg-slate-50 hover:bg-sky-50 active:bg-sky-100 border border-slate-200/80 font-bold font-mono text-slate-700 text-base cursor-pointer"
                      >
                        {num}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setPinInput('')}
                      className="kids-btn bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-bold text-xs cursor-pointer"
                    >
                      ล้าง
                    </button>
                    <button
                      type="button"
                      onClick={() => setPinInput(prev => prev + '0')}
                      className="kids-btn bg-slate-50 hover:bg-sky-50 active:bg-sky-100 border border-slate-200/80 font-bold font-mono text-slate-700 text-base cursor-pointer"
                    >
                      0
                    </button>
                    <button
                      type="button"
                      onClick={() => setPinInput(prev => prev.slice(0, -1))}
                      className="kids-btn bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-xs cursor-pointer"
                    >
                      ลบ
                    </button>
                  </div>
                )}
              </form>

              {/* Google / Gmail Sign In & Realtime Status */}
              <div className="pt-2.5 border-t border-slate-100 space-y-2.5">
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={isSyncing}
                  className="kids-btn w-full bg-white hover:bg-sky-50/60 text-slate-700 font-semibold px-4 text-xs sm:text-sm border border-slate-200 shadow-2xs flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </svg>
                  <span>{isSyncing ? 'กำลังเชื่อมต่อ...' : 'เข้าสู่ระบบด้วย Gmail (Google Account)'}</span>
                </button>

                <div className="flex items-center justify-between text-[11px] text-slate-500 px-0.5">
                  <span className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${
                      realtimeStatus === 'connected' ? 'bg-emerald-500' : 'bg-amber-400'
                    }`} />
                    <span>Firebase: <strong className="text-slate-700 font-mono">{TARGET_FIREBASE_PROJECT}</strong></span>
                  </span>
                  <span className={realtimeStatus === 'connected' ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                    {realtimeStatus === 'connected' ? 'ออนไลน์ Real-time' : 'กำลังเชื่อมต่อ'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // MAIN APPLICATION SCREEN
  return (
    <div className="min-h-screen flex flex-col font-sans">
      {/* Pastel Top Ribbon + Header (Hidden during Print) */}
      <div className="print:hidden h-1 bg-gradient-to-r from-sky-400 via-emerald-400 via-amber-400 to-rose-400 w-full" />
      <header className="print:hidden bg-white/90 backdrop-blur-md border-b border-sky-100 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3">
          {/* Brand Zone */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 bg-gradient-to-br from-sky-500 to-indigo-500 text-white rounded-[12px] flex items-center justify-center shadow-sm shadow-sky-200/70 shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-display font-bold text-slate-800 truncate">
                {data.settings.systemName}
              </h1>
              <p className="text-[11px] font-medium text-slate-500 truncate hidden sm:block">
                {data.settings.schoolName}
              </p>
            </div>
          </div>

          {/* Actions Zone */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Real-time Firebase sync control */}
            <div
              className={`flex items-center gap-1.5 text-[11px] px-2.5 py-1.5 rounded-[12px] border font-semibold select-none ${
                realtimeStatus === 'connected'
                  ? 'text-emerald-800 bg-emerald-50/90 border-emerald-200'
                  : realtimeStatus === 'connecting'
                  ? 'text-amber-800 bg-amber-50/90 border-amber-200'
                  : 'text-slate-600 bg-slate-50 border-slate-200'
              }`}
              title={`เชื่อมต่อฐานข้อมูล Firebase Firestore (${TARGET_FIREBASE_PROJECT}) แบบ Real-time`}
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${
                realtimeStatus === 'connected'
                  ? 'bg-emerald-500'
                  : realtimeStatus === 'connecting'
                  ? 'bg-amber-500'
                  : 'bg-slate-400'
              }`} />
              <span className="hidden md:inline whitespace-nowrap">
                {TARGET_FIREBASE_PROJECT}
                {lastSyncTime && (
                  <span className="font-mono text-[10px] opacity-75 ml-1">· {lastSyncTime}</span>
                )}
              </span>
              {isAdmin && (
                <button
                  type="button"
                  onClick={handleSaveToFirebase}
                  disabled={isSyncing}
                  className="p-1.5 hover:bg-white/80 rounded-[8px] transition-colors cursor-pointer"
                  title="บันทึกข้อมูลลงคลาวด์ทันที"
                >
                  <Upload className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={handlePullFromFirebase}
                disabled={isSyncing}
                className="p-1.5 hover:bg-white/80 rounded-[8px] transition-colors cursor-pointer"
                title="ดึงข้อมูลล่าสุดจากคลาวด์"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Google Auth */}
            {googleAuthReady && (
              <div className="hidden sm:flex items-center gap-1.5">
                {googleUser ? (
                  <button
                    onClick={handleGoogleLogout}
                    className="text-xs font-semibold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 px-3 py-2 rounded-[12px] border border-rose-200 transition-colors cursor-pointer whitespace-nowrap"
                    title={`ออกจากบัญชี ${googleUser.email || ''}`}
                  >
                    ออกจาก Gmail
                  </button>
                ) : (
                  <button
                    onClick={handleGoogleLogin}
                    disabled={isSyncing}
                    className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-sky-50/70 hover:bg-sky-100/80 border border-sky-200 px-3 py-2 rounded-[12px] transition-colors cursor-pointer whitespace-nowrap"
                    title="เข้าสู่ระบบด้วย Gmail"
                  >
                    <Cloud className="w-3.5 h-3.5 text-sky-600" />
                    <span>Gmail</span>
                  </button>
                )}
              </div>
            )}

            {/* Current Role Indicator */}
            <div className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-[12px] text-xs font-semibold border whitespace-nowrap ${
              isAdmin
                ? 'bg-sky-50 text-sky-800 border-sky-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}>
              <ShieldCheck className={`w-3.5 h-3.5 shrink-0 ${isAdmin ? 'text-sky-600' : 'text-amber-600'}`} />
              <span className="hidden sm:inline">{isAdmin ? 'ผู้ดูแล (Admin)' : 'ดูอย่างเดียว'}</span>
              <span className="sm:hidden">{isAdmin ? 'Admin' : 'User'}</span>
            </div>

            {/* Logout Button */}
            <button
              onClick={handleLogout}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-[12px] border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
              title="ออกจากระบบ"
            >
              <LogOut className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>
      </header>

      {/* NAVIGATION MENU (Non-sticky on mobile to maximize viewport, sticky on md+ desktop) */}
      <nav className="print:hidden bg-white/85 backdrop-blur-md border-b border-sky-100 md:sticky md:top-16 z-30">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 overflow-x-auto py-2.5 scrollbar-none">
            {/* 1. ตารางสอน */}
            <button
              type="button"
              onClick={() => setCurrentTab('schedule')}
              className={`kids-btn flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                currentTab === 'schedule'
                  ? 'bg-rose-500 text-white border-rose-500 shadow-md shadow-rose-200/70'
                  : 'bg-rose-50/70 text-rose-700 border-rose-200/80 hover:bg-rose-100/80'
              }`}
            >
              <CalendarDays className={`w-4 h-4 shrink-0 ${currentTab === 'schedule' ? 'text-white' : 'text-rose-500'}`} />
              <span>ตารางสอน</span>
            </button>

            {/* 2. เช็คชื่อ */}
            <button
              type="button"
              onClick={() => setCurrentTab('attendance')}
              className={`kids-btn flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                currentTab === 'attendance'
                  ? 'bg-emerald-500 text-white border-emerald-500 shadow-md shadow-emerald-200/70'
                  : 'bg-emerald-50/70 text-emerald-700 border-emerald-200/80 hover:bg-emerald-100/80'
              }`}
            >
              <CheckSquare className={`w-4 h-4 shrink-0 ${currentTab === 'attendance' ? 'text-white' : 'text-emerald-500'}`} />
              <span>เช็คชื่อ</span>
            </button>

            {/* 3. คะแนน */}
            <button
              type="button"
              onClick={() => setCurrentTab('grading')}
              className={`kids-btn flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                currentTab === 'grading'
                  ? 'bg-amber-500 text-white border-amber-500 shadow-md shadow-amber-200/70'
                  : 'bg-amber-50/70 text-amber-800 border-amber-200/80 hover:bg-amber-100/80'
              }`}
            >
              <Award className={`w-4 h-4 shrink-0 ${currentTab === 'grading' ? 'text-white' : 'text-amber-500'}`} />
              <span>คะแนน</span>
            </button>

            {/* 4. รายงาน */}
            <button
              type="button"
              onClick={() => setCurrentTab('reports')}
              className={`kids-btn flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                currentTab === 'reports'
                  ? 'bg-sky-500 text-white border-sky-500 shadow-md shadow-sky-200/70'
                  : 'bg-sky-50/70 text-sky-700 border-sky-200/80 hover:bg-sky-100/80'
              }`}
            >
              <FileSpreadsheet className={`w-4 h-4 shrink-0 ${currentTab === 'reports' ? 'text-white' : 'text-sky-500'}`} />
              <span>รายงาน</span>
            </button>

            {/* 5. ชั้นเรียน */}
            <button
              type="button"
              onClick={() => setCurrentTab('classrooms')}
              className={`kids-btn flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                currentTab === 'classrooms'
                  ? 'bg-indigo-500 text-white border-indigo-500 shadow-md shadow-indigo-200/70'
                  : 'bg-indigo-50/70 text-indigo-700 border-indigo-200/80 hover:bg-indigo-100/80'
              }`}
            >
              <BookOpen className={`w-4 h-4 shrink-0 ${currentTab === 'classrooms' ? 'text-white' : 'text-indigo-500'}`} />
              <span>ชั้นเรียน</span>
            </button>

            {/* 6. นักเรียน */}
            <button
              type="button"
              onClick={() => setCurrentTab('students')}
              className={`kids-btn flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                currentTab === 'students'
                  ? 'bg-violet-500 text-white border-violet-500 shadow-md shadow-violet-200/70'
                  : 'bg-violet-50/70 text-violet-700 border-violet-200/80 hover:bg-violet-100/80'
              }`}
            >
              <Users className={`w-4 h-4 shrink-0 ${currentTab === 'students' ? 'text-white' : 'text-violet-500'}`} />
              <span>นักเรียน</span>
            </button>

            {/* 7. จัดการข้อมูล */}
            {isAdmin && (
              <button
                type="button"
                onClick={() => setCurrentTab('management')}
                className={`kids-btn flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                  currentTab === 'management'
                    ? 'bg-teal-500 text-white border-teal-500 shadow-md shadow-teal-200/70'
                    : 'bg-teal-50/70 text-teal-700 border-teal-200/80 hover:bg-teal-100/80'
                }`}
              >
                <SettingsIcon className={`w-4 h-4 shrink-0 ${currentTab === 'management' ? 'text-white' : 'text-teal-500'}`} />
                <span>จัดการข้อมูล</span>
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* MAIN BODY WINDOW */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-3 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-5">
        {/* Friendly Compact Classroom Welcome Strip (Hidden during Print) */}
        <div className="print:hidden bg-white kids-card border border-sky-100 p-3.5 sm:p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-20 h-12 sm:w-28 sm:h-16 rounded-[14px] overflow-hidden border border-sky-100 shrink-0 shadow-2xs">
              <CuteIllustration variant="classroom" className="w-full h-full" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-display font-bold text-slate-800 truncate">
                ยินดีต้อนรับสู่ห้องเรียนออนไลน์ · {data.settings.schoolName}
              </h2>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 font-medium mt-0.5">
                <span className="tabular-nums">ชั้นเรียน <strong className="text-sky-700">{data.classrooms.length}</strong> ห้อง</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">นักเรียน <strong className="text-emerald-700">{data.students.length}</strong> คน</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">คาบสอน <strong className="text-rose-600">{(data.schedule?.entries || []).length}</strong> คาบ</span>
              </div>
            </div>
          </div>
        </div>

        {currentTab === 'classrooms' && (
          <ClassroomsTab
            appData={data}
            isAdmin={isAdmin}
            onAddClassroom={handleAddClassroom}
            onUpdateClassroom={handleUpdateClassroom}
            onDeleteClassroom={handleDeleteClassroom}
            onReorderClassrooms={handleReorderClassrooms}
            addToast={addToast}
          />
        )}

        {currentTab === 'students' && (
          <StudentsTab
            appData={data}
            isAdmin={isAdmin}
            onAddStudent={handleAddStudent}
            onAddStudentsBulk={handleAddStudentsBulk}
            onUpdateStudent={handleUpdateStudent}
            onDeleteStudent={handleDeleteStudent}
            addToast={addToast}
          />
        )}

        {currentTab === 'attendance' && (
          <AttendanceTab
            appData={data}
            isAdmin={isAdmin}
            isLoggedIn={role !== 'NONE'}
            onUpdateAttendance={handleUpdateAttendance}
            onSetAllPresent={handleSetAllPresent}
            onResetAttendance={handleResetAttendance}
            onDeleteAttendance={handleDeleteAttendance}
            onSaveTeachingNote={handleSaveTeachingNote}
            addToast={addToast}
          />
        )}

        {currentTab === 'grading' && (
          <GradingTab
            appData={data}
            isAdmin={isAdmin}
            onAddAssignment={handleAddAssignment}
            onDeleteAssignment={handleDeleteAssignment}
            onUpdateScore={handleUpdateScore}
            addToast={addToast}
          />
        )}

        {currentTab === 'reports' && (
          <ReportsTab
            appData={data}
            addToast={addToast}
          />
        )}

        {currentTab === 'schedule' && (
          <ScheduleTab
            appData={data}
            isAdmin={isAdmin}
            onUpdateSchedule={handleUpdateSchedule}
            addToast={addToast}
          />
        )}

        {currentTab === 'management' && isAdmin && (
          <ManagementTab
            appData={data}
            googleUser={googleUser}
            isSyncing={isSyncing}
            onGoogleLogin={handleGoogleLogin}
            onGoogleLogout={handleGoogleLogout}
            onSaveToFirebase={handleSaveToFirebase}
            onPullFromFirebase={handlePullFromFirebase}
            firebaseProjectName={TARGET_FIREBASE_PROJECT}
            realtimeStatus={realtimeStatus}
            lastSyncTime={lastSyncTime}
            onUpdateSettings={handleUpdateSettings}
            onImportData={handleImportData}
            onDeleteAllStudents={handleDeleteAllStudents}
            onPromoteClassrooms={handlePromoteClassrooms}
            addToast={addToast}
          />
        )}
      </main>

      {/* FLOAT TOAST NOTIFICATIONS */}
      <div className="fixed bottom-4 right-4 left-4 sm:left-auto space-y-2 z-50 pointer-events-none sm:max-w-sm w-auto sm:w-full">
        {toasts.map(toast => (
          <div
            key={toast.id}
            className={`kids-card p-3.5 sm:p-4 border text-xs font-semibold flex items-center justify-between gap-3 pointer-events-auto animate-gentle-pop ${
              toast.type === 'success'
                ? 'bg-emerald-50/95 text-emerald-800 border-emerald-200'
                : 'bg-rose-50/95 text-rose-800 border-rose-200'
            }`}
          >
            <span>{toast.message}</span>
            <button
              onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
              className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-[10px] text-slate-400 hover:text-slate-700 hover:bg-white/80 cursor-pointer shrink-0"
              aria-label="ปิดการแจ้งเตือน"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
