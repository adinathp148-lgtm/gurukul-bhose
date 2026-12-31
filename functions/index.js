/**
 * Firebase Cloud Functions for Gurukul Bhose
 * Multi-Role Authentication, Custom Claims & Staff Management
 */

const { onCall, HttpsError } = require("firebase-functions/v2/https");
const admin = require("firebase-admin");

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

/**
 * Helper: Write entry to audit_logs collection
 */
async function recordAuditLog(actorId, actorRole, action, targetUserId, metadata = {}) {
  try {
    await db.collection("audit_logs").add({
      actorId: actorId || "SYSTEM",
      actorRole: actorRole || "SYSTEM",
      action,
      targetUserId: targetUserId || null,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
      metadata
    });
  } catch (err) {
    console.error("Failed to write audit log:", err);
  }
}

const ALLOWED_ADMIN_EMAIL = "gurukulbhose@gmail.com";

function isAuthorizedAdminEmail(email) {
  return String(email || "").trim().toLowerCase() === ALLOWED_ADMIN_EMAIL;
}

/**
 * Helper: Verify caller has admin or super_admin custom claim AND is ALLOWED_ADMIN_EMAIL
 */
function verifyAdmin(auth) {
  if (!auth) {
    throw new HttpsError("unauthenticated", "Authentication required.");
  }
  if (!isAuthorizedAdminEmail(auth.token?.email)) {
    throw new HttpsError(
      "permission-denied",
      `Unauthorized email. Admin access is strictly restricted to ${ALLOWED_ADMIN_EMAIL}.`
    );
  }
  const role = auth.token.role;
  if (role !== "admin" && role !== "super_admin" && role !== "superadmin") {
    throw new HttpsError("permission-denied", "Unauthorized. Requires Admin or Super Admin privileges.");
  }
  return role;
}

/**
 * 1. Bootstrap Initial Super Admin Account (Secure Initial Setup)
 * Can only be run if no Super Admin exists, or if valid server-side secret is provided.
 */
exports.bootstrapSuperAdmin = onCall(async (request) => {
  const { email, password, fullName, phone, secretKey } = request.data || {};

  if (!email || !password || !fullName) {
    throw new HttpsError("invalid-argument", "Email, password, and full name are required.");
  }

  if (!isAuthorizedAdminEmail(email)) {
    throw new HttpsError(
      "permission-denied",
      `Super Admin bootstrap is strictly restricted to ${ALLOWED_ADMIN_EMAIL}.`
    );
  }

  const expectedSecret = process.env.SUPERADMIN_BOOTSTRAP_SECRET || "GurukulBhose#SuperAdmin2026";
  
  // Verify secret or check if any super_admin already exists
  const existingSuperAdmins = await db.collection("users").where("role", "in", ["super_admin", "superadmin"]).limit(1).get();

  if (!existingSuperAdmins.empty && secretKey !== expectedSecret) {
    throw new HttpsError(
      "permission-denied",
      "A Super Admin already exists. Initial bootstrap is locked without valid administrative secret."
    );
  }

  try {
    let userRecord;
    try {
      userRecord = await admin.auth().getUserByEmail(email);
    } catch (e) {
      if (e.code === "auth/user-not-found") {
        userRecord = await admin.auth().createUser({
          email,
          password,
          displayName: fullName,
          emailVerified: true
        });
      } else {
        throw e;
      }
    }

    // Set custom claim
    await admin.auth().setCustomUserClaims(userRecord.uid, {
      role: "super_admin",
      permissions: ["all"]
    });

    // Write to Firestore users collection
    const userDocRef = db.collection("users").doc(userRecord.uid);
    await userDocRef.set({
      uid: userRecord.uid,
      fullName,
      email,
      phone: phone || "9850449800",
      role: "super_admin",
      status: "active",
      employeeId: "SA-001",
      profileImage: null,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      createdBy: "BOOTSTRAP_INIT"
    }, { merge: true });

    await recordAuditLog(
      userRecord.uid,
      "super_admin",
      "SUPER_ADMIN_BOOTSTRAP",
      userRecord.uid,
      { email, fullName }
    );

    return {
      success: true,
      message: "Super Admin account initialized successfully with super_admin custom claim.",
      uid: userRecord.uid
    };
  } catch (error) {
    console.error("Bootstrap error:", error);
    throw new HttpsError("internal", error.message || "Super Admin bootstrap failed.");
  }
});

/**
 * 2. Create Telecaller Account (Admin / Super Admin only)
 * Creates Auth user, sets telecaller custom claim, creates users and telecaller_profiles documents,
 * and generates a secure password setup link.
 */
exports.createTelecaller = onCall(async (request) => {
  const callerRole = verifyAdmin(request.auth);
  const callerUid = request.auth.uid;

  const {
    fullName,
    email,
    mobileNumber,
    whatsappNumber,
    employeeId,
    gender,
    address,
    joiningDate,
    assignedDepartment,
    initialPassword
  } = request.data || {};

  if (!fullName || !email || !mobileNumber || !employeeId) {
    throw new HttpsError("invalid-argument", "Full name, email, mobile number, and employee ID are required.");
  }

  // Validate employeeId uniqueness in Firestore
  const empCheck = await db.collection("users").where("employeeId", "==", employeeId).limit(1).get();
  if (!empCheck.empty) {
    throw new HttpsError("already-exists", `Employee ID ${employeeId} is already in use.`);
  }

  let userRecord;
  try {
    // Generate secure random temp password if not provided
    const password = initialPassword && initialPassword.length >= 6 
      ? initialPassword 
      : `GB#${Math.random().toString(36).substring(2, 8)}@${new Date().getFullYear()}`;

    // 1. Create Firebase Authentication account
    userRecord = await admin.auth().createUser({
      email,
      password,
      displayName: fullName,
      emailVerified: false,
      disabled: false
    });

    // 2. Set Custom Claim
    await admin.auth().setCustomUserClaims(userRecord.uid, {
      role: "telecaller"
    });

    const now = admin.firestore.FieldValue.serverTimestamp();

    // 3. Create document in users collection
    await db.collection("users").doc(userRecord.uid).set({
      uid: userRecord.uid,
      fullName,
      email,
      phone: mobileNumber,
      role: "telecaller",
      status: "active",
      employeeId,
      profileImage: null,
      createdAt: now,
      updatedAt: now,
      createdBy: callerUid
    });

    // 4. Create document in telecaller_profiles collection
    await db.collection("telecaller_profiles").doc(userRecord.uid).set({
      userId: userRecord.uid,
      employeeId,
      fullName,
      email,
      phone: mobileNumber,
      whatsappNumber: whatsappNumber || mobileNumber,
      gender: gender || "Not Specified",
      address: address || "",
      joiningDate: joiningDate || new Date().toISOString().split("T")[0],
      assignedDepartment: assignedDepartment || "General Admissions",
      status: "active",
      profileImage: null,
      createdAt: now,
      updatedAt: now,
      createdBy: callerUid
    });

    // 5. Generate Password Reset / Invitation Link
    let resetLink = null;
    try {
      resetLink = await admin.auth().generatePasswordResetLink(email);
    } catch (linkErr) {
      console.warn("Could not generate password reset link:", linkErr);
    }

    // 6. Record Audit Log
    await recordAuditLog(
      callerUid,
      callerRole,
      "TELECALLER_CREATED",
      userRecord.uid,
      { email, employeeId, fullName }
    );

    return {
      success: true,
      message: "Telecaller account created successfully with custom claim and Firestore profiles.",
      uid: userRecord.uid,
      employeeId,
      email,
      initialPassword: initialPassword ? undefined : password,
      resetLink
    };
  } catch (error) {
    console.error("createTelecaller error:", error);
    // Cleanup partial Auth creation if Firestore failed
    if (userRecord?.uid) {
      try {
        await admin.auth().deleteUser(userRecord.uid);
      } catch (cleanErr) {
        console.error("Cleanup error:", cleanErr);
      }
    }
    throw new HttpsError("internal", error.message || "Failed to create Telecaller account.");
  }
});

/**
 * 3. Update Telecaller Account Status (Activate / Deactivate)
 */
exports.updateTelecallerStatus = onCall(async (request) => {
  const callerRole = verifyAdmin(request.auth);
  const callerUid = request.auth.uid;

  const { userId, status } = request.data || {};

  if (!userId || !["active", "inactive"].includes(status)) {
    throw new HttpsError("invalid-argument", "Valid userId and status ('active' or 'inactive') are required.");
  }

  try {
    const isDeactivated = status === "inactive";

    // 1. Update Firebase Auth status (disabled disables token authentication immediately)
    await admin.auth().updateUser(userId, {
      disabled: isDeactivated
    });

    // 2. Revoke Refresh Tokens so active sessions are terminated immediately upon deactivation
    if (isDeactivated) {
      await admin.auth().revokeRefreshTokens(userId);
    }

    const now = admin.firestore.FieldValue.serverTimestamp();

    // 3. Update Firestore documents (ensure role & approvedByAdmin are restored on activation)
    const isApproved = status === "active";
    const statusPayload = {
      status,
      ...(isApproved ? { role: "telecaller", approvedByAdmin: true } : { approvedByAdmin: false }),
      updatedAt: now,
      updatedBy: callerUid
    };

    if (isApproved) {
      await admin.auth().setCustomUserClaims(userId, { role: "telecaller" });
    }

    await db.collection("users").doc(userId).set(statusPayload, { merge: true });

    const profileRef = db.collection("telecaller_profiles").doc(userId);
    const profileSnap = await profileRef.get();
    if (profileSnap.exists) {
      await profileRef.set(statusPayload, { merge: true });
    }

    // 4. Record Audit Log
    await recordAuditLog(
      callerUid,
      callerRole,
      isDeactivated ? "TELECALLER_DEACTIVATED" : "TELECALLER_ACTIVATED",
      userId,
      { newStatus: status }
    );

    return {
      success: true,
      message: `Telecaller account ${status === "active" ? "activated" : "deactivated"} successfully.`
    };
  } catch (error) {
    console.error("updateTelecallerStatus error:", error);
    throw new HttpsError("internal", error.message || "Failed to update Telecaller status.");
  }
});

/**
 * 4. Update Telecaller Profile
 * Can be called by Admin / Super Admin (full edits) or Telecaller (only permitted personal fields).
 */
exports.updateTelecallerProfile = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Authentication required.");
  }

  const callerUid = request.auth.uid;
  const callerRole = request.auth.token.role || "telecaller";
  const { userId, updates } = request.data || {};

  if (!userId || !updates) {
    throw new HttpsError("invalid-argument", "userId and updates object are required.");
  }

  const isAdminUser = isAuthorizedAdminEmail(request.auth.token?.email) && (callerRole === "admin" || callerRole === "super_admin" || callerRole === "superadmin");

  // Telecallers can only edit their OWN profile and only permitted fields
  if (!isAdminUser) {
    if (callerUid !== userId) {
      throw new HttpsError("permission-denied", "Telecallers can only update their own profile.");
    }
    // Prevent Telecaller from modifying role, employeeId, status, permissions, joiningDate
    delete updates.role;
    delete updates.employeeId;
    delete updates.status;
    delete updates.joiningDate;
    delete updates.createdBy;
    delete updates.uid;
    delete updates.userId;
  }

  try {
    const now = admin.firestore.FieldValue.serverTimestamp();
    const payload = {
      ...updates,
      updatedAt: now,
      updatedBy: callerUid
    };

    // Update telecaller_profiles
    await db.collection("telecaller_profiles").doc(userId).set(payload, { merge: true });

    // Sync corresponding fields to users collection
    const userPayload = { updatedAt: now };
    if (updates.fullName) userPayload.fullName = updates.fullName;
    if (updates.phone) userPayload.phone = updates.phone;
    if (updates.profileImage !== undefined) userPayload.profileImage = updates.profileImage;
    if (isAdminUser && updates.status) userPayload.status = updates.status;

    await db.collection("users").doc(userId).set(userPayload, { merge: true });

    // If name changed, update auth displayName
    if (updates.fullName) {
      try {
        await admin.auth().updateUser(userId, { displayName: updates.fullName });
      } catch (e) {
        console.warn("Could not update auth displayName:", e);
      }
    }

    await recordAuditLog(
      callerUid,
      callerRole,
      "TELECALLER_PROFILE_UPDATED",
      userId,
      { fieldsModified: Object.keys(updates) }
    );

    return {
      success: true,
      message: "Profile updated successfully."
    };
  } catch (error) {
    console.error("updateTelecallerProfile error:", error);
    throw new HttpsError("internal", error.message || "Failed to update profile.");
  }
});

