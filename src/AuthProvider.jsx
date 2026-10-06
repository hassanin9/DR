/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { getEffectiveRole, isDocpointOrDoctor, isDocpointDoctor, hasAccess, getRoleMeta } from './utils/auth';

export const AuthContext = createContext(null);

const STORAGE_KEYS = {
  TOKEN: 'clinicToken',
  ADMIN: 'clinicAdmin',
};

// دالة مساعدة لقراءة البيانات الأولية بأمان
function getStoredAuth() {
  try {
    const rawAdmin = localStorage.getItem(STORAGE_KEYS.ADMIN) || sessionStorage.getItem(STORAGE_KEYS.ADMIN);
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN) || sessionStorage.getItem(STORAGE_KEYS.TOKEN);
    const admin = rawAdmin ? JSON.parse(rawAdmin) : null;
    return { admin, token };
  } catch (error) {
    console.error('فشل قراءة بيانات الجلسة:', error);
    return { admin: null, token: null };
  }
}

export default function AuthProvider({ children }) {
  const [{ admin, token }, setAuthState] = useState(getStoredAuth);

  // تسجيل الدخول مع خيار التذكر
  const login = useCallback(({ token: newToken, admin: newUser, remember = true }) => {
    try {
      // تنظيف أي بيانات سابقة من التخزينين لعدم حدوث تضارب
      [localStorage, sessionStorage].forEach((store) => {
        store.removeItem(STORAGE_KEYS.TOKEN);
        store.removeItem(STORAGE_KEYS.ADMIN);
      });

      const targetStore = remember ? localStorage : sessionStorage;
      if (newToken) targetStore.setItem(STORAGE_KEYS.TOKEN, newToken);
      if (newUser) targetStore.setItem(STORAGE_KEYS.ADMIN, JSON.stringify(newUser));

      setAuthState({ admin: newUser, token: newToken });
    } catch (error) {
      console.error('تعذر حفظ بيانات الجلسة:', error);
    }
  }, []);

  // تسجيل الخروج وتنظيف التخزين
  const logout = useCallback(() => {
    try {
      [localStorage, sessionStorage].forEach((store) => {
        store.removeItem(STORAGE_KEYS.TOKEN);
        store.removeItem(STORAGE_KEYS.ADMIN);
      });
    } catch (error) {
      console.error('خطأ أثناء تسجيل الخروج:', error);
    } finally {
      setAuthState({ admin: null, token: null });
    }
  }, []);

  // تحديث بيانات المشرف النشط محلياً
  const updateAdmin = useCallback((updatedFields) => {
    setAuthState((prev) => {
      if (!prev.admin) return prev;
      const updatedAdmin = { ...prev.admin, ...updatedFields };

      try {
        const store = localStorage.getItem(STORAGE_KEYS.ADMIN) ? localStorage : sessionStorage;
        store.setItem(STORAGE_KEYS.ADMIN, JSON.stringify(updatedAdmin));
      } catch (error) {
        console.error('تعذر تحديث بيانات المشرف في التخزين:', error);
      }

      return { ...prev, admin: updatedAdmin };
    });
  }, []);

  // حساب الدور الفعلي باستخدام الدالة الموحدة
  const effectiveRole = useMemo(() => {
    return getEffectiveRole(admin);
  }, [admin]);

  const isDeveloper = effectiveRole === 'developer';
  // Doctor automatically inherits all docpoint privileges
  const isDoctor = isDocpointOrDoctor(effectiveRole);
  const isDocpoint = isDocpointOrDoctor(effectiveRole);
  const isAdmin = effectiveRole === 'admin';
  const isSuperAdmin = isDocpointOrDoctor(effectiveRole);

  const checkAccess = useCallback((requiredLevel) => {
    return hasAccess(effectiveRole, requiredLevel);
  }, [effectiveRole]);

  // فحص الصلاحيات الدقيقة
  const hasPermission = useCallback((permissionKey) => {
    switch (permissionKey) {
      case 'system_diagnostics':
      case 'license_generation':
      case 'ai_configs':
      case 'db_maintenance':
      case 'staff_write':
      case 'role_escalation':
        return isDocpointOrDoctor(effectiveRole);
      case 'staff_view':
      case 'clinical_write':
      case 'clinical_view':
        return Boolean(admin);
      default:
        return false;
    }
  }, [effectiveRole, admin]);

  // تجهيز كائن القيمة مع الحفاظ على الأداء
  const value = useMemo(() => ({
    admin,
    user: admin,
    token,
    loading: false,
    role: effectiveRole,
    effectiveRole,
    isDeveloper,
    isDoctor,
    isDocpoint,
    isAdmin,
    isSuperAdmin,
    isDocpointDoctor: isDocpointDoctor(admin),
    hasAccess: checkAccess,
    hasPermission,
    roleMeta: getRoleMeta(effectiveRole),
    isAuthenticated: Boolean(admin && token),
    login,
    logout,
    updateAdmin,
  }), [
    admin,
    token,
    effectiveRole,
    isDeveloper,
    isDoctor,
    isDocpoint,
    isAdmin,
    isSuperAdmin,
    checkAccess,
    hasPermission,
    login,
    logout,
    updateAdmin
  ]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Hook مخصص للاستخدام السريع
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('يجب استخدام useAuth داخل نطاق AuthProvider');
  }
  return context;
}