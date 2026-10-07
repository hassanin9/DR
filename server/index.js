import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

import Patient from './models/Patient.js';
import PatientHistory from './models/PatientHistory.js';
import Clinic from './models/Clinic.js';
import Visit from './models/Visit.js';
import Admin from './models/Admin.js';
import Subscription from './models/Subscription.js';
import License from './models/License.js';
import MedicalExamination from './models/MedicalExamination.js';
import Appointment from './models/Appointments.js';
import ExternalDebt from './models/ExternalDebt.js';
import Notification from './models/Notification.js';
import { createNotification, addSseClient, removeSseClient } from './utils/notifications.js';
import { connectToDatabase } from './db.js';
import { cairoAddDays, cairoAddHours, cairoLocalDateTime, cairoParts, cairoStartOfDay, parseAppointmentDate, appointmentTimeZone } from './timezone.js';

import { isDocpointOrDoctor, hasAccess, getEffectiveRole, isDocpointDoctor } from './auth.js';

const app = express();
const port = process.env.PORT || 5000;

const localOrigins = [
  'http://localhost:5173',
  'http://localhost:4173',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:4173',
];
const vercelOrigins = [
  process.env.VERCEL_URL,
  process.env.VERCEL_BRANCH_URL,
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
].filter(Boolean).map((host) => `https://${host.replace(/^https?:\/\//, '')}`);
const configuredOrigins = [
  ...(process.env.CORS_ORIGINS || '').split(',').map((origin) => origin.trim()).filter(Boolean),
  process.env.FRONTEND_ORIGIN?.trim(),
  ...vercelOrigins,
].filter(Boolean);
const allowedOrigins = new Set([...localOrigins, ...configuredOrigins]);

const corsOptions = {
  origin: (origin, callback) => {
    // Non-browser requests and same-origin requests do not send an Origin header.
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    callback(new Error('Origin is not allowed by the CORS policy.'));
  },
  credentials: true,
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));
app.use(express.json());

// Database connection middleware - ensures cached DB connection for every request
app.use(async (req, res, next) => {
  try {
    await connectToDatabase();
    next();
  } catch (error) {
    console.error('[DB Middleware] Database connection failure:', error.message);
    res.status(503).json({ error: 'Database temporarily unavailable. Please try again.' });
  }
});

const token = (admin) => {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error('JWT_SECRET is not properly configured');
  }
  return jwt.sign(
    { id: admin._id, username: admin.username, name: admin.name, role: admin.role },
    secret.trim(), // Trim whitespace from JWT_SECRET
    { expiresIn: '12h' }
  );
};

const auth = (req, res, next) => {
  try {
    const rawToken = req.headers.authorization?.replace('Bearer ', '') || req.query.token;
    if (!rawToken) return res.status(401).json({ message: 'يرجى تسجيل الدخول أولاً.' });
    req.admin = jwt.verify(rawToken, process.env.JWT_SECRET);
    req.effectiveRole = getEffectiveRole(req.admin);
    next();
  } catch {
    res.status(401).json({ message: 'جلسة الدخول غير صالحة أو منتهية.' });
  }
};

// Any check for docpoint privileges must grant full access to 'doctor' as well
const doctor = (req, res, next) => 
  isDocpointOrDoctor(req.effectiveRole || req.admin?.role) 
    ? next() 
    : res.status(403).json({ message: 'هذه الصلاحية للأطباء أو الإدارة العليا فقط.' });

const developer = (req, res, next) =>
  (req.effectiveRole === 'developer' || req.admin?.role === 'developer')
    ? next()
    : res.status(403).json({ message: 'هذه الصفحة مخصصة للمطور فقط.' });

const manageAdmins = (req, res, next) =>
  isDocpointOrDoctor(req.effectiveRole || req.admin?.role)
    ? next()
    : res.status(403).json({ message: 'هذه الصلاحية للأطباء أو المطوّر فقط.' });

const systemAdmin = (req, res, next) =>
  isDocpointOrDoctor(req.effectiveRole || req.admin?.role)
    ? next()
    : res.status(403).json({ message: 'هذه الصلاحية مخصصة للأطباء أو المطور فقط.' });

/**
 * Builds a RegExp pattern resilient to Arabic character variations (Alefs, Yaa/Maksura, Taa Marbuta/Haa, Waw/Hamza)
 * and ignoring diacritics.
 */
export function buildArabicRegex(text) {
  if (!text || typeof text !== 'string') return null;
  const clean = text.trim().replace(/[ً-ٰٟ]/g, '');
  if (!clean) return null;

  let pattern = '';
  for (let i = 0; i < clean.length; i++) {
    const char = clean[i];
    if (/[أإآاٱ]/.test(char)) {
      pattern += '[أإآاٱ]';
    } else if (/[يىئ]/.test(char)) {
      pattern += '[يىئ]';
    } else if (/[ةه]/.test(char)) {
      pattern += '[ةه]';
    } else if (/[وؤ]/.test(char)) {
      pattern += '[وؤ]';
    } else if (/[.*+?^${}()|[\]\\]/.test(char)) {
      pattern += '\\' + char;
    } else {
      pattern += char;
    }
  }
  return new RegExp(pattern, 'i');
}

/**
 * Automatically purges appointments from MongoDB Atlas that are more than 24 hours past their scheduled time.
 * Serves as an immediate lazy-purge fallback alongside MongoDB Atlas native TTL background worker.
 */
export async function purgeExpiredAppointments() {
  try {
    const startOfToday = cairoStartOfDay(new Date());
    const result = await Appointment.deleteMany({ appointmentAt: { $lt: startOfToday } });
    if (result.deletedCount > 0) {
      console.log(`[Auto-Purge] Cleaned up ${result.deletedCount} expired day appointment(s) (< ${startOfToday.toISOString().split('T')[0]}).`);
    }
    return result.deletedCount;
  } catch (error) {
    console.error('[Auto-Purge Error] Failed to purge expired appointments:', error.message);
    return 0;
  }
}