/**
 * 5. Send Password Reset Link for Telecaller
 */
exports.sendTelecallerPasswordReset = onCall(async (request) => {
  const callerRole = verifyAdmin(request.auth);
  const callerUid = request.auth.uid;

  const { email } = request.data || {};
  if (!email) {
    throw new HttpsError("invalid-argument", "Email address is required.");
  }

  try {
    const link = await admin.auth().generatePasswordResetLink(email);

    await recordAuditLog(
      callerUid,
      callerRole,
      "PASSWORD_RESET_LINK_GENERATED",
      null,
      { targetEmail: email }
    );

    return {
      success: true,
      message: "Password reset link generated successfully.",
      resetLink: link
    };
  } catch (error) {
    console.error("sendTelecallerPasswordReset error:", error);
    throw new HttpsError("internal", error.message || "Failed to generate password reset link.");
  }
});

// ===============================================================
// PHASE 5: ADMISSION ENQUIRY MANAGEMENT & CRM CLOUD FUNCTIONS
// ===============================================================

const LEAD_STATUSES = [
  'New',
  'Assigned',
  'Contacted',
  'Interested',
  'Follow-up',
  'Visited',
  'Converted',
  'Not Interested',
  'Lost'
];

const PERMITTED_STATUS_TRANSITIONS = {
  'New': ['Assigned', 'Contacted', 'Not Interested'],
  'Assigned': ['Contacted', 'Follow-up', 'Interested', 'Not Interested', 'Lost'],
  'Contacted': ['Interested', 'Follow-up', 'Visited', 'Not Interested', 'Lost'],
  'Interested': ['Follow-up', 'Visited', 'Converted', 'Not Interested', 'Lost'],
  'Follow-up': ['Contacted', 'Interested', 'Visited', 'Converted', 'Not Interested', 'Lost'],
  'Visited': ['Interested', 'Follow-up', 'Converted', 'Not Interested', 'Lost'],
  'Not Interested': ['Contacted', 'Interested', 'Lost'],
  'Converted': ['Converted'],
  'Lost': ['Contacted', 'New']
};

// Rate limiter store in memory
const submissionRateMap = new Map();
function checkRateLimit(key, maxLimit = 6, windowMs = 5 * 60 * 1000) {
  const now = Date.now();
  const entry = submissionRateMap.get(key) || { count: 0, resetAt: now + windowMs };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + windowMs;
  }
  entry.count += 1;
  submissionRateMap.set(key, entry);
  return entry.count <= maxLimit;
}

function normalizeMobile(phone) {
  if (!phone || typeof phone !== 'string') return '';
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 10) return cleaned;
  if (cleaned.length === 12 && cleaned.startsWith('91')) return cleaned.slice(2);
  if (cleaned.length > 10) return cleaned.slice(-10);
  return cleaned;
}

function sanitizeString(str, maxLen = 500) {
  if (!str || typeof str !== 'string') return '';
  return str.trim().replace(/[<>]/g, '').slice(0, maxLen);
}

/**
 * Concurrency-safe unique Lead Number generator
 * Format: GB-YYYY-000001
 */
async function generateUniqueLeadNumber(year) {
  const targetYear = year || new Date().getFullYear().toString();
  const counterRef = db.collection('counters').doc(`lead_counter_${targetYear}`);

  return await db.runTransaction(async (transaction) => {
    const docSnap = await transaction.get(counterRef);
    let nextSeq = 1;
    if (docSnap.exists) {
      const cur = docSnap.data().lastSequence || 0;
      nextSeq = cur + 1;
    }
    transaction.set(counterRef, {
      lastSequence: nextSeq,
      year: targetYear,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    return `GB-${targetYear}-${String(nextSeq).padStart(6, '0')}`;
  });
}

/**
 * Duplicate check across normalized mobile, student name, admission class, and academic year
 */
async function checkDuplicateEnquiry(normalizedMobile, studentName, admissionClass, academicYear) {
  if (!normalizedMobile) return { isDuplicate: false };

  let q = db.collection('enquiries').where('normalizedMobile', '==', normalizedMobile);
  if (academicYear) {
    q = q.where('academicYear', '==', academicYear);
  }
  const snap = await q.limit(5).get();
  
  const cleanInputName = (studentName || '').trim().toLowerCase();
  const cleanInputClass = (admissionClass || '').trim().toLowerCase();

  if (!snap.empty) {
    for (const d of snap.docs) {
      const existing = d.data();
      const existingName = (existing.studentName || '').trim().toLowerCase();
      const existingClass = (existing.admissionClass || '').trim().toLowerCase();

      if (existingName === cleanInputName && (!existingClass || existingClass === cleanInputClass)) {
        return {
          isDuplicate: true,
          matchedLeadId: d.id,
          matchedLeadNumber: existing.leadNumber || d.id,
          reason: 'Identical student, class and mobile number match'
        };
      }
    }
    return {
      isDuplicate: false,
      isSibling: true,
      siblingOf: snap.docs[0].data().studentName
    };
  }

  // Check fallback in 'leads' collection
  const snapLeads = await db.collection('leads').where('mobileNumber', '==', normalizedMobile).limit(5).get();
  if (!snapLeads.empty) {
    for (const d of snapLeads.docs) {
      const existing = d.data();
      const existingName = (existing.studentName || '').trim().toLowerCase();
      if (existingName === cleanInputName) {
        return {
          isDuplicate: true,
          matchedLeadId: d.id,
          matchedLeadNumber: existing.leadNumber || d.id,
          reason: 'Matched in existing leads pipeline'
        };
      }
    }
    return {
      isDuplicate: false,
      isSibling: true,
      siblingOf: snapLeads.docs[0].data().studentName
    };
  }

  return { isDuplicate: false };
}

/**
 * 6. Submit Admission Enquiry (Public Website)
 * Concurrency-safe, server-validated, spam-protected, rate-limited, duplicate-aware.
 */
exports.submitAdmissionEnquiry = onCall(async (request) => {
  const data = request.data || {};
  const ip = request.rawRequest?.ip || '0.0.0.0';

  const rawMobile = data.mobileNumber || '';
  const normalizedMobile = normalizeMobile(rawMobile);
  const rateKey = `${ip}_${normalizedMobile}`;

  if (!checkRateLimit(rateKey, 6, 5 * 60 * 1000)) {
    throw new HttpsError("resource-exhausted", "Too many submission attempts. Please wait 5 minutes before trying again.");
  }

  const parentName = sanitizeString(data.parentName, 100);
  const studentName = sanitizeString(data.studentName, 100);
  const admissionClass = sanitizeString(data.admissionClass, 50);

  if (!parentName || !studentName || !admissionClass) {
    throw new HttpsError("invalid-argument", "Parent Name, Student Name, and Admission Class are required.");
  }

  if (normalizedMobile.length !== 10) {
    throw new HttpsError("invalid-argument", "Please enter a valid 10-digit mobile number.");
  }

  const email = (data.email || '').trim().toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpsError("invalid-argument", "Please provide a valid email address.");
  }

  const academicYear = sanitizeString(data.academicYear || '2026-2027', 20);

  // Idempotency check
  const idempotencyKey = sanitizeString(data.idempotencyKey, 64);
  if (idempotencyKey) {
    const existingKeySnap = await db.collection('enquiries')
      .where('idempotencyKey', '==', idempotencyKey)
      .limit(1).get();
    if (!existingKeySnap.empty) {
      const existing = existingKeySnap.docs[0].data();
      return {
        success: true,
        leadNumber: existing.leadNumber,
        message: "Thank you! Your admission enquiry has been submitted successfully. Our admission team will contact you soon."
      };
    }
  }

  // Duplicate detection
  const dupCheck = await checkDuplicateEnquiry(normalizedMobile, studentName, admissionClass, academicYear);

  // Unique Lead Number generation
  const yearStr = academicYear.includes('-') ? academicYear.split('-')[0] : new Date().getFullYear().toString();
  const leadNumber = await generateUniqueLeadNumber(yearStr);

  const now = admin.firestore.FieldValue.serverTimestamp();

  const enquiryPayload = {
    leadNumber,
    parentName,
    studentName,
    mobile: rawMobile,
    normalizedMobile,
    whatsapp: data.whatsappNumber ? normalizeMobile(data.whatsappNumber) : normalizedMobile,
    email: email || '',
    address: sanitizeString(data.address, 250),
    city: sanitizeString(data.city, 100),
    state: sanitizeString(data.state || 'Maharashtra', 50),
    pinCode: sanitizeString(data.pinCode, 10),
    dob: sanitizeString(data.dob, 20),
    gender: sanitizeString(data.gender || 'Not Specified', 20),
    currentSchool: sanitizeString(data.currentSchool, 150),
    currentClass: sanitizeString(data.currentClass, 50),
    admissionClass,
    academicYear,
    program: sanitizeString(data.program || 'Gurukul Vidyamandir', 100),
    course: sanitizeString(data.course || 'गुरुकुल विद्यामंदिर (सैनिक पॅटर्न निवासी)', 150),
    preferredContactTime: sanitizeString(data.preferredContactTime || 'Anytime', 50),
    message: sanitizeString(data.message, 1000),
    source: 'Website',
    status: 'New',
    leadStatus: 'New',
    assignedTo: null,
    assignedTelecallerId: null,
    assignedTelecallerName: null,
    createdBy: 'WEBSITE',
    createdAt: now,
    updatedAt: now,
    lastContactedAt: null,
    nextFollowupAt: null,
    consent: true,
    whatsappOptIn: Boolean(data.whatsappOptIn ?? true),
    isDuplicate: Boolean(dupCheck.isDuplicate),
    duplicateMatchId: dupCheck.matchedLeadId || null,
    duplicateReviewStatus: dupCheck.isDuplicate ? 'pending' : null,
    isSibling: Boolean(dupCheck.isSibling),
    siblingOf: dupCheck.siblingOf || null,
    idempotencyKey: idempotencyKey || null
  };

  // Save to enquiries
  const enquiryRef = await db.collection('enquiries').add(enquiryPayload);
  const leadId = enquiryRef.id;

  // Sync to leads collection for backwards compatibility
  await db.collection('leads').doc(leadId).set({
    ...enquiryPayload,
    id: leadId,
    mobileNumber: normalizedMobile,
    whatsappNumber: enquiryPayload.whatsapp,
    leadSource: 'Website'
  });

  // Write initial activity
  await db.collection('lead_activities').add({
    leadId,
    leadNumber,
    activityType: 'Enquiry Created',
    description: `Admission enquiry submitted via website for ${studentName} (${admissionClass})`,
    previousValue: null,
    newValue: 'New',
    performedBy: 'SYSTEM',
    performedByRole: 'public',
    createdAt: now
  });

  // If duplicate detected, log duplicate activity and record
  if (dupCheck.isDuplicate) {
    await db.collection('lead_duplicates').add({
      leadId,
      leadNumber,
      matchedLeadId: dupCheck.matchedLeadId,
      matchedLeadNumber: dupCheck.matchedLeadNumber,
      parentName,
      studentName,
      normalizedMobile,
      admissionClass,
      academicYear,
      status: 'pending_review',
      createdAt: now
    });

    await db.collection('lead_activities').add({
      leadId,
      leadNumber,
      activityType: 'Duplicate Flagged',
      description: `Possible duplicate enquiry matching Lead #${dupCheck.matchedLeadNumber}`,
      previousValue: null,
      newValue: 'Pending Admin Review',
      performedBy: 'SYSTEM',
      performedByRole: 'system',
      createdAt: now
    });
  }

  // Create admin notification
  await db.collection('notifications').add({
    recipientId: 'ADMIN',
    title: 'नवीन प्रवेश नोंदणी (New Admission Enquiry)',
    message: `नवीन प्रवेश अर्ज: ${studentName} (${admissionClass}) - ${leadNumber}`,
    category: 'enquiry',
    leadId,
    leadNumber,
    read: false,
    createdAt: now
  });

  // Never return internal doc ID to public caller
  return {
    success: true,
    leadNumber,
    message: "Thank you! Your admission enquiry has been submitted successfully. Our admission team will contact you soon."
  };
});

/**
 * 7. Create Manual Enquiry (Admin / Staff)
 */
exports.createManualEnquiry = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Authentication required.");
  }
  const callerUid = request.auth.uid;
  const callerRole = request.auth.token.role || 'admin';

  const data = request.data || {};
  const parentName = sanitizeString(data.parentName, 100);
  const studentName = sanitizeString(data.studentName, 100);
  const admissionClass = sanitizeString(data.admissionClass, 50);
  const rawMobile = data.mobileNumber || '';
  const normalizedMobile = normalizeMobile(rawMobile);

  if (!parentName || !studentName || !admissionClass || normalizedMobile.length !== 10) {
    throw new HttpsError("invalid-argument", "Valid Parent Name, Student Name, Class, and 10-digit mobile are required.");
  }

  const academicYear = sanitizeString(data.academicYear || '2026-2027', 20);
  const dupCheck = await checkDuplicateEnquiry(normalizedMobile, studentName, admissionClass, academicYear);

  const yearStr = academicYear.includes('-') ? academicYear.split('-')[0] : new Date().getFullYear().toString();
  const leadNumber = await generateUniqueLeadNumber(yearStr);
  const now = admin.firestore.FieldValue.serverTimestamp();

  let assignedTelecaller = null;
  if (data.assignedTo) {
    const teleSnap = await db.collection('users').doc(data.assignedTo).get();
    if (teleSnap.exists && teleSnap.data().role === 'telecaller' && teleSnap.data().status === 'active') {
      assignedTelecaller = {
        uid: data.assignedTo,
        fullName: teleSnap.data().fullName,
        employeeId: teleSnap.data().employeeId
      };
    }
  }

  const initialStatus = assignedTelecaller ? 'Assigned' : (data.status || 'New');

  const payload = {
    leadNumber,
    parentName,
    studentName,
    mobile: rawMobile,
    normalizedMobile,
    whatsapp: data.whatsappNumber ? normalizeMobile(data.whatsappNumber) : normalizedMobile,
    email: (data.email || '').trim().toLowerCase(),
    address: sanitizeString(data.address, 250),
    city: sanitizeString(data.city, 100),
    state: sanitizeString(data.state || 'Maharashtra', 50),
    pinCode: sanitizeString(data.pinCode, 10),
    dob: sanitizeString(data.dob, 20),
    gender: sanitizeString(data.gender || 'Not Specified', 20),
    currentSchool: sanitizeString(data.currentSchool, 150),
    currentClass: sanitizeString(data.currentClass, 50),
    admissionClass,
    academicYear,
    program: sanitizeString(data.program || 'Gurukul Vidyamandir', 100),
    course: sanitizeString(data.course || 'गुरुकुल विद्यामंदिर (सैनिक पॅटर्न निवासी)', 150),
    preferredContactTime: sanitizeString(data.preferredContactTime || 'Anytime', 50),
    message: sanitizeString(data.message, 1000),
    adminRemarks: sanitizeString(data.adminRemarks, 1000),
    source: sanitizeString(data.source || 'Manual Entry', 50),
    status: initialStatus,
    leadStatus: initialStatus,
    assignedTo: assignedTelecaller?.uid || null,
    assignedTelecallerId: assignedTelecaller?.uid || null,
    assignedTelecallerName: assignedTelecaller?.fullName || null,
    assignedTelecallerEmployeeId: assignedTelecaller?.employeeId || null,
    assignedAt: assignedTelecaller ? now : null,
    createdBy: callerUid,
    createdAt: now,
    updatedAt: now,
    lastContactedAt: null,
    nextFollowupAt: null,
    consent: true,
    whatsappOptIn: Boolean(data.whatsappOptIn ?? true),
    isDuplicate: Boolean(dupCheck.isDuplicate),
    duplicateMatchId: dupCheck.matchedLeadId || null,
    duplicateReviewStatus: dupCheck.isDuplicate ? 'pending' : null
  };

  const ref = await db.collection('enquiries').add(payload);
  const leadId = ref.id;

  await db.collection('leads').doc(leadId).set({
    ...payload,
    id: leadId,
    mobileNumber: normalizedMobile,
    whatsappNumber: payload.whatsapp,
    leadSource: payload.source
  });

  await db.collection('lead_activities').add({
    leadId,
    leadNumber,
    activityType: 'Enquiry Created',
    description: `Manual enquiry created by ${callerRole} (${payload.source})`,
    previousValue: null,
    newValue: initialStatus,
    performedBy: callerUid,
    performedByRole: callerRole,
    createdAt: now
  });

  if (assignedTelecaller) {
    await db.collection('lead_assignments').add({
      leadId,
      telecallerId: assignedTelecaller.uid,
      telecallerName: assignedTelecaller.fullName,
      telecallerEmployeeId: assignedTelecaller.employeeId,
      assignedBy: callerUid,
      assignedAt: now,
      previousTelecallerId: null,
      previousTelecallerName: null,
      assignmentReason: data.assignmentReason || 'Initial Manual Assignment',
      assignmentStatus: 'active'
    });

    await db.collection('notifications').add({
      recipientId: assignedTelecaller.uid,
      title: 'नवीन लीड नियुक्त (New Lead Assigned)',
      message: `आपल्याकडे नवीन प्रवेश नोंदणी सोपवली आहे: ${studentName} (${admissionClass}) [${leadNumber}]`,
      category: 'assignment',
      leadId,
      leadNumber,
      read: false,
      createdAt: now
    });
  }

  await recordAuditLog(callerUid, callerRole, "MANUAL_ENQUIRY_CREATED", leadId, {
    leadNumber,
    studentName,
    admissionClass,
    source: payload.source
  });

  return {
    success: true,
    leadId,
    leadNumber,
    message: "Admission enquiry created successfully."
  };
});

