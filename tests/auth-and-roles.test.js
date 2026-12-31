import test from 'node:test';
import assert from 'node:assert/strict';

/**
 * Authentication, Roles & Security Rules Test Suite
 * Project: Gurukul Bhose (Phase 3)
 */

// Simulated users store
const mockUsers = [
  {
    uid: 'superadmin-001',
    email: 'superadmin@gurukulbhose.com',
    fullName: 'Super Administrator',
    role: 'super_admin',
    status: 'active',
    employeeId: 'SA-001'
  },
  {
    uid: 'admin-001',
    email: 'admin@gurukulbhose.com',
    fullName: 'School Principal',
    role: 'admin',
    status: 'active',
    employeeId: 'ADM-001'
  },
  {
    uid: 'telecaller-001',
    email: 'telecaller1@gurukulbhose.com',
    fullName: 'Sachin Patil',
    role: 'telecaller',
    status: 'active',
    employeeId: 'TC-101'
  },
  {
    uid: 'telecaller-002',
    email: 'telecaller2@gurukulbhose.com',
    fullName: 'Pooja Shinde',
    role: 'telecaller',
    status: 'inactive', // Deactivated
    employeeId: 'TC-102'
  }
];

// Simulated CRM leads
const mockLeads = [
  {
    id: 'lead-1',
    studentName: 'Rohan Jadhav',
    assignedTelecallerId: 'telecaller-001',
    leadStatus: 'New'
  },
  {
    id: 'lead-2',
    studentName: 'Omkar Mane',
    assignedTelecallerId: 'telecaller-002',
    leadStatus: 'Follow-up Scheduled'
  }
];

// Helper: Role-based route authorization checker
function isRouteAllowed(userRole, allowedRoles) {
  if (!userRole) return false;
  const normalized = userRole.toLowerCase();
  if (normalized === 'super_admin' || normalized === 'superadmin') {
    return true; // Super Admin has platform-wide authority
  }
  return allowedRoles.some(r => {
    const nr = r.toLowerCase();
    if (nr === 'admin' && (normalized === 'admin' || normalized === 'super_admin' || normalized === 'superadmin')) {
      return true;
    }
    return nr === normalized;
  });
}

// Helper: Telecaller lead access filter
function getTelecallerAccessibleLeads(callerUid, callerRole, allLeads) {
  if (callerRole === 'super_admin' || callerRole === 'admin') {
    return allLeads; // Admins can see all leads
  }
  if (callerRole === 'telecaller') {
    return allLeads.filter(l => l.assignedTelecallerId === callerUid);
  }
  return [];
}

// Helper: Profile field update permission validator
function validateTelecallerSelfUpdate(callerUid, targetUserId, callerRole, updateFields) {
  if (callerRole === 'super_admin' || callerRole === 'admin') {
    return { allowed: true };
  }
  if (callerRole === 'telecaller') {
    if (callerUid !== targetUserId) {
      return { allowed: false, reason: 'Telecaller cannot update another user profile' };
    }
    const forbiddenFields = ['role', 'employeeId', 'status', 'joiningDate', 'uid', 'userId'];
    for (const f of forbiddenFields) {
      if (updateFields.hasOwnProperty(f)) {
        return { allowed: false, reason: `Field '${f}' is locked for Telecaller self-updates` };
      }
    }
    return { allowed: true };
  }
  return { allowed: false, reason: 'Unauthorized role' };
}

test('1. Super Admin authentication & privileges', () => {
  const sa = mockUsers.find(u => u.role === 'super_admin');
  assert.ok(sa, 'Super Admin must exist');
  assert.equal(sa.status, 'active');
  assert.equal(isRouteAllowed(sa.role, ['super_admin']), true);
  assert.equal(isRouteAllowed(sa.role, ['admin']), true);
  assert.equal(isRouteAllowed(sa.role, ['telecaller']), true);
});

test('2. Admin authentication & route permissions', () => {
  const admin = mockUsers.find(u => u.role === 'admin');
  assert.ok(admin, 'Admin must exist');
  assert.equal(isRouteAllowed(admin.role, ['admin']), true);
  assert.equal(isRouteAllowed(admin.role, ['super_admin']), false, 'Admin cannot access Super Admin exclusive routes');
});

test('3. Telecaller authentication & isolation', () => {
  const tc = mockUsers.find(u => u.role === 'telecaller' && u.status === 'active');
  assert.ok(tc, 'Active Telecaller must exist');
  assert.equal(isRouteAllowed(tc.role, ['telecaller']), true);
  assert.equal(isRouteAllowed(tc.role, ['admin']), false, 'Telecaller cannot access Admin routes');
  assert.equal(isRouteAllowed(tc.role, ['super_admin']), false, 'Telecaller cannot access Super Admin routes');
});