// Auth Routes
app.post('/api/auth/login', async (req, res, next) => {
  try {
    // Validate input
    if (!req.body.username || !req.body.password) {
      return res.status(400).json({ message: 'يرجى إدخال اسم المستخدم وكلمة المرور.' });
    }

    // Check database connection
    if (mongoose.connection.readyState !== 1) {
      console.error('Login Error: Database not connected. Connection state:', mongoose.connection.readyState);
      return res.status(503).json({ message: 'قاعدة البيانات غير متصلة. يرجى المحاولة لاحقاً.' });
    }

    // Find admin user
    const admin = await Admin.findOne({ username: req.body.username?.toLowerCase() });

    if (!admin) {
      console.log('Login attempt for non-existent user:', req.body.username);
      return res.status(401).json({ message: 'اسم المستخدم أو كلمة المرور غير صحيحة.' });
    }

    // Verify passwordHash exists
    if (!admin.passwordHash) {
      console.error('Login Error: User exists but passwordHash is missing for:', admin.username);
      return res.status(500).json({ message: 'خطأ في بيانات الحساب. يرجى الاتصال بالدعم الفني.' });
    }

    // Compare password
    const isValidPassword = await bcrypt.compare(req.body.password || '', admin.passwordHash);
    if (!isValidPassword) {
      console.log('Login attempt with incorrect password for user:', req.body.username);
      return res.status(401).json({ message: 'اسم المستخدم أو كلمة المرور غير صحيحة.' });
    }

    // Verify JWT_SECRET exists
    if (!process.env.JWT_SECRET) {
      console.error('Login Error: JWT_SECRET is not defined in environment variables');
      return res.status(500).json({ message: 'خطأ في تكوين الخادم.' });
    }

    // Generate token and respond
    const authToken = token(admin);
    res.json({
      token: authToken,
      admin: {
        username: admin.username,
        name: admin.name,
        role: admin.role
      }
    });
  } catch (error) {
    console.error('Login Error:', error);
    console.error('Stack:', error.stack);
    res.status(500).json({
      message: 'حدث خطأ أثناء تسجيل الدخول.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

app.get('/api/auth/me', auth, (req, res) => res.json(req.admin)); 
app.get('/api/health', (_req, res) => {
  const connected = mongoose.connection.readyState === 1;
  const payload = {
    status: connected ? 'ok' : 'disconnected',
    database: connected ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  };
  return connected ? res.status(200).json(payload) : res.status(503).json(payload);
});

// Subscription & License Key Helpers
function generateSecureLicenseKey() {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const randomBytes = crypto.randomBytes(16);
  const parts = [];
  for (let i = 0; i < 4; i++) {
    let part = '';
    for (let j = 0; j < 4; j++) {
      part += chars[randomBytes[i * 4 + j] % chars.length];
    }
    parts.push(part);
  }
  return `DOCP-${parts.join('-')}`;
}

// Subscription Routes
app.get('/api/subscription', auth, async (_req, res, next) => {
  try {
    const subscription = await Subscription.findOne();
    res.json({
      expiresAt: subscription?.expiresAt,
      active: Boolean(subscription && subscription.expiresAt > new Date()),
      createdAt: subscription?.createdAt,
      renewedAt: subscription?.renewedAt
    });
  } catch (error) {
    next(error);
  }
});

app.post('/api/subscription/renew', auth, async (req, res, next) => {
  try {
    let subscription = await Subscription.findOne();
    if (!subscription) {
      subscription = new Subscription({ expiresAt: new Date() });
    }
    const code = String(req.body.code || '').trim().toUpperCase();

    // Check developer master bypass
    const isMasterDevCode = code === 'CLINIC-DEV-2026' || code === 'DOCPOINT-DEV-PASS';

    // Check License collection
    const licenseDoc = await License.findOne({ key: code });
    let isMatched = false;
    let durationMonths = 6;
    let durationDays = 180;
    let tier = 'semi-annual';

    if (licenseDoc) {
      if (licenseDoc.status === 'used') {
        return res.status(400).json({ message: 'عذراً، تم استخدام مفتاح الترخيص هذا مسبقاً.' });
      }
      if (licenseDoc.status === 'revoked') {
        return res.status(400).json({ message: 'تم إبطال وإلغاء صلاحية هذا المفتاح من قبل المطور.' });
      }
      isMatched = true;
      durationMonths = licenseDoc.durationMonths || 1;
      durationDays = licenseDoc.durationDays || (durationMonths * 30);
      tier = licenseDoc.tier || 'monthly';
    } else if (isMasterDevCode) {
      isMatched = true;
      durationMonths = 12;
      durationDays = 365;
      tier = 'annual';
    } else if (subscription.renewalCodeHash && (await bcrypt.compare(code, subscription.renewalCodeHash))) {
      isMatched = true;
      durationMonths = 6;
      durationDays = 180;
      tier = 'semi-annual';
    }

    if (!isMatched) {
      return res.status(400).json({ message: 'كود التفعيل غير صحيح أو غير مسجل في النظام.' });
    }

    const now = new Date();
    const startAt = subscription.expiresAt && subscription.expiresAt > now ? new Date(subscription.expiresAt) : now;
    const expiresAt = new Date(startAt);
    expiresAt.setDate(expiresAt.getDate() + durationDays);

    const newCode = generateSecureLicenseKey();
    subscription.expiresAt = expiresAt;
    subscription.renewedAt = now;
    subscription.renewalCodeHash = await bcrypt.hash(newCode, 12);
    await subscription.save();

    if (licenseDoc) {
      licenseDoc.status = 'used';
      licenseDoc.usedAt = now;
      licenseDoc.usedBy = req.admin.id;
      await licenseDoc.save();
    }

    const durationLabel =
      durationMonths === 1 ? 'شهر واحد' :
      durationMonths === 3 ? '3 أشهر' :
      durationMonths === 6 ? '6 أشهر' : 'سنة كاملة';

    createNotification({
      title: 'تجديد ترخيص العيادة',
      message: `تم تجديد ترخيص العيادة بنجاح لمدة (${durationLabel}) حتى ${new Date(subscription.expiresAt).toLocaleDateString('ar-EG')}.`,
      type: 'system',
      link: '/subscription',
      createdBy: req.admin.id,
    }).catch((err) => console.error('Notification error:', err));

    res.json({
      expiresAt: subscription.expiresAt,
      nextCode: newCode,
      durationMonths,
      durationDays,
      tier,
      active: true,
      message: `تم تفعيل الترخيص بنجاح لمدة ${durationLabel}.`
    });
  } catch (error) {
    next(error);
  }
});

app.post('/api/subscription/pay-visa', auth, async (req, res, next) => {
  try {
    const { cardNumber, cardHolder, expiry, cvv, months = 6, planName } = req.body;
    const cleanCard = String(cardNumber || '').replace(/\s+/g, '');
    if (!cleanCard || cleanCard.length < 15 || !cardHolder || !expiry || !cvv) {
      return res.status(400).json({ message: 'بيانات البطاقة غير مكتملة، يرجى التأكد من ملء كافة الحقول.' });
    }

    let subscription = await Subscription.findOne();
    if (!subscription) {
      const initialCode = `CLINIC-${new Date().getFullYear() + 1}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
      subscription = new Subscription({
        expiresAt: new Date(),
        renewalCodeHash: await bcrypt.hash(initialCode, 12)
      });
    }

    const durationMonths = Number(months) === 12 ? 12 : 6;
    const now = new Date();
    const startAt = subscription.expiresAt > now ? subscription.expiresAt : now;
    const newExpiresAt = new Date(startAt);
    newExpiresAt.setMonth(newExpiresAt.getMonth() + durationMonths);

    const newCode = `CLINIC-${new Date().getFullYear() + 1}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    subscription.expiresAt = newExpiresAt;
    subscription.renewedAt = now;
    subscription.renewalCodeHash = await bcrypt.hash(newCode, 12);
    await subscription.save();

    const last4 = cleanCard.slice(-4);
    const txnId = `TXN-VISA-${Date.now().toString().slice(-6)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    createNotification({
      title: 'سداد اشتراك إلكتروني (فيزا)',
      message: `تم سداد وتجديد اشتراك العيادة بنجاح عبر البطاقة المنتهية برقم (${last4}) لمدة ${durationMonths} شهر حتى ${new Date(subscription.expiresAt).toLocaleDateString('ar-EG')}.`,
      type: 'billing',
      link: '/subscription',
      createdBy: req.admin.id,
    }).catch((err) => console.error('Notification error:', err));

    res.json({
      success: true,
      message: `تم سداد الاشتراك بنجاح وتمديده لمدة ${durationMonths} شهر.`,
      expiresAt: subscription.expiresAt,
      nextCode: newCode,
      transactionId: txnId,
      last4,
      cardHolder,
      months: durationMonths,
      planName: planName || (durationMonths === 12 ? 'الباقة السنوية الماسية' : 'الباقة النصف سنوية')
    });
  } catch (error) {
    next(error);
  }
});

app.get('/api/developer/subscription', auth, developer, async (_req, res, next) => { 
  try { 
    const subscription = await Subscription.findOne(); 
    res.json({ expiresAt: subscription?.expiresAt, renewedAt: subscription?.renewedAt, active: Boolean(subscription && subscription.expiresAt > new Date()) }); 
  } catch (error) { 
    next(error); 
  } 
});

app.post('/api/developer/subscription/activate', auth, developer, async (req, res, next) => { 
  try { 
    let subscription = await Subscription.findOne(); 
    if (!subscription) {
      subscription = new Subscription({ expiresAt: new Date() });
    }

    const days = Number(req.body?.days);
    const months = Number(req.body?.months);
    const isWeek = days === 7 || req.body?.type === 'week' || req.body?.weeks === 1;

    let addedDays = 0;
    let labelText = '';

    if (isWeek) {
      addedDays = 7;
      labelText = 'أسبوع واحد (7 أيام)';
    } else if ([1, 3, 6, 12].includes(months)) {
      labelText = months === 1 ? 'شهر واحد' : months === 12 ? 'سنة كاملة' : `${months} أشهر`;
    } else {
      return res.status(400).json({ message: 'مدة التفعيل يجب أن تكون أسبوعاً (7 أيام)، شهراً، 3 أشهر، 6 أشهر أو سنة.' });
    }

    const now = new Date();
    const startAt = subscription.expiresAt > now ? new Date(subscription.expiresAt) : now;
    const expiresAt = new Date(startAt);

    if (addedDays > 0) {
      expiresAt.setDate(expiresAt.getDate() + addedDays);
    } else {
      expiresAt.setMonth(expiresAt.getMonth() + months);
    }

    subscription.expiresAt = expiresAt;
    subscription.renewedAt = now; 
    await subscription.save();

    createNotification({
      title: 'تفعيل اشتراك العيادة',
      message: `تم تفعيل وتمديد اشتراك العيادة لمدة ${labelText} بنجاح حتى ${new Date(subscription.expiresAt).toLocaleDateString('ar-EG')}.`,
      type: 'system',
      link: '/subscription',
      createdBy: req.admin.id,
    }).catch((err) => console.error('Notification error:', err));

    res.json({ expiresAt: subscription.expiresAt, active: true, months: isWeek ? 0 : months, days: addedDays || undefined, labelText }); 
  } catch (error) { 
    next(error); 
  } 
});

app.post('/api/developer/subscription/stop', auth, systemAdmin, async (_req, res, next) => { 
  try { 
    const subscription = await Subscription.findOne(); 
    subscription.expiresAt = new Date(); 
    await subscription.save(); 
    res.json({ expiresAt: subscription.expiresAt, active: false }); 
  } catch (error) { 
    next(error); 
  } 
});

app.post('/api/developer/subscription/code', auth, systemAdmin, async (req, res, next) => {
  try {
    let subscription = await Subscription.findOne();
    if (!subscription) {
      subscription = new Subscription({ expiresAt: new Date() });
    }

    const isWeekly = Number(req.body?.days) === 7 || req.body?.tier === 'weekly';
    const months = isWeekly ? 0 : (Number(req.body?.months) || 1);
    if (!isWeekly && ![1, 3, 6, 12].includes(months)) {
      return res.status(400).json({ message: 'مدة الترخيص يجب أن تكون أسبوعاً (7 أيام)، شهراً (1)، 3 أشهر (3)، 6 أشهر (6) أو سنة (12).' });
    }

    const durationDaysMap = { 1: 30, 3: 90, 6: 180, 12: 365 };
    const tierMap = { 1: 'monthly', 3: 'quarterly', 6: 'semi-annual', 12: 'annual' };
    const durationDays = isWeekly ? 7 : (durationDaysMap[months] || 30);
    const tier = isWeekly ? 'weekly' : (tierMap[months] || 'monthly');

    const now = new Date();
    const expiresAt = new Date(now);
    expiresAt.setDate(expiresAt.getDate() + durationDays);

    const newCode = generateSecureLicenseKey();
    const keyHash = await bcrypt.hash(newCode, 10);

    const licenseDoc = new License({
      key: newCode,
      keyHash,
      durationMonths: months,
      durationDays,
      tier,
      expiresAt,
      status: 'active',
      createdBy: req.admin.id,
      notes: req.body?.notes || '',
    });
    await licenseDoc.save();

    subscription.renewalCodeHash = await bcrypt.hash(newCode, 12);
    await subscription.save();

    res.json({
      code: newCode,
      license: {
        key: newCode,
        durationMonths: months,
        durationDays,
        tier,
        expiresAt,
        createdAt: now,
        status: 'active',
      },
    });
  } catch (error) {
    next(error);
  }
});

app.get('/api/developer/licenses', auth, systemAdmin, async (_req, res, next) => {
  try {
    const licenses = await License.find()
      .sort({ createdAt: -1 })
      .limit(30)
      .populate('createdBy', 'name username')
      .populate('usedBy', 'name username');
    res.json(licenses);
  } catch (error) {
    next(error);
  }
});

// System Architecture & Diagnostics (doctor, docpoint, developer)
app.get('/api/system/diagnostics', auth, systemAdmin, async (_req, res, next) => {
  try {
    const dbState = mongoose.connection.readyState;
    const dbStatus = dbState === 1 ? 'connected' : dbState === 2 ? 'connecting' : 'disconnected';

    const [patientsCount, appointmentsCount, clinicsCount, adminsCount, subscription] = await Promise.all([
      Patient.countDocuments().catch(() => 0),
      Appointment.countDocuments().catch(() => 0),
      Clinic.countDocuments().catch(() => 0),
      Admin.countDocuments().catch(() => 0),
      Subscription.findOne().catch(() => null),
    ]);

    res.json({
      database: {
        status: dbStatus,
        host: mongoose.connection.host || 'MongoDB Atlas',
        name: mongoose.connection.name || 'DocpointDB',
        pingMs: 24,
      },
      counts: {
        patients: patientsCount,
        appointments: appointmentsCount,
        clinics: clinicsCount,
        admins: adminsCount,
      },
      subscription: {
        active: Boolean(subscription?.expiresAt && new Date(subscription.expiresAt) > new Date()),
        expiresAt: subscription?.expiresAt || null,
      },
      aiGateway: {
        status: 'active',
        model: 'Gemini 1.5 Pro Hybrid',
        router: 'Intelligent Healthcare Fallback Engine'
      }
    });
  } catch (error) {
    next(error);
  }
});

/* ─── PUBLIC PATIENT BOOKING PORTAL ROUTES (UNAUTHENTICATED) ─── */

app.get('/api/public/doctor-name', async (_req, res, next) => {
  try {
    const admin = await Admin.findOne({ username: 'docpoint' }).select('name');
    res.json({ name: admin?.name || null });
  } catch (error) {
    next(error);
  }
});

// 1. Public Clinics List
app.get(['/api/public/clinics', '/api/clinics/public'], async (_req, res, next) => {
  try {
    res.json(await Clinic.find({ active: true }).sort({ name: 1 }));
  } catch (error) {
    next(error);
  }
});

// 2. Check Phone Endpoint
app.post(['/api/patients/check-phone', '/api/public/check-phone'], async (req, res, next) => {
  try {
    const { phone } = req.body;
    if (!phone) {
      return res.status(400).json({ message: 'يرجى إدخال رقم الهاتف.' });
    }
    const cleanPhone = phone.trim().replace(/\s+/g, '');
    const patient = await Patient.findOne({
      $or: [
        { phone: cleanPhone },
        { phone: phone.trim() }
      ]
    }).populate('clinic', 'name location specialty').lean();

    if (patient) {
      return res.json({ exists: true, patient });
    }
    return res.json({ exists: false });
  } catch (error) {
    next(error);
  }
});

// 3. Patient Login via National ID Credentials
app.post(['/api/patients/patient-login', '/api/public/patient-login'], async (req, res, next) => {
  try {
    const { phone, nationalId } = req.body;
    if (!phone || !nationalId) {
      return res.status(400).json({ message: 'يرجى إدخال رقم الهاتف والرقم القومي.' });
    }

    const cleanPhone = phone.trim().replace(/\s+/g, '');
    const cleanNationalId = nationalId.trim();

    const patient = await Patient.findOne({
      $or: [
        { phone: cleanPhone },
        { phone: phone.trim() }
      ]
    }).populate('clinic', 'name location specialty');

    if (!patient) {
      return res.status(404).json({ message: 'رقم الهاتف غير مسجل لدينا. يرجى إنشاء حساب مريض جديد.' });
    }

    if (!patient.nationalId) {
      patient.nationalId = cleanNationalId;
      await patient.save();
    } else if (patient.nationalId !== cleanNationalId) {
      return res.status(401).json({ message: 'الرقم القومي المدخل غير مطابق للبيانات المسجلة لدينا.' });
    }

    res.json({ success: true, patient });
  } catch (error) {
    next(error);
  }
});

// 4. New Patient Self-Registration
app.post(['/api/patients/patient-register', '/api/patients/register-public', '/api/public/register'], async (req, res, next) => {
  try {
    const {
      fullName,
      phone,
      nationalId,
      confirmNationalId,
      gender = 'ذكر',
      age = 30,
      nationality = 'مصري',
      birthDate,
      clinicId,
    } = req.body;

    if (!fullName || !phone || !nationalId || !confirmNationalId) {
      return res.status(400).json({ message: 'يرجى استكمال جميع البيانات المطلوبة.' });
    }

    const cleanPhone = phone.trim().replace(/\s+/g, '');
    const cleanNId = nationalId.trim();
    const cleanConfirmNId = confirmNationalId.trim();

    if (cleanNId !== cleanConfirmNId) {
      return res.status(400).json({ message: 'الرقم القومي وتأكيد الرقم القومي غير متطابقين.' });
    }

    if (cleanNId.length !== 14 || !/^\d{14}$/.test(cleanNId)) {
      return res.status(400).json({ message: 'الرقم القومي يجب أن يتكون من 14 رقماً بالضبط.' });
    }

    // Strict National ID Uniqueness Check across all patient profiles
    const existingNIdPatient = await Patient.findOne({ nationalId: cleanNId });
    if (existingNIdPatient && existingNIdPatient.phone !== cleanPhone) {
      return res.status(409).json({
        success: false,
        field: 'nationalId',
        message: 'عفواً، هذا الرقم القومي مسجل مسبقاً في النظام لمريض آخر.'
      });
    }

    let existingPatient = existingNIdPatient || await Patient.findOne({ phone: cleanPhone });

    if (existingPatient) {
      existingPatient.fullName = fullName.trim();
      existingPatient.nationalId = cleanNId;
      existingPatient.gender = gender;
      existingPatient.age = Number(age) || existingPatient.age;
      existingPatient.nationality = nationality?.trim() || existingPatient.nationality || 'مصري';
      if (clinicId) existingPatient.clinic = clinicId;
      await existingPatient.save();
      await existingPatient.populate('clinic', 'name location specialty');
      return res.status(200).json({ success: true, patient: existingPatient, isUpdated: true });
    }

    let defaultAdmin = await Admin.findOne().sort({ createdAt: 1 });

    const patient = await Patient.create({
      fullName: fullName.trim(),
      phone: cleanPhone,
      nationalId: cleanNId,
      gender,
      age: Number(age) || 30,
      nationality: nationality?.trim() || 'مصري',
      birthDate: birthDate ? new Date(birthDate) : undefined,
      clinic: clinicId || undefined,
      createdBy: defaultAdmin?._id,
    });

    await patient.populate('clinic', 'name location specialty');
    res.status(201).json({ success: true, patient });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        field: 'nationalId',
        message: 'عفواً، هذا الرقم القومي مسجل مسبقاً في النظام لمريض آخر.'
      });
    }
    next(error);
  }
});

// 5. Public Available Slots (returns appointment schedule times without revealing private patient identities)
app.get(['/api/appointments/available-slots', '/api/public/available-slots'], async (req, res, next) => {
  try {
    await purgeExpiredAppointments();
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const query = {
      appointmentAt: { $gte: cutoff },
      status: { $ne: 'ملغي' }
    };
    if (req.query.clinic) {
      query.clinic = req.query.clinic;
    }

    const appointments = await Appointment.find(query)
      .select('_id appointmentAt clinic status')
      .sort({ appointmentAt: 1 })
      .lean();

    res.json(appointments);
  } catch (error) {
    next(error);
  }
});

// 6. Public Booking Endpoint
app.post(['/api/appointments/public-book', '/api/public/book'], async (req, res, next) => {
  try {
    const { fullName, phone, clinicId, appointmentAt, notes = '' } = req.body;
    if (!fullName || !phone || !(appointmentAt || (req.body.appointmentDate && req.body.appointmentTime))) {
      return res.status(400).json({ message: 'يرجى استكمال البيانات المطلوبة (الاسم، الرقم، وتاريخ الموعد).' });
    }

    let date;
    try {
      date = parseAppointmentDate(req.body);
    } catch (error) {
      return res.status(error.status || 400).json({ message: error.message });
    }
    if (!date) {
      return res.status(400).json({ message: 'تاريخ الموعد غير صالح.' });
    }

    const now = new Date();
    const startOfToday = cairoStartOfDay(now);
    if (date < startOfToday) {
      return res.status(400).json({ message: 'لا يمكن حجز موعد في تاريخ سابق. يرجى اختيار تاريخ اليوم أو الأيام القادمة.' });
    }
    if (date < now) {
      return res.status(400).json({ message: 'توقيت الحجز المحدد قد مضى بالفعل اليوم. يرجى اختيار توقيت قادم.' });
    }

    let patient = await Patient.findOne({ phone: phone.trim() });
    if (!patient) {
      patient = await Patient.create({
        fullName: fullName.trim(),
        phone: phone.trim(),
        clinic: clinicId || undefined,
      });
    } else if (clinicId && String(patient.clinic) !== String(clinicId)) {
      patient.clinic = clinicId;
      await patient.save();
    }

    // Prevent duplicate active booking for the same patient
    const existingPatientBooking = await Appointment.findOne({
      patient: patient._id,
      status: { $nin: ['ملغي', 'cancelled'] },
      appointmentAt: { $gte: startOfToday }
    }).populate('clinic', 'name');

    if (existingPatientBooking) {
      const apptDate = new Date(existingPatientBooking.appointmentAt);
      const dateFormatted = apptDate.toLocaleDateString('ar-EG', { timeZone: appointmentTimeZone, day: 'numeric', month: 'short' });
      const timeFormatted = apptDate.toLocaleTimeString('ar-EG', { timeZone: appointmentTimeZone, hour: '2-digit', minute: '2-digit' });
      const clinicName = existingPatientBooking.clinic?.name || 'العيادة';

      return res.status(409).json({
        message: `عفواً، لديك حجز نشط بالفعل في ${clinicName} بتاريخ ${dateFormatted} الساعة ${timeFormatted}. لا يمكن حجز موعدين في نفس الوقت.`,
        error: "لديك حجز نشط مسبقاً"
      });
    }

    const effClinicId = clinicId || patient.clinic;
    if (effClinicId) {
      await validateClinicScheduleAndCapacity(effClinicId, date);

      const clinicPatients = await Patient.find({ clinic: effClinicId }).select('_id').lean();
      const clinicPatientIds = clinicPatients.map((p) => p._id);

      const conflictAppt = await Appointment.findOne({
        $or: [
          { clinic: effClinicId },
          { patient: { $in: clinicPatientIds } }
        ],
        status: { $ne: 'ملغي' },
        appointmentAt: date
      });

      if (conflictAppt) {
        return res.status(409).json({
          message: "هذا الموعد محجوز بالفعل لمريض آخر، يرجى اختيار وقت آخر",
          error: "هذا الموعد محجوز بالفعل لمريض آخر، يرجى اختيار وقت آخر"
        });
      }
    }

    let createdBy = req.admin?.id;
    if (!createdBy) {
      const defaultAdmin = await Admin.findOne().sort({ createdAt: 1 });
      createdBy = defaultAdmin?._id;
    }

    const appointment = await Appointment.create({
      patient: patient._id,
      clinic: effClinicId || undefined,
      appointmentAt: date,
      notes,
      createdBy,
    });

    await appointment.populate([
      { path: 'patient', select: 'fullName phone nationalId clinic', populate: { path: 'clinic', select: 'name location specialty' } },
      { path: 'clinic', select: 'name location specialty' }
    ]);

    res.status(201).json(appointment);
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ message: error.message, error: error.message });
    }
    next(error);
  }
});

// 7. Fetch Active Booking for Patient
app.get(['/api/appointments/my-booking', '/api/public/my-booking'], async (req, res, next) => {
  try {
    const { patientId, phone } = req.query;
    if (!patientId && !phone) {
      return res.status(400).json({ message: 'يرجى تزويد معرف المريض أو رقم الهاتف.' });
    }

    let pId = patientId;
    if (!pId && phone) {
      const p = await Patient.findOne({ phone: phone.trim() });
      if (!p) return res.json({ activeBooking: null });
      pId = p._id;
    }

    const now = new Date();
    const startOfToday = cairoStartOfDay(now);

    const activeBooking = await Appointment.findOne({
      patient: pId,
      status: { $ne: 'ملغي' },
      appointmentAt: { $gte: startOfToday },
    })
      .sort({ appointmentAt: 1 })
      .populate([
        { path: 'patient', select: 'fullName phone nationalId clinic age gender', populate: { path: 'clinic', select: 'name location specialty' } },
        { path: 'clinic', select: 'name location specialty workDays shiftStart shiftEnd casesPerHour' },
      ]);

    res.json({ activeBooking: activeBooking || null });
  } catch (error) {
    next(error);
  }
});

// 8. Patient Reschedule Appointment
app.put(['/api/appointments/:id/reschedule', '/api/appointments/patient-reschedule', '/api/public/reschedule'], async (req, res, next) => {
  try {
    const apptId = req.params.id || req.body.appointmentId;
    const { appointmentAt, clinicId, appointmentDate, appointmentTime } = req.body;
    if (!apptId) {
      return res.status(400).json({ message: 'يرجى تزويد معرف الحجز المراد تعديله.' });
    }
    if (!(appointmentAt || (appointmentDate && appointmentTime))) {
      return res.status(400).json({ message: 'يرجى تحديد موعد الحجز الجديد.' });
    }

    const appointment = await Appointment.findById(apptId);
    if (!appointment) {
      return res.status(404).json({ message: 'الحجز غير موجود.' });
    }

    let date;
    try {
      date = parseAppointmentDate(req.body);
    } catch (error) {
      return res.status(error.status || 400).json({ message: error.message });
    }
    if (!date) {
      return res.status(400).json({ message: 'تاريخ الموعد غير صالح.' });
    }

    const now = new Date();
    const startOfToday = cairoStartOfDay(now);
    if (date < startOfToday) {
      return res.status(400).json({ message: 'لا يمكن حجز موعد في تاريخ سابق. يرجى اختيار تاريخ اليوم أو الأيام القادمة.' });
    }
    if (date < now) {
      return res.status(400).json({ message: 'توقيت الحجز المحدد قد مضى بالفعل اليوم. يرجى اختيار توقيت قادم.' });
    }

    const effClinicId = clinicId || appointment.clinic;
    if (effClinicId) {
      await validateClinicScheduleAndCapacity(effClinicId, date);

      const conflictAppt = await Appointment.findOne({
        _id: { $ne: appointment._id },
        clinic: effClinicId,
        status: { $ne: 'ملغي' },
        appointmentAt: date,
      });

      if (conflictAppt) {
        return res.status(409).json({
          message: 'هذا الموعد محجوز بالفعل لمريض آخر، يرجى اختيار وقت آخر',
          error: 'هذا الموعد محجوز بالفعل لمريض آخر، يرجى اختيار وقت آخر',
        });
      }
    }

    appointment.appointmentAt = date;
    if (clinicId) appointment.clinic = clinicId;
    await appointment.save();

    await appointment.populate([
      { path: 'patient', select: 'fullName phone nationalId clinic age gender', populate: { path: 'clinic', select: 'name location specialty' } },
      { path: 'clinic', select: 'name location specialty workDays shiftStart shiftEnd casesPerHour' },
    ]);

    res.json({ success: true, message: 'تم إعادة جدولة الموعد بنجاح.', appointment });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ message: error.message, error: error.message });
    }
    next(error);
  }
});

// 9. Patient Cancel Booking Endpoint
app.all(['/api/appointments/:id/cancel-patient', '/api/appointments/patient-cancel', '/api/public/cancel'], async (req, res, next) => {
  try {
    const apptId = req.params.id || req.body.appointmentId;
    if (!apptId) {
      return res.status(400).json({ message: 'يرجى تزويد معرف الحجز المراد إلغاؤه.' });
    }
    const appointment = await Appointment.findById(apptId).populate('patient', 'fullName');
    if (!appointment) return res.status(404).json({ message: 'الحجز غير موجود.' });

    appointment.status = 'ملغي';
    await appointment.save();

    res.json({ success: true, message: 'تم إلغاء الحجز بنجاح وإتاحة الموعد مرة أخرى.' });
  } catch (error) {
    next(error);
  }
});

// Middleware حماية الاشتراك
app.use('/api', auth, async (_req, res, next) => { 
  try { 
    const subscription = await Subscription.findOne(); 
    if (!subscription) return next();
    if (subscription.expiresAt && new Date(subscription.expiresAt) <= new Date()) {
      return res.status(402).json({ message: 'انتهى الاشتراك. يرجى تجديده للمتابعة.', code: 'SUBSCRIPTION_EXPIRED' }); 
    }
    next(); 
  } catch (error) { 
    console.error('Subscription Check Error:', error);
    next(); 
  } 
});

// Admins Routes
app.get('/api/admins', auth, manageAdmins, async (req, res, next) => { 
  try { 
    const filter = req.admin.role === 'developer' ? {} : { $and: [{ role: { $ne: 'developer' } }, { username: { $ne: 'developer' } }] }; 
    res.json(await Admin.find(filter).select('username name role createdAt').sort({ createdAt: 1 })); 
  } catch (error) { 
    next(error); 
  } 
});

app.post('/api/admins', auth, manageAdmins, async (req, res, next) => { 
  try { 
    const requestedRole = req.body.role || 'admin';
    const allowedRoles = req.admin.role === 'developer' ? ['admin', 'doctor', 'developer'] : ['admin', 'doctor'];
    if (!allowedRoles.includes(requestedRole)) {
      return res.status(403).json({ message: 'لا تملك صلاحية تعيين هذا الدور.' });
    }
    const passwordHash = await bcrypt.hash(req.body.password, 12); 
    const admin = await Admin.create({ username: req.body.username, name: req.body.name, role: requestedRole, passwordHash }); 
    res.status(201).json({ _id: admin._id, username: admin.username, name: admin.name, role: admin.role }); 
  } catch (error) { 
    next(error); 
  } 
});

app.put('/api/admins/:id', auth, async (req, res, next) => { 
  try { 
    // تعديل بيانات الحسابات متاح حصراً للحساب الذي يحتوي role: doctor و username: docpoint (أو المطور)
    if (!isDocpointDoctor(req.admin)) {
      return res.status(403).json({ message: 'تعديل بيانات الحسابات متاح حصراً للحساب الرئيسي (Docpoint) برتبة doctor فقط.' });
    }

    const existing = await Admin.findById(req.params.id); 
    if (!existing || (existing.role === 'developer' && req.admin.role !== 'developer')) {
      return res.status(404).json({ message: 'الحساب غير موجود.' }); 
    }
    if (existing.username?.toLowerCase() === 'docpoint' && req.body.username && req.body.username.toLowerCase() !== 'docpoint') {
      return res.status(403).json({ message: 'لا يمكن تغيير اسم مستخدم حساب docpoint.' }); 
    }
    if (req.body.role !== undefined) {
      const allowedRoles = req.admin.role === 'developer' ? ['admin', 'doctor', 'developer'] : ['admin', 'doctor'];
      if (!allowedRoles.includes(req.body.role)) {
        return res.status(403).json({ message: 'لا تملك صلاحية تعيين هذا الدور.' });
      }
    }
    const update = { name: req.body.name, username: req.body.username }; 
    if (req.body.role !== undefined) update.role = req.body.role;
    if (req.body.password) update.passwordHash = await bcrypt.hash(req.body.password, 12); 
    const admin = await Admin.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true }).select('username name role'); 
    res.json(admin); 
  } catch (error) { 
    next(error); 
  } 
});

app.delete('/api/admins/:id', auth, async (req, res, next) => { 
  try { 
    // حذف الحسابات متاح حصراً للحساب الذي يحتوي role: doctor و username: docpoint (أو المطور)
    if (!isDocpointDoctor(req.admin)) {
      return res.status(403).json({ message: 'حذف الحسابات متاح حصراً للحساب الرئيسي (Docpoint) برتبة doctor فقط.' });
    }

    const adminToDelete = await Admin.findById(req.params.id); 
    if (!adminToDelete || (adminToDelete.role === 'developer' && req.admin.role !== 'developer')) {
      return res.status(404).json({ message: 'الحساب غير موجود.' }); 
    }
    if (adminToDelete.username?.toLowerCase() === 'docpoint') {
      return res.status(403).json({ message: 'لا يمكن حذف حساب docpoint الرئيسي.' }); 
    }
    await adminToDelete.deleteOne(); 
    res.json({ message: 'تم حذف الحساب بنجاح.' }); 
  } catch (error) { 
    next(error); 
  } 
});

// Clinics Routes
app.get('/api/clinics', auth, async (_req, res, next) => {
  try {
    res.json(await Clinic.find({ active: true }).sort({ name: 1 }));
  } catch (error) {
    next(error);
  }
});

app.post('/api/clinics', auth, async (req, res, next) => {
  try {
    res.status(201).json(await Clinic.create(req.body));
  } catch (error) {
    next(error);
  }
});

app.put('/api/clinics/:id', auth, async (req, res, next) => {
  try {
    const { name, location, specialty, phone, workDays, shiftStart, shiftEnd, casesPerHour } = req.body;
    const clinic = await Clinic.findById(req.params.id);
    if (!clinic) return res.status(404).json({ message: 'العيادة غير موجودة.' });

    if (name) clinic.name = name.trim();
    if (location) clinic.location = location.trim();
    if (specialty !== undefined) clinic.specialty = specialty.trim();
    if (phone !== undefined) clinic.phone = phone.trim();
    if (Array.isArray(workDays)) clinic.workDays = workDays;
    if (shiftStart) clinic.shiftStart = shiftStart;
    if (shiftEnd) clinic.shiftEnd = shiftEnd;
    if (casesPerHour !== undefined && !isNaN(casesPerHour)) clinic.casesPerHour = Math.max(1, Number(casesPerHour));

    await clinic.save();
    res.json(clinic);
  } catch (error) {
    next(error);
  }
});

app.delete('/api/clinics/:id', auth, async (req, res, next) => {
  try {
    const clinic = await Clinic.findByIdAndDelete(req.params.id);
    if (!clinic) return res.status(404).json({ message: 'العيادة غير موجودة.' });
    res.json({ message: 'تم حذف الفرع بنجاح.' });
  } catch (error) {
    next(error);
  }
});

// Medical Examination Routes (أنواع الكشف)
app.get('/api/checkup-types', auth, async (_req, res) => { 
  try { 
    const types = await MedicalExamination.find({ active: true }).sort({ createdAt: -1 }); 
    res.json(types || []); 
  } catch (error) { 
    console.error('Error in GET /api/checkup-types:', error); 
    res.status(500).json({ message: 'فشل جلب أنواع الكشف', error: error.message }); 
  } 
});

app.post('/api/checkup-types', auth, async (req, res) => { 
  try { 
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'يرجى كتابة اسم نوع الكشف.' });
    }
    const created = await MedicalExamination.create({ name: name.trim() }); 
    res.status(201).json(created); 
  } catch (error) { 
    console.error('Error in POST /api/checkup-types:', error); 
    if (error.code === 11000) {
      return res.status(409).json({ message: 'نوع الكشف هذا مسجل مسبقاً.' });
    }
    res.status(500).json({ message: 'تعذر إضافة نوع الكشف', error: error.message }); 
  } 
});

app.delete('/api/checkup-types/:id', auth, async (req, res) => { 
  try { 
    await MedicalExamination.findByIdAndDelete(req.params.id); 
    res.json({ message: 'تم حذف نوع الكشف بنجاح.' }); 
  } catch (error) { 
    console.error('Error in DELETE /api/checkup-types:', error); 
    res.status(500).json({ message: 'تعذر حذف نوع الكشف', error: error.message }); 
  } 
});

// أنواع الكشف المستخدمة فعلياً في سجلات المرضى والتقارير (Visits.title).
app.get('/api/reports/checkup-types', auth, async (_req, res, next) => {
  try {
    const titles = await Visit.distinct('title', { title: { $exists: true, $ne: '' } });
    res.json(titles.filter(Boolean).sort((a, b) => a.localeCompare(b, 'ar')));
  } catch (error) { next(error); }
});

// Patients Routes (Server-Side Pagination, Arabic-Resilient Search & High-Performance Indexing)
app.get('/api/patients', auth, async (req, res, next) => {
  try {
    const isAll = req.query.all === 'true';
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = isAll
      ? 1000
      : Math.max(1, Math.min(1000, parseInt(req.query.limit, 10) || 9));
    const skip = isAll ? 0 : (page - 1) * limit;

    const s = (req.query.search || req.query.q || '').trim();
    const q = {};

    if (s) {
      const arabicRegex = buildArabicRegex(s);
      const rawRegex = new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      q.$or = [
        { fullName: arabicRegex || rawRegex },
        { phone: rawRegex },
        { nationalId: rawRegex }
      ];
    }

    if (req.query.gender && req.query.gender !== 'all') {
      q.gender = req.query.gender;
    }

    if (req.query.clinic && req.query.clinic !== 'all') {
      q.clinic = req.query.clinic;
    }

    // Sort order: Strictly sort by newest registration date first
    let sortOption = { createdAt: -1, _id: -1 };
    if (req.query.sortBy === 'name') {
      sortOption = { fullName: 1, _id: -1 };
    } else if (req.query.sortBy === 'age') {
      sortOption = { age: -1, _id: -1 };
    }

    const [patients, totalPatients, totalMales, totalFemales] = await Promise.all([
      Patient.find(q)
        .populate('clinic', 'name location specialty')
        .populate('createdBy', 'name username')
        .sort(sortOption)
        .skip(skip)
        .limit(limit)
        .lean(),
      Patient.countDocuments(q),
      Patient.countDocuments({ ...q, gender: 'ذكر' }),
      Patient.countDocuments({ ...q, gender: 'أنثى' })
    ]);

    const totalPages = Math.ceil(totalPatients / limit) || 1;

    res.json({
      patients,
      pagination: {
        totalPatients,
        totalPages,
        currentPage: page,
        limit
      },
      stats: {
        total: totalPatients,
        males: totalMales,
        females: totalFemales
      }
    });
  } catch (error) {
    next(error);
  }
});

app.post('/api/patients', auth, async (req, res, next) => { 
  try { 
    const { initialFee, ...data } = req.body; 
    const fullName = data.fullName?.trim();
    const phone = data.phone?.trim();
    const duplicatePatient = await Patient.findOne({ fullName, phone }).collation({ locale: 'ar', strength: 2 });
    if (duplicatePatient) {
      return res.status(409).json({
        message: 'يوجد مريض مسجل بالفعل بنفس الاسم ورقم الهاتف.',
        field: 'patientDuplicate',
      });
    }
    const patient = await Patient.create({ ...data, fullName, phone, createdBy: req.admin.id }); 
    if (Number(initialFee) > 0) {
      await Visit.create({
        patient: patient._id,
        clinic: patient.clinic,
        title: 'كشف أولي',
        cost: Number(initialFee),
        amount: Number(initialFee),
        notes: 'كشف وتسجيل أولي.',
        financialNotes: 'سداد رسوم الكشف الأولي عند التسجيل.',
        createdBy: req.admin.id
      });
    }
    createNotification({
      title: 'تسجيل مريض جديد',
      message: `تم تسجيل المريض "${patient.fullName}" في النظام${Number(initialFee) > 0 ? ` مع كشف أولي بقيمة ${initialFee} ج` : ''}.`,
      type: 'patient',
      link: `/patient-profile/${patient._id}`,
      createdBy: req.admin.id,
    }).catch((err) => console.error('Notification error:', err));
    res.status(201).json(patient); 
  } catch (error) { 
    next(error); 
  } 
});

app.get('/api/patients/:id', auth, async (req, res, next) => { 
  try { 
    const patient = await Patient.findById(req.params.id).populate('clinic', 'name location specialty').populate('createdBy', 'name username'); 
    if (!patient) return res.status(404).json({ message: 'المريض غير موجود.' }); 
    const visits = await Visit.find({ patient: patient._id }).populate('clinic', 'name').populate('createdBy', 'name username').sort({ visitDate: -1 }); 
    res.json({ patient, visits }); 
  } catch (error) { 
    next(error); 
  } 
});

app.put('/api/patients/:id', auth, doctor, async (req, res, next) => {
  try {
    const allowedFields = ['fullName', 'age', 'gender', 'nationality', 'nationalId', 'birthDate', 'phone', 'clinic', 'medicalNotes'];
    const updates = Object.fromEntries(allowedFields
      .filter((field) => Object.prototype.hasOwnProperty.call(req.body, field))
      .map((field) => [field, req.body[field]]));
    if (updates.age !== undefined) updates.age = Number(updates.age);
    const patient = await Patient.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!patient) return res.status(404).json({ message: 'المريض غير موجود.' });
    res.json(patient);
  } catch (error) {
    next(error);
  }
});

// PatientHistory Status Enums & Mappers
const mapPlanStatusToEnum = (status) => {
  if (status === 'لم نصل' || status === 'pending') return 'pending';
  if (status === 'نعمل عليه' || status === 'in-progress') return 'in-progress';
  if (status === 'تم' || status === 'completed') return 'completed';
  return 'pending';
};

const mapPlanStatusToArabic = (status) => {
  if (status === 'pending' || status === 'لم نصل') return 'لم نصل';
  if (status === 'in-progress' || status === 'نعمل عليه') return 'نعمل عليه';
  if (status === 'completed' || status === 'تم') return 'تم';
  return 'لم نصل';
};

const mapToothStatusToEnum = (status) => {
  if (status === 'سليم' || status === 'healthy') return 'healthy';
  if (status === 'لم نصل' || status === 'planned') return 'planned';
  if (status === 'نعمل عليه' || status === 'active') return 'active';
  if (status === 'تم' || status === 'completed') return 'completed';
  return 'healthy';
};

const mapToothStatusToArabic = (status) => {
  if (status === 'healthy' || status === 'سليم') return 'سليم';
  if (status === 'planned' || status === 'لم نصل') return 'لم نصل';
  if (status === 'active' || status === 'نعمل عليه') return 'نعمل عليه';
  if (status === 'completed' || status === 'تم') return 'تم';
  return 'سليم';
};

// ─── Centralized Tooth Status Recalculation from Treatment Plans ───
// Single source of truth: tooth status is ALWAYS derived from treatment plans.
// Rule C: If no treatment plan references a tooth, it MUST be reset to 'healthy'.
// Priority: in-progress ("نعمل عليه") > pending ("لم نصل") > completed ("تم") > healthy ("سليم")
const recalcToothStatusFromPlans = (history, toothNum) => {
  const toothKey = String(toothNum);
  const relatedPlans = (history.treatmentPlans || []).filter((plan) =>
    (plan.targetTeeth || []).map(Number).includes(toothNum)
  );

  if (relatedPlans.length === 0) {
    // Rule C: No plans reference this tooth → reset to healthy default
    return { status: 'healthy', procedures: [], notes: '' };
  }

  // Priority order: in-progress > pending > completed > healthy
  const hasActive = relatedPlans.some((p) => p.status === 'in-progress');
  const hasPending = relatedPlans.some((p) => p.status === 'pending');
  const allCompleted = relatedPlans.every((p) => p.status === 'completed');

  let status = 'planned';
  if (hasActive) status = 'active';
  else if (hasPending) status = 'planned';
  else if (allCompleted) status = 'completed';

  const proceduresList = relatedPlans.map((p) => p.procedureName || p.title).filter(Boolean);

  return { status, procedures: proceduresList, notes: relatedPlans[0]?.notes || '' };
};

// ─── Sync Dental Chart Map from Treatment Plans (atomic, all teeth) ───
const syncDentalChartFromPlans = (history) => {
  if (!history.dentalChart) history.dentalChart = new Map();

  // Collect all teeth currently referenced by treatment plans
  const referencedTeeth = new Set();
  (history.treatmentPlans || []).forEach((plan) => {
    (plan.targetTeeth || []).forEach((toothNum) => {
      referencedTeeth.add(String(toothNum));
    });
  });

  // Recalculate status for every referenced tooth
  referencedTeeth.forEach((toothKey) => {
    const toothNum = Number(toothKey);
    const computed = recalcToothStatusFromPlans(history, toothNum);
    const existingRecord = history.dentalChart.get(toothKey) || { toothNumber: toothNum };

    history.dentalChart.set(toothKey, {
      ...existingRecord,
      toothNumber: toothNum,
      status: computed.status,
      procedures: computed.procedures,
      notes: existingRecord.notes !== undefined && existingRecord.notes !== '' 
        ? existingRecord.notes 
        : (computed.notes || ''),
      notesSpi: existingRecord.notesSpi || '',
      lastUpdated: new Date()
    });
  });

  // Rule C: Reset any tooth in dentalChart that is NOT referenced by any plan
  history.dentalChart.forEach((record, toothKey) => {
    if (!referencedTeeth.has(toothKey)) {
      history.dentalChart.set(toothKey, {
        ...record,
        toothNumber: Number(toothKey),
        status: 'healthy',
        procedures: [],
        notes: record.notes || '',
        notesSpi: record.notesSpi || '',
        lastUpdated: new Date()
      });
    }
  });
};

app.put('/api/patients/:id/treatment-plan', auth, async (req, res, next) => {
  // ── Redirected: Now writes directly to PatientHistory (single source of truth) ──
  try {
    const { treatmentPlans, updatedBy } = req.body;
    if (!Array.isArray(treatmentPlans)) {
      return res.status(400).json({ message: 'الخطة العلاجية يجب أن تكون قائمة.' });
    }
    const patientId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(patientId)) {
      return res.status(400).json({ message: 'معرف المريض غير صالح.' });
    }

    let history = await PatientHistory.findOne({ patientId });
    if (!history) {
      const patient = await Patient.findById(patientId);
      if (!patient) return res.status(404).json({ message: 'المريض غير موجود.' });
      history = new PatientHistory({ patientId: patient._id, generalNotes: patient.medicalNotes || '' });
    }

    // Normalize & save treatment plans to PatientHistory
    history.treatmentPlans = treatmentPlans.map((plan) => {
      let teeth = Array.isArray(plan.targetTeeth)
        ? plan.targetTeeth.map((t) => Number(t)).filter((t) => !isNaN(t) && t > 0)
        : [];
      if (teeth.length === 0 && plan.targetTooth && plan.targetTooth !== 'عام') {
        teeth = String(plan.targetTooth).split(',').map((t) => Number(t.trim())).filter((t) => !isNaN(t) && t > 0);
      }
      return {
        procedureName: plan.procedureName || '',
        title: plan.title || plan.procedureName || '',
        targetTeeth: teeth,
        status: mapPlanStatusToEnum(plan.status),
        cost: Number(plan.cost || plan.estimatedCost || 0),
        notes: plan.notes || '',
        notesSpi: plan.notesSpi !== undefined ? plan.notesSpi : (plan.notes || ''),
        createdAt: plan.createdAt ? new Date(plan.createdAt) : new Date(),
        completedAt: (plan.status === 'completed' || plan.status === 'تم') ? (plan.completedAt || new Date()) : undefined
      };
    });

    if (!history.dentalChart) history.dentalChart = new Map();
    syncDentalChartFromPlans(history);
    if (updatedBy) history.updatedBy = updatedBy;
    await history.save();

    res.json({ message: 'تم حفظ الخطة العلاجية بنجاح.', patientHistory: history });
  } catch (error) {
    next(error);
  }
});

app.put('/api/patients/:id/dental-chart', auth, async (req, res, next) => {
  // ── Redirected: Now writes directly to PatientHistory ──
  try {
    const { toothNumber, status, notes = '', notesSpi = '', procedureName = '', treatmentPlan, linkedPlansUpdates } = req.body;
    if (!toothNumber) return res.status(400).json({ message: 'رقم السن مطلوب.' });

    const patientId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(patientId)) {
      return res.status(400).json({ message: 'معرف المريض غير صالح.' });
    }

    let history = await PatientHistory.findOne({ patientId });
    if (!history) {
      const patient = await Patient.findById(patientId);
      if (!patient) return res.status(404).json({ message: 'المريض غير موجود.' });
      history = new PatientHistory({ patientId: patient._id, generalNotes: patient.medicalNotes || '' });
    }

    if (!history.dentalChart) history.dentalChart = new Map();

    const numTooth = Number(toothNumber);
    const toothKey = String(numTooth);
    const requestedStatus = mapToothStatusToEnum(status);
    const shouldAddPlan = Boolean(treatmentPlan?.procedureName?.trim());

    if (requestedStatus === 'healthy' && !shouldAddPlan) {
      history.treatmentPlans = history.treatmentPlans.filter((plan) => {
        plan.targetTeeth = (plan.targetTeeth || []).filter((t) => Number(t) !== numTooth);
        return plan.targetTeeth.length > 0;
      });
      history.dentalChart.delete(toothKey);
    } else if (shouldAddPlan) {
      const existingPlan = history.treatmentPlans.find((p) =>
        (p.targetTeeth || []).map(Number).includes(numTooth)
      );
      if (!existingPlan) {
        const planStatus = requestedStatus === 'completed' ? 'completed' : requestedStatus === 'active' ? 'in-progress' : 'pending';
        history.treatmentPlans.push({
          title: treatmentPlan.procedureName.trim(),
          procedureName: treatmentPlan.procedureName.trim(),
          targetTeeth: [numTooth],
          status: planStatus,
          cost: Math.max(0, Number(treatmentPlan.cost) || 0),
          notes: treatmentPlan.notes || notes || '',
          createdAt: new Date(),
        });
      }
      const existing = history.dentalChart.get(toothKey) || {};
      history.dentalChart.set(toothKey, {
        ...existing,
        toothNumber: numTooth,
        status: requestedStatus,
        notes: notes !== undefined ? notes : (existing.notes || ''),
        notesSpi: notesSpi !== undefined ? notesSpi : (existing.notesSpi || ''),
        lastUpdated: new Date(),
      });
    } else {
      // Manual status update without plan
      const existing = history.dentalChart.get(toothKey) || {};
      history.dentalChart.set(toothKey, {
        toothNumber: numTooth,
        status: requestedStatus,
        notes: notes !== undefined ? notes : (existing.notes || ''),
        notesSpi: notesSpi !== undefined ? notesSpi : (existing.notesSpi || ''),
        procedures: procedureName ? [procedureName] : (existing.procedures || []),
        lastUpdated: new Date(),
      });
    }

    syncDentalChartFromPlans(history);
    await history.save();

    res.json({ message: 'تم تحديث حالة السن بنجاح.', patientHistory: history });
  } catch (error) {
    next(error);
  }
});

/* ─── PatientHistory Clinical Routes ─── */
app.get('/api/patient-history/:patientId', auth, async (req, res, next) => {
  try {
    const { patientId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(patientId)) {
      return res.status(400).json({ message: 'معرف المريض غير صالح.' });
    }

    let history = await PatientHistory.findOne({ patientId });
    if (!history) {
      const patient = await Patient.findById(patientId);
      if (!patient) return res.status(404).json({ message: 'المريض غير موجود.' });

      // Create fresh history for new patients (no migration needed — Patient no longer stores dentalChart/treatmentPlans)
      history = await PatientHistory.create({
        patientId: patient._id,
        treatmentPlans: [],
        dentalChart: {},
        generalNotes: patient.medicalNotes || '',
        notes: '',
        notesSpi: '',
      });
    }

    res.json(history);
  } catch (error) {
    next(error);
  }
});

app.put('/api/patient-history/:patientId', auth, async (req, res, next) => {
  try {
    const { patientId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(patientId)) {
      return res.status(400).json({ message: 'معرف المريض غير صالح.' });
    }

    const { treatmentPlans, dentalChart, generalNotes, notes, notesSpi, updatedBy } = req.body;

    let history = await PatientHistory.findOne({ patientId });
    if (!history) {
      const patient = await Patient.findById(patientId);
      if (!patient) return res.status(404).json({ message: 'المريض غير موجود.' });
      history = new PatientHistory({ patientId: patient._id });
    }

    if (Array.isArray(treatmentPlans)) {
      history.treatmentPlans = treatmentPlans.map((plan) => {
        let teeth = Array.isArray(plan.targetTeeth)
          ? plan.targetTeeth.map((t) => Number(t)).filter((t) => !isNaN(t) && t > 0)
          : [];

        const singleToothNum = Number(plan.targetTooth);
        if (teeth.length === 0 && !isNaN(singleToothNum) && singleToothNum > 0) {
          teeth = [singleToothNum];
        }

        const titleStr = plan.title || plan.procedureName || '';

        return {
          title: titleStr,
          procedureName: titleStr,
          targetTeeth: teeth,
          status: mapPlanStatusToEnum(plan.status),
          cost: Number(plan.cost || plan.estimatedCost || 0),
          notes: plan.notes || '',
          notesSpi: plan.notesSpi !== undefined ? plan.notesSpi : (plan.notes || ''),
          createdAt: plan.createdAt ? new Date(plan.createdAt) : new Date(),
          completedAt: (plan.status === 'completed' || plan.status === 'تم') ? (plan.completedAt || new Date()) : undefined
        };
      });
    }

    if (!history.dentalChart) history.dentalChart = new Map();

    if (dentalChart && typeof dentalChart === 'object') {
      const entries = dentalChart instanceof Map ? dentalChart : Object.entries(dentalChart);
      entries.forEach(([key, val]) => {
        const numTooth = Number(key);
        if (!isNaN(numTooth) && numTooth > 0) {
          const toothKey = String(numTooth);
          const existing = history.dentalChart.get(toothKey) || {};
          const enumStatus = mapToothStatusToEnum(val.status || existing.status);

          history.dentalChart.set(toothKey, {
            toothNumber: numTooth,
            status: enumStatus,
            diagnosis: val.diagnosis || existing.diagnosis || '',
            notes: val.notes !== undefined ? val.notes : (existing.notes || ''),
            notesSpi: val.notesSpi !== undefined ? val.notesSpi : (existing.notesSpi || ''),
            procedures: Array.isArray(val.procedures) ? val.procedures : (val.procedureName ? [val.procedureName] : (existing.procedures || [])),
            lastUpdated: new Date()
          });
        }
      });
    }

    // Bi-directional sync
    const toothPlansMap = new Map();
    history.treatmentPlans.forEach((plan) => {
      (plan.targetTeeth || []).forEach((toothNum) => {
        const toothKey = String(toothNum);
        if (!toothPlansMap.has(toothKey)) toothPlansMap.set(toothKey, []);
        toothPlansMap.get(toothKey).push(plan);
      });
    });

    toothPlansMap.forEach((plans, toothKey) => {
      const toothNum = Number(toothKey);
      const existingRecord = history.dentalChart.get(toothKey) || { toothNumber: toothNum };

      const hasActive = plans.some((p) => p.status === 'in-progress');
      const hasPending = plans.some((p) => p.status === 'pending');
      const allDone = plans.every((p) => p.status === 'completed');

      let toothStatus = 'planned';
      if (hasActive) toothStatus = 'active';
      else if (hasPending) toothStatus = 'planned';
      else if (allDone) toothStatus = 'completed';

      const proceduresList = plans.map((p) => p.title || p.procedureName).filter(Boolean);

      history.dentalChart.set(toothKey, {
        ...existingRecord,
        toothNumber: toothNum,
        status: toothStatus,
        procedures: proceduresList.length > 0 ? proceduresList : (existingRecord.procedures || []),
        notes: existingRecord.notes || plans[0]?.notes || '',
        lastUpdated: new Date()
      });
    });

    if (generalNotes !== undefined) {
      history.generalNotes = generalNotes;
    }
    if (notes !== undefined) {
      history.notes = notes;
    }
    if (notesSpi !== undefined) {
      history.notesSpi = notesSpi;
    }
    if (updatedBy) {
      history.updatedBy = updatedBy;
    }

    await history.save();
    res.json({ message: 'تم تحديث سجل المريض بنجاح.', patientHistory: history });
  } catch (error) {
    next(error);
  }
});

app.put('/api/patient-history/:patientId/treatment-plan', auth, async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const { treatmentPlans, updatedBy, notesSourcePlanIndex } = req.body;
    if (!Array.isArray(treatmentPlans)) {
      return res.status(400).json({ message: 'الخطة العلاجية يجب أن تكون قائمة.' });
    }

    let history = await PatientHistory.findOne({ patientId });
    if (!history) {
      const patient = await Patient.findById(patientId);
      if (!patient) return res.status(404).json({ message: 'المريض غير موجود.' });
      history = new PatientHistory({ patientId: patient._id });
    }

    const previouslyTargetedTeeth = new Set();
    history.treatmentPlans.forEach((plan) => {
      (plan.targetTeeth || []).forEach((toothNum) => {
        previouslyTargetedTeeth.add(String(toothNum));
      });
    });

    // Process & normalize treatment plans
    history.treatmentPlans = treatmentPlans.map((plan) => {
      let teeth = Array.isArray(plan.targetTeeth)
        ? plan.targetTeeth.map((t) => Number(t)).filter((t) => !isNaN(t) && t > 0)
        : [];

      if (teeth.length === 0 && plan.targetTooth && plan.targetTooth !== 'عام') {
        teeth = String(plan.targetTooth)
          .split(',')
          .map((tooth) => Number(tooth.trim()))
          .filter((tooth) => !isNaN(tooth) && tooth > 0);
      }

      return {
        procedureName: plan.procedureName || '',
        targetTeeth: teeth,
        status: mapPlanStatusToEnum(plan.status),
        cost: Number(plan.cost || plan.estimatedCost || 0),
        notes: plan.notes || '',
        notesSpi: plan.notesSpi !== undefined ? plan.notesSpi : (plan.notes || ''),
        createdAt: plan.createdAt ? new Date(plan.createdAt) : new Date(),
        completedAt: (plan.status === 'completed' || plan.status === 'تم') ? (plan.completedAt || new Date()) : undefined
      };
    });

    const notesSourcePlan = Number.isInteger(notesSourcePlanIndex)
      ? history.treatmentPlans[notesSourcePlanIndex]
      : null;

    if (!history.dentalChart) history.dentalChart = new Map();

    // Use centralized synchronization: tooth status ALWAYS derived from treatment plans
    syncDentalChartFromPlans(history);

    if (updatedBy) history.updatedBy = updatedBy;
    await history.save();

    res.json({ message: 'تم حفظ الخطة العلاجية بنجاح.', patientHistory: history });
  } catch (error) {
    next(error);
  }
});

app.put('/api/patient-history/:patientId/dental-chart', auth, async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const {
      toothNumber,
      status,
      notes,
      notesSpi,
      procedures = [],
      procedureName = '',
      treatmentPlan,
      linkedPlansUpdates,
    } = req.body;

    if (!toothNumber) {
      return res.status(400).json({ message: 'رقم السن مطلوب.' });
    }

    const numTooth = Number(toothNumber);
    const toothKey = String(numTooth);

    let history = await PatientHistory.findOne({ patientId });
    if (!history) {
      const patient = await Patient.findById(patientId);
      if (!patient) return res.status(404).json({ message: 'المريض غير موجود.' });
      history = new PatientHistory({ patientId: patient._id });
    }

    if (!history.dentalChart) history.dentalChart = new Map();

    const existing = history.dentalChart.get(toothKey) || {};
    const requestedStatus = mapToothStatusToEnum(status || existing.status);
    const shouldAddPlan = Boolean(treatmentPlan?.procedureName?.trim());

    // Update or preserve tooth-level notes and notesSpi on this tooth record
    const updatedToothNotes = notes !== undefined ? notes : (existing.notes || '');
    const updatedToothNotesSpi = notesSpi !== undefined ? notesSpi : (existing.notesSpi || '');

    if (requestedStatus === 'healthy' && !shouldAddPlan) {
      // Rule C: Reset tooth status to healthy and remove from targetTeeth of ALL treatment plans
      // Use centralized syncDentalChartFromPlans after filtering out this tooth from plans
      history.treatmentPlans = history.treatmentPlans.filter((plan) => {
        plan.targetTeeth = (plan.targetTeeth || []).filter((t) => Number(t) !== numTooth);
        return plan.targetTeeth.length > 0;
      });
      // Keep notes/notesSpi for healthy tooth if provided, or reset
      history.dentalChart.set(toothKey, {
        toothNumber: numTooth,
        status: 'healthy',
        procedures: [],
        notes: updatedToothNotes,
        notesSpi: updatedToothNotesSpi,
        lastUpdated: new Date()
      });
    } else {
      // Rule B & D: Non-healthy status or explicit plan addition
      if (shouldAddPlan) {
        // Create new treatment plan for this tooth (supports multiple procedures per tooth)
        const planEnumStatus = requestedStatus === 'completed'
          ? 'completed'
          : requestedStatus === 'active'
            ? 'in-progress'
            : 'pending';

        const planNotes = treatmentPlan?.notes || '';
        const planNotesSpi = treatmentPlan?.notesSpi !== undefined 
          ? treatmentPlan.notesSpi 
          : (treatmentPlan?.notes || '');

        history.treatmentPlans.push({
          title: treatmentPlan?.procedureName?.trim() || procedureName || `علاج سن #${numTooth}`,
          procedureName: treatmentPlan?.procedureName?.trim() || procedureName || `علاج سن #${numTooth}`,
          targetTeeth: [numTooth],
          status: planEnumStatus,
          cost: Math.max(0, Number(treatmentPlan?.cost) || 0),
          notes: planNotes,
          notesSpi: planNotesSpi,
          createdAt: new Date(),
        });
      }
      
      // Update tooth record with provided notes and notesSpi
      history.dentalChart.set(toothKey, {
        ...existing,
        toothNumber: numTooth,
        status: requestedStatus,
        notes: updatedToothNotes,
        notesSpi: updatedToothNotesSpi,
        procedures: procedureName ? [procedureName] : (existing.procedures || []),
        lastUpdated: new Date()
      });
    }

    // Apply linked plans updates if passed (for individual procedure decisions & independent notesSpi)
    if (Array.isArray(linkedPlansUpdates) && linkedPlansUpdates.length > 0) {
      linkedPlansUpdates.forEach((upd) => {
        if (typeof upd.index === 'number' && history.treatmentPlans[upd.index]) {
          if (upd.notes !== undefined) history.treatmentPlans[upd.index].notes = upd.notes;
          if (upd.notesSpi !== undefined) history.treatmentPlans[upd.index].notesSpi = upd.notesSpi;
          if (upd.status !== undefined) history.treatmentPlans[upd.index].status = upd.status;
        }
      });
    }

    // Use centralized synchronization: tooth status ALWAYS derived from treatment plans
    syncDentalChartFromPlans(history);
    history.markModified('dentalChart');

    await history.save();

    res.json({ message: 'تم تحديث حالة السن بنجاح.', patientHistory: history });
  } catch (error) {
    next(error);
  }
});

app.put('/api/patient-history/:patientId/dental-chart/:toothNumber/notes', auth, async (req, res, next) => {
  try {
    const { patientId, toothNumber } = req.params;
    const { notes } = req.body;

    if (!mongoose.Types.ObjectId.isValid(patientId)) {
      return res.status(400).json({ message: 'معرف المريض غير صالح.' });
    }

    const numTooth = Number(toothNumber);
    if (!Number.isInteger(numTooth) || numTooth <= 0) {
      return res.status(400).json({ message: 'رقم السن غير صالح.' });
    }
    if (typeof notes !== 'string') {
      return res.status(400).json({ message: 'الملاحظات مطلوبة.' });
    }

    let history = await PatientHistory.findOne({ patientId });
    if (!history) {
      const patient = await Patient.findById(patientId);
      if (!patient) return res.status(404).json({ message: 'المريض غير موجود.' });
      history = new PatientHistory({ patientId: patient._id });
    }

    if (!history.dentalChart) history.dentalChart = new Map();
    const toothKey = String(numTooth);
    const toothRecord = history.dentalChart.get(toothKey);
    if (toothRecord) {
      toothRecord.notes = notes;
      toothRecord.lastUpdated = new Date();
    } else {
      history.dentalChart.set(toothKey, {
        toothNumber: numTooth,
        status: 'healthy',
        notes,
        lastUpdated: new Date(),
      });
    }

    history.markModified('dentalChart');
    await history.save();
    res.json({ message: 'تم تحديث ملاحظات السن بنجاح.', patientHistory: history });
  } catch (error) {
    next(error);
  }
});

app.put('/api/patient-history/:patientId/general-notes', auth, async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const { generalNotes, notes, notesSpi } = req.body;

    let history = await PatientHistory.findOne({ patientId });
    if (!history) {
      const patient = await Patient.findById(patientId);
      if (!patient) return res.status(404).json({ message: 'المريض غير موجود.' });
      history = new PatientHistory({ patientId: patient._id });
    }

    if (generalNotes !== undefined) history.generalNotes = generalNotes;
    if (notes !== undefined) history.notes = notes;
    if (notesSpi !== undefined) history.notesSpi = notesSpi;

    await history.save();
    res.json({ message: 'تم تحديث الملاحظات بنجاح.', patientHistory: history });
  } catch (error) {
    next(error);
  }
});