/**
 * 8. Assign / Reassign Lead (Admin / Super Admin only)
 */
exports.assignLeadToTelecaller = onCall(async (request) => {
  const callerRole = verifyAdmin(request.auth);
  const callerUid = request.auth.uid;

  const { leadId, telecallerId, reason } = request.data || {};
  if (!leadId || !telecallerId) {
    throw new HttpsError("invalid-argument", "leadId and telecallerId are required.");
  }

  // Verify telecaller exists & active
  const teleUserSnap = await db.collection('users').doc(telecallerId).get();
  if (!teleUserSnap.exists || teleUserSnap.data().role !== 'telecaller' || teleUserSnap.data().status !== 'active') {
    throw new HttpsError("failed-precondition", "Target user does not exist, is not a telecaller, or is inactive.");
  }

  const telecaller = teleUserSnap.data();
  const enquiryRef = db.collection('enquiries').doc(leadId);
  const enquirySnap = await enquiryRef.get();

  if (!enquirySnap.exists) {
    throw new HttpsError("not-found", "Lead enquiry record not found.");
  }

  const lead = enquirySnap.data();
  const previousTelecallerId = lead.assignedTo || lead.assignedTelecallerId || null;
  const previousTelecallerName = lead.assignedTelecallerName || null;
  const isReassignment = Boolean(previousTelecallerId && previousTelecallerId !== telecallerId);

  const now = admin.firestore.FieldValue.serverTimestamp();
  const newStatus = (lead.status === 'New' || !lead.status) ? 'Assigned' : lead.status;

  // 1. Update enquiry doc
  const updateData = {
    assignedTo: telecallerId,
    assignedTelecallerId: telecallerId,
    assignedTelecallerName: telecaller.fullName,
    assignedTelecallerEmployeeId: telecaller.employeeId || '',
    assignedAt: now,
    status: newStatus,
    leadStatus: newStatus,
    updatedAt: now
  };
  await enquiryRef.update(updateData);

  // Sync to leads collection
  await db.collection('leads').doc(leadId).set(updateData, { merge: true });

  // 2. Mark previous assignment reassigned if exists
  if (previousTelecallerId) {
    const prevAssignments = await db.collection('lead_assignments')
      .where('leadId', '==', leadId)
      .where('assignmentStatus', '==', 'active')
      .get();
    const batch = db.batch();
    prevAssignments.forEach(docSnap => {
      batch.update(docSnap.ref, { assignmentStatus: 'reassigned', reassignedAt: now });
    });
    await batch.commit();
  }

  // 3. Create lead_assignments record
  await db.collection('lead_assignments').add({
    leadId,
    telecallerId,
    telecallerName: telecaller.fullName,
    telecallerEmployeeId: telecaller.employeeId || '',
    assignedBy: callerUid,
    assignedAt: now,
    previousTelecallerId,
    previousTelecallerName,
    assignmentReason: reason || (isReassignment ? 'Lead Reassignment' : 'Routine Lead Allocation'),
    assignmentStatus: 'active'
  });

  // 4. Create lead_activities log
  await db.collection('lead_activities').add({
    leadId,
    leadNumber: lead.leadNumber || leadId,
    activityType: isReassignment ? 'Lead Reassigned' : 'Lead Assigned',
    description: isReassignment 
      ? `Reassigned from ${previousTelecallerName} to ${telecaller.fullName}. Reason: ${reason || 'N/A'}`
      : `Assigned to ${telecaller.fullName} (${telecaller.employeeId || 'Staff'})`,
    previousValue: previousTelecallerName || 'Unassigned',
    newValue: telecaller.fullName,
    performedBy: callerUid,
    performedByRole: callerRole,
    createdAt: now
  });

  // 5. Notification to new telecaller
  await db.collection('notifications').add({
    recipientId: telecallerId,
    title: isReassignment ? 'लीड पुनर्नियुक्त (Lead Reassigned)' : 'नवीन लीड नियुक्त (New Lead Assigned)',
    message: `आपल्याकडे नवीन प्रवेश नोंदणी सोपवली आहे: ${lead.studentName} (${lead.admissionClass}) [${lead.leadNumber}]`,
    category: 'assignment',
    leadId,
    leadNumber: lead.leadNumber || '',
    read: false,
    createdAt: now
  });

  // 6. Notification to previous telecaller if reassigned
  if (isReassignment && previousTelecallerId) {
    await db.collection('notifications').add({
      recipientId: previousTelecallerId,
      title: 'लीड इतरत्र वर्ग केली (Lead Reassigned Away)',
      message: `लीड ${lead.studentName} [${lead.leadNumber}] इतर समुपदेशकाकडे वर्ग करण्यात आली आहे.`,
      category: 'assignment',
      leadId,
      leadNumber: lead.leadNumber || '',
      read: false,
      createdAt: now
    });
  }

  // 7. Audit log
  await recordAuditLog(callerUid, callerRole, isReassignment ? "LEAD_REASSIGNED" : "LEAD_ASSIGNED", telecallerId, {
    leadId,
    leadNumber: lead.leadNumber,
    previousTelecallerId,
    targetTelecaller: telecaller.fullName,
    reason
  });

  return {
    success: true,
    message: `Lead successfully ${isReassignment ? 'reassigned' : 'assigned'} to ${telecaller.fullName}.`
  };
});

/**
 * 9. Bulk Assign Leads (Admin / Super Admin only)
 */
