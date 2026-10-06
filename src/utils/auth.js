/**
 * Centralized Role-Based Access Control (RBAC) Architecture
 * 
 * Hierarchy:
 * - 'developer': Superuser / Root access (Diagnostics, low-level configs, license generator, root tools)
 * - 'docpoint' / 'doctor': Primary Medical Administrator / Specialist (Inherits full docpoint privileges:
 *   clinical engines, staff management, license generation, system diagnostics)
 * - 'admin': Clinic Operational Administrator (Daily operations, appointments, patients, operational settings;
 *   scoped read-only access to staff list, restricted from license generator)
 */

export const getEffectiveRole = (admin) => {
  if (!admin) return 'guest';
  if (admin.role === 'developer' || admin.username === 'developer') return 'developer';
  if (admin.role === 'doctor' || admin.role === 'docpoint' || admin.username === 'docpoint') return 'doctor';
  return admin.role || 'admin';
};

// Any check for docpoint privileges must grant full access to 'doctor' as well
export const isDocpointOrDoctor = (role) => {
  if (!role) return false;
  return role === 'docpoint' || role === 'doctor' || role === 'developer';
};

// Check if user is specifically the primary Docpoint account with doctor role (or developer root)
export const isDocpointDoctor = (admin) => {
  if (!admin) return false;
  const username = String(admin.username || '').toLowerCase();
  const role = String(admin.role || '').toLowerCase();
  const isDocpoint = username === 'docpoint';
  const isDoctor = role === 'doctor' || role === 'docpoint';
  const isDev = role === 'developer';
  return (isDocpoint && isDoctor) || isDev;
};

export const hasAccess = (userRole, requiredLevel) => {
  if (!userRole) return false;
  if (userRole === 'developer') return true; // Superuser
  if (requiredLevel === 'docpoint' || requiredLevel === 'doctor') {
    return userRole === 'docpoint' || userRole === 'doctor';
  }
  if (requiredLevel === 'admin') {
    return ['admin', 'doctor', 'docpoint', 'developer'].includes(userRole);
  }
  return userRole === requiredLevel;
};

export const getRoleMeta = (role) => {
  if (role === 'developer') {
    return {
      name: 'المطور التقني — Developer Root',
      tag: 'ROOT DEV',
      badgeColor: 'indigo',
      description: 'صلاحيات وصول كاملة للمنظومة والـ API والتراخيص وتشخيص الخادم',
      canManageStaff: true,
      canGenerateLicenses: true,
    };
  }
  if (role === 'doctor' || role === 'docpoint') {
    return {
      name: 'طبيب أخصائي / الإدارة الطبية — Doctor',
      tag: 'DOCTOR / DOCPOINT',
      badgeColor: 'sky',
      description: 'المالك الطبي والإداري — إدارة العيادات، المشرفين، التراخيص والمخطط السريري',
      canManageStaff: true,
      canGenerateLicenses: true,
    };
  }
  return {
    name: 'إدارة النظام — Clinic Admin',
    tag: 'CLINIC ADMIN',
    badgeColor: 'slate',
    description: 'إدارة العمليات اليومية والعيادات — صلاحية إدارية تشغيلية',
    canManageStaff: false,
    canGenerateLicenses: false,
  };
};