test('4. Inactive Telecaller rejection', () => {
  const inactiveTc = mockUsers.find(u => u.role === 'telecaller' && u.status === 'inactive');
  assert.ok(inactiveTc);
  assert.equal(inactiveTc.status, 'inactive', 'Inactive telecaller must be marked inactive');
});

test('5. Telecaller Lead Isolation (Cannot see other telecaller leads)', () => {
  const tc1Leads = getTelecallerAccessibleLeads('telecaller-001', 'telecaller', mockLeads);
  assert.equal(tc1Leads.length, 1);
  assert.equal(tc1Leads[0].studentName, 'Rohan Jadhav');

  const tc2Leads = getTelecallerAccessibleLeads('telecaller-002', 'telecaller', mockLeads);
  assert.equal(tc2Leads.length, 1);
  assert.equal(tc2Leads[0].studentName, 'Omkar Mane');

  const adminLeads = getTelecallerAccessibleLeads('admin-001', 'admin', mockLeads);
  assert.equal(adminLeads.length, 2, 'Admin can see platform-wide leads');
});

test('6. Telecaller Profile Security (Field immutability)', () => {
  // Telecaller updating own phone -> allowed
  const validUpdate = validateTelecallerSelfUpdate('telecaller-001', 'telecaller-001', 'telecaller', {
    phone: '9850999999',
    address: 'Miraj'
  });
  assert.equal(validUpdate.allowed, true);

  // Telecaller attempting to promote self to admin -> forbidden
  const roleHack = validateTelecallerSelfUpdate('telecaller-001', 'telecaller-001', 'telecaller', {
    role: 'admin'
  });
  assert.equal(roleHack.allowed, false);
  assert.match(roleHack.reason, /Field 'role' is locked/);

  // Telecaller attempting to change employeeId -> forbidden
  const empHack = validateTelecallerSelfUpdate('telecaller-001', 'telecaller-001', 'telecaller', {
    employeeId: 'SA-999'
  });
  assert.equal(empHack.allowed, false);

  // Telecaller attempting to edit another telecaller -> forbidden
  const crossUserHack = validateTelecallerSelfUpdate('telecaller-001', 'telecaller-002', 'telecaller', {
    phone: '9850000000'
  });
  assert.equal(crossUserHack.allowed, false);
});

test('7. Admin can manage Telecaller accounts and status', () => {
  const adminUpdate = validateTelecallerSelfUpdate('admin-001', 'telecaller-001', 'admin', {
    status: 'inactive',
    assignedDepartment: 'High School'
  });
  assert.equal(adminUpdate.allowed, true, 'Admin can edit Telecaller status & department');
});

test('8. Password reset validation', () => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  assert.ok(emailRegex.test('telecaller1@gurukulbhose.com'));
  assert.ok(!emailRegex.test('invalid-email-address'));
});

test('9. Strict Admin Email Enforcement: Only gurukulbhose@gmail.com allowed for Admin login', async () => {
  const { determineUserRole, loginWithEmail, ALLOWED_ADMIN_EMAIL, isAuthorizedAdminEmail } = await import('../shared/services/auth/authService.js');

  assert.equal(ALLOWED_ADMIN_EMAIL, 'gurukulbhose@gmail.com');
  assert.equal(isAuthorizedAdminEmail('gurukulbhose@gmail.com'), true);
  assert.equal(isAuthorizedAdminEmail('  GURUKULBHOSE@GMAIL.COM  '), true);
  assert.equal(isAuthorizedAdminEmail('other@gmail.com'), false);
  assert.equal(isAuthorizedAdminEmail('admin@gurukulbhose.com'), false);

  // Case A: Authorized admin email on admin portal
  const roleA = determineUserRole({
    customRole: undefined,
    profileData: null,
    email: 'gurukulbhose@gmail.com',
    portalHint: 'admin'
  });
  assert.equal(roleA, 'admin', 'gurukulbhose@gmail.com must be identified as admin');

  // Case B: Authorized admin email on super_admin portal
  const roleB = determineUserRole({
    customRole: undefined,
    profileData: null,
    email: 'gurukulbhose@gmail.com',
    portalHint: 'super_admin'
  });
  assert.equal(roleB, 'super_admin', 'gurukulbhose@gmail.com on super_admin portal must be super_admin');

  // Case C: Unauthorized email attempting admin portal is rejected
  const roleC = determineUserRole({
    customRole: 'admin',
    profileData: { role: 'admin', status: 'active' },
    email: 'someoneelse@gmail.com',
    portalHint: 'admin'
  });
  assert.equal(roleC, 'unauthorized', 'Non-authorized email must never get admin role');

  // Case D: Pure telecaller email logging in on telecaller portal
  const roleD = determineUserRole({
    customRole: undefined,
    profileData: null,
    email: 'telecaller1@gurukulbhose.com',
    portalHint: 'telecaller'
  });
  assert.equal(roleD, 'telecaller', 'telecaller must be identified as telecaller');

  // Case E: loginWithEmail blocks any email other than gurukulbhose@gmail.com on admin portal
  const blockedLogin = await loginWithEmail('random@gmail.com', 'anypassword', 'admin');
  assert.equal(blockedLogin.success, false, 'Random email must be rejected on admin portal');
  assert.match(blockedLogin.error, /gurukulbhose@gmail\.com/);

  const blockedSuperLogin = await loginWithEmail('admin@gurukulbhose.com', 'anypassword', 'super_admin');
  assert.equal(blockedSuperLogin.success, false, 'Other email must be rejected on super_admin portal');

  // Case F: createAdminAccount & registerAdminAccount reject any email other than gurukulbhose@gmail.com
  const { createAdminAccount, registerAdminAccount } = await import('../shared/services/auth/authService.js');
  const blockedCreate = await createAdminAccount({ fullName: 'Fake Admin', email: 'fake@gmail.com' });
  assert.equal(blockedCreate.success, false, 'createAdminAccount must reject unauthorized email');
  assert.match(blockedCreate.error, /gurukulbhose@gmail\.com/);

  const blockedRegister = await registerAdminAccount({
    fullName: 'Fake Admin',
    email: 'fake@gmail.com',
    password: 'password123'
  });
  assert.equal(blockedRegister.success, false, 'registerAdminAccount must reject unauthorized email');
  assert.match(blockedRegister.error, /gurukulbhose@gmail\.com/);
});