exports.bulkAssignLeads = onCall(async (request) => {
  const callerRole = verifyAdmin(request.auth);
  const callerUid = request.auth.uid;

  const { leadIds, telecallerId, reason } = request.data || {};
  if (!Array.isArray(leadIds) || leadIds.length === 0 || !telecallerId) {
    throw new HttpsError("invalid-argument", "leadIds array and telecallerId are required.");
  }

  const teleUserSnap = await db.collection('users').doc(telecallerId).get();
  if (!teleUserSnap.exists || teleUserSnap.data().role !== 'telecaller' || teleUserSnap.data().status !== 'active') {
    throw new HttpsError("failed-precondition", "Target telecaller does not exist or is inactive.");
  }

  const telecaller = teleUserSnap.data();
  const now = admin.firestore.FieldValue.serverTimestamp();
  let assignedCount = 0;

  for (const leadId of leadIds) {
    try {
      const enquiryRef = db.collection('enquiries').doc(leadId);
      const snap = await enquiryRef.get();
      if (!snap.exists) continue;

      const lead = snap.data();
      const previousTelecallerId = lead.assignedTo || lead.assignedTelecallerId || null;
      const previousTelecallerName = lead.assignedTelecallerName || null;
      const isReassignment = Boolean(previousTelecallerId && previousTelecallerId !== telecallerId);
      const newStatus = (lead.status === 'New' || !lead.status) ? 'Assigned' : lead.status;

      await enquiryRef.update({
        assignedTo: telecallerId,
        assignedTelecallerId: telecallerId,
        assignedTelecallerName: telecaller.fullName,
        assignedTelecallerEmployeeId: telecaller.employeeId || '',
        assignedAt: now,
        status: newStatus,
        leadStatus: newStatus,
        updatedAt: now
      });

      await db.collection('leads').doc(leadId).set({
        assignedTo: telecallerId,
        assignedTelecallerId: telecallerId,
        assignedTelecallerName: telecaller.fullName,
        assignedTelecallerEmployeeId: telecaller.employeeId || '',
        assignedAt: now,
        status: newStatus,
        leadStatus: newStatus,
        updatedAt: now
      }, { merge: true });

      await db.collection('lead_assignments').add({
        leadId,
        telecallerId,
        telecallerName: telecaller.fullName,
        telecallerEmployeeId: telecaller.employeeId || '',
        assignedBy: callerUid,
        assignedAt: now,
        previousTelecallerId,
        previousTelecallerName,
        assignmentReason: reason || 'Bulk Allocation',
        assignmentStatus: 'active'
      });

      await db.collection('lead_activities').add({
        leadId,
        leadNumber: lead.leadNumber || leadId,
        activityType: isReassignment ? 'Lead Reassigned' : 'Lead Assigned',
        description: `Bulk assigned to ${telecaller.fullName}`,
        previousValue: previousTelecallerName || 'Unassigned',
        newValue: telecaller.fullName,
        performedBy: callerUid,
        performedByRole: callerRole,
        createdAt: now
      });

      assignedCount++;
    } catch (err) {
      console.error(`Bulk assignment failed for ${leadId}:`, err);
    }
  }

  await db.collection('notifications').add({
    recipientId: telecallerId,
    title: 'एकत्रित लीड वाटप (Bulk Leads Assigned)',
    message: `आपल्याकडे एकत्रित ${assignedCount} प्रवेश नोंदी सोपवण्यात आल्या आहेत.`,
    category: 'assignment',
    leadId: leadIds[0] || '',
    read: false,
    createdAt: now
  });

  await recordAuditLog(callerUid, callerRole, "BULK_LEADS_ASSIGNED", telecallerId, {
    count: assignedCount,
    leadIds
  });

  return {
    success: true,
    assignedCount,
    message: `${assignedCount} leads assigned to ${telecaller.fullName} successfully.`
  };
});

/**
 * 10. Update Lead Status & History
 * Permitted for Admin or assigned Telecaller
 */
exports.updateLeadStatus = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Authentication required.");
  }

  const callerUid = request.auth.uid;
  const callerRole = request.auth.token.role || 'telecaller';
  const isAdminUser = isAuthorizedAdminEmail(request.auth.token?.email) && (callerRole === 'admin' || callerRole === 'super_admin' || callerRole === 'superadmin');

  const { leadId, newStatus, reason, nextFollowupAt, notes } = request.data || {};

  if (!leadId || !newStatus || !LEAD_STATUSES.includes(newStatus)) {
    throw new HttpsError("invalid-argument", "Valid leadId and standard newStatus are required.");
  }

  const enquiryRef = db.collection('enquiries').doc(leadId);
  const enquirySnap = await enquiryRef.get();
  if (!enquirySnap.exists) {
    throw new HttpsError("not-found", "Lead record not found.");
  }

  const lead = enquirySnap.data();
  const currentAssigned = lead.assignedTo || lead.assignedTelecallerId;

  // Authorization check
  if (!isAdminUser && currentAssigned !== callerUid) {
    throw new HttpsError("permission-denied", "You can only update leads assigned to you.");
  }

  const prevStatus = lead.status || lead.leadStatus || 'New';

  // Permitted transition check (Admins can override)
  if (!isAdminUser && prevStatus !== newStatus) {
    const allowedTargets = PERMITTED_STATUS_TRANSITIONS[prevStatus] || [];
    if (!allowedTargets.includes(newStatus)) {
      throw new HttpsError("failed-precondition", `Transition from '${prevStatus}' to '${newStatus}' is not permitted.`);
    }
  }

  const now = admin.firestore.FieldValue.serverTimestamp();
  const updates = {
    status: newStatus,
    leadStatus: newStatus,
    updatedAt: now,
    lastContactedAt: now
  };
  if (nextFollowupAt !== undefined) {
    updates.nextFollowupAt = nextFollowupAt;
  }
  if (notes) {
    updates.latestNote = sanitizeString(notes, 1000);
  }

  await enquiryRef.update(updates);
  await db.collection('leads').doc(leadId).set(updates, { merge: true });

  // Append status history
  await db.collection('lead_status_history').add({
    leadId,
    leadNumber: lead.leadNumber || leadId,
    previousStatus: prevStatus,
    newStatus,
    changedBy: callerUid,
    userRole: callerRole,
    changedAt: now,
    reason: reason || ''
  });

  // Append activity timeline
  await db.collection('lead_activities').add({
    leadId,
    leadNumber: lead.leadNumber || leadId,
    activityType: newStatus === 'Converted' ? 'Lead Converted' : 'Status Changed',
    description: `Status changed from ${prevStatus} to ${newStatus}.${reason ? ` Reason: ${reason}` : ''}`,
    previousValue: prevStatus,
    newValue: newStatus,
    performedBy: callerUid,
    performedByRole: callerRole,
    createdAt: now
  });

  // If Converted, notify Admin
  if (newStatus === 'Converted') {
    await db.collection('notifications').add({
      recipientId: 'ADMIN',
      title: '🎉 प्रवेश निश्चित (Admission Converted)',
      message: `विद्यार्थी ${lead.studentName} (${lead.admissionClass}) चा प्रवेश निश्चित करण्यात आला आहे! [${lead.leadNumber}]`,
      category: 'conversion',
      leadId,
      leadNumber: lead.leadNumber || '',
      read: false,
      createdAt: now
    });
  }

  return {
    success: true,
    previousStatus: prevStatus,
    newStatus,
    message: `Lead status updated to ${newStatus}.`
  };
});

/**
 * 11. Add Call Attempt / Telecaller Notes
 */
exports.addLeadCallAttempt = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Authentication required.");
  }

  const callerUid = request.auth.uid;
  const callerRole = request.auth.token.role || 'telecaller';
  const isAdminUser = isAuthorizedAdminEmail(request.auth.token?.email) && (callerRole === 'admin' || callerRole === 'super_admin' || callerRole === 'superadmin');

  const { leadId, callOutcome, parentResponse, nextFollowupAt, statusChange } = request.data || {};
  if (!leadId || !callOutcome) {
    throw new HttpsError("invalid-argument", "leadId and callOutcome are required.");
  }

  const enquiryRef = db.collection('enquiries').doc(leadId);
  const enquirySnap = await enquiryRef.get();
  if (!enquirySnap.exists) {
    throw new HttpsError("not-found", "Lead record not found.");
  }

  const lead = enquirySnap.data();
  const currentAssigned = lead.assignedTo || lead.assignedTelecallerId;

  if (!isAdminUser && currentAssigned !== callerUid) {
    throw new HttpsError("permission-denied", "You can only record calls for leads assigned to you.");
  }

  const now = admin.firestore.FieldValue.serverTimestamp();
  const cleanOutcome = sanitizeString(callOutcome, 100);
  const cleanResponse = sanitizeString(parentResponse, 1000);

  const updates = {
    lastContactedAt: now,
    updatedAt: now
  };
  if (nextFollowupAt !== undefined) {
    updates.nextFollowupAt = nextFollowupAt;
  }
  if (statusChange && LEAD_STATUSES.includes(statusChange)) {
    updates.status = statusChange;
    updates.leadStatus = statusChange;
  }

  await enquiryRef.update(updates);
  await db.collection('leads').doc(leadId).set(updates, { merge: true });

  // Record in lead_activities
  await db.collection('lead_activities').add({
    leadId,
    leadNumber: lead.leadNumber || leadId,
    activityType: cleanOutcome.toLowerCase().includes('connected') || cleanOutcome.toLowerCase().includes('successful') 
      ? 'Contact Successful' 
      : 'Call Attempt',
    description: `Call Outcome: ${cleanOutcome}.${cleanResponse ? ` Response: ${cleanResponse}` : ''}${nextFollowupAt ? ` Next follow-up: ${nextFollowupAt}` : ''}`,
    previousValue: null,
    newValue: cleanOutcome,
    performedBy: callerUid,
    performedByRole: callerRole,
    createdAt: now
  });

  return {
    success: true,
    message: "Call attempt and notes recorded successfully."
  };
});

/**
 * 12. Review Duplicate Lead (Admin / Super Admin only)
 */
exports.reviewDuplicateLead = onCall(async (request) => {
  const callerRole = verifyAdmin(request.auth);
  const callerUid = request.auth.uid;

  const { leadId, duplicateId, action, notes } = request.data || {};
  if (!leadId || !['update_existing', 'keep_as_new'].includes(action)) {
    throw new HttpsError("invalid-argument", "leadId and valid action ('update_existing' or 'keep_as_new') are required.");
  }

  const enquiryRef = db.collection('enquiries').doc(leadId);
  const snap = await enquiryRef.get();
  if (!snap.exists) {
    throw new HttpsError("not-found", "Lead record not found.");
  }

  const lead = snap.data();
  const now = admin.firestore.FieldValue.serverTimestamp();

  if (action === 'update_existing') {
    await enquiryRef.update({
      duplicateReviewStatus: 'resolved_updated',
      adminRemarks: sanitizeString(notes, 500) || 'Marked duplicate and notes merged to master lead.',
      status: 'Contacted',
      leadStatus: 'Contacted',
      updatedAt: now
    });

    if (duplicateId) {
      await db.collection('lead_duplicates').doc(duplicateId).update({
        status: 'resolved_updated',
        resolvedBy: callerUid,
        resolvedAt: now,
        notes: notes || ''
      });
    }

    await db.collection('lead_activities').add({
      leadId,
      leadNumber: lead.leadNumber || leadId,
      activityType: 'Duplicate Reviewed',
      description: `Duplicate resolved by Admin (${callerRole}): Updated existing enquiry. Notes: ${notes || 'N/A'}`,
      previousValue: 'Pending Review',
      newValue: 'Resolved (Updated Existing)',
      performedBy: callerUid,
      performedByRole: callerRole,
      createdAt: now
    });
  } else if (action === 'keep_as_new') {
    await enquiryRef.update({
      isDuplicate: false,
      duplicateReviewStatus: 'resolved_new',
      adminRemarks: sanitizeString(notes, 500) || 'Verified genuine distinct lead / sibling by Admin.',
      updatedAt: now
    });

    if (duplicateId) {
      await db.collection('lead_duplicates').doc(duplicateId).update({
        status: 'resolved_new',
        resolvedBy: callerUid,
        resolvedAt: now,
        notes: notes || ''
      });
    }

    await db.collection('lead_activities').add({
      leadId,
      leadNumber: lead.leadNumber || leadId,
      activityType: 'Duplicate Reviewed',
      description: `Admin verified this is a distinct applicant / sibling. Cleared duplicate flag.`,
      previousValue: 'Flagged Duplicate',
      newValue: 'Approved New Lead',
      performedBy: callerUid,
      performedByRole: callerRole,
      createdAt: now
    });
  }

  await recordAuditLog(callerUid, callerRole, "DUPLICATE_REVIEWED", leadId, {
    action,
    leadNumber: lead.leadNumber,
    notes
  });

  return {
    success: true,
    action,
    message: `Duplicate lead review completed: ${action}.`
  };
});

/**
 * 13. Export Leads Data (Admin / Super Admin only)
 */
