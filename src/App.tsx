import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  LayoutDashboard,
  Users,
  Fingerprint,
  ClipboardList,
  Utensils,
  BarChart3,
  Settings,
  LogOut,
  Search,
  Plus,
  Edit2,
  Trash2,
  Download,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Info,
  Menu,
  X,
  Wifi,
  WifiOff,
  Clock,
  Calendar,
  ShieldCheck,
  RefreshCw,
  UserCheck,
  UserX,
  Building2,
  Lock,
  Save,
  Filter,
  Activity,
  Coffee,
  Sun,
  Sunset,
  Moon,
  Award,
  Check,
  ChevronRight
} from 'lucide-react';

// ============================================================================
// 1. TYPES & INTERFACES (Designed to match future Supabase PostgreSQL tables)
// ============================================================================

export type Department = 'CSE' | 'ECE' | 'ISE' | 'AI&DS' | 'ME' | 'Civil';
export type YearOfStudy = '1st Year' | '2nd Year' | '3rd Year' | '4th Year';
export type MealType = 'Breakfast' | 'Lunch' | 'Evening Snacks' | 'Dinner';

/** Table: students (Never stores raw biometric images or templates) */
export interface Student {
  id: string; // e.g., STU-101
  full_name: string;
  usn: string; // e.g., 4BP26CS001
  department: Department;
  year: YearOfStudy;
  room_number: string; // e.g., A-101
  fingerprint_registered: boolean;
  fingerprint_slot_id: string | null; // Hardware slot ID only (e.g., FP-001)
  created_at: string;
}

/** Table: meals */
export interface MealConfig {
  id: string;
  name: MealType;
  start_time: string; // HH:mm
  end_time: string;   // HH:mm
  enabled: boolean;
  description: string;
}

/** Table: attendance */
export interface AttendanceRecord {
  id: string;
  student_id: string;
  student_name: string;
  usn: string;
  room_number: string;
  meal_type: MealType;
  date: string; // YYYY-MM-DD
  timestamp: string; // ISO string
  status: 'Present';
  verification_method: 'Fingerprint Simulation';
}

/** Table: admin_profiles */
export interface AdminProfile {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: string;
  mess_name: string;
  hostel_block: string;
  chief_warden: string;
  mess_contact: string;
  academic_year: string;
}

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  message: string;
}

export type NavPage =
  | 'dashboard'
  | 'students'
  | 'fingerprint'
  | 'records'
  | 'meals'
  | 'reports'
  | 'settings';

// ============================================================================
// 2. HELPER UTILITIES
// ============================================================================

const formatDateISO = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getTodayISO = (): string => formatDateISO(new Date());

const getPastDateISO = (daysAgo: number): string => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return formatDateISO(d);
};

const formatDisplayTime = (isoString: string): string => {
  try {
    return new Date(isoString).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return '--:--';
  }
};

const formatTime24To12 = (time24: string): string => {
  if (!time24) return '';
  const [hStr, mStr] = time24.split(':');
  let h = parseInt(hStr, 10);
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${mStr} ${ampm}`;
};

const exportToCSV = (filename: string, headers: string[], rows: (string | number)[][]) => {
  const escapeCell = (cell: string | number) => {
    const str = String(cell ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// ============================================================================
// 3. SEED DATA (Realistic Indian Engineering College Hostel Dataset)
// ============================================================================

const INITIAL_MEALS: MealConfig[] = [
  {
    id: 'meal-1',
    name: 'Breakfast',
    start_time: '07:30',
    end_time: '09:30',
    enabled: true,
    description: 'Idli Vada / Masala Dosa / Poha, Chutney, Sambar, Coffee & Tea',
  },
  {
    id: 'meal-2',
    name: 'Lunch',
    start_time: '12:30',
    end_time: '14:30',
    enabled: true,
    description: 'Chapati, Steamed Rice, Dal Tadka, Veg Sabzi, Curd & Pickle',
  },
  {
    id: 'meal-3',
    name: 'Evening Snacks',
    start_time: '16:45',
    end_time: '18:00',
    enabled: true,
    description: 'Samosa / Veg Puff / Biscuits with Masala Tea & Milk',
  },
  {
    id: 'meal-4',
    name: 'Dinner',
    start_time: '19:30',
    end_time: '21:30',
    enabled: true,
    description: 'Phulka, Jeera Rice, Paneer / Mix Veg Curry, Rasam & Sweet',
  },
];

const INITIAL_STUDENTS: Student[] = [
  { id: 'STU-101', full_name: 'Aarav Sharma', usn: '4BP26CS001', department: 'CSE', year: '1st Year', room_number: 'A-101', fingerprint_registered: true, fingerprint_slot_id: 'FP-001', created_at: getPastDateISO(30) },
  { id: 'STU-102', full_name: 'Diya Patel', usn: '4BP26CS014', department: 'CSE', year: '1st Year', room_number: 'G-204', fingerprint_registered: true, fingerprint_slot_id: 'FP-002', created_at: getPastDateISO(29) },
  { id: 'STU-103', full_name: 'Rohan Kulkarni', usn: '4BP25EC022', department: 'ECE', year: '2nd Year', room_number: 'A-104', fingerprint_registered: true, fingerprint_slot_id: 'FP-003', created_at: getPastDateISO(28) },
  { id: 'STU-104', full_name: 'Ananya Nair', usn: '4BP25IS009', department: 'ISE', year: '2nd Year', room_number: 'G-208', fingerprint_registered: true, fingerprint_slot_id: 'FP-004', created_at: getPastDateISO(27) },
  { id: 'STU-105', full_name: 'Karthik Gowda', usn: '4BP24ME031', department: 'ME', year: '3rd Year', room_number: 'B-201', fingerprint_registered: true, fingerprint_slot_id: 'FP-005', created_at: getPastDateISO(25) },
  { id: 'STU-106', full_name: 'Sneha Reddy', usn: '4BP26AD007', department: 'AI&DS', year: '1st Year', room_number: 'G-105', fingerprint_registered: true, fingerprint_slot_id: 'FP-006', created_at: getPastDateISO(24) },
  { id: 'STU-107', full_name: 'Vikram Deshmukh', usn: '4BP23CV018', department: 'Civil', year: '4th Year', room_number: 'C-302', fingerprint_registered: true, fingerprint_slot_id: 'FP-007', created_at: getPastDateISO(22) },
  { id: 'STU-108', full_name: 'Meera Krishnan', usn: '4BP25CS045', department: 'CSE', year: '2nd Year', room_number: 'G-204', fingerprint_registered: true, fingerprint_slot_id: 'FP-008', created_at: getPastDateISO(20) },
  { id: 'STU-109', full_name: 'Siddharth Verma', usn: '4BP26EC011', department: 'ECE', year: '1st Year', room_number: 'A-101', fingerprint_registered: true, fingerprint_slot_id: 'FP-009', created_at: getPastDateISO(19) },
  { id: 'STU-110', full_name: 'Pooja Hegde', usn: '4BP24IS029', department: 'ISE', year: '3rd Year', room_number: 'G-301', fingerprint_registered: true, fingerprint_slot_id: 'FP-010', created_at: getPastDateISO(18) },
  { id: 'STU-111', full_name: 'Arjun Bhat', usn: '4BP26AD019', department: 'AI&DS', year: '1st Year', room_number: 'A-108', fingerprint_registered: true, fingerprint_slot_id: 'FP-011', created_at: getPastDateISO(17) },
  { id: 'STU-112', full_name: 'Nikhil Joshi', usn: '4BP24ME012', department: 'ME', year: '3rd Year', room_number: 'B-204', fingerprint_registered: true, fingerprint_slot_id: 'FP-012', created_at: getPastDateISO(16) },
  { id: 'STU-113', full_name: 'Kavya Menon', usn: '4BP23CS060', department: 'CSE', year: '4th Year', room_number: 'G-301', fingerprint_registered: false, fingerprint_slot_id: null, created_at: getPastDateISO(10) },
  { id: 'STU-114', full_name: 'Pranav Shetty', usn: '4BP26CV005', department: 'Civil', year: '1st Year', room_number: 'B-204', fingerprint_registered: false, fingerprint_slot_id: null, created_at: getPastDateISO(5) },
  { id: 'STU-115', full_name: 'Riya Chatterjee', usn: '4BP25EC038', department: 'ECE', year: '2nd Year', room_number: 'G-105', fingerprint_registered: true, fingerprint_slot_id: 'FP-015', created_at: getPastDateISO(4) },
];

const INITIAL_ADMIN: AdminProfile = {
  id: 'ADM-001',
  full_name: 'Prof. Rajeshwar Rao',
  email: 'mess.admin@collegehostel.edu.in',
  phone: '+91 98450 11223',
  role: 'Chief Mess Administrator',
  mess_name: 'Visvesvaraya Central Hostel Mess',
  hostel_block: 'Blocks A, B, C & Girls Wing (G)',
  chief_warden: 'Dr. S. K. Deshpande',
  mess_contact: '080-2345-6789',
  academic_year: '2026-2027',
};

const generateInitialAttendance = (students: Student[]): AttendanceRecord[] => {
  const records: AttendanceRecord[] = [];
  const registered = students.filter((s) => s.fingerprint_registered);
  const mealHours: Record<MealType, number> = {
    Breakfast: 8,
    Lunch: 13,
    'Evening Snacks': 17,
    Dinner: 20,
  };
  const meals: MealType[] = ['Breakfast', 'Lunch', 'Evening Snacks', 'Dinner'];

  // Deterministic pseudo-random generator for consistent, realistic multi-day data
  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let dayOffset = 13; dayOffset >= 0; dayOffset--) {
    const dateStr = getPastDateISO(dayOffset);
    const isToday = dayOffset === 0;

    registered.forEach((student, sIdx) => {
      meals.forEach((meal) => {
        // Slightly varied probabilities per meal
        const threshold =
          meal === 'Lunch' ? 0.85 : meal === 'Dinner' ? 0.82 : meal === 'Breakfast' ? 0.72 : 0.60;

        // Leave a few students unscanned for today so live demo scanning is easy
        if (isToday && sIdx >= 10) return;

        if (rand() < threshold) {
          const d = new Date(`${dateStr}T00:00:00`);
          d.setHours(mealHours[meal], Math.floor(rand() * 55), Math.floor(rand() * 59));
          records.push({
            id: `ATT-${dateStr.replace(/-/g, '')}-${student.id}-${meal.slice(0, 2).toUpperCase()}`,
            student_id: student.id,
            student_name: student.full_name,
            usn: student.usn,
            room_number: student.room_number,
            meal_type: meal,
            date: dateStr,
            timestamp: d.toISOString(),
            status: 'Present',
            verification_method: 'Fingerprint Simulation',
          });
        }
      });
    });
  }

  return records.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
};

// ============================================================================
// 4. SUPABASE-READY DATA SERVICE LAYER (localStorage implementation)
// ============================================================================
// NOTE: To integrate Supabase later, replace the localStorage calls below with:
//   import { supabase } from './supabaseClient';
//   e.g. await supabase.from('students').select('*')

const STORAGE_KEYS = {
  STUDENTS: 'sma_students_v1',
  MEALS: 'sma_meals_v1',
  ATTENDANCE: 'sma_attendance_v1',
  ADMIN: 'sma_admin_profile_v1',
  AUTH: 'sma_auth_logged_in_v1',
};

const dataService = {
  // --- STUDENTS TABLE ---
  getStudents(): Student[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.STUDENTS);
      if (raw) return JSON.parse(raw);
      localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(INITIAL_STUDENTS));
      return INITIAL_STUDENTS;
    } catch {
      return INITIAL_STUDENTS;
    }
  },
  saveStudents(students: Student[]): void {
    localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(students));
  },

  // --- MEALS TABLE ---
  getMeals(): MealConfig[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.MEALS);
      if (raw) return JSON.parse(raw);
      localStorage.setItem(STORAGE_KEYS.MEALS, JSON.stringify(INITIAL_MEALS));
      return INITIAL_MEALS;
    } catch {
      return INITIAL_MEALS;
    }
  },
  saveMeals(meals: MealConfig[]): void {
    localStorage.setItem(STORAGE_KEYS.MEALS, JSON.stringify(meals));
  },

  // --- ATTENDANCE TABLE ---
  getAttendance(students: Student[]): AttendanceRecord[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.ATTENDANCE);
      if (raw) return JSON.parse(raw);
      const seeded = generateInitialAttendance(students);
      localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(seeded));
      return seeded;
    } catch {
      return generateInitialAttendance(students);
    }
  },
  saveAttendance(records: AttendanceRecord[]): void {
    localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(records));
  },

  // --- ADMIN_PROFILES TABLE ---
  getAdminProfile(): AdminProfile {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.ADMIN);
      if (raw) return JSON.parse(raw);
      localStorage.setItem(STORAGE_KEYS.ADMIN, JSON.stringify(INITIAL_ADMIN));
      return INITIAL_ADMIN;
    } catch {
      return INITIAL_ADMIN;
    }
  },
  saveAdminProfile(profile: AdminProfile): void {
    localStorage.setItem(STORAGE_KEYS.ADMIN, JSON.stringify(profile));
  },

  // --- AUTH SESSION ---
  getAuthStatus(): boolean {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.AUTH);
      return raw === null ? true : raw === 'true';
    } catch {
      return true;
    }
  },
  setAuthStatus(loggedIn: boolean): void {
    localStorage.setItem(STORAGE_KEYS.AUTH, String(loggedIn));
  },

  // --- RESET DEMO DATA ---
  resetAll(): { students: Student[]; meals: MealConfig[]; attendance: AttendanceRecord[]; admin: AdminProfile } {
    const attendance = generateInitialAttendance(INITIAL_STUDENTS);
    localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(INITIAL_STUDENTS));
    localStorage.setItem(STORAGE_KEYS.MEALS, JSON.stringify(INITIAL_MEALS));
    localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(attendance));
    localStorage.setItem(STORAGE_KEYS.ADMIN, JSON.stringify(INITIAL_ADMIN));
    return {
      students: INITIAL_STUDENTS,
      meals: INITIAL_MEALS,
      attendance,
      admin: INITIAL_ADMIN,
    };
  },
};

// ============================================================================
// 5. REUSABLE UI COMPONENTS (Toasts, Confirm Dialog, Meal Badge, Charts)
// ============================================================================

const MealBadge: React.FC<{ meal: MealType }> = ({ meal }) => {
  const styles: Record<MealType, string> = {
    Breakfast: 'bg-amber-50 text-amber-700 border-amber-200',
    Lunch: 'bg-sky-50 text-sky-700 border-sky-200',
    'Evening Snacks': 'bg-purple-50 text-purple-700 border-purple-200',
    Dinner: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${styles[meal]}`}>
      {meal}
    </span>
  );
};