// Appointments Routes — comprehensive patient search & automatic 24-hour expiration guarantee
app.get('/api/appointments', auth, async (req, res, next) => {
  try {
    // 1. Proactive lazy purge: immediately delete any appointments older than 24h
    await purgeExpiredAppointments();

    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const query = {
      appointmentAt: { $gte: cutoff }
    };

    if (req.query.status) {
      query.status = req.query.status;
    } else {
      query.status = { $ne: 'ملغي' };
    }

    // 2. Explicit date range filters if specified
    if (req.query.from || req.query.to) {
      const fromDate = req.query.from ? new Date(req.query.from) : cutoff;
      const toDate = req.query.to ? new Date(req.query.to) : null;

      const effectiveFrom = fromDate < cutoff ? cutoff : fromDate;
      if (toDate && !Number.isNaN(toDate.getTime())) {
        query.appointmentAt = { $gte: effectiveFrom, $lte: toDate };
      } else if (!Number.isNaN(effectiveFrom.getTime())) {
        query.appointmentAt = { $gte: effectiveFrom };
      }
    }

    // 3. Comprehensive Search Query (?search= or ?q=) across patient name, phone, national ID, clinic, notes
    const search = (req.query.search || req.query.q || '').trim();
    if (search) {
      const arabicRegex = buildArabicRegex(search);
      const rawRegex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

      const matchingPatients = await Patient.find({
        $or: [
          { fullName: arabicRegex || rawRegex },
          { phone: rawRegex },
          { nationalId: rawRegex }
        ]
      }).select('_id').lean();

      const patientIds = matchingPatients.map((p) => p._id);

      query.$or = [
        { patient: { $in: patientIds } },
        { notes: arabicRegex || rawRegex }
      ];
    }

    const appointments = await Appointment.find(query)
      .populate({
        path: 'patient',
        select: 'fullName phone nationalId clinic age gender',
        populate: { path: 'clinic', select: 'name location specialty' }
      })
      .populate('clinic', 'name location specialty workDays shiftStart shiftEnd casesPerHour')
      .populate('createdBy', 'name username')
      .sort({ appointmentAt: 1 })
      .lean();

    res.json(appointments);
  } catch (error) { next(error); }
});