exports.exportLeadsData = onCall(async (request) => {
  const callerRole = verifyAdmin(request.auth);
  const callerUid = request.auth.uid;

  const filters = request.data?.filters || {};
  let q = db.collection('enquiries');

  if (filters.status && filters.status !== 'ALL') {
    q = q.where('status', '==', filters.status);
  }
  if (filters.admissionClass && filters.admissionClass !== 'ALL') {
    q = q.where('admissionClass', '==', filters.admissionClass);
  }
  if (filters.academicYear && filters.academicYear !== 'ALL') {
    q = q.where('academicYear', '==', filters.academicYear);
  }

  const snap = await q.limit(1000).get();
  const rows = [];

  snap.forEach(docSnap => {
    const d = docSnap.data();
    rows.push({
      leadNumber: d.leadNumber || '',
      parentName: d.parentName || '',
      studentName: d.studentName || '',
      mobile: d.normalizedMobile || d.mobile || '',
      admissionClass: d.admissionClass || '',
      course: d.course || '',
      source: d.source || '',
      assignedTelecaller: d.assignedTelecallerName || 'Unassigned',
      status: d.status || d.leadStatus || 'New',
      createdAt: d.createdAt ? new Date(d.createdAt.toDate?.() || d.createdAt).toLocaleDateString('en-IN') : ''
    });
  });

  await recordAuditLog(callerUid, callerRole, "LEADS_EXPORTED", null, {
    recordCount: rows.length,
    filters
  });

  return {
    success: true,
    recordCount: rows.length,
    rows
  };
});

// ===============================================================
// PHASE 6: CALL MANAGEMENT, FOLLOW-UP CALENDAR & REMINDERS
// ===============================================================

const VALID_CALL_OUTCOMES = [
  'Connected',
  'No Answer',
  'Busy',
  'Switched Off',
  'Invalid Number',
  'Call Back Requested',
  'Interested',
  'Not Interested',
  'Admission Confirmed',
  'Visit Scheduled'
];

const VALID_INTEREST_LEVELS = ['High', 'Medium', 'Low', 'Not Interested'];
const VALID_PRIORITIES = ['High', 'Medium', 'Low'];
const VALID_FOLLOW_UP_STATUSES = ['Scheduled', 'Due', 'Completed', 'Overdue', 'Cancelled', 'Rescheduled'];

/**
 * 14. Record Call Details (Telecaller & Admin)
 * Telecaller must have lead assigned.
 * Creates immutable call record in call_records, updates lastContactedAt on enquiry,
 * updates lead status based on outcome, creates follow-up if requested, and logs activity.
 */
exports.recordCall = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Authentication required.");
  }
  const callerUid = request.auth.uid;
  const callerRole = request.auth.token?.role || 'telecaller';
  const data = request.data || {};

  const {
    leadId,
    callOutcome,
    callDurationSeconds = 0,
    interestLevel = 'Medium',
    notes = '',
    parentResponse = '',
    nextFollowUpRequired = false,
    nextFollowUpDate,
    nextFollowUpTime,
    followUpPriority = 'Medium'
  } = data;

  if (!leadId) {
    throw new HttpsError("invalid-argument", "leadId is required.");
  }
  if (!VALID_CALL_OUTCOMES.includes(callOutcome)) {
    throw new HttpsError("invalid-argument", `Invalid callOutcome. Must be one of: ${VALID_CALL_OUTCOMES.join(', ')}`);
  }

  const enquiryRef = db.collection('enquiries').doc(leadId);
  const enquirySnap = await enquiryRef.get();
  if (!enquirySnap.exists) {
    throw new HttpsError("not-found", "Enquiry not found.");
  }

  const lead = enquirySnap.data();

  // Telecaller isolation check
  if (callerRole === 'telecaller' && lead.assignedTo !== callerUid && lead.assignedTelecallerId !== callerUid) {
    throw new HttpsError("permission-denied", "Unauthorized. You can only record calls on leads assigned to you.");
  }

  const now = admin.firestore.Timestamp.now();
  const callerName = request.auth.token?.name || callerRole;

  // Derive new lead status
  let newStatus = lead.status || lead.leadStatus || 'Contacted';
  if (callOutcome === 'Admission Confirmed') {
    newStatus = 'Converted';
  } else if (callOutcome === 'Visit Scheduled') {
    newStatus = 'Visited';
  } else if (callOutcome === 'Interested') {
    newStatus = 'Interested';
  } else if (callOutcome === 'Not Interested') {
    newStatus = 'Not Interested';
  } else if (callOutcome === 'Call Back Requested' || nextFollowUpRequired) {
    newStatus = 'Follow-up';
  } else if (newStatus === 'New' || newStatus === 'Assigned') {
    newStatus = 'Contacted';
  }

  // 1. Create call record
  const callRecordRef = db.collection('call_records').doc();
  const callRecordData = {
    callId: callRecordRef.id,
    leadId,
    leadNumber: lead.leadNumber || leadId,
    parentName: lead.parentName || '',
    studentName: lead.studentName || '',
    parentMobile: lead.normalizedMobile || lead.mobile || '',
    telecallerId: callerUid,
    telecallerName: callerName,
    callOutcome,
    callDurationSeconds: Math.max(0, Number(callDurationSeconds) || 0),
    interestLevel: VALID_INTEREST_LEVELS.includes(interestLevel) ? interestLevel : 'Medium',
    notes: sanitizeString(notes, 2000),
    parentResponse: sanitizeString(parentResponse, 2000),
    nextFollowUpRequired: !!nextFollowUpRequired,
    callTimestamp: now,
    createdAt: now,
    updatedAt: now
  };
  await callRecordRef.set(callRecordData);

  // 2. Schedule follow-up if required
  let followUpId = null;
  let scheduledAtIso = null;
  if (nextFollowUpRequired && nextFollowUpDate) {
    const timeStr = nextFollowUpTime || '10:00';
    scheduledAtIso = `${nextFollowUpDate}T${timeStr}:00+05:30`;
    const scheduledMillis = Date.parse(scheduledAtIso);
    if (isNaN(scheduledMillis) || scheduledMillis <= Date.now()) {
      throw new HttpsError("invalid-argument", "Follow-up date and time must be in the future.");
    }

    const followUpRef = db.collection('follow_ups').doc();
    followUpId = followUpRef.id;
    await followUpRef.set({
      followUpId,
      leadId,
      leadNumber: lead.leadNumber || leadId,
      parentName: lead.parentName || '',
      studentName: lead.studentName || '',
      mobileNumber: lead.normalizedMobile || lead.mobile || '',
      admissionClass: lead.admissionClass || '',
      academicYear: lead.academicYear || '',
      assignedTo: lead.assignedTo || callerUid,
      assignedTelecallerName: lead.assignedTelecallerName || callerName,
      createdBy: callerUid,
      scheduledAt: scheduledAtIso,
      scheduledDate: nextFollowUpDate,
      scheduledTime: timeStr,
      timezone: 'Asia/Kolkata',
      priority: VALID_PRIORITIES.includes(followUpPriority) ? followUpPriority : 'Medium',
      status: 'Scheduled',
      notes: sanitizeString(notes, 1000) || `Follow-up following call outcome: ${callOutcome}`,
      reminderSettings: {
        oneDayBefore: true,
        oneHourBefore: true,
        atTime: true,
        overdue: true
      },
      reminderHistory: [],
      createdAt: now,
      updatedAt: now
    });
  }

  // 3. Update enquiry document
  const updatePayload = {
    lastContactedAt: now,
    lastCallOutcome: callOutcome,
    status: newStatus,
    leadStatus: newStatus,
    updatedAt: now
  };
  if (scheduledAtIso) {
    updatePayload.nextFollowupAt = scheduledAtIso;
    updatePayload.nextFollowUp = nextFollowUpDate;
  }
  await enquiryRef.update(updatePayload);

  // 4. Log activity
  await db.collection('lead_activities').add({
    leadId,
    leadNumber: lead.leadNumber || leadId,
    activityType: 'Call Attempt',
    description: `Call recorded by ${callerName}: Outcome "${callOutcome}", Interest: "${interestLevel}". ${notes ? `Notes: ${notes}` : ''}`,
    previousValue: lead.status || lead.leadStatus || 'New',
    newValue: newStatus,
    performedBy: callerUid,
    performedByRole: callerRole,
    createdAt: now
  });

  // 5. Update telecaller daily stats
  const todayStr = new Date().toISOString().split('T')[0];
  const statRef = db.collection('telecaller_daily_stats').doc(`${callerUid}_${todayStr}`);
  const statSnap = await statRef.get();
  const isConnected = ['Connected', 'Interested', 'Admission Confirmed', 'Visit Scheduled'].includes(callOutcome);
  const isConverted = callOutcome === 'Admission Confirmed';

  if (!statSnap.exists) {
    await statRef.set({
      telecallerId: callerUid,
      telecallerName: callerName,
      date: todayStr,
      totalCalls: 1,
      connectedCalls: isConnected ? 1 : 0,
      completedFollowUps: 0,
      overdueFollowUps: 0,
      convertedLeads: isConverted ? 1 : 0,
      createdAt: now,
      updatedAt: now
    });
  } else {
    await statRef.update({
      totalCalls: admin.firestore.FieldValue.increment(1),
      connectedCalls: isConnected ? admin.firestore.FieldValue.increment(1) : admin.firestore.FieldValue.increment(0),
      convertedLeads: isConverted ? admin.firestore.FieldValue.increment(1) : admin.firestore.FieldValue.increment(0),
      updatedAt: now
    });
  }

  await recordAuditLog(callerUid, callerRole, "CALL_RECORDED", leadId, {
    callOutcome,
    callId: callRecordRef.id,
    newStatus
  });

  return {
    success: true,
    callId: callRecordRef.id,
    followUpId,
    leadStatus: newStatus
  };
});

/**
 * 15. Schedule Follow-Up (Telecaller & Admin)
 */
exports.scheduleFollowUp = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Authentication required.");
  }
  const callerUid = request.auth.uid;
  const callerRole = request.auth.token?.role || 'telecaller';
  const data = request.data || {};

  const {
    leadId,
    scheduledDate,
    scheduledTime = '10:00',
    priority = 'Medium',
    notes = '',
    reminderSettings = {}
  } = data;

  if (!leadId || !scheduledDate) {
    throw new HttpsError("invalid-argument", "leadId and scheduledDate are required.");
  }

  const scheduledAtIso = `${scheduledDate}T${scheduledTime}:00+05:30`;
  const scheduledMillis = Date.parse(scheduledAtIso);
  if (isNaN(scheduledMillis) || scheduledMillis <= Date.now()) {
    throw new HttpsError("invalid-argument", "Scheduled follow-up date and time must be in the future.");
  }

  const enquiryRef = db.collection('enquiries').doc(leadId);
  const enquirySnap = await enquiryRef.get();
  if (!enquirySnap.exists) {
    throw new HttpsError("not-found", "Enquiry not found.");
  }
  const lead = enquirySnap.data();

  if (callerRole === 'telecaller' && lead.assignedTo !== callerUid && lead.assignedTelecallerId !== callerUid) {
    throw new HttpsError("permission-denied", "Unauthorized. You can only schedule follow-ups for leads assigned to you.");
  }

  const now = admin.firestore.Timestamp.now();
  const callerName = request.auth.token?.name || callerRole;

  const followUpRef = db.collection('follow_ups').doc();
  const followUpId = followUpRef.id;

  await followUpRef.set({
    followUpId,
    leadId,
    leadNumber: lead.leadNumber || leadId,
    parentName: lead.parentName || '',
    studentName: lead.studentName || '',
    mobileNumber: lead.normalizedMobile || lead.mobile || '',
    admissionClass: lead.admissionClass || '',
    academicYear: lead.academicYear || '',
    assignedTo: lead.assignedTo || callerUid,
    assignedTelecallerName: lead.assignedTelecallerName || callerName,
    createdBy: callerUid,
    scheduledAt: scheduledAtIso,
    scheduledDate,
    scheduledTime,
    timezone: 'Asia/Kolkata',
    priority: VALID_PRIORITIES.includes(priority) ? priority : 'Medium',
    status: 'Scheduled',
    notes: sanitizeString(notes, 1000),
    reminderSettings: {
      oneDayBefore: reminderSettings.oneDayBefore !== false,
      oneHourBefore: reminderSettings.oneHourBefore !== false,
      atTime: reminderSettings.atTime !== false,
      overdue: reminderSettings.overdue !== false
    },
    reminderHistory: [],
    createdAt: now,
    updatedAt: now
  });

  await enquiryRef.update({
    nextFollowupAt: scheduledAtIso,
    nextFollowUp: scheduledDate,
    status: lead.status === 'New' || lead.status === 'Assigned' ? 'Follow-up' : lead.status,
    leadStatus: lead.leadStatus === 'New' || lead.leadStatus === 'Assigned' ? 'Follow-up' : lead.leadStatus,
    updatedAt: now
  });

  await db.collection('lead_activities').add({
    leadId,
    leadNumber: lead.leadNumber || leadId,
    activityType: 'Follow-up Scheduled',
    description: `Follow-up scheduled by ${callerName} for ${scheduledDate} at ${scheduledTime} (${priority} priority). Notes: ${notes || 'N/A'}`,
    previousValue: lead.nextFollowupAt || 'None',
    newValue: scheduledAtIso,
    performedBy: callerUid,
    performedByRole: callerRole,
    createdAt: now
  });

  return {
    success: true,
    followUpId,
    scheduledAt: scheduledAtIso
  };
});

