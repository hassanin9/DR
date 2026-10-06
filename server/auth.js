/**
 * Backend Unified Permission Checker & RBAC Architecture
 * 
 * Hierarchy:
 * - 'developer': Superuser / Root access
 * - 'doctor' / 'docpoint': Medical Owner / Specialist with full privileges
 * - 'admin': Clinic Administrator for operational tasks
 */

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

export const getEffectiveRole = (admin) => {
  if (!admin) return 'guest';
  if (admin.role === 'developer' || admin.username === 'developer') return 'developer';
  if (admin.role === 'doctor' || admin.role === 'docpoint' || admin.username === 'docpoint') return 'doctor';
  return admin.role || 'admin';
};