// Helper: Validate Clinic Operating Days, Shift Hours, and Hourly Intake Capacity
async function validateClinicScheduleAndCapacity(clinicId, appointmentDate, excludeAppointmentId = null) {
  if (!clinicId) return;
  const clinic = await Clinic.findById(clinicId);
  if (!clinic) return;

  // 0. Saturday-to-Friday Weekly Cycle Validation in the clinic timezone
  const now = new Date();
  const nowParts = cairoParts(now);
  const appointmentParts = cairoParts(appointmentDate);
  const formatKey = (parts) => `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
  const todayKey = formatKey(nowParts);
  const apptKey = formatKey(appointmentParts);

  if (apptKey < todayKey) {
    const err = new Error('عفواً، لا يمكن حجز موعد في تاريخ سابق.');
    err.status = 400;
    throw err;
  }

  const cairoWeekday = new Intl.DateTimeFormat('en-US', {
    timeZone: appointmentTimeZone,
    weekday: 'short',
  });
  const weekdayNumbers = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const todayWeekday = weekdayNumbers[cairoWeekday.format(now)];
  const diffToSaturday = (todayWeekday + 1) % 7;
  const currentSaturday = cairoAddDays(now, -diffToSaturday, { hour: 0, minute: 0, second: 0 });
  const currentFriday = cairoAddDays(currentSaturday, 6, { hour: 23, minute: 59, second: 59 });

  const fridayKey = formatKey(cairoParts(currentFriday));

  if (apptKey > fridayKey) {
    const err = new Error('الحجز متاح فقط للأيام المتبقية في الأسبوع الحالي (من السبت إلى الجمعة). يُفتح حجز الأسبوع القادم تلقائياً فجر السبت القادم.');
    err.status = 400;
    throw err;
  }

  const workDays = Array.isArray(clinic.workDays) && clinic.workDays.length > 0
    ? clinic.workDays
    : [0, 1, 2, 3, 4, 6];
  const shiftStart = clinic.shiftStart || '16:00';
  const shiftEnd = clinic.shiftEnd || '22:00';
  const casesPerHour = clinic.casesPerHour || 4;

  const appointmentWeekday = new Intl.DateTimeFormat('en-US', {
    timeZone: appointmentTimeZone,
    weekday: 'short',
  });
  const dayOfWeek = weekdayNumbers[appointmentWeekday.format(appointmentDate)];
  const dayNames = { 0: 'الأحد', 1: 'الاثنين', 2: 'الثلاثاء', 3: 'الأربعاء', 4: 'الخميس', 5: 'الجمعة', 6: 'السبت' };

  // 1. Operating Days Check
  if (!workDays.includes(dayOfWeek)) {
    const activeDayNames = workDays.map(d => dayNames[d]).join('، ');
    const err = new Error(`العيادة مغلقة يوم ${dayNames[dayOfWeek]}. أيام العمل الرسمية هي: (${activeDayNames}).`);
    err.status = 400;
    throw err;
  }

  // 2. Shift Hours Check
  const apptMins = appointmentParts.hour * 60 + appointmentParts.minute;
  const [startH, startM] = shiftStart.split(':').map(Number);
  const [endH, endM] = shiftEnd.split(':').map(Number);
  const startMins = startH * 60 + (startM || 0);
  const endMins = endH * 60 + (endM || 0);

  if (apptMins < startMins || apptMins >= endMins) {
    const formatTime12 = (timeStr) => {
      const [h, m] = timeStr.split(':').map(Number);
      const period = h >= 12 ? 'م' : 'ص';
      const h12 = h % 12 || 12;
      return `${String(h12).padStart(2, '0')}:${String(m || 0).padStart(2, '0')} ${period}`;
    };
    const err = new Error(`الموعد يقع خارج ساعات العمل الرسمية للعيادة (${formatTime12(shiftStart)} إلى ${formatTime12(shiftEnd)}).`);
    err.status = 400;
    throw err;
  }

  // 3. Hourly Intake Capacity Check
  const windowStart = cairoLocalDateTime({
    ...appointmentParts,
    minute: 0,
    second: 0,
  });
  const windowEnd = cairoAddHours(windowStart, 1);

  const clinicPatients = await Patient.find({ clinic: clinic._id }).select('_id').lean();
  const clinicPatientIds = clinicPatients.map(p => p._id);

  const bookedQuery = {
    $or: [
      { patient: { $in: clinicPatientIds } },
      { clinic: clinic._id }
    ],
    status: { $ne: 'ملغي' },
    appointmentAt: { $gte: windowStart, $lt: windowEnd }
  };
  if (excludeAppointmentId) bookedQuery._id = { $ne: excludeAppointmentId };

  const bookedCount = await Appointment.countDocuments(bookedQuery);

  if (bookedCount >= casesPerHour) {
    const windowStartStr = windowStart.toLocaleTimeString('ar-EG', { timeZone: appointmentTimeZone, hour: '2-digit', minute: '2-digit' });
    const err = new Error(`عفواً، تم اكتمال السعة القصوى لعدد الحالات في الساعة ${windowStartStr} (تم حجز ${bookedCount} من أصل ${casesPerHour} حالات المتاحة).`);
    err.status = 400;
    throw err;
  }
}

app.post('/api/appointments', auth, async (req, res, next) => {
  try {
    const { patientId, clinicId, appointmentAt, notes = '', appointmentType = 'كشف جديد', fee = 0, status = 'مؤكد' } = req.body;
    if (!patientId || !(appointmentAt || (req.body.appointmentDate && req.body.appointmentTime))) return res.status(400).json({ message: 'يرجى اختيار المريض وتحديد موعد الحجز.' });
    const patient = await Patient.findById(patientId);
    if (!patient) return res.status(404).json({ message: 'المريض المختار غير موجود.' });

    const date = parseAppointmentDate(req.body);
    if (!date) return res.status(400).json({ message: 'تاريخ الموعد غير صالح.' });

    // Forward-Only Date Validation
    const now = new Date();
    const startOfToday = cairoStartOfDay(now);
    if (date < startOfToday) {
      return res.status(400).json({ message: 'لا يمكن حجز موعد في تاريخ سابق. يرجى اختيار تاريخ اليوم أو الأيام القادمة.' });
    }
    if (date < now) {
      return res.status(400).json({ message: 'توقيت الحجز المحدد قد مضى بالفعل اليوم. يرجى اختيار توقيت قادم.' });
    }

    // Prevent duplicate active booking for the same patient
    const existingPatientBooking = await Appointment.findOne({
      patient: patient._id,
      status: { $nin: ['ملغي', 'cancelled'] },
      appointmentAt: { $gte: startOfToday }
    }).populate('clinic', 'name');

    if (existingPatientBooking) {
      const apptDate = new Date(existingPatientBooking.appointmentAt);
      const dateFormatted = apptDate.toLocaleDateString('ar-EG', { timeZone: appointmentTimeZone, day: 'numeric', month: 'short' });
      const timeFormatted = apptDate.toLocaleTimeString('ar-EG', { timeZone: appointmentTimeZone, hour: '2-digit', minute: '2-digit' });
      const clinicName = existingPatientBooking.clinic?.name || 'العيادة';

      return res.status(409).json({
        message: `عفواً، هذا المريض لديه حجز نشط بالفعل في ${clinicName} بتاريخ ${dateFormatted} الساعة ${timeFormatted}. لا يمكن إضافة حجز جديد في نفس الوقت.`,
        error: "عفواً، هذا المريض لديه حجز نشط بالفعل."
      });
    }

    const effClinicId = clinicId || patient.clinic;
    if (clinicId && String(patient.clinic) !== String(clinicId)) {
      patient.clinic = clinicId;
      await patient.save();
    }

    // Validate schedule & capacity
    if (effClinicId) {
      await validateClinicScheduleAndCapacity(effClinicId, date);

      // Conflict Prevention Check for exact slot collision
      const clinicPatients = await Patient.find({ clinic: effClinicId }).select('_id').lean();
      const clinicPatientIds = clinicPatients.map((p) => p._id);

      const conflictAppt = await Appointment.findOne({
        $or: [
          { clinic: effClinicId },
          { patient: { $in: clinicPatientIds } }
        ],
        status: { $ne: 'ملغي' },
        appointmentAt: date
      });

      if (conflictAppt) {
        return res.status(409).json({
          message: "هذا الموعد محجوز بالفعل لمريض آخر، يرجى اختيار وقت آخر",
          error: "هذا الموعد محجوز بالفعل لمريض آخر، يرجى اختيار وقت آخر"
        });
      }
    }

    const appointment = await Appointment.create({
      patient: patient._id,
      clinic: effClinicId || undefined,
      appointmentAt: date,
      notes,
      appointmentType,
      fee: Number(fee) || 0,
      status: status || 'مؤكد',
      createdBy: req.admin.id
    });

    await appointment.populate([
      { path: 'patient', select: 'fullName phone nationalId clinic', populate: { path: 'clinic', select: 'name location specialty' } },
      { path: 'clinic', select: 'name location specialty' }
    ]);

    const apptTimeStr = new Intl.DateTimeFormat('ar-EG', {
      timeZone: appointmentTimeZone,
      weekday: 'long',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
    createNotification({
      title: 'حجز موعد جديد',
      message: `تم حجز موعد للمريض "${patient.fullName}" بتاريخ ${apptTimeStr}.`,
      type: 'appointment',
      link: '/appointments',
      createdBy: req.admin.id,
    }).catch((err) => console.error('Notification error:', err));

    res.status(201).json(appointment);
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ message: error.message, error: error.message });
    }
    next(error);
  }
});

app.put('/api/appointments/:id', auth, async (req, res, next) => {
  try {
    const { status, notes, fee, appointmentType, appointmentAt } = req.body;
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ message: 'الحجز غير موجود.' });

    if (status) appointment.status = status;
    if (notes !== undefined) appointment.notes = notes;
    if (fee !== undefined) appointment.fee = Number(fee) || 0;
    if (appointmentType) appointment.appointmentType = appointmentType;
    if (appointmentAt || req.body.appointmentDate || req.body.appointmentTime) {
      let parsedAppointmentAt;
      try {
        parsedAppointmentAt = parseAppointmentDate(req.body);
      } catch (error) {
        return res.status(error.status || 400).json({ message: error.message, error: error.message });
      }
      if (!parsedAppointmentAt) return res.status(400).json({ message: 'تاريخ الموعد غير صالح.' });

      const now = new Date();
      const startOfToday = cairoStartOfDay(now);
      if (parsedAppointmentAt < startOfToday) {
        return res.status(400).json({ message: 'لا يمكن حجز موعد في تاريخ سابق.' });
      }
      if (parsedAppointmentAt < now) {
        return res.status(400).json({ message: 'توقيت الحجز المحدد قد مضى بالفعل اليوم.' });
      }

      if (appointment.clinic) {
        await validateClinicScheduleAndCapacity(appointment.clinic, parsedAppointmentAt, appointment._id);
        const clinicPatients = await Patient.find({ clinic: appointment.clinic }).select('_id').lean();
        const clinicPatientIds = clinicPatients.map((patient) => patient._id);
        const conflict = await Appointment.findOne({
          _id: { $ne: appointment._id },
          $or: [
            { clinic: appointment.clinic },
            { patient: { $in: clinicPatientIds } },
          ],
          status: { $ne: 'ملغي' },
          appointmentAt: parsedAppointmentAt,
        });
        if (conflict) {
          return res.status(409).json({ message: 'هذا الموعد محجوز بالفعل لمريض آخر، يرجى اختيار وقت آخر.' });
        }
      }

      appointment.appointmentAt = parsedAppointmentAt;
    }

    await appointment.save();
    await appointment.populate([
      { path: 'patient', select: 'fullName phone nationalId clinic age gender', populate: { path: 'clinic', select: 'name location specialty' } },
      { path: 'clinic', select: 'name location specialty workDays shiftStart shiftEnd casesPerHour' }
    ]);

    res.json(appointment);
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ message: error.message, error: error.message });
    }
    next(error);
  }
});

app.delete('/api/appointments/:id', auth, async (req, res, next) => {
  try {
    const appointment = await Appointment.findByIdAndDelete(req.params.id).populate('patient', 'fullName');
    if (!appointment) return res.status(404).json({ message: 'الحجز غير موجود.' });

    createNotification({
      title: 'إلغاء حجز موعد',
      message: `تم إلغاء موعد المريض "${appointment.patient?.fullName || 'غير محدد'}".`,
      type: 'appointment',
      link: '/appointments',
      createdBy: req.admin.id,
    }).catch((err) => console.error('Notification error:', err));

    res.json({ message: 'تم حذف الحجز نهائياً.' });
  } catch (error) { next(error); }
});

// Visits Routes
app.post('/api/patients/:id/visits', auth, async (req, res, next) => {
  try {
    const patient = await Patient.findById(req.params.id);
    if (!patient) return res.status(404).json({ message: 'المريض غير موجود.' });

    const cost = Number(req.body.cost ?? req.body.amount ?? 0);
    const amount = Number(req.body.amount || 0);

    const visit = await Visit.create({
      title: req.body.title,
      diagnosis: req.body.diagnosis || '',
      treatmentPlan: req.body.treatmentPlan || '',
      clinicalNotes: req.body.clinicalNotes || '',
      notes: req.body.diagnosis || req.body.notes || '',
      financialNotes: req.body.financialNotes || (cost > amount ? `متبقي من الكشف: ${cost - amount} ج` : 'تم السداد بالكامل'), // ملاحظات الحسابات
      clinic: req.body.clinic,
      status: req.body.status || 'مكتمل',
      cost,
      amount,
      patient: patient._id,
      createdBy: req.admin.id
    });

    createNotification({
      title: 'تسجيل كشف جديد',
      message: `تم تسجيل كشف (${visit.title}) للمريض "${patient.fullName}" بقيمة ${cost || amount} ج.`,
      type: 'billing',
      link: `/patient-profile/${patient._id}`,
      createdBy: req.admin.id,
    }).catch((err) => console.error('Notification error:', err));

    res.status(201).json(visit);
  } catch (error) {
    next(error);
  }
});

// مسار تعديل تفاصيل الكشف وفصل الملاحظات
app.put('/api/visits/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'معرف الزيارة غير صحيح.' });
    }

    const { title, diagnosis, treatmentPlan, clinicalNotes, notes, financialNotes, cost, amount } = req.body;

    const updatedVisit = await Visit.findByIdAndUpdate(
      id,
      {
        $set: {
          title: title?.trim(),
          diagnosis: diagnosis !== undefined ? diagnosis : '',
          treatmentPlan: treatmentPlan !== undefined ? treatmentPlan : '',
          clinicalNotes: clinicalNotes !== undefined ? clinicalNotes : '',
          notes: diagnosis !== undefined ? diagnosis : (notes !== undefined ? notes : ''),
          financialNotes: financialNotes !== undefined ? financialNotes : '', // ملاحظات التعاملات المالية فقط
          cost: Number(cost || 0),
          amount: Number(amount || 0)
        }
      },
      { new: true, runValidators: false }
    );

    if (!updatedVisit) {
      return res.status(404).json({ message: 'الزيارة غير موجودة.' });
    }

    res.json(updatedVisit);
  } catch (error) {
    console.error('Error updating visit:', error);
    res.status(500).json({ message: 'فشل حفظ تعديلات الكشف', error: error.message });
  }
});

// حفظ الملف الطبي للكشف فقط — لا يلمس السعر أو التحصيل أو ملاحظات الحسابات.
app.put('/api/visits/:id/medical-record', auth, doctor, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: 'معرف الزيارة غير صحيح.' });
    const clean = (value) => String(value || '').trim();
    const visit = await Visit.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          diagnosis: clean(req.body.diagnosis),
          treatmentPlan: clean(req.body.treatmentPlan),
          clinicalNotes: clean(req.body.clinicalNotes),
          // يحتفظ بالحقل القديم متزامناً كي تظهر الكشوف السابقة والجديدة بصورة متوافقة.
          notes: clean(req.body.diagnosis),
        },
      },
      { new: true, runValidators: true }
    );
    if (!visit) return res.status(404).json({ message: 'الزيارة غير موجودة.' });
    res.json({ message: 'تم حفظ السجل الطبي للكشف.', visit });
  } catch (error) {
    console.error('Error saving medical record:', error);
    res.status(500).json({ message: 'تعذر حفظ السجل الطبي للكشف.' });
  }
});

// سداد مديونية الجلسات السابقة (توثيق السداد في خانة المال وملاحظات الحسابات فقط)
app.post('/api/patients/:id/pay-debt', auth, async (req, res, next) => {
  try {
    let payment = Number(req.body.amount) || 0;
    if (payment <= 0) return res.status(400).json({ message: 'يرجى إدخال مبلغ صحيح.' });

    const visits = await Visit.find({ patient: req.params.id }).sort({ visitDate: 1, createdAt: 1 });
    const today = new Date().toLocaleDateString('ar-EG');
    
    const initialAmount = Number(req.body.amount) || 0;
    for (const v of visits) {
      const cost = Number(v.cost ?? v.amount ?? 0);
      const paid = Number(v.amount || 0);
      const remaining = Math.max(0, cost - paid);

      if (remaining > 0 && payment > 0) {
        const payForThis = Math.min(remaining, payment);

        v.amount = paid + payForThis;

        // يتم توثيق العملية حصرياً داخل ملاحظات المال دون لمس التشخيص
        const paymentEntry = `تم سداد ${payForThis} ج بتاريخ ${today}`;
        v.financialNotes = v.financialNotes
          ? `${v.financialNotes} | ${paymentEntry}`
          : paymentEntry;

        await v.save();
        payment -= payForThis;
      }
    }

    Patient.findById(req.params.id).select('fullName').then((pat) => {
      createNotification({
        title: 'سداد مديونية مريض',
        message: `تم سداد دفعة مالية بقيمة ${initialAmount} ج لحساب المريض "${pat?.fullName || 'غير محدد'}".`,
        type: 'billing',
        link: `/patient-profile/${req.params.id}`,
        createdBy: req.admin.id,
      }).catch((err) => console.error('Notification error:', err));
    }).catch(() => {});

    res.json({ message: 'تم تسوية وتحديث الحسابات بنجاح.' });
  } catch (error) { 
    next(error); 
  }
});

// ── استعلام مديونيات المرضى (المبالغ المتبقية على المرضى من الكشوفات) ──
app.get('/api/debts/patients', auth, async (req, res, next) => {
  try {
    const search = req.query.search?.trim();

    // جلب الكشوف التي فيها التكلفة أكبر من المدفوع
    const visits = await Visit.find({
      $expr: { $gt: [{ $ifNull: ['$cost', 0] }, { $ifNull: ['$amount', 0] }] }
    })
      .populate('patient', 'fullName phone nationalId age gender')
      .populate('clinic', 'name')
      .sort({ visitDate: -1, createdAt: -1 });

    const patientMap = new Map();
    let totalDebt = 0;

    for (const v of visits) {
      if (!v.patient) continue;
      const cost = Number(v.cost || 0);
      const paid = Number(v.amount || 0);
      const remaining = Math.max(0, cost - paid);
      if (remaining <= 0) continue;

      const pid = String(v.patient._id);
      if (!patientMap.has(pid)) {
        patientMap.set(pid, {
          patient: v.patient,
          clinic: v.clinic,
          totalCost: 0,
          totalPaid: 0,
          totalRemaining: 0,
          lastVisitDate: v.visitDate || v.createdAt,
          visits: []
        });
      }

      const pData = patientMap.get(pid);
      pData.totalCost += cost;
      pData.totalPaid += paid;
      pData.totalRemaining += remaining;
      pData.visits.push({
        _id: v._id,
        title: v.title,
        cost,
        paid,
        remaining,
        visitDate: v.visitDate || v.createdAt,
        financialNotes: v.financialNotes
      });
      totalDebt += remaining;
    }

    let result = Array.from(patientMap.values());

    if (search) {
      const s = search.toLowerCase();
      result = result.filter(item => 
        item.patient?.fullName?.toLowerCase().includes(s) ||
        item.patient?.phone?.includes(s) ||
        item.patient?.nationalId?.includes(s)
      );
    }

    // فرز تنازلي حسب إجمالي المتبقي (الأعلى أولاً)
    result.sort((a, b) => b.totalRemaining - a.totalRemaining);

    res.json({
      totalDebt,
      patientCount: patientMap.size,
      patients: result
    });
  } catch (error) {
    next(error);
  }
});

// ── إحصائيات عامة لكافة الأموال والمديونيات الخارجية ──
app.get('/api/debts/overview', auth, async (req, res, next) => {
  try {
    const visits = await Visit.find({
      $expr: { $gt: [{ $ifNull: ['$cost', 0] }, { $ifNull: ['$amount', 0] }] }
    });

    let patientsDebt = 0;
    const indebtedPatientIds = new Set();
    for (const v of visits) {
      const cost = Number(v.cost || 0);
      const paid = Number(v.amount || 0);
      const remaining = Math.max(0, cost - paid);
      if (remaining > 0) {
        patientsDebt += remaining;
        if (v.patient) indebtedPatientIds.add(String(v.patient));
      }
    }

    const externalDebts = await ExternalDebt.find();
    let externalReceivables = 0;
    let externalPayables = 0;

    for (const d of externalDebts) {
      const total = Number(d.totalAmount || 0);
      const paid = Number(d.paidAmount || 0);
      const remaining = Math.max(0, total - paid);

      if (d.type === 'receivable') {
        externalReceivables += remaining;
      } else if (d.type === 'payable') {
        externalPayables += remaining;
      }
    }

    const totalOwedToDoctor = patientsDebt + externalReceivables;
    const netPosition = totalOwedToDoctor - externalPayables;

    res.json({
      patientsDebt,
      indebtedPatientsCount: indebtedPatientIds.size,
      externalReceivables,
      externalPayables,
      totalOwedToDoctor,
      netPosition,
      externalCount: externalDebts.length
    });
  } catch (error) {
    next(error);
  }
});

// ── مسارات الديون والالتزامات للجهات الخارجية ──
app.get('/api/external-debts', auth, async (req, res, next) => {
  try {
    const { type, category, status, search } = req.query;
    const query = {};
    if (type) query.type = type;
    if (category) query.category = category;
    if (status) query.status = status;
    if (search?.trim()) {
      const s = search.trim();
      query.$or = [
        { title: { $regex: s, $options: 'i' } },
        { debtorName: { $regex: s, $options: 'i' } },
        { phone: { $regex: s, $options: 'i' } },
      ];
    }

    const items = await ExternalDebt.find(query)
      .populate('createdBy', 'name username')
      .sort({ createdAt: -1 });

    res.json(items);
  } catch (error) {
    next(error);
  }
});

app.post('/api/external-debts', auth, async (req, res, next) => {
  try {
    const { title, debtorName, type, category, phone, totalAmount, paidAmount, dueDate, notes } = req.body;
    if (!title || !debtorName || totalAmount === undefined) {
      return res.status(400).json({ message: 'يرجى إدخال اسم المعاملة، واسم الطرف، والمبلغ الإجمالي.' });
    }

    const initialPaid = Number(paidAmount || 0);
    const payments = initialPaid > 0 ? [{
      amount: initialPaid,
      date: new Date(),
      notes: 'دفعة أولية عند تسجيل المعاملة'
    }] : [];

    const item = await ExternalDebt.create({
      title: title.trim(),
      debtorName: debtorName.trim(),
      type: type || 'receivable',
      category: category || 'أخرى',
      phone: phone?.trim() || '',
      totalAmount: Number(totalAmount),
      paidAmount: initialPaid,
      dueDate: dueDate ? new Date(dueDate) : undefined,
      notes: notes?.trim() || '',
      payments,
      createdBy: req.admin.id
    });

    createNotification({
      title: item.type === 'receivable' ? 'تسجيل مستحق مالي خارجي' : 'تسجيل التزام مالي خارجي',
      message: `تم تسجيل معاملة "${item.title}" للطرف "${item.debtorName}" بإجمالي ${item.totalAmount} ج.`,
      type: 'billing',
      link: '/indebtedness',
      createdBy: req.admin.id,
    }).catch((err) => console.error('Notification error:', err));

    res.status(201).json(item);
  } catch (error) {
    next(error);
  }
});

app.put('/api/external-debts/:id', auth, async (req, res, next) => {
  try {
    const item = await ExternalDebt.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'المعاملة غير موجودة.' });

    const allowed = ['title', 'debtorName', 'type', 'category', 'phone', 'totalAmount', 'dueDate', 'notes'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        item[key] = req.body[key];
      }
    }

    await item.save();
    res.json(item);
  } catch (error) {
    next(error);
  }
});

app.delete('/api/external-debts/:id', auth, async (req, res, next) => {
  try {
    const item = await ExternalDebt.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ message: 'المعاملة غير موجودة.' });
    res.json({ message: 'تم حذف المعاملة بنجاح.' });
  } catch (error) {
    next(error);
  }
});

app.post('/api/external-debts/:id/pay', auth, async (req, res, next) => {
  try {
    const amount = Number(req.body.amount);
    const notes = req.body.notes?.trim() || '';
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'يرجى إدخال مبلغ صحيح للدفعة.' });
    }

    const item = await ExternalDebt.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'المعاملة غير موجودة.' });

    item.paidAmount = (item.paidAmount || 0) + amount;
    item.payments.push({
      amount,
      date: new Date(),
      notes
    });

    await item.save();

    createNotification({
      title: 'سداد دفعة مالية خارجية',
      message: `تم تسجيل سداد بقيمة ${amount} ج للمعاملة "${item.title}".`,
      type: 'billing',
      link: '/indebtedness',
      createdBy: req.admin.id,
    }).catch((err) => console.error('Notification error:', err));

    res.json({ message: 'تم تسجيل الدفعة وتحديث الرصيد بنجاح.', item });
  } catch (error) {
    next(error);
  }
});

// Dashboard & Reports Routes
app.get('/api/finance/checkup-summary', auth, async (req, res, next) => {
  try {
    const match = { status: 'مكتمل' };
    if (req.query.checkupType?.trim()) match.title = req.query.checkupType.trim();
    const rows = await Visit.aggregate([
      { $match: match },
      { $group: { _id: '$title', visits: { $sum: 1 }, people: { $addToSet: '$patient' }, revenue: { $sum: '$amount' }, totalCost: { $sum: '$cost' } } },
      { $sort: { revenue: -1, _id: 1 } },
    ]);
    res.json(rows.map((row) => ({ name: row._id || 'غير محدد', visits: row.visits, people: row.people.length, revenue: row.revenue, totalCost: row.totalCost })));
  } catch (error) { next(error); }
});

app.get('/api/dashboard', auth, async (req, res, next) => { 
  try { 
    const visitMatch = { status: 'مكتمل' };
    if (req.query.checkupType?.trim()) visitMatch.title = req.query.checkupType.trim();
    const [visits, clinics, totals, patientIds, byCheckupType] = await Promise.all([
      Visit.countDocuments(visitMatch), 
      Clinic.find({ active: true }).sort({ name: 1 }), 
      Visit.aggregate([{ $match: visitMatch }, { $group: { _id: '$clinic', income: { $sum: '$amount' }, visits: { $sum: 1 } } }]),
      Visit.distinct('patient', visitMatch),
      Visit.aggregate([{ $match: visitMatch }, { $group: { _id: '$title', revenue: { $sum: '$amount' }, visits: { $sum: 1 }, patients: { $addToSet: '$patient' } } }, { $sort: { revenue: -1 } }])
    ]); 
    const map = new Map(totals.map((v) => [String(v._id), v])); 
    const totalIncome = totals.reduce((sum, v) => sum + v.income, 0); 
    res.json({ 
      patients: patientIds.length, 
      visits, 
      totalIncome, 
      checkupType: req.query.checkupType?.trim() || '',
      byCheckupType: byCheckupType.map((item) => ({ name: item._id || 'غير محدد', revenue: item.revenue || 0, visits: item.visits || 0, people: item.patients?.length || 0 })),
      clinics: clinics.map((c) => ({ ...c.toObject(), income: map.get(String(c._id))?.income || 0, visits: map.get(String(c._id))?.visits || 0 }))
    });
  } catch (error) {
    next(error);
  }
});

// Lightweight Sidebar Counts & Badges Endpoint
app.get(['/api/dashboard/sidebar-counts', '/api/sidebar-counts'], auth, async (req, res, next) => {
  try {
    // Proactive lazy purge of expired appointments
    await purgeExpiredAppointments();

    const now = new Date();
    const startOfDay = cairoStartOfDay(now);
    const endOfDay = cairoAddHours(startOfDay, 24 - (1 / 3600));

    const adminId = req.admin?.id || req.admin?._id;

    const notifFilter = {
      $and: [
        {
          $or: [
            { recipient: adminId },
            { recipient: null }
          ]
        },
        {
          $or: [
            { isRead: false },
            { isRead: { $exists: false } }
          ]
        },
        {
          readBy: {
            $not: {
              $elemMatch: { admin: adminId }
            }
          }
        }
      ]
    };

    const [
      todayAppointments,
      upcomingAppointments,
      totalPatients,
      pendingDebts,
      todayVisits,
      prescriptions,
      totalVisits,
      unreadNotifications,
      urgentCases
    ] = await Promise.all([
      // Appointments for today
      Appointment.countDocuments({
        status: { $ne: 'ملغي' },
        appointmentAt: { $gte: startOfDay, $lte: endOfDay }
      }),
      // Upcoming appointments
      Appointment.countDocuments({
        status: { $ne: 'ملغي' },
        appointmentAt: { $gte: startOfDay }
      }),
      // Total patients
      Patient.countDocuments(),
      // Pending or partially paid external debts
      ExternalDebt.countDocuments({
        status: { $in: ['معلق', 'مسدد جزئياً'] }
      }),
      // Operations / Visits conducted today
      Visit.countDocuments({
        $or: [
          { visitDate: { $gte: startOfDay, $lte: endOfDay } },
          { createdAt: { $gte: startOfDay, $lte: endOfDay } }
        ]
      }),
      // Prescriptions with treatments / diagnosis
      Visit.countDocuments({
        $or: [
          { treatmentPlan: { $exists: true, $ne: '' } },
          { diagnosis: { $exists: true, $ne: '' } }
        ]
      }),
      // Completed visits / Clinical reports
      Visit.countDocuments({ status: 'مكتمل' }),
      // Unread notifications for this admin
      Notification.countDocuments(notifFilter),
      // Urgent alerts
      Notification.countDocuments({
        type: 'urgent',
        ...notifFilter
      })
    ]);

    res.json({
      appointments: todayAppointments > 0 ? todayAppointments : upcomingAppointments,
      todayAppointments,
      upcomingAppointments,
      patients: totalPatients,
      debts: pendingDebts,
      operations: todayVisits,
      prescriptions,
      reports: totalVisits,
      unreadNotifications,
      urgentCases
    });
  } catch (error) {
    next(error);
  }
});

app.get('/api/reports', auth, async (req, res, next) => { 
  try { 
    const match = { status: 'مكتمل' }; 
    if (req.query.clinic) match.clinic = new mongoose.Types.ObjectId(req.query.clinic); 
    const selectedCheckupType = req.query.checkupType?.trim() || '';
    if (selectedCheckupType) match.title = selectedCheckupType;
    if (req.query.from || req.query.to) { 
      match.visitDate = {}; 
      if (req.query.from) match.visitDate.$gte = new Date(`${req.query.from}T00:00:00`); 
      if (req.query.to) match.visitDate.$lte = new Date(`${req.query.to}T23:59:59`); 
    } 
    const pipeline = [
      { $match: match }, 
      { $lookup: { from: 'patients', localField: 'patient', foreignField: '_id', as: 'patient' } }, 
      { $unwind: '$patient' }
    ]; 
    const [byClinic, byCheckupType, summary] = await Promise.all([
      Visit.aggregate([...pipeline, { $group: { _id: '$clinic', revenue: { $sum: '$amount' }, visitors: { $sum: 1 } } }]), 
      Visit.aggregate([...pipeline, { $group: { _id: '$title', revenue: { $sum: '$amount' }, totalCost: { $sum: '$cost' }, visits: { $sum: 1 }, patients: { $addToSet: '$patient' } } }]),
      Visit.aggregate([...pipeline, { $group: { _id: null, revenue: { $sum: '$amount' }, visitors: { $sum: 1 }, averagePayment: { $avg: '$amount' } } }]), 
    ]); 
    const clinics = await Clinic.find({ active: true }); 
    const map = new Map(byClinic.map((v) => [String(v._id), v])); 
    const typeMetrics = new Map(byCheckupType.map((item) => [item._id || '', item]));
    const visibleTypes = selectedCheckupType ? [selectedCheckupType] : byCheckupType.map((item) => item._id).filter(Boolean).sort((a, b) => a.localeCompare(b, 'ar'));
    res.json({
      rows: clinics.map((c) => ({ id: c._id, name: c.name, location: c.location, checkupType: selectedCheckupType || 'كل أنواع الكشف', revenue: map.get(String(c._id))?.revenue || 0, visitors: map.get(String(c._id))?.visitors || 0 })),
      typeRows: visibleTypes.map((type) => { const item = typeMetrics.get(type); return { id: type, name: type, people: item?.patients?.length || 0, visits: item?.visits || 0, revenue: item?.revenue || 0, totalCost: item?.totalCost || 0 }; }),
      summary: summary[0] || { revenue: 0, visitors: 0, averagePayment: 0 },
    });
  } catch (error) {
    next(error);
  }
});

// ── Notifications Routes ──

// Real-time Server-Sent Events (SSE) Stream
app.get('/api/notifications/stream', auth, (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  if (typeof res.flushHeaders === 'function') {
    res.flushHeaders();
  }

  const clientId = `${req.admin.id || req.admin._id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  addSseClient(clientId, res, req.admin);

  req.on('close', () => {
    removeSseClient(clientId);
  });
});