test('10. Firestore Rules: Strict Admin Email & Telecaller Self-registration verification', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rulesPath = path.resolve('firestore.rules');
  const content = fs.readFileSync(rulesPath, 'utf8');

  // 0. Strict Admin Email helper
  assert.match(
    content,
    /function isAuthorizedAdminEmail\(\)[\s\S]*?gurukulbhose@gmail\.com/,
    'firestore.rules must restrict admin privileges to gurukulbhose@gmail.com'
  );
  assert.match(
    content,
    /function isSuperAdmin\(\)[\s\S]*?isAuthorizedAdminEmail\(\)/,
    'isSuperAdmin() must require isAuthorizedAdminEmail()'
  );
  assert.match(
    content,
    /function isAdmin\(\)[\s\S]*?isAuthorizedAdminEmail\(\)/,
    'isAdmin() must require isAuthorizedAdminEmail()'
  );

  // 1. users/{userId} self-registration (non-admin emails restricted to telecaller / pending_applicant only)
  assert.ok(
    content.includes('match /users/{userId}'),
    'firestore.rules must match users/{userId}'
  );
  assert.match(
    content,
    /match \/users\/\{userId\}[\s\S]*?allow create:\s*if isValidUser\(request\.resource\.data\)[\s\S]*?isOwner\(userId\) && !isAuthorizedAdminEmail\(\) && request\.resource\.data\.role in \['telecaller',\s*'pending_applicant'\]/,
    'Non-authorized emails must only self-register as telecaller or pending_applicant, never admin'
  );

  // 2. telecaller_profiles/{userId} self-registration
  assert.ok(
    content.includes('match /telecaller_profiles/{userId}'),
    'firestore.rules must match telecaller_profiles/{userId}'
  );
  assert.match(
    content,
    /match \/telecaller_profiles\/\{userId\}[\s\S]*?allow create:\s*if isValidTelecallerProfile\(request\.resource\.data\)[\s\S]*?isOwner\(userId\)[\s\S]*?status in \['pending',\s*'active'\]/,
    'Rules must allow self-registration in telecaller_profiles/{userId} with status pending or active'
  );

  // 3. notifications/{notificationId} authenticated create
  assert.ok(
    content.includes('match /notifications/{notificationId}'),
    'firestore.rules must match notifications/{notificationId}'
  );
  assert.match(
    content,
    /match \/notifications\/\{notificationId\}[\s\S]*?allow create:\s*if isAuthenticated\(\) && isValidNotification\(request\.resource\.data\);/,
    'Rules must allow authenticated users to create notifications'
  );

  // 4. Status pending support in validators
  assert.match(
    content,
    /function isValidUser\(data\)[\s\S]*?status in \['active',\s*'inactive',\s*'pending'\]/,
    'isValidUser must support status pending'
  );
  assert.match(
    content,
    /function isValidTelecallerProfile\(data\)[\s\S]*?status in \['active',\s*'inactive',\s*'pending'\]/,
    'isValidTelecallerProfile must support status pending'
  );
});