/**
 * 16. Reschedule Follow-Up (Records History)
 */
exports.rescheduleFollowUp = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Authentication required.");
  }
  const callerUid = request.auth.uid;
  const callerRole = request.auth.token?.role || 'telecaller';
  const data = request.data || {};

  const {
    followUpId,
    newScheduledDate,
    newScheduledTime = '10:00',
    newPriority,
    reason = ''
  } = data;

  if (!followUpId || !newScheduledDate) {
    throw new HttpsError("invalid-argument", "followUpId and newScheduledDate are required.");
  }

  const newScheduledAtIso = `${newScheduledDate}T${newScheduledTime}:00+05:30`;
  const newMillis = Date.parse(newScheduledAtIso);
  if (isNaN(newMillis) || newMillis <= Date.now()) {
    throw new HttpsError("invalid-argument", "New follow-up schedule must be in the future.");
  }

  const followUpRef = db.collection('follow_ups').doc(followUpId);
  const followUpSnap = await followUpRef.get();
  if (!followUpSnap.exists) {
    throw new HttpsError("not-found", "Follow-up record not found.");
  }
  const followUp = followUpSnap.data();

  if (callerRole === 'telecaller' && followUp.assignedTo !== callerUid) {
    throw new HttpsError("permission-denied", "Unauthorized. You can only reschedule your own assigned follow-ups.");
  }

  const now = admin.firestore.Timestamp.now();
  const callerName = request.auth.token?.name || callerRole;

  // 1. Record in follow_up_history (immutable)
  await db.collection('follow_up_history').add({
    followUpId,
    leadId: followUp.leadId,
    previousScheduledAt: followUp.scheduledAt,
    newScheduledAt: newScheduledAtIso,
    previousStatus: followUp.status,
    newStatus: 'Rescheduled',
    changedBy: callerUid,
    changedByName: callerName,
    changeReason: sanitizeString(reason, 500) || 'Follow-up rescheduled by user request.',
    createdAt: now
  });

  // 2. Update follow_ups doc
  const updateData = {
    scheduledAt: newScheduledAtIso,
    scheduledDate: newScheduledDate,
    scheduledTime: newScheduledTime,
    status: 'Rescheduled',
    // Reset reminders for new schedule
    reminderHistory: [],
    updatedAt: now
  };
  if (newPriority && VALID_PRIORITIES.includes(newPriority)) {
    updateData.priority = newPriority;
  }
  await followUpRef.update(updateData);

  // 3. Update enquiry document
  await db.collection('enquiries').doc(followUp.leadId).update({
    nextFollowupAt: newScheduledAtIso,
    nextFollowUp: newScheduledDate,
    updatedAt: now
  });

  // 4. Log to lead_activities
  await db.collection('lead_activities').add({
    leadId: followUp.leadId,
    leadNumber: followUp.leadNumber || followUp.leadId,
    activityType: 'Follow-up Rescheduled',
    description: `Follow-up rescheduled by ${callerName} from ${followUp.scheduledDate} to ${newScheduledDate} at ${newScheduledTime}. Reason: ${reason || 'N/A'}`,
    previousValue: followUp.scheduledAt,
    newValue: newScheduledAtIso,
    performedBy: callerUid,
    performedByRole: callerRole,
    createdAt: now
  });

  return {
    success: true,
    followUpId,
    newScheduledAt: newScheduledAtIso
  };
});

/**
 * 17. Complete Follow-Up (Telecaller & Admin)
 */
exports.completeFollowUp = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Authentication required.");
  }
  const callerUid = request.auth.uid;
  const callerRole = request.auth.token?.role || 'telecaller';
  const data = request.data || {};

  const { followUpId, completionNotes = '', leadOutcome } = data;
  if (!followUpId) {
    throw new HttpsError("invalid-argument", "followUpId is required.");
  }

  const followUpRef = db.collection('follow_ups').doc(followUpId);
  const followUpSnap = await followUpRef.get();
  if (!followUpSnap.exists) {
    throw new HttpsError("not-found", "Follow-up record not found.");
  }
  const followUp = followUpSnap.data();

  if (callerRole === 'telecaller' && followUp.assignedTo !== callerUid) {
    throw new HttpsError("permission-denied", "Unauthorized. You can only complete your own assigned follow-ups.");
  }

  const now = admin.firestore.Timestamp.now();
  const callerName = request.auth.token?.name || callerRole;

  await followUpRef.update({
    status: 'Completed',
    completedAt: now,
    completedBy: callerUid,
    completedByName: callerName,
    completionNotes: sanitizeString(completionNotes, 1000),
    updatedAt: now
  });

  // Update enquiry nextFollowupAt if it matched this follow-up
  const enquiryRef = db.collection('enquiries').doc(followUp.leadId);
  const enquirySnap = await enquiryRef.get();
  if (enquirySnap.exists) {
    const leadData = enquirySnap.data();
    const updateEnquiry = { updatedAt: now };
    if (leadData.nextFollowupAt === followUp.scheduledAt) {
      updateEnquiry.nextFollowupAt = null;
      updateEnquiry.nextFollowUp = null;
    }
    if (leadOutcome && VALID_CALL_OUTCOMES.includes(leadOutcome)) {
      if (leadOutcome === 'Admission Confirmed') updateEnquiry.status = 'Converted';
      else if (leadOutcome === 'Visit Scheduled') updateEnquiry.status = 'Visited';
      else if (leadOutcome === 'Interested') updateEnquiry.status = 'Interested';
      else if (leadOutcome === 'Not Interested') updateEnquiry.status = 'Not Interested';
    }
    await enquiryRef.update(updateEnquiry);
  }

  // Update telecaller daily stats
  const todayStr = new Date().toISOString().split('T')[0];
  const statRef = db.collection('telecaller_daily_stats').doc(`${followUp.assignedTo}_${todayStr}`);
  const statSnap = await statRef.get();
  if (statSnap.exists) {
    await statRef.update({
      completedFollowUps: admin.firestore.FieldValue.increment(1),
      updatedAt: now
    });
  } else {
    await statRef.set({
      telecallerId: followUp.assignedTo,
      telecallerName: followUp.assignedTelecallerName || callerName,
      date: todayStr,
      totalCalls: 0,
      connectedCalls: 0,
      completedFollowUps: 1,
      overdueFollowUps: 0,
      convertedLeads: 0,
      createdAt: now,
      updatedAt: now
    });
  }

  // Log activity
  await db.collection('lead_activities').add({
    leadId: followUp.leadId,
    leadNumber: followUp.leadNumber || followUp.leadId,
    activityType: 'Follow-up Completed',
    description: `Follow-up completed by ${callerName}. Notes: ${completionNotes || 'N/A'}`,
    previousValue: followUp.status,
    newValue: 'Completed',
    performedBy: callerUid,
    performedByRole: callerRole,
    createdAt: now
  });

  return {
    success: true,
    followUpId,
    status: 'Completed'
  };
});

/**
 * 18. Check & Trigger Follow-Up Reminders (Automated & Callable)
 * Checks follow-ups due in 1 day, 1 hour, at time, and overdue.
 * Prevents duplicate reminders via reminderHistory tags.
 */
exports.checkFollowUpReminders = onCall(async (request) => {
  const callerRole = request.auth?.token?.role;
  // Allow admins or internal triggers
  const nowMs = Date.now();
  const now = admin.firestore.Timestamp.now();

  const snap = await db.collection('follow_ups')
    .where('status', 'in', ['Scheduled', 'Due', 'Rescheduled', 'Overdue'])
    .get();

  const reminderResults = {
    evaluated: snap.size,
    remindersSent: 0,
    overdueUpdated: 0,
    skipped: 0
  };

  for (const docSnap of snap.docs) {
    const f = docSnap.data();
    const scheduledMs = Date.parse(f.scheduledAt);
    if (isNaN(scheduledMs)) continue;

    const diffMs = scheduledMs - nowMs;
    const history = Array.isArray(f.reminderHistory) ? f.reminderHistory : [];
    const settings = f.reminderSettings || { oneDayBefore: true, oneHourBefore: true, atTime: true, overdue: true };

    const tagsToAdd = [];
    let notifTitle = null;
    let notifMsg = null;
    let notifType = null;

    // Check Overdue: scheduledMs in the past by > 15 mins
    if (diffMs < -15 * 60 * 1000 && !history.includes('overdue') && settings.overdue) {
      tagsToAdd.push('overdue');
      notifTitle = 'थकबाकी फॉलो-अप सूचना (Overdue Follow-up)';
      notifMsg = `पालकांशी ठरलेली चर्चा वेळ उलटून गेली आहे (Lead #${f.leadNumber || 'N/A'}). कृपया त्वरित संपर्क साधा.`;
      notifType = 'reminder_overdue';

      // Update status to Overdue if not already completed
      await docSnap.ref.update({ status: 'Overdue', updatedAt: now });
      reminderResults.overdueUpdated++;
    }
    // Check At Time: within -15 to +15 minutes
    else if (Math.abs(diffMs) <= 15 * 60 * 1000 && !history.includes('at_time') && settings.atTime) {
      tagsToAdd.push('at_time');
      notifTitle = 'फॉलो-अप वेळ झाली आहे (Follow-up Due Now)';
      notifMsg = `Lead #${f.leadNumber || 'N/A'} साठी आज ${f.scheduledTime || ''} वाजता ठरलेला फॉलो-अप त्वरित सुरू करा.`;
      notifType = 'reminder_at_time';

      await docSnap.ref.update({ status: 'Due', updatedAt: now });
    }
    // Check 1 Hour Before: diff between 45 mins and 75 mins
    else if (diffMs > 0 && diffMs <= 75 * 60 * 1000 && diffMs >= 45 * 60 * 1000 && !history.includes('1_hour_before') && settings.oneHourBefore) {
      tagsToAdd.push('1_hour_before');
      notifTitle = '१ तासात फॉलो-अप (Follow-up in 1 Hour)';
      notifMsg = `Lead #${f.leadNumber || 'N/A'} साठी १ तासात फॉलो-अप नियोजित आहे (${f.scheduledTime || ''}).`;
      notifType = 'reminder_1_hour';
    }
    // Check 1 Day Before: diff between 23 hrs and 25 hrs
    else if (diffMs > 0 && diffMs <= 25 * 3600 * 1000 && diffMs >= 23 * 3600 * 1000 && !history.includes('1_day_before') && settings.oneDayBefore) {
      tagsToAdd.push('1_day_before');
      notifTitle = 'उद्याचा फॉलो-अप (Follow-up Tomorrow)';
      notifMsg = `Lead #${f.leadNumber || 'N/A'} साठी उद्या ${f.scheduledTime || ''} वाजता फॉलो-अप नियोजित आहे.`;
      notifType = 'reminder_1_day';
    }

    if (tagsToAdd.length > 0 && notifTitle && f.assignedTo) {
      // 1. Create in-app notification
      await db.collection('notifications').add({
        recipientId: f.assignedTo,
        recipientRole: 'telecaller',
        title: notifTitle,
        message: notifMsg,
        category: 'followup',
        leadId: f.leadId,
        followUpId: docSnap.id,
        read: false,
        createdAt: now
      });

      // 2. Log in notification_logs
      await db.collection('notification_logs').add({
        recipientId: f.assignedTo,
        followUpId: docSnap.id,
        leadId: f.leadId,
        notificationType: notifType,
        scheduledAt: f.scheduledAt,
        sentAt: now,
        deliveryStatus: 'sent',
        retryCount: 0,
        createdAt: now
      });

      // 3. Atomically add tag to reminderHistory to prevent duplicate
      await docSnap.ref.update({
        reminderHistory: admin.firestore.FieldValue.arrayUnion(...tagsToAdd),
        updatedAt: now
      });

      reminderResults.remindersSent++;
    } else {
      reminderResults.skipped++;
    }
  }

  return {
    success: true,
    ...reminderResults,
    timestamp: new Date().toISOString()
  };
});