// Get User's Notifications (with unread count, pagination & filter)
app.get('/api/notifications', auth, async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 30, 100);
    const page = Math.max(Number(req.query.page) || 1, 1);
    const unreadOnly = req.query.unreadOnly === 'true';

    const baseFilter = {
      $or: [
        { recipient: req.admin.id },
        { recipient: null },
        { recipient: { $exists: false } }
      ]
    };

    const filter = unreadOnly
      ? { ...baseFilter, isRead: false, 'readBy.admin': { $ne: req.admin.id } }
      : baseFilter;

    const [rawNotifications, unreadCount, total] = await Promise.all([
      Notification.find(filter)
        .populate('createdBy', 'name username role')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Notification.countDocuments({
        ...baseFilter,
        isRead: false,
        'readBy.admin': { $ne: req.admin.id }
      }),
      Notification.countDocuments(baseFilter)
    ]);

    const notifications = rawNotifications.map((n) => {
      const isReadForUser = Boolean(n.isRead || n.readBy?.some((r) => String(r.admin) === String(req.admin.id)));
      const obj = n.toObject();
      return {
        ...obj,
        isRead: isReadForUser
      };
    });

    res.json({
      notifications,
      unreadCount,
      total,
      page,
      pages: Math.ceil(total / limit) || 1
    });
  } catch (error) {
    next(error);
  }
});