const ConfirmModal: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, description, confirmLabel = 'Confirm', danger = true, onConfirm, onCancel }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-start gap-4">
          <div className={`p-3 rounded-xl shrink-0 ${danger ? 'bg-red-50 text-red-600' : 'bg-sky-50 text-sky-600'}`}>
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-slate-900">{title}</h3>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{description}</p>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className={`px-4 py-2 rounded-lg text-sm font-semibold text-white transition-colors cursor-pointer ${
              danger ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-900 hover:bg-blue-800'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

const ToastContainer: React.FC<{ toasts: ToastMessage[]; onDismiss: (id: string) => void }> = ({
  toasts,
  onDismiss,
}) => {
  if (toasts.length === 0) return null;
  const iconMap: Record<ToastType, React.ReactNode> = {
    success: <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />,
    error: <XCircle className="w-5 h-5 text-red-500 shrink-0" />,
    warning: <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />,
    info: <Info className="w-5 h-5 text-sky-500 shrink-0" />,
  };
  const borderMap: Record<ToastType, string> = {
    success: 'border-l-emerald-500',
    error: 'border-l-red-500',
    warning: 'border-l-amber-500',
    info: 'border-l-sky-500',
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto bg-white border border-slate-200 border-l-4 ${borderMap[t.type]} rounded-xl shadow-lg p-3.5 flex items-start gap-3 transition-all`}
        >
          {iconMap[t.type]}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-slate-900">{t.title}</p>
            <p className="text-xs text-slate-600 mt-0.5">{t.message}</p>
          </div>
          <button
            onClick={() => onDismiss(t.id)}
            className="text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

// Interactive 7-Day Attendance Trend SVG Chart
const AttendanceTrendChart: React.FC<{
  data: { label: string; date: string; percentage: number; count: number }[];
}> = ({ data }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = 100;

  return (
    <div className="w-full">
      <div className="relative h-56 flex items-end justify-between gap-2 sm:gap-4 pt-8 pb-2 px-2">
        {/* Horizontal grid lines */}
        {[0, 25, 50, 75, 100].map((pct) => (
          <div
            key={pct}
            className="absolute left-0 right-0 border-t border-dashed border-slate-200 pointer-events-none flex items-center"
            style={{ bottom: `${(pct / maxVal) * 82 + 12}%` }}
          >
            <span className="text-[10px] text-slate-400 -mt-4 bg-white pr-1">{pct}%</span>
          </div>
        ))}

        {data.map((item, idx) => {
          const barHeight = Math.max(4, Math.min(100, item.percentage));
          const isHovered = hoveredIdx === idx;
          return (
            <div
              key={item.date}
              className="relative flex-1 flex flex-col items-center h-full justify-end z-10 group"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {/* Tooltip */}
              {isHovered && (
                <div className="absolute -top-2 bg-slate-900 text-white text-xs rounded-lg px-2.5 py-1.5 shadow-lg whitespace-nowrap z-20 pointer-events-none">
                  <div className="font-bold">{item.date}</div>
                  <div className="text-sky-300">{item.percentage}% ({item.count} scans)</div>
                </div>
              )}
              <div className="w-full max-w-[42px] h-[82%] flex items-end justify-center">
                <div
                  className={`w-full rounded-t-lg transition-all duration-300 ${
                    isHovered
                      ? 'bg-sky-500 shadow-md shadow-sky-200'
                      : idx === data.length - 1
                      ? 'bg-blue-900'
                      : 'bg-sky-400/85'
                  }`}
                  style={{ height: `${barHeight}%` }}
                />
              </div>
              <span className="text-[11px] font-medium text-slate-600 mt-2 truncate">{item.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Meal-Wise Horizontal/Vertical Bar Chart
const MealWiseChart: React.FC<{
  data: { meal: MealType; count: number; totalStudents: number; color: string }[];
}> = ({ data }) => {
  return (
    <div className="space-y-4 py-2">
      {data.map((item) => {
        const pct = item.totalStudents > 0 ? Math.round((item.count / item.totalStudents) * 100) : 0;
        return (
          <div key={item.meal} className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-slate-800">{item.meal}</span>
              <span className="text-slate-600 font-medium">
                <strong className="text-slate-900">{item.count}</strong> / {item.totalStudents} ({pct}%)
              </span>
            </div>
            <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                style={{ width: `${Math.min(100, pct)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ============================================================================
// 6. ADMIN LOGIN SCREEN (Shown when Logged Out)
// ============================================================================

const LoginScreen: React.FC<{ onLogin: () => void; messName: string }> = ({ onLogin, messName }) => {
  const [email, setEmail] = useState('mess.admin@collegehostel.edu.in');
  const [password, setPassword] = useState('admin1234');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Please enter both email and password.');
      return;
    }
    setError('');
    onLogin();
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_#1e3a8a_0%,_transparent_50%)] opacity-60 pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,_#0284c7_0%,_transparent_45%)] opacity-30 pointer-events-none" />

      <div className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 px-8 py-7 text-center border-b border-slate-800">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-sky-500/20 border border-sky-400/30 text-sky-400 mb-3">
            <Fingerprint className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-extrabold tracking-wide text-white">SMART MESS ATTENDANCE</h1>
          <p className="text-xs text-sky-300 mt-1 font-medium">{messName}</p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Administrator Sign In</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Demo credentials are pre-filled for instant evaluation.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Admin Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 px-4 rounded-xl bg-blue-900 hover:bg-blue-800 text-white font-bold text-sm shadow-lg shadow-blue-900/20 transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <ShieldCheck className="w-4 h-4" />
            Sign In to Dashboard
          </button>

          <p className="text-[11px] text-center text-slate-400 pt-2">
            Biometric Hostel Mess Management System • IDTL Project Demo
          </p>
        </form>
      </div>
    </div>
  );
};

// ============================================================================
// 7. MAIN APPLICATION COMPONENT
// ============================================================================

export default function App() {
  // Core Persistent State
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => dataService.getAuthStatus());
  const [students, setStudents] = useState<Student[]>(() => dataService.getStudents());
  const [meals, setMeals] = useState<MealConfig[]>(() => dataService.getMeals());
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(() =>
    dataService.getAttendance(dataService.getStudents())
  );
  const [adminProfile, setAdminProfile] = useState<AdminProfile>(() => dataService.getAdminProfile());

  // Navigation & UI State
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel?: string;
    danger?: boolean;
    onConfirm: () => void;
  }>({
    open: false,
    title: '',
    description: '',
    onConfirm: () => {},
  });

  // Live Clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Sync to localStorage whenever core data changes
  useEffect(() => {
    dataService.saveStudents(students);
  }, [students]);

  useEffect(() => {
    dataService.saveMeals(meals);
  }, [meals]);

  useEffect(() => {
    dataService.saveAttendance(attendance);
  }, [attendance]);

  useEffect(() => {
    dataService.saveAdminProfile(adminProfile);
  }, [adminProfile]);

  // Toast Helper
  const addToast = useCallback((type: ToastType, title: string, message: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Active Meal Detection based on current time
  const activeMealInfo = useMemo(() => {
    const nowMins = currentTime.getHours() * 60 + currentTime.getMinutes();
    for (const m of meals) {
      if (!m.enabled) continue;
      const [sh, sm] = m.start_time.split(':').map(Number);
      const [eh, em] = m.end_time.split(':').map(Number);
      if (nowMins >= sh * 60 + sm && nowMins <= eh * 60 + em) {
        return m.name;
      }
    }
    return 'Off-Meal Hours';
  }, [currentTime, meals]);

  // Auth Handlers
  const handleLogin = () => {
    setIsLoggedIn(true);
    dataService.setAuthStatus(true);
    addToast('success', 'Welcome Back', `Signed in as ${adminProfile.full_name}`);
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    dataService.setAuthStatus(false);
    setActivePage('dashboard');
  };

  // ============================================================================
  // PAGE 1: DASHBOARD COMPUTATIONS
  // ============================================================================
  const todayISO = getTodayISO();

  const todayRecords = useMemo(
    () => attendance.filter((r) => r.date === todayISO),
    [attendance, todayISO]
  );

  const uniquePresentToday = useMemo(() => {
    const set = new Set(todayRecords.map((r) => r.student_id));
    return set.size;
  }, [todayRecords]);

  const absentToday = Math.max(0, students.length - uniquePresentToday);

  const todayMealCounts = useMemo(() => {
    const counts: Record<MealType, number> = {
      Breakfast: 0,
      Lunch: 0,
      'Evening Snacks': 0,
      Dinner: 0,
    };
    todayRecords.forEach((r) => {
      counts[r.meal_type] = (counts[r.meal_type] || 0) + 1;
    });
    return counts;
  }, [todayRecords]);

  const sevenDayTrend = useMemo(() => {
    const days = [];
    const totalPossiblePerDay = Math.max(1, students.length * 4);
    for (let i = 6; i >= 0; i--) {
      const dateStr = getPastDateISO(i);
      const dayRecords = attendance.filter((r) => r.date === dateStr);
      const dObj = new Date(`${dateStr}T00:00:00`);
      const label = i === 0 ? 'Today' : dObj.toLocaleDateString('en-IN', { weekday: 'short' });
      days.push({
        label,
        date: dateStr,
        count: dayRecords.length,
        percentage: Math.round((dayRecords.length / totalPossiblePerDay) * 100),
      });
    }
    return days;
  }, [attendance, students.length]);

  // ============================================================================
  // PAGE 2: STUDENT MANAGEMENT STATE & HANDLERS
  // ============================================================================
  const [studentSearch, setStudentSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<string>('All');
  const [roomFilter, setRoomFilter] = useState<string>('All');
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [studentForm, setStudentForm] = useState<{
    id: string;
    full_name: string;
    usn: string;
    department: Department;
    year: YearOfStudy;
    room_number: string;
    fingerprint_registered: boolean;
  }>({
    id: '',
    full_name: '',
    usn: '',
    department: 'CSE',
    year: '1st Year',
    room_number: '',
    fingerprint_registered: true,
  });

  const uniqueRooms = useMemo(() => {
    const set = new Set(students.map((s) => s.room_number));
    return Array.from(set).sort();
  }, [students]);

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const q = studentSearch.toLowerCase();
      const matchesQuery =
        !q ||
        s.full_name.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        s.usn.toLowerCase().includes(q);
      const matchesDept = deptFilter === 'All' || s.department === deptFilter;
      const matchesRoom = roomFilter === 'All' || s.room_number === roomFilter;
      return matchesQuery && matchesDept && matchesRoom;
    });
  }, [students, studentSearch, deptFilter, roomFilter]);

  const openAddStudentModal = () => {
    const nextNum =
      students.reduce((max, s) => {
        const n = parseInt(s.id.replace('STU-', ''), 10);
        return isNaN(n) ? max : Math.max(max, n);
      }, 100) + 1;
    setEditingStudent(null);
    setStudentForm({
      id: `STU-${nextNum}`,
      full_name: '',
      usn: '',
      department: 'CSE',
      year: '1st Year',
      room_number: '',
      fingerprint_registered: true,
    });
    setStudentModalOpen(true);
  };

  const openEditStudentModal = (student: Student) => {
    setEditingStudent(student);
    setStudentForm({
      id: student.id,
      full_name: student.full_name,
      usn: student.usn,
      department: student.department,
      year: student.year,
      room_number: student.room_number,
      fingerprint_registered: student.fingerprint_registered,
    });
    setStudentModalOpen(true);
  };

  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentForm.full_name.trim() || !studentForm.usn.trim() || !studentForm.room_number.trim()) {
      addToast('error', 'Validation Error', 'Please fill in all required student fields.');
      return;
    }

    if (editingStudent) {
      setStudents((prev) =>
        prev.map((s) =>
          s.id === editingStudent.id
            ? {
                ...s,
                full_name: studentForm.full_name.trim(),
                usn: studentForm.usn.trim().toUpperCase(),
                department: studentForm.department,
                year: studentForm.year,
                room_number: studentForm.room_number.trim().toUpperCase(),
                fingerprint_registered: studentForm.fingerprint_registered,
                fingerprint_slot_id: studentForm.fingerprint_registered
                  ? s.fingerprint_slot_id || `FP-${s.id.replace('STU-', '')}`
                  : null,
              }
            : s
        )
      );
      addToast('success', 'Student Updated', `${studentForm.full_name} has been updated.`);
    } else {
      const duplicateUSN = students.some(
        (s) => s.usn.toLowerCase() === studentForm.usn.trim().toLowerCase()
      );
      if (duplicateUSN) {
        addToast('error', 'Duplicate USN', 'A student with this USN is already registered.');
        return;
      }
      const newStudent: Student = {
        id: studentForm.id.trim().toUpperCase(),
        full_name: studentForm.full_name.trim(),
        usn: studentForm.usn.trim().toUpperCase(),
        department: studentForm.department,
        year: studentForm.year,
        room_number: studentForm.room_number.trim().toUpperCase(),
        fingerprint_registered: studentForm.fingerprint_registered,
        fingerprint_slot_id: studentForm.fingerprint_registered
          ? `FP-${studentForm.id.replace('STU-', '')}`
          : null,
        created_at: getTodayISO(),
      };
      setStudents((prev) => [newStudent, ...prev]);
      addToast('success', 'Student Added', `${newStudent.full_name} (${newStudent.id}) registered.`);
    }
    setStudentModalOpen(false);
  };

  const handleToggleFingerprintStatus = (student: Student) => {
    const nextReg = !student.fingerprint_registered;
    setStudents((prev) =>
      prev.map((s) =>
        s.id === student.id
          ? {
              ...s,
              fingerprint_registered: nextReg,
              fingerprint_slot_id: nextReg ? `FP-${s.id.replace('STU-', '')}` : null,
            }
          : s
      )
    );
    addToast(
      nextReg ? 'success' : 'warning',
      nextReg ? 'Fingerprint Slot Linked' : 'Fingerprint Unlinked',
      nextReg
        ? `Hardware slot FP-${student.id.replace('STU-', '')} assigned to ${student.full_name}.`
        : `${student.full_name} is now marked as Pending fingerprint enrollment.`
    );
  };

  const handleDeleteStudent = (student: Student) => {
    setConfirmState({
      open: true,
      title: 'Delete Student Record',
      description: `Are you sure you want to remove ${student.full_name} (${student.usn})? This will also remove them from future attendance tracking.`,
      confirmLabel: 'Delete Student',
      danger: true,
      onConfirm: () => {
        setStudents((prev) => prev.filter((s) => s.id !== student.id));
        setConfirmState((prev) => ({ ...prev, open: false }));
        addToast('info', 'Student Deleted', `${student.full_name} has been removed.`);
      },
    });
  };

  // ============================================================================
  // PAGE 3: FINGERPRINT ATTENDANCE SIMULATION STATE & HANDLERS
  // ============================================================================
  const [scannerOnline, setScannerOnline] = useState(true);
  const [selectedMealForScan, setSelectedMealForScan] = useState<MealType>('Lunch');
  const [testStudentMode, setTestStudentMode] = useState<string>('RANDOM');
  const [scanStatus, setScanStatus] = useState<
    'idle' | 'scanning' | 'verified' | 'duplicate' | 'error'
  >('idle');
  const [lastScanResult, setLastScanResult] = useState<{
    student?: Student;
    meal?: MealType;
    timestamp?: string;
    message: string;
  }>({ message: 'Place finger on scanner or click Simulate Fingerprint Scan.' });

  // Ensure selected meal is enabled if admin disables current one
  useEffect(() => {
    const currentMealObj = meals.find((m) => m.name === selectedMealForScan);
    if (currentMealObj && !currentMealObj.enabled) {
      const firstEnabled = meals.find((m) => m.enabled);
      if (firstEnabled) setSelectedMealForScan(firstEnabled.name);
    }
  }, [meals, selectedMealForScan]);

  const handleSimulateScan = () => {
    if (!scannerOnline) {
      setScanStatus('error');
      setLastScanResult({
        message: 'Hardware scanner is disconnected. Please reconnect the R307/AS608 module.',
      });
      addToast('error', 'Scanner Offline', 'Cannot scan while fingerprint hardware is disconnected.');
      return;
    }

    const mealObj = meals.find((m) => m.name === selectedMealForScan);
    if (!mealObj || !mealObj.enabled) {
      setScanStatus('error');
      setLastScanResult({
        message: `${selectedMealForScan} is currently disabled in Meal Management.`,
      });
      addToast('warning', 'Meal Disabled', `${selectedMealForScan} is not active.`);
      return;
    }

    setScanStatus('scanning');
    setLastScanResult({ message: 'Reading optical fingerprint template...' });

    setTimeout(() => {
      let targetStudent: Student | undefined;

      if (testStudentMode === 'RANDOM') {
        const registered = students.filter((s) => s.fingerprint_registered);
        // Prefer a student who hasn't scanned for this meal today
        const unscanned = registered.filter(
          (s) =>
            !attendance.some(
              (a) =>
                a.student_id === s.id && a.date === todayISO && a.meal_type === selectedMealForScan
            )
        );
        const pool = unscanned.length > 0 ? unscanned : registered;
        targetStudent = pool[Math.floor(Math.random() * pool.length)];
      } else {
        targetStudent = students.find((s) => s.id === testStudentMode);
      }

      if (!targetStudent) {
        setScanStatus('error');
        setLastScanResult({ message: 'No matching student found in database.' });
        addToast('error', 'Scan Failed', 'No registered students available.');
        return;
      }

      if (!targetStudent.fingerprint_registered) {
        setScanStatus('error');
        setLastScanResult({
          student: targetStudent,
          meal: selectedMealForScan,
          message: `Fingerprint not enrolled for ${targetStudent.full_name} (${targetStudent.id}). Please register in Student Management.`,
        });
        addToast('error', 'Unregistered Biometric', `${targetStudent.full_name} has no fingerprint slot.`);
        return;
      }

      // Duplicate check: same student + same meal + same date
      const existing = attendance.find(
        (a) =>
          a.student_id === targetStudent!.id &&
          a.date === todayISO &&
          a.meal_type === selectedMealForScan
      );

      if (existing) {
        setScanStatus('duplicate');
        setLastScanResult({
          student: targetStudent,
          meal: selectedMealForScan,
          timestamp: existing.timestamp,
          message: `Duplicate scan blocked! ${targetStudent.full_name} already marked ${selectedMealForScan} today at ${formatDisplayTime(
            existing.timestamp
          )}.`,
        });
        addToast(
          'warning',
          'Duplicate Attendance Prevented',
          `${targetStudent.full_name} already attended ${selectedMealForScan} today.`
        );
        return;
      }

      // Record new attendance
      const nowISO = new Date().toISOString();
      const newRecord: AttendanceRecord = {
        id: `ATT-${Date.now()}`,
        student_id: targetStudent.id,
        student_name: targetStudent.full_name,
        usn: targetStudent.usn,
        room_number: targetStudent.room_number,
        meal_type: selectedMealForScan,
        date: todayISO,
        timestamp: nowISO,
        status: 'Present',
        verification_method: 'Fingerprint Simulation',
      };

      setAttendance((prev) => [newRecord, ...prev]);
      setScanStatus('verified');
      setLastScanResult({
        student: targetStudent,
        meal: selectedMealForScan,
        timestamp: nowISO,
        message: `Attendance confirmed for ${targetStudent.full_name} (${selectedMealForScan}).`,
      });
      addToast(
        'success',
        'Attendance Marked',
        `${targetStudent.full_name} verified for ${selectedMealForScan}.`
      );
    }, 750);
  };

  // ============================================================================
  // PAGE 4: ATTENDANCE RECORDS STATE & COMPUTATIONS
  // ============================================================================
  const [recordsTab, setRecordsTab] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [recordSearch, setRecordSearch] = useState('');
  const [recordMealFilter, setRecordMealFilter] = useState<string>('All');
  const [recordDateFilter, setRecordDateFilter] = useState<string>(todayISO);
  const [dailyViewMode, setDailyViewMode] = useState<'all_students' | 'scans_only'>('all_students');

  const filteredAttendanceRecords = useMemo(() => {
    const q = recordSearch.toLowerCase();
    const weekAgo = getPastDateISO(6);
    const monthAgo = getPastDateISO(29);

    return attendance.filter((r) => {
      const matchesQuery =
        !q ||
        r.student_name.toLowerCase().includes(q) ||
        r.student_id.toLowerCase().includes(q) ||
        r.usn.toLowerCase().includes(q);
      const matchesMeal = recordMealFilter === 'All' || r.meal_type === recordMealFilter;

      let matchesDate = true;
      if (recordsTab === 'daily') {
        matchesDate = r.date === recordDateFilter;
      } else if (recordsTab === 'weekly') {
        matchesDate = r.date >= weekAgo && r.date <= todayISO;
      } else {
        matchesDate = r.date >= monthAgo && r.date <= todayISO;
      }
      return matchesQuery && matchesMeal && matchesDate;
    });
  }, [attendance, recordSearch, recordMealFilter, recordDateFilter, recordsTab, todayISO]);

  // Daily Present & Absent combined list
  const dailyStudentStatusList = useMemo(() => {
    const q = recordSearch.toLowerCase();
    const targetMeal = recordMealFilter === 'All' ? null : (recordMealFilter as MealType);

    return students
      .filter(
        (s) =>
          !q ||
          s.full_name.toLowerCase().includes(q) ||
          s.id.toLowerCase().includes(q) ||
          s.usn.toLowerCase().includes(q)
      )
      .map((s) => {
        const studentDayRecords = attendance.filter(
          (a) =>
            a.student_id === s.id &&
            a.date === recordDateFilter &&
            (!targetMeal || a.meal_type === targetMeal)
        );
        const isPresent = studentDayRecords.length > 0;
        return {
          student: s,
          status: isPresent ? ('Present' as const) : ('Absent' as const),
          mealsAttended: studentDayRecords.map((r) => r.meal_type),
          latestTimestamp: studentDayRecords[0]?.timestamp || null,
        };
      });
  }, [students, attendance, recordDateFilter, recordMealFilter, recordSearch]);

  const handleExportRecordsCSV = () => {
    if (recordsTab === 'daily' && dailyViewMode === 'all_students') {
      const headers = ['Date', 'Student ID', 'Full Name', 'USN', 'Room', 'Status', 'Meals Attended', 'Last Scan Time'];
      const rows = dailyStudentStatusList.map((item) => [
        recordDateFilter,
        item.student.id,
        item.student.full_name,
        item.student.usn,
        item.student.room_number,
        item.status,
        item.mealsAttended.join(' | ') || 'None',
        item.latestTimestamp ? formatDisplayTime(item.latestTimestamp) : '-',
      ]);
      exportToCSV(`smart-mess-daily-${recordDateFilter}.csv`, headers, rows);
    } else {
      const headers = ['Record ID', 'Date', 'Time', 'Student ID', 'Full Name', 'USN', 'Room', 'Meal', 'Status'];
      const rows = filteredAttendanceRecords.map((r) => [
        r.id,
        r.date,
        formatDisplayTime(r.timestamp),
        r.student_id,
        r.student_name,
        r.usn,
        r.room_number,
        r.meal_type,
        r.status,
      ]);
      exportToCSV(`smart-mess-${recordsTab}-attendance.csv`, headers, rows);
    }
    addToast('success', 'CSV Exported', `Attendance report downloaded successfully.`);
  };

  // ============================================================================
  // PAGE 5: MEAL MANAGEMENT STATE & HANDLERS
  // ============================================================================
  const [mealDrafts, setMealDrafts] = useState<MealConfig[]>(meals);

  useEffect(() => {
    setMealDrafts(meals);
  }, [meals]);

  const handleMealDraftChange = (id: string, field: keyof MealConfig, value: string | boolean) => {
    setMealDrafts((prev) => prev.map((m) => (m.id === id ? { ...m, [field]: value } : m)));
  };

  const handleSaveMeal = (mealId: string) => {
    const updated = mealDrafts.find((m) => m.id === mealId);
    if (!updated) return;
    setMeals((prev) => prev.map((m) => (m.id === mealId ? updated : m)));
    addToast('success', 'Meal Updated', `${updated.name} schedule and status saved.`);
  };

  // ============================================================================
  // PAGE 6: REPORTS & ANALYTICS COMPUTATIONS
  // ============================================================================
  const reportStats = useMemo(() => {
    const last30Start = getPastDateISO(29);
    const monthlyRecords = attendance.filter((r) => r.date >= last30Start && r.date <= todayISO);
    const uniqueDays = Math.max(1, new Set(monthlyRecords.map((r) => r.date)).size);

    const mealTotals: Record<MealType, number> = {
      Breakfast: 0,
      Lunch: 0,
      'Evening Snacks': 0,
      Dinner: 0,
    };
    monthlyRecords.forEach((r) => {
      mealTotals[r.meal_type] = (mealTotals[r.meal_type] || 0) + 1;
    });

    const mealEntries = Object.entries(mealTotals) as [MealType, number][];
    mealEntries.sort((a, b) => b[1] - a[1]);

    const possibleMealsPerStudent = uniqueDays * 4;
    const studentWise = students.map((s) => {
      const attended = monthlyRecords.filter((r) => r.student_id === s.id).length;
      const pct = Math.min(100, Math.round((attended / Math.max(1, possibleMealsPerStudent)) * 100));
      return {
        student: s,
        attended,
        possible: possibleMealsPerStudent,
        percentage: pct,
      };
    });

    const avgDailyAttendancePct = Math.round(
      (monthlyRecords.length / Math.max(1, uniqueDays * students.length * 4)) * 100
    );

    return {
      monthlyTotalScans: monthlyRecords.length,
      uniqueDays,
      avgDailyAttendancePct,
      peakMeal: mealEntries[0]?.[0] || 'Lunch',
      lowestMeal: mealEntries[mealEntries.length - 1]?.[0] || 'Evening Snacks',
      mealTotals,
      studentWise,
    };
  }, [attendance, students, todayISO]);

  // ============================================================================
  // PAGE 7: SETTINGS STATE & HANDLERS
  // ============================================================================
  const [profileForm, setProfileForm] = useState<AdminProfile>(adminProfile);
  const [passwordForm, setPasswordForm] = useState({
    current: '',
    next: '',
    confirm: '',
  });

  useEffect(() => {
    setProfileForm(adminProfile);
  }, [adminProfile]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setAdminProfile(profileForm);
    addToast('success', 'Settings Saved', 'Administrator and mess details updated.');
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordForm.current || !passwordForm.next || !passwordForm.confirm) {
      addToast('error', 'Missing Fields', 'Please complete all password fields.');
      return;
    }
    if (passwordForm.next.length < 6) {
      addToast('error', 'Weak Password', 'New password must be at least 6 characters.');
      return;
    }
    if (passwordForm.next !== passwordForm.confirm) {
      addToast('error', 'Mismatch', 'New password and confirmation do not match.');
      return;
    }
    setPasswordForm({ current: '', next: '', confirm: '' });
    addToast('success', 'Password Updated', 'Your administrator password has been changed.');
  };

  const handleResetDemoData = () => {
    setConfirmState({
      open: true,
      title: 'Reset All Demo Data?',
      description:
        'This will restore the default 15 sample students, meal schedules, and 14-day attendance logs in localStorage.',
      confirmLabel: 'Reset Data',
      danger: true,
      onConfirm: () => {
        const fresh = dataService.resetAll();
        setStudents(fresh.students);
        setMeals(fresh.meals);
        setAttendance(fresh.attendance);
        setAdminProfile(fresh.admin);
        setConfirmState((prev) => ({ ...prev, open: false }));
        addToast('success', 'Demo Data Restored', 'All records have been reset to defaults.');
      },
    });
  };

  // ============================================================================
  // RENDER LOGIN IF LOGGED OUT
  // ============================================================================
  if (!isLoggedIn) {
    return (
      <>
        <LoginScreen onLogin={handleLogin} messName={adminProfile.mess_name} />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // Sidebar Navigation Items
  const navItems: { id: NavPage; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'students', label: 'Students', icon: <Users className="w-5 h-5" /> },
    { id: 'fingerprint', label: 'Fingerprint Attendance', icon: <Fingerprint className="w-5 h-5" /> },
    { id: 'records', label: 'Attendance Records', icon: <ClipboardList className="w-5 h-5" /> },
    { id: 'meals', label: 'Meal Management', icon: <Utensils className="w-5 h-5" /> },
    { id: 'reports', label: 'Reports & Analytics', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-5 h-5" /> },
  ];

  const pageTitles: Record<NavPage, string> = {
    dashboard: 'Admin Dashboard',
    students: 'Student Management',
    fingerprint: 'Fingerprint Attendance Terminal',
    records: 'Attendance Records',
    meals: 'Meal Management',
    reports: 'Reports & Analytics',
    settings: 'Admin Settings',
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex font-sans">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ===================================================================== */}
      {/* LEFT SIDEBAR NAVIGATION                                               */}
      {/* ===================================================================== */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-68 bg-slate-900 text-white flex flex-col transition-transform duration-200 ease-in-out shrink-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="h-18 px-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-sky-400 shrink-0">
              <Fingerprint className="w-6 h-6" />
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-wide text-white leading-tight">
                SMART MESS
              </div>
              <div className="text-[11px] font-bold tracking-widest text-sky-400">
                ATTENDANCE
              </div>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActivePage(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-sky-600 text-white shadow-md shadow-sky-900/40'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className={isActive ? 'text-white' : 'text-sky-400/80'}>{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Logout & Hostel Tag */}
        <div className="p-3 border-t border-slate-800 space-y-2">
          <div className="px-3 py-2 rounded-xl bg-slate-800/70 border border-slate-700/50">
            <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
              Academic Year {adminProfile.academic_year}
            </p>
            <p className="text-xs text-sky-300 font-medium truncate mt-0.5">
              {adminProfile.mess_name}
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-red-300 hover:bg-red-500/15 hover:text-red-200 transition-colors cursor-pointer"
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* ===================================================================== */}
      {/* MAIN CONTENT AREA                                                     */}
      {/* ===================================================================== */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg font-extrabold text-slate-900 truncate">
                {pageTitles[activePage]}
              </h1>
              <p className="text-xs text-slate-500 hidden sm:block">
                SMART MESS ATTENDANCE • Biometric Hostel Management Portal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            {/* Active Meal Pill */}
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-sky-50 border border-sky-200 text-xs font-semibold text-sky-800">
              <span className="w-2 h-2 rounded-full bg-sky-500 animate-pulse" />
              <span>Active Slot: {activeMealInfo}</span>
            </div>

            {/* Live Clock */}
            <div className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg">
              <Clock className="w-3.5 h-3.5 text-blue-900" />
              <span>
                {currentTime.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} •{' '}
                {currentTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>

            {/* Admin Profile Chip */}
            <button
              onClick={() => setActivePage('settings')}
              className="flex items-center gap-2.5 pl-2 pr-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <div className="w-7 h-7 rounded-full bg-blue-900 text-white flex items-center justify-center text-xs font-bold">
                {adminProfile.full_name.charAt(0)}
              </div>
              <span className="text-xs font-bold text-slate-800 hidden md:inline">
                {adminProfile.full_name}
              </span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-6">
          {/* ================================================================= */}
          {/* 1. ADMIN DASHBOARD                                                */}
          {/* ================================================================= */}
          {activePage === 'dashboard' && (
            <div className="space-y-6">
              {/* Top 4 KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Registered Students
                    </p>
                    <p className="text-3xl font-extrabold text-slate-900 mt-1">{students.length}</p>
                    <p className="text-xs text-sky-600 font-semibold mt-1">
                      {students.filter((s) => s.fingerprint_registered).length} Biometric Ready
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-blue-900 text-white flex items-center justify-center">
                    <Users className="w-6 h-6" />
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Today&apos;s Total Scans
                    </p>
                    <p className="text-3xl font-extrabold text-slate-900 mt-1">
                      {todayRecords.length}
                    </p>
                    <p className="text-xs text-slate-500 font-medium mt-1">
                      Across all 4 meal slots
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center">
                    <Fingerprint className="w-6 h-6" />
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Present Today
                    </p>
                    <p className="text-3xl font-extrabold text-emerald-600 mt-1">
                      {uniquePresentToday}
                    </p>
                    <p className="text-xs text-emerald-700 font-semibold mt-1">
                      {students.length > 0
                        ? Math.round((uniquePresentToday / students.length) * 100)
                        : 0}
                      % of hostel strength
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <UserCheck className="w-6 h-6" />
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Absent Today
                    </p>
                    <p className="text-3xl font-extrabold text-amber-600 mt-1">{absentToday}</p>
                    <p className="text-xs text-slate-500 font-medium mt-1">
                      No meal scan recorded yet
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                    <UserX className="w-6 h-6" />
                  </div>
                </div>
              </div>

              {/* Meal-Wise Today's Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {(
                  [
                    { name: 'Breakfast' as MealType, icon: <Coffee className="w-5 h-5" />, bg: 'bg-amber-50 text-amber-700' },
                    { name: 'Lunch' as MealType, icon: <Sun className="w-5 h-5" />, bg: 'bg-sky-50 text-sky-700' },
                    { name: 'Evening Snacks' as MealType, icon: <Sunset className="w-5 h-5" />, bg: 'bg-purple-50 text-purple-700' },
                    { name: 'Dinner' as MealType, icon: <Moon className="w-5 h-5" />, bg: 'bg-indigo-50 text-indigo-700' },
                  ]
                ).map((m) => {
                  const count = todayMealCounts[m.name] || 0;
                  const pct = students.length > 0 ? Math.round((count / students.length) * 100) : 0;
                  return (
                    <div
                      key={m.name}
                      className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex items-center gap-4"
                    >
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${m.bg}`}>
                        {m.icon}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-slate-500">Today&apos;s {m.name}</p>
                        <div className="flex items-baseline gap-2 mt-0.5">
                          <span className="text-2xl font-extrabold text-slate-900">{count}</span>
                          <span className="text-xs font-bold text-sky-600">{pct}%</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        7-Day Attendance Percentage Trend
                      </h2>
                      <p className="text-xs text-slate-500">
                        Daily meal attendance rate across all registered students
                      </p>
                    </div>
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700">
                      Last 7 Days
                    </span>
                  </div>
                  <AttendanceTrendChart data={sevenDayTrend} />
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
                  <div className="mb-4">
                    <h2 className="text-base font-bold text-slate-900">
                      Today&apos;s Meal-Wise Attendance
                    </h2>
                    <p className="text-xs text-slate-500">
                      Comparison of scans per meal slot
                    </p>
                  </div>
                  <MealWiseChart
                    data={[
                      { meal: 'Breakfast', count: todayMealCounts.Breakfast, totalStudents: students.length, color: 'bg-amber-500' },
                      { meal: 'Lunch', count: todayMealCounts.Lunch, totalStudents: students.length, color: 'bg-sky-600' },
                      { meal: 'Evening Snacks', count: todayMealCounts['Evening Snacks'], totalStudents: students.length, color: 'bg-purple-500' },
                      { meal: 'Dinner', count: todayMealCounts.Dinner, totalStudents: students.length, color: 'bg-blue-900' },
                    ]}
                  />
                </div>
              </div>

              {/* Recent Attendance Activity */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-sky-600" />
                    <h2 className="text-base font-bold text-slate-900">
                      Recent Attendance Activity
                    </h2>
                  </div>
                  <button
                    onClick={() => setActivePage('fingerprint')}
                    className="text-xs font-bold text-sky-700 hover:text-sky-900 flex items-center gap-1 cursor-pointer"
                  >
                    Open Scanner Terminal <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 font-bold">
                        <th className="py-3 px-5">Student</th>
                        <th className="py-3 px-4">ID / USN</th>
                        <th className="py-3 px-4">Room</th>
                        <th className="py-3 px-4">Meal</th>
                        <th className="py-3 px-4">Date & Time</th>
                        <th className="py-3 px-5 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {attendance.slice(0, 8).map((rec) => (
                        <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-5 font-bold text-slate-900">{rec.student_name}</td>
                          <td className="py-3 px-4 text-slate-600 text-xs font-mono">
                            {rec.student_id} • {rec.usn}
                          </td>
                          <td className="py-3 px-4 text-slate-700 font-medium">{rec.room_number}</td>
                          <td className="py-3 px-4">
                            <MealBadge meal={rec.meal_type} />
                          </td>
                          <td className="py-3 px-4 text-slate-600 text-xs">
                            {rec.date} • {formatDisplayTime(rec.timestamp)}
                          </td>
                          <td className="py-3 px-5 text-right">
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* 2. STUDENT MANAGEMENT                                             */}
          {/* ================================================================= */}
          {activePage === 'students' && (
            <div className="space-y-5">
              {/* Top Action & Filter Bar */}
              <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                <div className="flex flex-col sm:flex-row gap-3 flex-1">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search by Name, Student ID, or USN..."
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                  <select
                    value={deptFilter}
                    onChange={(e) => setDeptFilter(e.target.value)}
                    className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="All">All Departments</option>
                    {(['CSE', 'ECE', 'ISE', 'AI&DS', 'ME', 'Civil'] as Department[]).map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <select
                    value={roomFilter}
                    onChange={(e) => setRoomFilter(e.target.value)}
                    className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="All">All Hostel Rooms</option>
                    {uniqueRooms.map((r) => (
                      <option key={r} value={r}>
                        Room {r}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={openAddStudentModal}
                  className="px-4 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" /> Add New Student
                </button>
              </div>

              {/* Students Table */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50/60">
                  <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                    Showing {filteredStudents.length} of {students.length} Students
                  </span>
                  <span className="text-xs text-slate-500">
                    Biometric storage: Hardware Slot ID only (Privacy Compliant)
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 font-bold">
                        <th className="py-3 px-5">Student ID</th>
                        <th className="py-3 px-4">Full Name</th>
                        <th className="py-3 px-4">USN / Reg No</th>
                        <th className="py-3 px-4">Dept & Year</th>
                        <th className="py-3 px-4">Hostel Room</th>
                        <th className="py-3 px-4">Fingerprint Status</th>
                        <th className="py-3 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {filteredStudents.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-10 text-center text-slate-500">
                            No students match your current search or filter.
                          </td>
                        </tr>
                      ) : (
                        filteredStudents.map((s) => (
                          <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3.5 px-5 font-mono text-xs font-bold text-blue-900">
                              {s.id}
                            </td>
                            <td className="py-3.5 px-4 font-bold text-slate-900">{s.full_name}</td>
                            <td className="py-3.5 px-4 font-mono text-xs text-slate-600">{s.usn}</td>
                            <td className="py-3.5 px-4">
                              <span className="font-semibold text-slate-800">{s.department}</span>
                              <span className="text-slate-400 mx-1">•</span>
                              <span className="text-xs text-slate-600">{s.year}</span>
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-bold">
                                {s.room_number}
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <button
                                onClick={() => handleToggleFingerprintStatus(s)}
                                title="Click to toggle fingerprint registration slot"
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                                  s.fingerprint_registered
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                    : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                                }`}
                              >
                                <Fingerprint className="w-3.5 h-3.5" />
                                {s.fingerprint_registered
                                  ? `Registered (${s.fingerprint_slot_id})`
                                  : 'Pending Enrollment'}
                              </button>
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  onClick={() => openEditStudentModal(s)}
                                  className="p-2 rounded-lg text-slate-600 hover:bg-sky-50 hover:text-sky-700 transition-colors cursor-pointer"
                                  title="Edit Student"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteStudent(s)}
                                  className="p-2 rounded-lg text-slate-600 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                                  title="Delete Student"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Add / Edit Student Modal */}
              {studentModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
                  <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden">
                    <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
                      <h3 className="text-base font-bold">
                        {editingStudent ? 'Edit Student Information' : 'Register New Student'}
                      </h3>
                      <button
                        onClick={() => setStudentModalOpen(false)}
                        className="text-slate-400 hover:text-white cursor-pointer"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    <form onSubmit={handleSaveStudent} className="p-6 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Student ID
                          </label>
                          <input
                            type="text"
                            value={studentForm.id}
                            disabled={!!editingStudent}
                            onChange={(e) => setStudentForm({ ...studentForm, id: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-slate-50 font-mono"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            USN / Registration No *
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. 4BP26CS042"
                            value={studentForm.usn}
                            onChange={(e) => setStudentForm({ ...studentForm, usn: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm uppercase"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Aditya Rao"
                          value={studentForm.full_name}
                          onChange={(e) =>
                            setStudentForm({ ...studentForm, full_name: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                          required
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Department
                          </label>
                          <select
                            value={studentForm.department}
                            onChange={(e) =>
                              setStudentForm({
                                ...studentForm,
                                department: e.target.value as Department,
                              })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                          >
                            {(['CSE', 'ECE', 'ISE', 'AI&DS', 'ME', 'Civil'] as Department[]).map(
                              (d) => (
                                <option key={d} value={d}>
                                  {d}
                                </option>
                              )
                            )}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Year
                          </label>
                          <select
                            value={studentForm.year}
                            onChange={(e) =>
                              setStudentForm({
                                ...studentForm,
                                year: e.target.value as YearOfStudy,
                              })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                          >
                            {(['1st Year', '2nd Year', '3rd Year', '4th Year'] as YearOfStudy[]).map(
                              (y) => (
                                <option key={y} value={y}>
                                  {y}
                                </option>
                              )
                            )}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Hostel Room *
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. A-105"
                            value={studentForm.room_number}
                            onChange={(e) =>
                              setStudentForm({ ...studentForm, room_number: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm uppercase"
                            required
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between p-3.5 rounded-xl bg-sky-50 border border-sky-200">
                        <div>
                          <p className="text-xs font-bold text-slate-900">
                            Fingerprint Hardware Slot Registered
                          </p>
                          <p className="text-[11px] text-slate-600">
                            Assigns a safe slot ID (no raw biometric image stored).
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={studentForm.fingerprint_registered}
                          onChange={(e) =>
                            setStudentForm({
                              ...studentForm,
                              fingerprint_registered: e.target.checked,
                            })
                          }
                          className="w-5 h-5 accent-blue-900 cursor-pointer"
                        />
                      </div>

                      <div className="flex justify-end gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => setStudentModalOpen(false)}
                          className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-5 py-2 rounded-xl text-sm font-bold text-white bg-blue-900 hover:bg-blue-800 cursor-pointer"
                        >
                          {editingStudent ? 'Save Changes' : 'Register Student'}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================================================================= */}
          {/* 3. FINGERPRINT ATTENDANCE (HARDWARE SIMULATION)                   */}
          {/* ================================================================= */}
          {activePage === 'fingerprint' && (
            <div className="space-y-6">
              {/* Prominent Demo Banner */}
              <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-extrabold text-amber-900">
                      Hardware Simulation Mode — Demo Interface
                    </p>
                    <p className="text-xs text-amber-800 mt-0.5">
                      Physical optical fingerprint scanner (R307 / AS608) is not connected. Use this
                      interactive simulator to test live attendance logging, duplicate prevention,
                      and unregistered student rejection.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    const next = !scannerOnline;
                    setScannerOnline(next);
                    addToast(
                      next ? 'success' : 'warning',
                      next ? 'Scanner Connected' : 'Scanner Disconnected',
                      next
                        ? 'Simulated ESP32 + R307 module is now online.'
                        : 'Hardware scanner set to offline mode.'
                    );
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border shrink-0 cursor-pointer transition-colors ${
                    scannerOnline
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                      : 'bg-red-50 text-red-800 border-red-300 hover:bg-red-100'
                  }`}
                >
                  {scannerOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
                  {scannerOnline ? 'Scanner Ready (Online)' : 'Scanner Disconnected (Offline)'}
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left: Scanner Control Pad */}
                <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex flex-col justify-between space-y-6">
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                        1. Select Active Meal
                      </label>
                      <div className="grid grid-cols-2 gap-2.5">
                        {meals.map((m) => {
                          const selected = selectedMealForScan === m.name;
                          return (
                            <button
                              key={m.id}
                              disabled={!m.enabled}
                              onClick={() => setSelectedMealForScan(m.name)}
                              className={`p-3 rounded-xl border text-left transition-all ${
                                !m.enabled
                                  ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-60'
                                  : selected
                                  ? 'bg-blue-900 border-blue-900 text-white shadow-md cursor-pointer'
                                  : 'bg-white border-slate-200 text-slate-800 hover:border-sky-400 cursor-pointer'
                              }`}
                            >
                              <div className="text-xs font-bold">{m.name}</div>
                              <div
                                className={`text-[10px] mt-0.5 ${
                                  selected ? 'text-sky-200' : 'text-slate-500'
                                }`}
                              >
                                {m.enabled
                                  ? `${formatTime24To12(m.start_time)} - ${formatTime24To12(m.end_time)}`
                                  : 'Disabled'}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        2. Demo Student Selection (Optional)
                      </label>
                      <select
                        value={testStudentMode}
                        onChange={(e) => setTestStudentMode(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                      >
                        <option value="RANDOM">Auto / Random Registered Student</option>
                        {students.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.full_name} ({s.id}) {!s.fingerprint_registered ? '— [Unregistered]' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Visual Fingerprint Pad */}
                  <div className="flex flex-col items-center py-4">
                    <button
                      onClick={handleSimulateScan}
                      disabled={scanStatus === 'scanning'}
                      className={`relative w-32 h-32 rounded-full flex items-center justify-center border-4 transition-all cursor-pointer ${
                        !scannerOnline
                          ? 'bg-slate-100 border-slate-300 text-slate-400'
                          : scanStatus === 'scanning'
                          ? 'bg-sky-50 border-sky-500 text-sky-600 animate-pulse scale-105'
                          : scanStatus === 'verified'
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-600'
                          : scanStatus === 'duplicate'
                          ? 'bg-amber-50 border-amber-500 text-amber-600'
                          : scanStatus === 'error'
                          ? 'bg-red-50 border-red-500 text-red-600'
                          : 'bg-slate-900 border-sky-400 text-sky-400 hover:scale-105 shadow-xl shadow-sky-900/20'
                      }`}
                    >
                      <Fingerprint className="w-16 h-16" />
                    </button>

                    <button
                      onClick={handleSimulateScan}
                      disabled={scanStatus === 'scanning'}
                      className="mt-5 w-full py-3 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-400 text-white font-bold text-sm shadow-md transition-colors cursor-pointer flex items-center justify-center gap-2"
                    >
                      <Fingerprint className="w-4 h-4" />
                      {scanStatus === 'scanning' ? 'Scanning Biometric...' : 'Simulate Fingerprint Scan'}
                    </button>
                  </div>
                </div>

                {/* Right: Live Verification Output & Recent Scans */}
                <div className="lg:col-span-7 flex flex-col gap-6">
                  {/* Verification Status Card */}
                  <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-base font-bold text-slate-900">
                        Student Identification Status
                      </h2>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                          scanStatus === 'verified'
                            ? 'bg-emerald-100 text-emerald-800'
                            : scanStatus === 'duplicate'
                            ? 'bg-amber-100 text-amber-800'
                            : scanStatus === 'error'
                            ? 'bg-red-100 text-red-800'
                            : scanStatus === 'scanning'
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {scanStatus === 'idle'
                          ? 'Awaiting Scan'
                          : scanStatus === 'scanning'
                          ? 'Verifying...'
                          : scanStatus === 'verified'
                          ? 'Attendance Confirmed'
                          : scanStatus === 'duplicate'
                          ? 'Duplicate Blocked'
                          : 'Verification Failed'}
                      </span>
                    </div>

                    <div
                      className={`p-4 rounded-xl border text-sm font-medium mb-4 ${
                        scanStatus === 'verified'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : scanStatus === 'duplicate'
                          ? 'bg-amber-50 border-amber-200 text-amber-900'
                          : scanStatus === 'error'
                          ? 'bg-red-50 border-red-200 text-red-900'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      {lastScanResult.message}
                    </div>

                    {lastScanResult.student && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                          <div className="text-[10px] uppercase font-bold text-slate-400">Student Name</div>
                          <div className="font-bold text-slate-900 mt-0.5">
                            {lastScanResult.student.full_name}
                          </div>
                        </div>
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                          <div className="text-[10px] uppercase font-bold text-slate-400">ID / USN</div>
                          <div className="font-mono text-xs font-bold text-blue-900 mt-1">
                            {lastScanResult.student.id} • {lastScanResult.student.usn}
                          </div>
                        </div>
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                          <div className="text-[10px] uppercase font-bold text-slate-400">Hostel Room</div>
                          <div className="font-bold text-slate-900 mt-0.5">
                            {lastScanResult.student.room_number}
                          </div>
                        </div>
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                          <div className="text-[10px] uppercase font-bold text-slate-400">Selected Meal</div>
                          <div className="mt-1">
                            {lastScanResult.meal && <MealBadge meal={lastScanResult.meal} />}
                          </div>
                        </div>
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 col-span-2">
                          <div className="text-[10px] uppercase font-bold text-slate-400">Timestamp</div>
                          <div className="font-semibold text-slate-800 mt-0.5">
                            {lastScanResult.timestamp
                              ? `${todayISO} at ${formatDisplayTime(lastScanResult.timestamp)}`
                              : 'Not recorded'}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Recent Scans Today */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex-1">
                    <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-900">
                        Recent Fingerprint Scans (Today)
                      </h3>
                      <span className="text-xs font-bold text-sky-700">
                        {todayRecords.length} scans today
                      </span>
                    </div>
                    <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
                      {todayRecords.length === 0 ? (
                        <p className="p-6 text-center text-sm text-slate-500">
                          No scans recorded today yet.
                        </p>
                      ) : (
                        todayRecords.slice(0, 10).map((rec) => (
                          <div
                            key={rec.id}
                            className="px-5 py-3 flex items-center justify-between hover:bg-slate-50"
                          >
                            <div>
                              <p className="text-sm font-bold text-slate-900">{rec.student_name}</p>
                              <p className="text-xs text-slate-500 font-mono">
                                {rec.student_id} • Room {rec.room_number}
                              </p>
                            </div>
                            <div className="flex items-center gap-3">
                              <MealBadge meal={rec.meal_type} />
                              <span className="text-xs font-semibold text-slate-500">
                                {formatDisplayTime(rec.timestamp)}
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* 4. ATTENDANCE RECORDS                                             */}
          {/* ================================================================= */}
          {activePage === 'records' && (
            <div className="space-y-5">
              {/* Tabs & Export */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200 shadow-xs">
                  {(
                    [
                      { id: 'daily', label: 'Daily Attendance' },
                      { id: 'weekly', label: 'Weekly (7 Days)' },
                      { id: 'monthly', label: 'Monthly (30 Days)' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setRecordsTab(t.id)}
                      className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        recordsTab === t.id
                          ? 'bg-blue-900 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <button
                  onClick={handleExportRecordsCSV}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                >
                  <Download className="w-4 h-4" /> Export Attendance to CSV
                </button>
              </div>

              {/* Filter Bar */}
              <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-wrap gap-3 items-center">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search student name, ID, or USN..."
                    value={recordSearch}
                    onChange={(e) => setRecordSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <select
                  value={recordMealFilter}
                  onChange={(e) => setRecordMealFilter(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-medium bg-white"
                >
                  <option value="All">All Meals</option>
                  <option value="Breakfast">Breakfast</option>
                  <option value="Lunch">Lunch</option>
                  <option value="Evening Snacks">Evening Snacks</option>
                  <option value="Dinner">Dinner</option>
                </select>

                {recordsTab === 'daily' && (
                  <>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-slate-500" />
                      <input
                        type="date"
                        value={recordDateFilter}
                        onChange={(e) => setRecordDateFilter(e.target.value)}
                        className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                      />
                    </div>
                    <select
                      value={dailyViewMode}
                      onChange={(e) =>
                        setDailyViewMode(e.target.value as 'all_students' | 'scans_only')
                      }
                      className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-medium bg-sky-50 text-sky-900"
                    >
                      <option value="all_students">All Students (Present & Absent)</option>
                      <option value="scans_only">Recorded Scans Only</option>
                    </select>
                  </>
                )}
              </div>

              {/* Records Table */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  {recordsTab === 'daily' && dailyViewMode === 'all_students' ? (
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 font-bold">
                          <th className="py-3 px-5">Student</th>
                          <th className="py-3 px-4">ID / USN</th>
                          <th className="py-3 px-4">Room</th>
                          <th className="py-3 px-4">Meals Attended ({recordDateFilter})</th>
                          <th className="py-3 px-4">Last Scan</th>
                          <th className="py-3 px-5 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {dailyStudentStatusList.map((row) => (
                          <tr key={row.student.id} className="hover:bg-slate-50/80">
                            <td className="py-3.5 px-5 font-bold text-slate-900">
                              {row.student.full_name}
                            </td>
                            <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                              {row.student.id} • {row.student.usn}
                            </td>
                            <td className="py-3.5 px-4 font-medium text-slate-700">
                              {row.student.room_number}
                            </td>
                            <td className="py-3.5 px-4">
                              {row.mealsAttended.length > 0 ? (
                                <div className="flex flex-wrap gap-1.5">
                                  {row.mealsAttended.map((m) => (
                                    <MealBadge key={m} meal={m} />
                                  ))}
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400 italic">No meals recorded</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-slate-600">
                              {row.latestTimestamp ? formatDisplayTime(row.latestTimestamp) : '—'}
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              {row.status === 'Present' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Present
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200">
                                  <XCircle className="w-3.5 h-3.5" /> Absent
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 font-bold">
                          <th className="py-3 px-5">Date & Time</th>
                          <th className="py-3 px-4">Student</th>
                          <th className="py-3 px-4">ID / USN</th>
                          <th className="py-3 px-4">Room</th>
                          <th className="py-3 px-4">Meal</th>
                          <th className="py-3 px-5 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {filteredAttendanceRecords.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-10 text-center text-slate-500">
                              No attendance scans found for the selected filters.
                            </td>
                          </tr>
                        ) : (
                          filteredAttendanceRecords.map((rec) => (
                            <tr key={rec.id} className="hover:bg-slate-50/80">
                              <td className="py-3.5 px-5 text-xs font-semibold text-slate-700">
                                {rec.date} • {formatDisplayTime(rec.timestamp)}
                              </td>
                              <td className="py-3.5 px-4 font-bold text-slate-900">
                                {rec.student_name}
                              </td>
                              <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                                {rec.student_id} • {rec.usn}
                              </td>
                              <td className="py-3.5 px-4 font-medium text-slate-700">
                                {rec.room_number}
                              </td>
                              <td className="py-3.5 px-4">
                                <MealBadge meal={rec.meal_type} />
                              </td>
                              <td className="py-3.5 px-5 text-right">
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700">
                                  <Check className="w-3.5 h-3.5" /> Present
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* 5. MEAL MANAGEMENT                                                */}
          {/* ================================================================= */}
          {activePage === 'meals' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {mealDrafts.map((meal) => (
                <div
                  key={meal.id}
                  className={`bg-white rounded-2xl p-6 border shadow-xs transition-all ${
                    meal.enabled ? 'border-slate-200' : 'border-slate-200 opacity-75 bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-900 text-sky-300 flex items-center justify-center">
                        <Utensils className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-base font-extrabold text-slate-900">{meal.name}</h3>
                        <p className="text-xs text-slate-500">
                          {meal.enabled ? 'Active for fingerprint scanning' : 'Currently disabled'}
                        </p>
                      </div>
                    </div>

                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <span className="text-xs font-bold text-slate-600">
                        {meal.enabled ? 'Enabled' : 'Disabled'}
                      </span>
                      <input
                        type="checkbox"
                        checked={meal.enabled}
                        onChange={(e) => handleMealDraftChange(meal.id, 'enabled', e.target.checked)}
                        className="w-5 h-5 accent-blue-900 cursor-pointer"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Start Time
                      </label>
                      <input
                        type="time"
                        value={meal.start_time}
                        onChange={(e) =>
                          handleMealDraftChange(meal.id, 'start_time', e.target.value)
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        End Time
                      </label>
                      <input
                        type="time"
                        value={meal.end_time}
                        onChange={(e) => handleMealDraftChange(meal.id, 'end_time', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                      />
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Menu / Schedule Note
                    </label>
                    <textarea
                      rows={2}
                      value={meal.description}
                      onChange={(e) =>
                        handleMealDraftChange(meal.id, 'description', e.target.value)
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white resize-none"
                    />
                  </div>

                  <button
                    onClick={() => handleSaveMeal(meal.id)}
                    className="w-full py-2.5 px-4 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Save className="w-4 h-4" /> Save {meal.name} Settings
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* ================================================================= */}
          {/* 6. REPORTS & ANALYTICS                                            */}
          {/* ================================================================= */}
          {activePage === 'reports' && (
            <div className="space-y-6">
              {/* Summary Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
                  <p className="text-xs font-bold uppercase text-slate-500">Monthly Meals Served</p>
                  <p className="text-3xl font-extrabold text-blue-900 mt-1">
                    {reportStats.monthlyTotalScans}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Across {reportStats.uniqueDays} active days
                  </p>
                </div>
                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
                  <p className="text-xs font-bold uppercase text-slate-500">Avg Daily Attendance</p>
                  <p className="text-3xl font-extrabold text-sky-600 mt-1">
                    {reportStats.avgDailyAttendancePct}%
                  </p>
                  <p className="text-xs text-slate-500 mt-1">All meals combined</p>
                </div>
                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
                  <p className="text-xs font-bold uppercase text-slate-500">Peak Attended Meal</p>
                  <p className="text-2xl font-extrabold text-emerald-600 mt-1">
                    {reportStats.peakMeal}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {reportStats.mealTotals[reportStats.peakMeal]} total scans
                  </p>
                </div>
                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
                  <p className="text-xs font-bold uppercase text-slate-500">Lowest Attended Meal</p>
                  <p className="text-2xl font-extrabold text-amber-600 mt-1">
                    {reportStats.lowestMeal}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {reportStats.mealTotals[reportStats.lowestMeal]} total scans
                  </p>
                </div>
              </div>

              {/* CSV Download Center */}
              <div className="bg-slate-900 text-white rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold flex items-center gap-2">
                    <Award className="w-5 h-5 text-sky-400" /> Downloadable Mess Reports (CSV)
                  </h2>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Generate ready-to-submit Excel/CSV sheets for hostel billing and warden audits.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    onClick={() => {
                      const headers = ['Date', 'Meal', 'Scans Count'];
                      const rows = (['Breakfast', 'Lunch', 'Evening Snacks', 'Dinner'] as MealType[]).map(
                        (m) => [todayISO, m, todayMealCounts[m] || 0]
                      );
                      exportToCSV(`daily-summary-${todayISO}.csv`, headers, rows);
                      addToast('success', 'Downloaded', 'Daily Summary CSV exported.');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Daily Summary CSV
                  </button>
                  <button
                    onClick={() => {
                      const headers = ['Meal Type', 'Total Monthly Scans'];
                      const rows = (Object.entries(reportStats.mealTotals) as [MealType, number][]).map(
                        ([m, c]) => [m, c]
                      );
                      exportToCSV(`monthly-summary-${todayISO}.csv`, headers, rows);
                      addToast('success', 'Downloaded', 'Monthly Summary CSV exported.');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Monthly Summary CSV
                  </button>
                  <button
                    onClick={() => {
                      const headers = ['Student ID', 'Full Name', 'USN', 'Room', 'Meals Attended', 'Possible Meals', 'Attendance %'];
                      const rows = reportStats.studentWise.map((s) => [
                        s.student.id,
                        s.student.full_name,
                        s.student.usn,
                        s.student.room_number,
                        s.attended,
                        s.possible,
                        `${s.percentage}%`,
                      ]);
                      exportToCSV(`student-wise-attendance-${todayISO}.csv`, headers, rows);
                      addToast('success', 'Downloaded', 'Student-Wise Report CSV exported.');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Student-Wise CSV
                  </button>
                </div>
              </div>

              {/* Student-Wise Attendance Table */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200">
                  <h2 className="text-base font-bold text-slate-900">
                    Student-Wise Attendance Performance (Last 30 Days)
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 font-bold">
                        <th className="py-3 px-5">Student</th>
                        <th className="py-3 px-4">USN</th>
                        <th className="py-3 px-4">Room</th>
                        <th className="py-3 px-4">Meals Attended</th>
                        <th className="py-3 px-5 w-56">Attendance %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {reportStats.studentWise.map((item) => (
                        <tr key={item.student.id} className="hover:bg-slate-50/80">
                          <td className="py-3.5 px-5 font-bold text-slate-900">
                            {item.student.full_name}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                            {item.student.usn}
                          </td>
                          <td className="py-3.5 px-4 font-medium text-slate-700">
                            {item.student.room_number}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700 font-semibold">
                            {item.attended} / {item.possible}
                          </td>
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-3">
                              <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    item.percentage >= 75
                                      ? 'bg-emerald-500'
                                      : item.percentage >= 50
                                      ? 'bg-sky-500'
                                      : 'bg-amber-500'
                                  }`}
                                  style={{ width: `${item.percentage}%` }}
                                />
                              </div>
                              <span className="text-xs font-extrabold text-slate-800 w-9 text-right">
                                {item.percentage}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* 7. ADMIN SETTINGS                                                 */}
          {/* ================================================================= */}
          {activePage === 'settings' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Admin Profile & Mess Info */}
              <form
                onSubmit={handleSaveProfile}
                className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-5"
              >
                <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-900 text-white flex items-center justify-center">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Admin Profile & Mess Information
                    </h2>
                    <p className="text-xs text-slate-500">
                      Updates are saved to localStorage (Supabase admin_profiles ready)
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      value={profileForm.full_name}
                      onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Role</label>
                    <input
                      type="text"
                      value={profileForm.role}
                      onChange={(e) => setProfileForm({ ...profileForm, role: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
                    <input
                      type="email"
                      value={profileForm.email}
                      onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Phone</label>
                    <input
                      type="text"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">Mess Name</label>
                    <input
                      type="text"
                      value={profileForm.mess_name}
                      onChange={(e) => setProfileForm({ ...profileForm, mess_name: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Hostel Block
                    </label>
                    <input
                      type="text"
                      value={profileForm.hostel_block}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, hostel_block: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Academic Year
                    </label>
                    <input
                      type="text"
                      value={profileForm.academic_year}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, academic_year: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-sm font-bold flex items-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" /> Save Profile & Mess Info
                </button>
              </form>

              {/* Right Column: Change Password & System Utilities */}
              <div className="space-y-6">
                <form
                  onSubmit={handleChangePassword}
                  className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4"
                >
                  <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                    <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
                      <Lock className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-slate-900">Change Password</h2>
                      <p className="text-xs text-slate-500">Update administrator login security</p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Current Password
                    </label>
                    <input
                      type="password"
                      value={passwordForm.current}
                      onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        New Password
                      </label>
                      <input
                        type="password"
                        value={passwordForm.next}
                        onChange={(e) => setPasswordForm({ ...passwordForm, next: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Confirm Password
                      </label>
                      <input
                        type="password"
                        value={passwordForm.confirm}
                        onChange={(e) =>
                          setPasswordForm({ ...passwordForm, confirm: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold cursor-pointer"
                  >
                    Update Password
                  </button>
                </form>

                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
                  <h2 className="text-base font-bold text-slate-900">System Utilities</h2>
                  <p className="text-xs text-slate-600">
                    Reset all sample students, meals, and 14-day attendance logs back to their
                    initial demonstration state, or sign out of the admin session.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={handleResetDemoData}
                      className="px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold flex items-center gap-2 cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" /> Reset Demo Data
                    </button>
                    <button
                      onClick={handleLogout}
                      className="px-4 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" /> Logout Session
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Global Confirmation Dialog & Toast Notifications */}
      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        confirmLabel={confirmState.confirmLabel}
        danger={confirmState.danger}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((prev) => ({ ...prev, open: false }))}
      />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}