/**
 * 19. Telecaller Performance Aggregator (Admin & Super Admin)
 */
exports.getTelecallerPerformance = onCall(async (request) => {
  verifyAdmin(request.auth);

  const telecallersSnap = await db.collection('users')
    .where('role', '==', 'telecaller')
    .get();

  const enquiriesSnap = await db.collection('enquiries').get();
  const callsSnap = await db.collection('call_records').get();
  const followUpsSnap = await db.collection('follow_ups').get();

  const performanceList = [];

  telecallersSnap.forEach(tDoc => {
    const t = tDoc.data();
    const uid = tDoc.id;

    // 1. Filter Leads
    const assignedLeads = [];
    enquiriesSnap.forEach(eDoc => {
      const e = eDoc.data();
      if (e.assignedTo === uid || e.assignedTelecallerId === uid) {
        assignedLeads.push(e);
      }
    });

    // 2. Filter Calls
    const calls = [];
    callsSnap.forEach(cDoc => {
      const c = cDoc.data();
      if (c.telecallerId === uid) {
        calls.push(c);
      }
    });

    // 3. Filter Follow-ups
    const followUps = [];
    followUpsSnap.forEach(fDoc => {
      const f = fDoc.data();
      if (f.assignedTo === uid) {
        followUps.push(f);
      }
    });

    const callsMade = calls.length;
    const connectedCalls = calls.filter(c => ['Connected', 'Interested', 'Admission Confirmed', 'Visit Scheduled'].includes(c.callOutcome)).length;
    const interestedLeads = assignedLeads.filter(l => l.status === 'Interested' || l.leadStatus === 'Interested').length;
    const convertedLeads = assignedLeads.filter(l => l.status === 'Converted' || l.leadStatus === 'Converted').length;

    const completedFollowUps = followUps.filter(f => f.status === 'Completed').length;
    const overdueFollowUps = followUps.filter(f => f.status === 'Overdue' || (f.status !== 'Completed' && Date.parse(f.scheduledAt) < Date.now())).length;
    const pendingFollowUps = followUps.filter(f => f.status === 'Scheduled' || f.status === 'Due' || f.status === 'Rescheduled').length;

    // Conversion rate: Converted Leads / Eligible Assigned Leads * 100
    const conversionRate = assignedLeads.length > 0
      ? Math.round((convertedLeads / assignedLeads.length) * 1000) / 10
      : 0;

    // Follow-up completion rate: Completed / (Completed + Overdue) * 100
    const dueTotal = completedFollowUps + overdueFollowUps;
    const followUpCompletionRate = dueTotal > 0
      ? Math.round((completedFollowUps / dueTotal) * 1000) / 10
      : (completedFollowUps > 0 ? 100 : 0);

    performanceList.push({
      telecallerId: uid,
      telecallerName: t.fullName || t.displayName || 'Telecaller',
      email: t.email || '',
      phone: t.phone || '',
      status: t.status || 'active',
      assignedLeadsCount: assignedLeads.length,
      callsMade,
      connectedCalls,
      interestedLeads,
      convertedLeads,
      completedFollowUps,
      pendingFollowUps,
      overdueFollowUps,
      conversionRate,
      followUpCompletionRate
    });
  });

  // Sort by convertedLeads DESC, then conversionRate DESC
  performanceList.sort((a, b) => b.convertedLeads - a.convertedLeads || b.conversionRate - a.conversionRate);

  return {
    success: true,
    telecallerCount: performanceList.length,
    performance: performanceList,
    generatedAt: new Date().toISOString()
  };
});

// ===============================================================
// PHASE 7: CAMPUS VISIT SCHEDULING, VISIT DESK & ADMISSION WORKFLOW
// ===============================================================

/**
 * 1. Submit Campus Visit Request (Public Website Form)
 */