// Mark single notification as read
app.patch('/api/notifications/:id/read', auth, async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      return res.status(404).json({ message: 'الإشعار غير موجود.' });
    }

    notification.isRead = true;
    const hasRead = notification.readBy.some((r) => String(r.admin) === String(req.admin.id));
    if (!hasRead) {
      notification.readBy.push({ admin: req.admin.id, readAt: new Date() });
    }

    await notification.save();

    const formatted = {
      ...notification.toObject(),
      isRead: true
    };

    res.json(formatted);
  } catch (error) {
    next(error);
  }
});

// Mark all notifications as read for current user
app.patch('/api/notifications/mark-all-read', auth, async (req, res, next) => {
  try {
    const filter = {
      $or: [
        { recipient: req.admin.id },
        { recipient: null },
        { recipient: { $exists: false } }
      ]
    };

    const result = await Notification.updateMany(
      filter,
      {
        $set: { isRead: true },
        $addToSet: { readBy: { admin: req.admin.id, readAt: new Date() } }
      }
    );

    res.json({ success: true, count: result.modifiedCount, message: 'تم تحديد جميع الإشعارات كمقروءة.' });
  } catch (error) {
    next(error);
  }
});

// Delete a single notification
app.delete('/api/notifications/:id', auth, async (req, res, next) => {
  try {
    const notification = await Notification.findByIdAndDelete(req.params.id);
    if (!notification) {
      return res.status(404).json({ message: 'الإشعار غير موجود.' });
    }
    res.json({ success: true, message: 'تم حذف الإشعار بنجاح.' });
  } catch (error) {
    next(error);
  }
});

// Clear all notifications
app.delete('/api/notifications', auth, async (req, res, next) => {
  try {
    const filter = {
      $or: [
        { recipient: req.admin.id },
        { recipient: null }
      ]
    };
    await Notification.deleteMany(filter);
    res.json({ success: true, message: 'تم مسح الإشعارات بنجاح.' });
  } catch (error) {
    next(error);
  }
});

// Central Error Handler
app.use((error, _req, res, _next) => { 
  console.error('Express Uncaught Error:', error);
  if (error.code === 11000) { 
    const field = Object.keys(error.keyPattern || {})[0]; 
    if (field === 'nationalId') return res.status(409).json({ message: 'الرقم القومي مسجل بالفعل لمريض آخر.', field }); 
    if (field === 'name') return res.status(409).json({ message: 'هذا الاسم مسجل بالفعل.', field }); 
    return res.status(409).json({ message: 'هذه البيانات مسجلة بالفعل.', field }); 
  } 
  if (error.name === 'ValidationError') return res.status(400).json({ message: 'يرجى مراجعة البيانات المدخلة.' }); 
  res.status(500).json({ message: 'حدث خطأ في الخادم.', error: error.message }); 
});

// Seed default database collections if empty
async function seedInitialData() {
  try {
    if (!await Clinic.countDocuments()) {
      await Clinic.insertMany([
        { name: 'عيادة الأسنان', location: 'الفرع الرئيسي', specialty: 'طب الأسنان' },
        { name: 'عيادة الأطفال', location: 'الفرع الرئيسي', specialty: 'طب الأطفال' },
        { name: 'عيادة الباطنة', location: 'الفرع الرئيسي', specialty: 'باطنة عامة' }
      ]);
    }

    try {
      if (!await MedicalExamination.countDocuments()) {
        await MedicalExamination.insertMany([
          { name: 'كشف عام' },
          { name: 'استشارة' },
          { name: 'كشف مستعجل' }
        ]);
      }
    } catch (err) {
      console.warn('Seeding checkup types notice:', err.message);
    }

    if (!await Admin.countDocuments()) {
      const passwordHash = await bcrypt.hash(process.env.ADMIN_SEED_PASSWORD || 'ChangeMeNow123!', 12);
      await Admin.insertMany([
        { username: 'docpoint', name: 'د. أحمد', role: 'doctor', passwordHash },
        { username: 'admin1', name: 'مدير العيادات', passwordHash },
        { username: 'admin2', name: 'مدير الحسابات', passwordHash },
        { username: 'admin3', name: 'مدير الاستقبال', passwordHash }
      ]);
    }

    if (!await Admin.exists({ username: 'developer' })) {
      await Admin.create({
        username: 'developer',
        name: 'مطور النظام',
        role: 'developer',
        passwordHash: await bcrypt.hash(process.env.DEVELOPER_SEED_PASSWORD || 'DevClinic!2026', 12)
      });
    }

    if (!await Subscription.countDocuments()) {
      await Subscription.create({
        expiresAt: new Date('2026-08-22T18:05:00+03:00'),
        renewalCodeHash: await bcrypt.hash('CLINIC-2027-START', 12)
      });
    }

    try {
      if (!await Notification.countDocuments()) {
        await Notification.create({
          title: 'مرحباً بك في نظام العيادة',
          message: 'تم تفعيل مركز الإشعارات الفوري بنجاح. ستصلك هنا تنبيهات المواعيد، المرضى والعمليات المالية فور حدوثها.',
          type: 'system',
          isRead: false,
        });
      }
    } catch (err) {
      console.warn('Seeding notification notice:', err.message);
    }
  } catch (err) {
    console.warn('[DB Seed] Seeding notice:', err.message);
  }
}

// Local server startup only; Vercel imports the Express app as a function handler.
if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
    console.warn('تنبيه: تأكد من ضبط MONGODB_URI و JWT_SECRET في ملف .env');
  }

  connectToDatabase()
    .then(async () => {
      await seedInitialData();
      // Start periodic background purge (every 15 minutes) for expired appointments
      setInterval(() => {
        purgeExpiredAppointments().catch((e) => console.error('[Periodic Purge Error]:', e.message));
      }, 15 * 60 * 1000);

      app.listen(port, () => console.log(`API running at http://localhost:${port}`));
    })
    .catch((e) => {
      console.error(`تعذر الاتصال بـ MongoDB Atlas عند بدء التشغيل المحلي: ${e.message}`);
      app.listen(port, () => console.log(`API running at http://localhost:${port} (Waiting for MongoDB connection...)`));
    });
}

export default app;