exports.submitCampusVisitRequest = onCall(async (request) => {
  const data = request.data || {};
  const {
    parentName,
    mobileNumber,
    whatsappNumber,
    email,
    studentName,
    currentClass,
    applyingClass,
    academicYear = '2026-2027',
    requestedDate,
    timeSlot,
    numberOfVisitors = 2,
    purpose = 'School Admission Enquiry',
    additionalMessage = ''
  } = data;

  if (!parentName || !parentName.trim()) {
    throw new HttpsError('invalid-argument', 'Parent full name is required.');
  }
  if (!mobileNumber || !mobileNumber.trim()) {
    throw new HttpsError('invalid-argument', 'Mobile number is required.');
  }
  if (!studentName || !studentName.trim()) {
    throw new HttpsError('invalid-argument', 'Student full name is required.');
  }
  if (!applyingClass || !applyingClass.trim()) {
    throw new HttpsError('invalid-argument', 'Applying class is required.');
  }
  if (!requestedDate || !timeSlot) {
    throw new HttpsError('invalid-argument', 'Preferred visit date and time slot are required.');
  }

  // Normalize mobile
  const cleanMobile = mobileNumber.replace(/\D/g, '').slice(-10);
  if (cleanMobile.length !== 10) {
    throw new HttpsError('invalid-argument', 'Valid 10-digit mobile number required.');
  }

  // Prevent past dates
  const todayStr = new Date().toISOString().split('T')[0];
  if (requestedDate < todayStr) {
    throw new HttpsError('invalid-argument', 'Cannot book a visit for past dates.');
  }

  // Concurrency-safe Visit Number & Slot Reservation via Transaction
  const visitRef = db.collection('campus_visits').doc();
  const slotResId = `${requestedDate}_${timeSlot.replace(/\s+/g, '')}`;
  const slotRef = db.collection('visit_slot_reservations').doc(slotResId);

  let visitNumber = '';
  await db.runTransaction(async (transaction) => {
    // 1. Check slot reservation capacity
    const slotDoc = await transaction.get(slotRef);
    const maxCapacity = 5;
    const requestedVisitors = parseInt(numberOfVisitors, 10) || 1;
    let currentReserved = 0;

    if (slotDoc.exists) {
      currentReserved = slotDoc.data().reservedCount || 0;
    }

    if (currentReserved + requestedVisitors > maxCapacity) {
      throw new HttpsError('resource-exhausted', `Slot ${timeSlot} on ${requestedDate} is fully booked.`);
    }

    // 2. Generate Visit Number
    const currentYear = new Date().getFullYear();
    const prefix = `VR-${currentYear}-`;
    const counterDocRef = db.collection('counters').doc(`visits_${currentYear}`);
    const counterDoc = await transaction.get(counterDocRef);

    let nextSeq = 1;
    if (counterDoc.exists) {
      nextSeq = (counterDoc.data().currentSequence || 0) + 1;
    }
    transaction.set(counterDocRef, { currentSequence: nextSeq }, { merge: true });
    visitNumber = `${prefix}${String(nextSeq).padStart(6, '0')}`;

    // 3. Reserve slot
    transaction.set(slotRef, {
      slotId: slotResId,
      scheduledDate: requestedDate,
      timeSlot,
      capacity: maxCapacity,
      reservedCount: currentReserved + requestedVisitors,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    // 4. Create Campus Visit Record
    transaction.set(visitRef, {
      visitId: visitRef.id,
      visitNumber,
      parentName: parentName.trim(),
      mobileNumber: cleanMobile,
      whatsappNumber: whatsappNumber ? whatsappNumber.replace(/\D/g, '').slice(-10) : cleanMobile,
      email: (email || '').trim().toLowerCase(),
      studentName: studentName.trim(),
      currentClass: (currentClass || '').trim(),
      applyingClass: applyingClass.trim(),
      academicYear: academicYear.trim(),
      requestedDate,
      timeSlot,
      timezone: 'Asia/Kolkata',
      durationMinutes: 30,
      numberOfVisitors: requestedVisitors,
      purpose,
      status: 'Pending Approval',
      assignedStaffId: null,
      assignedStaffName: null,
      createdBy: 'PUBLIC_WEBSITE',
      creatorRole: 'public',
      internalNotes: additionalMessage || '',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    // 5. Notify Administration
    const notifRef = db.collection('notifications').doc();
    transaction.set(notifRef, {
      recipientId: 'ADMIN',
      title: 'नवीन शाळा भेट नोंदणी (Campus Visit Request)',
      message: `${parentName} (${studentName} - ${applyingClass}) यांनी ${requestedDate} (${timeSlot}) साठी भेट मागितली आहे.`,
      category: 'campus_visit',
      visitId: visitRef.id,
      visitNumber,
      read: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
  });

  return {
    success: true,
    visitId: visitRef.id,
    visitNumber,
    message: 'Thank you! Your campus visit request has been scheduled successfully.'
  };
});

/**
 * 2. Schedule Campus Visit by Telecaller (for Assigned Lead)
 */
exports.scheduleTelecallerVisit = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }
  const callerUid = request.auth.uid;
  const callerRole = request.auth.token.role;

  const {
    leadId,
    requestedDate,
    timeSlot,
    numberOfVisitors = 2,
    purpose = 'School Admission Enquiry',
    internalNotes = ''
  } = request.data || {};

  if (!leadId) {
    throw new HttpsError('invalid-argument', 'Lead ID is required.');
  }

  // Verify lead and telecaller authorization
  const leadDoc = await db.collection('enquiries').doc(leadId).get();
  if (!leadDoc.exists) {
    throw new HttpsError('not-found', 'Lead record not found.');
  }
  const leadData = leadDoc.data();

  // If telecaller, verify assignment
  if (callerRole === 'telecaller' && leadData.assignedTo !== callerUid && leadData.assignedTelecallerId !== callerUid) {
    throw new HttpsError('permission-denied', 'You can only schedule visits for leads currently assigned to you.');
  }

  const visitRef = db.collection('campus_visits').doc();
  const currentYear = new Date().getFullYear();
  const prefix = `VR-${currentYear}-`;

  let visitNumber = '';
  await db.runTransaction(async (transaction) => {
    const counterDocRef = db.collection('counters').doc(`visits_${currentYear}`);
    const counterDoc = await transaction.get(counterDocRef);
    let nextSeq = 1;
    if (counterDoc.exists) {
      nextSeq = (counterDoc.data().currentSequence || 0) + 1;
    }
    transaction.set(counterDocRef, { currentSequence: nextSeq }, { merge: true });
    visitNumber = `${prefix}${String(nextSeq).padStart(6, '0')}`;

    transaction.set(visitRef, {
      visitId: visitRef.id,
      visitNumber,
      leadId,
      leadNumber: leadData.leadNumber || null,
      parentName: leadData.parentName || '',
      mobileNumber: leadData.normalizedMobile || leadData.mobile || '',
      whatsappNumber: leadData.whatsappNumber || '',
      email: leadData.email || '',
      studentName: leadData.studentName || '',
      currentClass: leadData.currentClass || '',
      applyingClass: leadData.admissionClass || '',
      academicYear: leadData.academicYear || '2026-2027',
      requestedDate,
      timeSlot,
      timezone: 'Asia/Kolkata',
      durationMinutes: 30,
      numberOfVisitors: parseInt(numberOfVisitors, 10) || 1,
      purpose,
      status: 'Pending Approval',
      createdBy: callerUid,
      creatorRole: callerRole,
      internalNotes: internalNotes || '',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    // Update lead status to School Visit Planned
    transaction.update(db.collection('enquiries').doc(leadId), {
      status: 'School Visit Planned',
      leadStatus: 'School Visit Planned',
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    // Record timeline entry
    const actRef = db.collection('lead_activities').doc();
    transaction.set(actRef, {
      leadId,
      leadNumber: leadData.leadNumber || null,
      activityType: 'Campus Visit Scheduled',
      description: `Campus visit ${visitNumber} scheduled for ${requestedDate} (${timeSlot})`,
      performedBy: callerUid,
      performedByRole: callerRole,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
  });

  return {
    success: true,
    visitId: visitRef.id,
    visitNumber
  };
});

/**
 * 3. Update Campus Visit Status (Admin Approve, Reject, Reschedule, Cancel, Staff Assign)
 */
exports.updateCampusVisit = onCall(async (request) => {
  verifyAdmin(request.auth);
  const { visitId, action, reason, assignedStaffId, assignedStaffName, newDate, newSlot } = request.data || {};

  if (!visitId || !action) {
    throw new HttpsError('invalid-argument', 'Visit ID and action are required.');
  }

  const visitRef = db.collection('campus_visits').doc(visitId);
  const visitDoc = await visitRef.get();
  if (!visitDoc.exists) {
    throw new HttpsError('not-found', 'Visit not found.');
  }

  const updateFields = {
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  };

  if (action === 'approve') {
    updateFields.status = 'Confirmed';
    updateFields.approvedBy = request.auth.token.email || 'Admin';
    if (assignedStaffId) {
      updateFields.assignedStaffId = assignedStaffId;
      updateFields.assignedStaffName = assignedStaffName || '';
    }
  } else if (action === 'reject') {
    updateFields.status = 'Rejected';
    updateFields.approvalReason = reason || 'Rejected by Admin';
  } else if (action === 'reschedule') {
    if (!newDate || !newSlot) {
      throw new HttpsError('invalid-argument', 'New date and time slot required.');
    }
    updateFields.status = 'Rescheduled';
    updateFields.requestedDate = newDate;
    updateFields.timeSlot = newSlot;
    updateFields.approvalReason = reason || 'Rescheduled by Admin';
  } else if (action === 'cancel') {
    updateFields.status = 'Cancelled';
    updateFields.approvalReason = reason || 'Cancelled by Admin';
  } else if (action === 'assign_staff') {
    updateFields.assignedStaffId = assignedStaffId;
    updateFields.assignedStaffName = assignedStaffName || '';
  }

  await visitRef.update(updateFields);
  await recordAuditLog(request.auth.uid, request.auth.token.role, `CAMPUS_VISIT_${action.toUpperCase()}`, null, { visitId, ...updateFields });

  return { success: true, updated: updateFields };
});

/**
 * 4. Visit Desk Check-In & Check-Out Operations
 */
exports.checkInCampusVisit = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Authentication required.');
  const { visitId, notes } = request.data || {};
  if (!visitId) throw new HttpsError('invalid-argument', 'Visit ID required.');

  const visitRef = db.collection('campus_visits').doc(visitId);
  await visitRef.update({
    status: 'Checked In',
    checkedInAt: admin.firestore.FieldValue.serverTimestamp(),
    checkedInBy: request.auth.uid,
    internalNotes: notes ? admin.firestore.FieldValue.arrayUnion(`[Check-in Note]: ${notes}`) : undefined,
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  });

  return { success: true };
});

exports.checkOutCampusVisit = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Authentication required.');
  const { visitId, completionNotes } = request.data || {};
  if (!visitId) throw new HttpsError('invalid-argument', 'Visit ID required.');

  const visitRef = db.collection('campus_visits').doc(visitId);
  await visitRef.update({
    status: 'Completed',
    checkedOutAt: admin.firestore.FieldValue.serverTimestamp(),
    checkedOutBy: request.auth.uid,
    internalNotes: completionNotes ? admin.firestore.FieldValue.arrayUnion(`[Completion Note]: ${completionNotes}`) : undefined,
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  });

  return { success: true };
});

/**
 * 5. Submit Campus Visit Feedback
 */
exports.submitCampusVisitFeedback = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Authentication required.');
  const {
    visitId,
    leadId,
    interestLevel,
    experienceRating = 5,
    facilitiesFeedback = '',
    feeEnquiry = false,
    academicEnquiry = false,
    parentQuestions = '',
    concerns = '',
    nextAction = 'Call Parent',
    recommendedFollowUpAt = null,
    staffRemarks = ''
  } = request.data || {};

  if (!visitId || !interestLevel) {
    throw new HttpsError('invalid-argument', 'Visit ID and Interest Level are required.');
  }

  const feedbackRef = db.collection('visit_feedback').doc();
  const feedbackData = {
    feedbackId: feedbackRef.id,
    visitId,
    leadId: leadId || null,
    interestLevel,
    experienceRating: Number(experienceRating) || 5,
    facilitiesFeedback,
    feeEnquiry: Boolean(feeEnquiry),
    academicEnquiry: Boolean(academicEnquiry),
    parentQuestions,
    concerns,
    nextAction,
    recommendedFollowUpAt: recommendedFollowUpAt || null,
    staffRemarks: staffRemarks.trim(),
    createdBy: request.auth.uid,
    createdAt: admin.firestore.FieldValue.serverTimestamp()
  };

  await feedbackRef.set(feedbackData);

  if (leadId) {
    await db.collection('lead_activities').add({
      leadId,
      activityType: 'Visit Feedback Submitted',
      description: `Visit feedback: Parent Interest - ${interestLevel}, Next Action - ${nextAction}`,
      performedBy: request.auth.uid,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
  }

  return { success: true, feedbackId: feedbackRef.id };
});

/**
 * 6. Update Admission Stage (14-Stage Workflow)
 */
exports.updateAdmissionStage = onCall(async (request) => {
  verifyAdmin(request.auth);
  const { applicationId, newStage, reason } = request.data || {};

  if (!applicationId || !newStage) {
    throw new HttpsError('invalid-argument', 'Application ID and new stage are required.');
  }

  const appRef = db.collection('admission_applications').doc(applicationId);
  const appDoc = await appRef.get();
  if (!appDoc.exists) {
    throw new HttpsError('not-found', 'Admission application not found.');
  }
  const appData = appDoc.data();
  const previousStage = appData.currentStage;

  // Record Stage History
  const historyRef = db.collection('admission_stage_history').doc();
  await historyRef.set({
    historyId: historyRef.id,
    applicationId,
    leadId: appData.leadId || null,
    previousStage,
    newStage,
    changedBy: request.auth.uid,
    changedByRole: request.auth.token.role || 'admin',
    reason: reason || `Stage changed from ${previousStage} to ${newStage}`,
    createdAt: admin.firestore.FieldValue.serverTimestamp()
  });

  const updatedApprovalStatus = newStage === 'Admission Approved' 
    ? 'Approved' 
    : newStage === 'Admission Rejected' 
    ? 'Rejected' 
    : newStage === 'Admission Withdrawn' 
    ? 'Withdrawn' 
    : (appData.approvalStatus || 'Pending');

  await appRef.update({
    currentStage: newStage,
    approvalStatus: updatedApprovalStatus,
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  });

  return { success: true, previousStage, newStage };
});

/**
 * 7. Review Admission Document
 */
exports.reviewAdmissionDocument = onCall(async (request) => {
  verifyAdmin(request.auth);
  const { applicationId, documentType, status, reviewNotes } = request.data || {};

  if (!applicationId || !documentType || !status) {
    throw new HttpsError('invalid-argument', 'Application ID, Document Type, and Status are required.');
  }

  const appRef = db.collection('admission_applications').doc(applicationId);
  const appDoc = await appRef.get();
  if (!appDoc.exists) {
    throw new HttpsError('not-found', 'Application not found.');
  }
  const appData = appDoc.data();

  const updatedDocs = (appData.requiredDocuments || []).map(d => {
    if (d.documentType === documentType) {
      return {
        ...d,
        status,
        reviewNotes: reviewNotes || '',
        reviewedBy: request.auth.uid,
        reviewedAt: new Date().toISOString()
      };
    }
    return d;
  });

  await appRef.update({
    requiredDocuments: updatedDocs,
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  });

  return { success: true, updatedDocuments: updatedDocs };
});

// ===============================================================
// PHASE 9: ADMIN CONTROL, ANNOUNCEMENTS, SETTINGS & AUDIT LOGS
// ===============================================================

/**
 * Broadcast Announcement to staff or telecallers
 */
exports.broadcastAnnouncement = onCall(async (request) => {
  const actorRole = verifyAdmin(request.auth);
  const { title, message, targetAudience = "ALL", priority = "NORMAL" } = request.data || {};

  if (!title || !message) {
    throw new HttpsError("invalid-argument", "Title and message are required.");
  }

  const notifData = {
    title,
    message,
    targetAudience,
    priority,
    category: "announcement",
    senderId: request.auth.uid,
    recipientId: targetAudience === "TELECALLERS" ? "ROLE_TELECALLER" : "ALL",
    read: false,
    createdAt: new Date().toISOString(),
    timestamp: admin.firestore.FieldValue.serverTimestamp()
  };

  const docRef = await db.collection("notifications").add(notifData);

  await recordAuditLog(
    request.auth.uid,
    actorRole,
    "ANNOUNCEMENT_BROADCAST",
    docRef.id,
    { title, targetAudience, priority }
  );

  return { success: true, announcementId: docRef.id };
});

/**
 * Update System Settings
 */
exports.updateSystemSettings = onCall(async (request) => {
  const actorRole = verifyAdmin(request.auth);
  const { settings } = request.data || {};

  if (!settings || typeof settings !== "object") {
    throw new HttpsError("invalid-argument", "Valid settings object is required.");
  }

  const payload = {
    ...settings,
    updatedBy: request.auth.uid,
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  };

  await db.collection("system_settings").doc("global_config").set(payload, { merge: true });
  await db.collection("website_settings").doc("general").set(payload, { merge: true });

  await recordAuditLog(
    request.auth.uid,
    actorRole,
    "SYSTEM_SETTINGS_UPDATED",
    "global_config",
    { updatedFields: Object.keys(settings) }
  );

  return { success: true, settings: payload };
});

/**
 * Create New Administrator Account (Super Admin only)
 */
exports.createAdminAccount = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Authentication required.");
  }
  if (!isAuthorizedAdminEmail(request.auth.token?.email)) {
    throw new HttpsError("permission-denied", `Unauthorized email. Only ${ALLOWED_ADMIN_EMAIL} can manage admin accounts.`);
  }
  const callerRole = request.auth.token.role;
  if (callerRole !== "super_admin" && callerRole !== "superadmin") {
    throw new HttpsError("permission-denied", "Only Super Admin can create Admin accounts.");
  }

  const { fullName, email, phone, designation, password, role = "admin" } = request.data || {};
  if (!fullName || !email || !password) {
    throw new HttpsError("invalid-argument", "Full name, email, and password are required.");
  }
  if (!isAuthorizedAdminEmail(email)) {
    throw new HttpsError("permission-denied", `Admin accounts are strictly restricted to ${ALLOWED_ADMIN_EMAIL}.`);
  }

  try {
    const userRecord = await admin.auth().createUser({
      email,
      password,
      displayName: fullName,
      emailVerified: true
    });

    await admin.auth().setCustomUserClaims(userRecord.uid, { role: "admin" });

    const now = new Date().toISOString();
    await db.collection("users").doc(userRecord.uid).set({
      uid: userRecord.uid,
      fullName,
      displayName: fullName,
      email,
      phone: phone || "",
      designation: designation || "Administrator",
      role: "admin",
      status: "active",
      createdAt: now,
      updatedAt: now
    });

    await recordAuditLog(
      request.auth.uid,
      callerRole,
      "ADMIN_CREATED",
      userRecord.uid,
      { email, fullName, designation }
    );

    return { success: true, uid: userRecord.uid, message: "Admin account created successfully." };
  } catch (err) {
    console.error("createAdminAccount error:", err);
    throw new HttpsError("internal", err.message);
  }
});

/**
 * Update Admin Profile
 */
exports.updateAdminProfile = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Authentication required.");
  }

  const { fullName, phone, designation, profileImage } = request.data || {};
  const updates = {
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  };
  if (fullName) updates.fullName = fullName;
  if (phone) updates.phone = phone;
  if (designation) updates.designation = designation;
  if (profileImage !== undefined) updates.profileImage = profileImage;

  await db.collection("users").doc(request.auth.uid).set(updates, { merge: true });

  return { success: true };
});

/**
 * Record System Audit Log from Client
 */
exports.recordSystemAuditLog = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Authentication required.");
  }
  const { action, recordId, details, metadata } = request.data || {};
  const callerRole = request.auth.token.role || "staff";

  await recordAuditLog(
    request.auth.uid,
    callerRole,
    action || "CLIENT_ACTION",
    recordId || null,
    { details, ...metadata }
  );

  return { success: true };
});




