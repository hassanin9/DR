import mongoose from 'mongoose';
import Patient from './models/Patient.js';
import Visit from './models/Visit.js';
import Appointment from './models/Appointments.js';
import Pregnancy from './models/Pregnancy.js';
import PregnancyVisit from './models/PregnancyVisit.js';
import DiagnosisTemplate from './models/DiagnosisTemplate.js';
import MedicalTest from './models/MedicalTest.js';
import MedicationTemplate from './models/MedicationTemplate.js';
import ClinicalAlert from './models/ClinicalAlert.js';
import { ensureObgynDefaultsSeeded } from './obgynSeeds.js';

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const toOptNum = (v) => {
  if (v === '' || v === null || v === undefined) return undefined;
  const n = Number(v);
  return Number.isNaN(n) ? undefined : n;
};

const toOptDate = (v) => {
  if (!v) return undefined;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

function sanitizePregnancyVisitPayload(body = {}) {
  const rawVitals = body.vitals || {};
  const rawFetal = body.fetal || {};
  const rawUs = body.ultrasound || {};

  return {
    vitals: {
      ...(toOptNum(rawVitals.weightKg) !== undefined ? { weightKg: toOptNum(rawVitals.weightKg) } : {}),
      ...(toOptNum(rawVitals.systolicBp) !== undefined ? { systolicBp: toOptNum(rawVitals.systolicBp) } : {}),
      ...(toOptNum(rawVitals.diastolicBp) !== undefined ? { diastolicBp: toOptNum(rawVitals.diastolicBp) } : {}),
      ...(toOptNum(rawVitals.temperatureC) !== undefined ? { temperatureC: toOptNum(rawVitals.temperatureC) } : {}),
      ...(toOptNum(rawVitals.pulseBpm) !== undefined ? { pulseBpm: toOptNum(rawVitals.pulseBpm) } : {}),
      ...(rawVitals.edema ? { edema: String(rawVitals.edema).trim() } : {}),
    },
    fetal: {
      ...(toOptNum(rawFetal.fhrBpm) !== undefined ? { fhrBpm: toOptNum(rawFetal.fhrBpm) } : {}),
      ...(rawFetal.movement ? { movement: String(rawFetal.movement).trim() } : {}),
      ...(toOptNum(rawFetal.fundalHeightCm) !== undefined ? { fundalHeightCm: toOptNum(rawFetal.fundalHeightCm) } : {}),
      ...(rawFetal.presentation ? { presentation: String(rawFetal.presentation).trim() } : {}),
      ...(toOptNum(rawFetal.fetalCount) !== undefined ? { fetalCount: toOptNum(rawFetal.fetalCount) } : {}),
    },
    ultrasound: {
      ...(toOptDate(rawUs.date) ? { date: toOptDate(rawUs.date) } : {}),
      ...(rawUs.gaByUs ? { gaByUs: String(rawUs.gaByUs).trim() } : {}),
      ...(rawUs.measurements ? { measurements: String(rawUs.measurements).trim() } : {}),
      ...(toOptNum(rawUs.estimatedFetalWeightGrams) !== undefined ? { estimatedFetalWeightGrams: toOptNum(rawUs.estimatedFetalWeightGrams) } : {}),
      ...(rawUs.placentaState ? { placentaState: String(rawUs.placentaState).trim() } : {}),
      ...(rawUs.amnioticFluid ? { amnioticFluid: String(rawUs.amnioticFluid).trim() } : {}),
      ...(rawUs.notes ? { notes: String(rawUs.notes).trim() } : {}),
    },
  };
}

function computeEddFromLmp(lmpDate) {
  if (!lmpDate) return null;
  const d = new Date(lmpDate);
  if (Number.isNaN(d.getTime())) return null;
  const edd = new Date(d.getTime() + 280 * 24 * 60 * 60 * 1000);
  return edd;
}

function computeGaFromEdd(eddDate, refDate = new Date()) {
  if (!eddDate) return null;
  const edd = new Date(eddDate);
  const ref = new Date(refDate);
  if (Number.isNaN(edd.getTime()) || Number.isNaN(ref.getTime())) return null;
  // LMP is EDD - 280 days
  const lmpMs = edd.getTime() - 280 * 24 * 60 * 60 * 1000;
  const diffDays = Math.floor((ref.getTime() - lmpMs) / (24 * 60 * 60 * 1000));
  if (diffDays < 0) return { weeks: 0, days: 0, totalDays: 0 };
  return {
    weeks: Math.floor(diffDays / 7),
    days: diffDays % 7,
    totalDays: diffDays,
  };
}

export function registerObgynRoutes(app, { auth, doctor }) {
  // ─────────────────────────────────────────────────────────────
  // 0. Delete Patient & Cascade Cleanup (Doctor / Developer only)
  // ─────────────────────────────────────────────────────────────
  app.delete('/api/patients/:id', auth, doctor, async (req, res, next) => {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({ message: 'معرف المريضة غير صحيح.' });
      }
      const patient = await Patient.findByIdAndDelete(req.params.id);
      if (!patient) {
        return res.status(404).json({ message: 'ملف المريضة غير موجود.' });
      }

      await Promise.all([
        Visit.deleteMany({ patient: patient._id }),
        Appointment.deleteMany({ patient: patient._id }),
        PregnancyVisit.deleteMany({ patient: patient._id }),
        Pregnancy.deleteMany({ patient: patient._id }),
        MedicalTest.deleteMany({ patient: patient._id }),
        ClinicalAlert.deleteMany({ patient: patient._id }),
      ]);

      res.json({ message: 'تم حذف ملف المريضة وجميع السجلات المرتبطة به بنجاح.' });
    } catch (error) {
      next(error);
    }
  });

  // ─────────────────────────────────────────────────────────────
  // 1. Diagnosis Library & Visit Templates
  // ─────────────────────────────────────────────────────────────
  app.get('/api/obgyn/templates', auth, async (req, res, next) => {
    try {
      await ensureObgynDefaultsSeeded();
      const { type } = req.query;
      const filter = type ? { type } : {};
      const templates = await DiagnosisTemplate.find(filter)
        .sort({ isFavorite: -1, usageCount: -1, nameAr: 1 })
        .lean();
      res.json(templates);
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/obgyn/templates', auth, doctor, async (req, res, next) => {
    try {
      const nameAr = String(req.body.nameAr || '').trim();
      if (!nameAr) {
        return res.status(400).json({ message: 'الاسم العربي للتشخيص أو القالب مطلوب.' });
      }
      const doc = await DiagnosisTemplate.create({
        type: req.body.type === 'visit_template' ? 'visit_template' : 'diagnosis',
        nameAr,
        nameEn: String(req.body.nameEn || '').trim(),
        category: String(req.body.category || 'عام').trim(),
        defaultNotes: String(req.body.defaultNotes || '').trim(),
        templateFields: req.body.templateFields || {},
        isFavorite: Boolean(req.body.isFavorite),
        isSystemDefault: false,
        createdBy: req.admin.id,
      });
      res.status(201).json(doc);
    } catch (error) {
      next(error);
    }
  });

  app.put('/api/obgyn/templates/:templateId', auth, doctor, async (req, res, next) => {
    try {
      if (!isValidId(req.params.templateId)) {
        return res.status(400).json({ message: 'معرف القالب غير صحيح.' });
      }
      const allowed = ['type', 'nameAr', 'nameEn', 'category', 'defaultNotes', 'templateFields', 'isFavorite'];
      const updates = {};
      for (const key of allowed) {
        if (Object.prototype.hasOwnProperty.call(req.body, key)) {
          updates[key] = req.body[key];
        }
      }
      const updated = await DiagnosisTemplate.findByIdAndUpdate(
        req.params.templateId,
        { $set: updates },
        { new: true, runValidators: true }
      );
      if (!updated) return res.status(404).json({ message: 'القالب غير موجود.' });
      res.json(updated);
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/obgyn/templates/:templateId/use', auth, async (req, res, next) => {
    try {
      if (!isValidId(req.params.templateId)) {
        return res.status(400).json({ message: 'معرف القالب غير صحيح.' });
      }
      const updated = await DiagnosisTemplate.findByIdAndUpdate(
        req.params.templateId,
        { $inc: { usageCount: 1 }, $set: { lastUsedAt: new Date() } },
        { new: true }
      );
      if (!updated) return res.status(404).json({ message: 'القالب غير موجود.' });
      res.json(updated);
    } catch (error) {
      next(error);
    }
  });

  app.delete('/api/obgyn/templates/:templateId', auth, doctor, async (req, res, next) => {
    try {
      if (!isValidId(req.params.templateId)) {
        return res.status(400).json({ message: 'معرف القالب غير صحيح.' });
      }
      const deleted = await DiagnosisTemplate.findByIdAndDelete(req.params.templateId);
      if (!deleted) return res.status(404).json({ message: 'القالب غير موجود.' });
      res.json({ message: 'تم حذف القالب بنجاح.' });
    } catch (error) {
      next(error);
    }
  });

  // ─────────────────────────────────────────────────────────────
  // 2. Medication & Instructions Library
  // ─────────────────────────────────────────────────────────────
  app.get('/api/obgyn/medications', auth, async (req, res, next) => {
    try {
      await ensureObgynDefaultsSeeded();
      const meds = await MedicationTemplate.find().sort({ category: 1, name: 1 }).lean();
      res.json(meds);
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/obgyn/medications', auth, doctor, async (req, res, next) => {
    try {
      const name = String(req.body.name || '').trim();
      if (!name) return res.status(400).json({ message: 'اسم الدواء مطلوب.' });
      const doc = await MedicationTemplate.create({
        name,
        scientificName: String(req.body.scientificName || '').trim(),
        tradeName: String(req.body.tradeName || '').trim(),
        category: String(req.body.category || 'عام').trim(),
        doctorNotes: String(req.body.doctorNotes || '').trim(),
        instructions: String(req.body.instructions || '').trim(),
        warnings: String(req.body.warnings || '').trim(),
        pregnancySafe: req.body.pregnancySafe || 'غير محدد',
        lactationSafe: req.body.lactationSafe || 'غير محدد',
        isSystemDefault: false,
        createdBy: req.admin.id,
      });
      res.status(201).json(doc);
    } catch (error) {
      next(error);
    }
  });

  app.put('/api/obgyn/medications/:medId', auth, doctor, async (req, res, next) => {
    try {
      if (!isValidId(req.params.medId)) {
        return res.status(400).json({ message: 'معرف الدواء غير صحيح.' });
      }
      const allowed = [
        'name', 'scientificName', 'tradeName', 'category',
        'doctorNotes', 'instructions', 'warnings', 'pregnancySafe', 'lactationSafe',
      ];
      const updates = {};
      for (const key of allowed) {
        if (Object.prototype.hasOwnProperty.call(req.body, key)) {
          updates[key] = req.body[key];
        }
      }
      const updated = await MedicationTemplate.findByIdAndUpdate(
        req.params.medId,
        { $set: updates },
        { new: true, runValidators: true }
      );
      if (!updated) return res.status(404).json({ message: 'الدواء غير موجود.' });
      res.json(updated);
    } catch (error) {
      next(error);
    }
  });

  app.delete('/api/obgyn/medications/:medId', auth, doctor, async (req, res, next) => {
    try {
      if (!isValidId(req.params.medId)) {
        return res.status(400).json({ message: 'معرف الدواء غير صحيح.' });
      }
      const deleted = await MedicationTemplate.findByIdAndDelete(req.params.medId);
      if (!deleted) return res.status(404).json({ message: 'الدواء غير موجود.' });
      res.json({ message: 'تم حذف الدواء من المكتبة.' });
    } catch (error) {
      next(error);
    }
  });

  // ─────────────────────────────────────────────────────────────
  // 3. Patient Structured OB/GYN Medical History
  // ─────────────────────────────────────────────────────────────
  app.put('/api/patients/:id/obgyn-history', auth, doctor, async (req, res, next) => {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({ message: 'معرف المريضة غير صحيح.' });
      }
      const patient = await Patient.findById(req.params.id);
      if (!patient) return res.status(404).json({ message: 'المريضة غير موجودة.' });

      const payload = req.body.obgynHistory || req.body || {};
      const current = patient.obgynHistory ? patient.obgynHistory.toObject() : {};

      const normalizeItems = (arr) =>
        Array.isArray(arr)
          ? arr
              .filter((item) => item && String(item.text || '').trim())
              .map((item) => ({
                ...item,
                text: String(item.text).trim(),
                source: String(item.source || 'الطبيب').trim(),
                recordedAt: item.recordedAt ? new Date(item.recordedAt) : new Date(),
                recordedBy: item.recordedBy || req.admin.id,
              }))
          : undefined;

      const updatedHistory = { ...current };

      for (const listKey of ['chronicDiseases', 'previousSurgeries', 'allergies', 'currentMedications', 'importantNotes']) {
        if (payload[listKey] !== undefined) {
          updatedHistory[listKey] = normalizeItems(payload[listKey]) || [];
        }
      }

      if (payload.gynecologicalHistory !== undefined) {
        updatedHistory.gynecologicalHistory = {
          notes: String(payload.gynecologicalHistory?.notes || '').trim(),
          source: String(payload.gynecologicalHistory?.source || 'الطبيب').trim(),
          recordedAt: new Date(),
        };
      }

      if (payload.menstrualHistory !== undefined) {
        updatedHistory.menstrualHistory = {
          lastPeriodDate: payload.menstrualHistory?.lastPeriodDate ? new Date(payload.menstrualHistory.lastPeriodDate) : undefined,
          cycleLengthDays: payload.menstrualHistory?.cycleLengthDays ? Number(payload.menstrualHistory.cycleLengthDays) : undefined,
          regularity: String(payload.menstrualHistory?.regularity || '').trim(),
          notes: String(payload.menstrualHistory?.notes || '').trim(),
          source: String(payload.menstrualHistory?.source || 'المريضة').trim(),
          recordedAt: new Date(),
        };
      }

      if (payload.obstetricSummary !== undefined) {
        updatedHistory.obstetricSummary = {
          gravida: Number(payload.obstetricSummary?.gravida || 0),
          para: Number(payload.obstetricSummary?.para || 0),
          abortions: Number(payload.obstetricSummary?.abortions || 0),
          living: Number(payload.obstetricSummary?.living || 0),
          notes: String(payload.obstetricSummary?.notes || '').trim(),
          source: String(payload.obstetricSummary?.source || 'الطبيب').trim(),
          recordedAt: new Date(),
        };
      }

      patient.obgynHistory = updatedHistory;
      await patient.save();
      res.json({ patient });
    } catch (error) {
      next(error);
    }
  });

  // ─────────────────────────────────────────────────────────────
  // 4. Pregnancy Files & Antenatal Visits
  // ─────────────────────────────────────────────────────────────
  app.get('/api/patients/:id/pregnancies', auth, async (req, res, next) => {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({ message: 'معرف المريضة غير صحيح.' });
      }
      const pregnancies = await Pregnancy.find({ patient: req.params.id })
        .populate('createdBy', 'name username')
        .sort({ createdAt: -1 })
        .lean();

      const pregnancyIds = pregnancies.map((p) => p._id);
      const visits = await PregnancyVisit.find({ pregnancy: { $in: pregnancyIds } })
        .populate('createdBy', 'name username')
        .sort({ visitDate: -1 })
        .lean();

      const visitsByPregnancy = {};
      for (const v of visits) {
        const key = String(v.pregnancy);
        if (!visitsByPregnancy[key]) visitsByPregnancy[key] = [];
        visitsByPregnancy[key].push(v);
      }

      const enriched = pregnancies.map((p) => ({
        ...p,
        visits: visitsByPregnancy[String(p._id)] || [],
      }));

      res.json(enriched);
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/patients/:id/pregnancies', auth, doctor, async (req, res, next) => {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({ message: 'معرف المريضة غير صحيح.' });
      }
      const patient = await Patient.findById(req.params.id);
      if (!patient) return res.status(404).json({ message: 'المريضة غير موجودة.' });

      const lmpDate = req.body.lmpDate ? new Date(req.body.lmpDate) : null;
      let eddDate = req.body.eddDate ? new Date(req.body.eddDate) : null;
      let eddSource = req.body.eddSource || 'LMP';

      if (lmpDate && Number.isNaN(lmpDate.getTime())) {
        return res.status(400).json({ message: 'تاريخ آخر دورة شهرية (LMP) غير صالح.' });
      }
      if (!eddDate && lmpDate) {
        eddDate = computeEddFromLmp(lmpDate);
        eddSource = 'LMP';
      }
      if (eddDate && Number.isNaN(eddDate.getTime())) {
        return res.status(400).json({ message: 'تاريخ الولادة المتوقع (EDD) غير صالح.' });
      }

      const pregnancy = await Pregnancy.create({
        patient: patient._id,
        createdBy: req.admin.id,
        updatedBy: req.admin.id,
        startDate: req.body.startDate ? new Date(req.body.startDate) : new Date(),
        lmpDate: lmpDate || undefined,
        eddDate: eddDate || undefined,
        eddSource,
        gravida: Number(req.body.gravida ?? 1),
        para: Number(req.body.para ?? 0),
        abortions: Number(req.body.abortions ?? 0),
        pregnancyType: req.body.pregnancyType || 'مفرد',
        riskLevel: req.body.riskLevel || 'منخفضة',
        riskNotes: String(req.body.riskNotes || '').trim(),
        notes: String(req.body.notes || '').trim(),
        status: 'حمل مستمر',
        nextFollowUpDate: req.body.nextFollowUpDate ? new Date(req.body.nextFollowUpDate) : undefined,
      });

      res.status(201).json({ ...pregnancy.toObject(), visits: [] });
    } catch (error) {
      next(error);
    }
  });

  app.put('/api/pregnancies/:pregnancyId', auth, doctor, async (req, res, next) => {
    try {
      if (!isValidId(req.params.pregnancyId)) {
        return res.status(400).json({ message: 'معرف ملف الحمل غير صحيح.' });
      }
      const pregnancy = await Pregnancy.findById(req.params.pregnancyId);
      if (!pregnancy) return res.status(404).json({ message: 'ملف الحمل غير موجود.' });

      const fields = [
        'startDate', 'lmpDate', 'eddDate', 'eddSource', 'gravida', 'para',
        'abortions', 'pregnancyType', 'riskLevel', 'riskNotes', 'notes',
        'status', 'nextFollowUpDate', 'outcome',
      ];
      for (const f of fields) {
        if (Object.prototype.hasOwnProperty.call(req.body, f)) {
          if (['startDate', 'lmpDate', 'eddDate', 'nextFollowUpDate'].includes(f)) {
            pregnancy[f] = req.body[f] ? new Date(req.body[f]) : undefined;
          } else {
            pregnancy[f] = req.body[f];
          }
        }
      }
      // Recalculate EDD if LMP changed and eddSource is LMP and eddDate wasn't explicitly set
      if (req.body.lmpDate && !req.body.eddDate && pregnancy.eddSource === 'LMP') {
        pregnancy.eddDate = computeEddFromLmp(pregnancy.lmpDate);
      }
      pregnancy.updatedBy = req.admin.id;
      await pregnancy.save();
      res.json(pregnancy);
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/pregnancies/:pregnancyId/visits', auth, doctor, async (req, res, next) => {
    try {
      if (!isValidId(req.params.pregnancyId)) {
        return res.status(400).json({ message: 'معرف ملف الحمل غير صحيح.' });
      }
      const pregnancy = await Pregnancy.findById(req.params.pregnancyId);
      if (!pregnancy) return res.status(404).json({ message: 'ملف الحمل غير موجود.' });

      const visitDate = toOptDate(req.body.visitDate) || new Date();
      let gaWeeks = toOptNum(req.body.gestationalAgeWeeks);
      let gaDays = toOptNum(req.body.gestationalAgeDays);
      if (gaDays !== undefined && (gaDays < 0 || gaDays > 6)) {
        gaDays = Math.max(0, Math.min(6, gaDays));
      }

      if (gaWeeks === undefined && pregnancy.eddDate) {
        const ga = computeGaFromEdd(pregnancy.eddDate, visitDate);
        if (ga) {
          gaWeeks = ga.weeks;
          gaDays = ga.days;
        }
      }

      const sanitized = sanitizePregnancyVisitPayload(req.body);

      const visit = await PregnancyVisit.create({
        pregnancy: pregnancy._id,
        patient: pregnancy.patient,
        linkedVisit: req.body.linkedVisit && isValidId(req.body.linkedVisit) ? req.body.linkedVisit : undefined,
        createdBy: req.admin.id,
        updatedBy: req.admin.id,
        visitDate,
        gestationalAgeWeeks: gaWeeks,
        gestationalAgeDays: gaDays,
        chiefComplaint: String(req.body.chiefComplaint || '').trim(),
        symptoms: Array.isArray(req.body.symptoms) ? req.body.symptoms : [],
        vitals: sanitized.vitals,
        fetal: sanitized.fetal,
        ultrasound: sanitized.ultrasound,
        labTests: Array.isArray(req.body.labTests) ? req.body.labTests : [],
        diagnosis: String(req.body.diagnosis || '').trim(),
        treatment: String(req.body.treatment || '').trim(),
        instructions: String(req.body.instructions || '').trim(),
        nextFollowUpDate: toOptDate(req.body.nextFollowUpDate),
        doctorNotes: String(req.body.doctorNotes || '').trim(),
      });

      // Update pregnancy next follow-up date if provided
      if (req.body.nextFollowUpDate) {
        pregnancy.nextFollowUpDate = new Date(req.body.nextFollowUpDate);
        await pregnancy.save();
      }

      // Check reference thresholds for clinical alerts (never diagnoses or prescribes)
      const alertsToCreate = [];
      const sys = Number(visit.vitals?.systolicBp);
      const dia = Number(visit.vitals?.diastolicBp);
      const temp = Number(visit.vitals?.temperatureC);
      const fhr = Number(visit.fetal?.fhrBpm);

      if ((sys && sys >= 140) || (dia && dia >= 90)) {
        alertsToCreate.push({
          patient: pregnancy.patient,
          pregnancy: pregnancy._id,
          alertType: 'abnormal_measurement',
          severity: 'high',
          title: 'تنبيه مرجعي: قراءة ضغط دم مرتفعة أثناء الحمل',
          message: `تم تسجيل ضغط دم (${sys || '?'}/${dia || '?'}) في متابعة الحمل. يُرجى مراجعة القياس والتقييم السريري.`,
          reason: 'تجاوز الحد المرجعي المعتاد لضغط الدم أثناء الحمل (≥ 140/90).',
          dueDate: visitDate,
          createdBy: req.admin.id,
        });
      }
      if (temp && temp >= 38) {
        alertsToCreate.push({
          patient: pregnancy.patient,
          pregnancy: pregnancy._id,
          alertType: 'abnormal_measurement',
          severity: 'high',
          title: 'تنبيه مرجعي: ارتفاع درجة الحرارة',
          message: `تم تسجيل درجة حرارة (${temp}°C). يُرجى مراجعة المريضة وتقييم السبب.`,
          reason: 'درجة الحرارة ≥ 38°C.',
          dueDate: visitDate,
          createdBy: req.admin.id,
        });
      }
      if (fhr && (fhr < 110 || fhr > 160)) {
        alertsToCreate.push({
          patient: pregnancy.patient,
          pregnancy: pregnancy._id,
          alertType: 'abnormal_measurement',
          severity: 'high',
          title: 'تنبيه مرجعي: معدل نبض الجنين خارج النطاق المعتاد',
          message: `تم تسجيل نبض الجنين (${fhr} نبضة/دقيقة). النطاق المرجعي المعتاد (110–160). يُرجى المراجعة.`,
          reason: 'معدل نبض الجنين خارج النطاق المرجعي (110 - 160).',
          dueDate: visitDate,
          createdBy: req.admin.id,
        });
      }

      if (alertsToCreate.length > 0) {
        await ClinicalAlert.insertMany(alertsToCreate);
      }

      res.status(201).json(visit);
    } catch (error) {
      next(error);
    }
  });

  app.put('/api/pregnancy-visits/:visitId', auth, doctor, async (req, res, next) => {
    try {
      if (!isValidId(req.params.visitId)) {
        return res.status(400).json({ message: 'معرف زيارة متابعة الحمل غير صحيح.' });
      }
      const sanitized = sanitizePregnancyVisitPayload(req.body);
      const updates = { updatedBy: req.admin.id };
      if (req.body.visitDate !== undefined) updates.visitDate = toOptDate(req.body.visitDate) || new Date();
      if (req.body.gestationalAgeWeeks !== undefined) updates.gestationalAgeWeeks = toOptNum(req.body.gestationalAgeWeeks);
      if (req.body.gestationalAgeDays !== undefined) {
        const d = toOptNum(req.body.gestationalAgeDays);
        updates.gestationalAgeDays = d !== undefined ? Math.max(0, Math.min(6, d)) : undefined;
      }
      if (req.body.chiefComplaint !== undefined) updates.chiefComplaint = String(req.body.chiefComplaint || '').trim();
      if (req.body.symptoms !== undefined) updates.symptoms = Array.isArray(req.body.symptoms) ? req.body.symptoms : [];
      if (req.body.vitals !== undefined) updates.vitals = sanitized.vitals;
      if (req.body.fetal !== undefined) updates.fetal = sanitized.fetal;
      if (req.body.ultrasound !== undefined) updates.ultrasound = sanitized.ultrasound;
      if (req.body.labTests !== undefined) updates.labTests = Array.isArray(req.body.labTests) ? req.body.labTests : [];
      if (req.body.diagnosis !== undefined) updates.diagnosis = String(req.body.diagnosis || '').trim();
      if (req.body.treatment !== undefined) updates.treatment = String(req.body.treatment || '').trim();
      if (req.body.instructions !== undefined) updates.instructions = String(req.body.instructions || '').trim();
      if (req.body.nextFollowUpDate !== undefined) updates.nextFollowUpDate = toOptDate(req.body.nextFollowUpDate);
      if (req.body.doctorNotes !== undefined) updates.doctorNotes = String(req.body.doctorNotes || '').trim();

      const updated = await PregnancyVisit.findByIdAndUpdate(
        req.params.visitId,
        { $set: updates },
        { new: true, runValidators: true }
      );
      if (!updated) return res.status(404).json({ message: 'زيارة متابعة الحمل غير موجودة.' });
      res.json(updated);
    } catch (error) {
      next(error);
    }
  });

  app.delete('/api/pregnancy-visits/:visitId', auth, doctor, async (req, res, next) => {
    try {
      if (!isValidId(req.params.visitId)) {
        return res.status(400).json({ message: 'معرف الزيارة غير صحيح.' });
      }
      const deleted = await PregnancyVisit.findByIdAndDelete(req.params.visitId);
      if (!deleted) return res.status(404).json({ message: 'زيارة متابعة الحمل غير موجودة.' });
      res.json({ message: 'تم حذف زيارة متابعة الحمل.' });
    } catch (error) {
      next(error);
    }
  });

  // ─────────────────────────────────────────────────────────────
  // 5. Medical Tests & Lab Results
  // ─────────────────────────────────────────────────────────────
  app.get('/api/patients/:id/tests', auth, async (req, res, next) => {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({ message: 'معرف المريضة غير صحيح.' });
      }
      const tests = await MedicalTest.find({ patient: req.params.id })
        .populate('createdBy', 'name username')
        .populate('reviewedBy', 'name username')
        .sort({ testDate: -1, createdAt: -1 })
        .lean();
      res.json(tests);
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/patients/:id/tests', auth, doctor, async (req, res, next) => {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({ message: 'معرف المريضة غير صحيح.' });
      }
      const testName = String(req.body.testName || '').trim();
      const resultValue = String(req.body.resultValue || '').trim();
      if (!testName || !resultValue) {
        return res.status(400).json({ message: 'اسم التحليل والنتيجة مطلوبان.' });
      }
      const attachmentUrl = String(req.body.attachmentUrl || '');
      if (attachmentUrl.length > 3 * 1024 * 1024) {
        return res.status(400).json({ message: 'حجم المرفق كبير جداً (الحد الأقصى 2 ميجابايت).' });
      }

      const parsedNum = Number(resultValue);
      const numericValue = req.body.numericValue !== undefined && req.body.numericValue !== ''
        ? Number(req.body.numericValue)
        : (!Number.isNaN(parsedNum) && resultValue !== '' ? parsedNum : undefined);

      const test = await MedicalTest.create({
        patient: req.params.id,
        visit: req.body.visit && isValidId(req.body.visit) ? req.body.visit : undefined,
        pregnancy: req.body.pregnancy && isValidId(req.body.pregnancy) ? req.body.pregnancy : undefined,
        testName,
        category: String(req.body.category || 'تحاليل عامة').trim(),
        testDate: req.body.testDate ? new Date(req.body.testDate) : new Date(),
        resultValue,
        numericValue,
        unit: String(req.body.unit || '').trim(),
        referenceRange: String(req.body.referenceRange || '').trim(),
        isAbnormal: Boolean(req.body.isAbnormal),
        reviewed: Boolean(req.body.reviewed),
        reviewedAt: req.body.reviewed ? new Date() : undefined,
        reviewedBy: req.body.reviewed ? req.admin.id : undefined,
        notes: String(req.body.notes || '').trim(),
        attachmentUrl,
        attachmentName: String(req.body.attachmentName || '').trim(),
        createdBy: req.admin.id,
      });

      res.status(201).json(test);
    } catch (error) {
      next(error);
    }
  });

  app.put('/api/tests/:testId', auth, doctor, async (req, res, next) => {
    try {
      if (!isValidId(req.params.testId)) {
        return res.status(400).json({ message: 'معرف التحليل غير صحيح.' });
      }
      const test = await MedicalTest.findById(req.params.testId);
      if (!test) return res.status(404).json({ message: 'التحليل غير موجود.' });

      const fields = ['testName', 'category', 'testDate', 'resultValue', 'numericValue', 'unit', 'referenceRange', 'isAbnormal', 'reviewed', 'notes'];
      for (const f of fields) {
        if (Object.prototype.hasOwnProperty.call(req.body, f)) {
          test[f] = req.body[f];
        }
      }
      if (req.body.reviewed === true && !test.reviewedAt) {
        test.reviewedAt = new Date();
        test.reviewedBy = req.admin.id;
      }
      await test.save();
      res.json(test);
    } catch (error) {
      next(error);
    }
  });

  app.delete('/api/tests/:testId', auth, doctor, async (req, res, next) => {
    try {
      if (!isValidId(req.params.testId)) {
        return res.status(400).json({ message: 'معرف التحليل غير صحيح.' });
      }
      const deleted = await MedicalTest.findByIdAndDelete(req.params.testId);
      if (!deleted) return res.status(404).json({ message: 'التحليل غير موجود.' });
      res.json({ message: 'تم حذف التحليل.' });
    } catch (error) {
      next(error);
    }
  });

  // ─────────────────────────────────────────────────────────────
  // 6. Clinical Alerts & Follow-up Reminders
  // ─────────────────────────────────────────────────────────────
  app.get('/api/patients/:id/alerts', auth, async (req, res, next) => {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({ message: 'معرف المريضة غير صحيح.' });
      }
      const patientId = req.params.id;
      const now = new Date();

      const [storedAlerts, unreviewedTests, activePregnancies, recentVisits] = await Promise.all([
        ClinicalAlert.find({ patient: patientId }).sort({ status: 1, createdAt: -1 }).lean(),
        MedicalTest.find({ patient: patientId, reviewed: false }).sort({ testDate: -1 }).lean(),
        Pregnancy.find({ patient: patientId, status: 'حمل مستمر' }).lean(),
        Visit.find({ patient: patientId, nextFollowUpDate: { $exists: true, $ne: null } })
          .sort({ nextFollowUpDate: -1 })
          .limit(5)
          .lean(),
      ]);

      const dynamicAlerts = [];

      for (const t of unreviewedTests) {
        dynamicAlerts.push({
          _id: `dyn-test-${t._id}`,
          isDynamic: true,
          sourceType: 'test',
          sourceId: t._id,
          alertType: 'unreviewed_test',
          severity: t.isAbnormal ? 'high' : 'warning',
          title: `تحليل غير مراجع: ${t.testName}`,
          message: `النتيجة: ${t.resultValue} ${t.unit || ''} — لم يتم تسجيل مراجعة الطبيب بعد.`,
          dueDate: t.testDate,
          status: 'active',
        });
      }

      for (const p of activePregnancies) {
        if (p.nextFollowUpDate) {
          const isOverdue = new Date(p.nextFollowUpDate) < now;
          dynamicAlerts.push({
            _id: `dyn-preg-${p._id}`,
            isDynamic: true,
            sourceType: 'pregnancy',
            sourceId: p._id,
            alertType: isOverdue ? 'overdue_follow_up' : 'pregnancy_follow_up',
            severity: isOverdue ? 'high' : 'info',
            title: isOverdue ? 'تأخر عن موعد متابعة الحمل' : 'موعد متابعة حمل قادم',
            message: `الموعد المحدد: ${new Date(p.nextFollowUpDate).toLocaleDateString('ar-EG')}`,
            dueDate: p.nextFollowUpDate,
            status: 'active',
          });
        }
      }

      for (const v of recentVisits) {
        if (v.nextFollowUpDate) {
          const isOverdue = new Date(v.nextFollowUpDate) < now;
          dynamicAlerts.push({
            _id: `dyn-visit-${v._id}`,
            isDynamic: true,
            sourceType: 'visit',
            sourceId: v._id,
            alertType: isOverdue ? 'overdue_follow_up' : 'follow_up',
            severity: isOverdue ? 'warning' : 'info',
            title: isOverdue ? `تأخر عن متابعة زيارة: ${v.title}` : `موعد متابعة قادم: ${v.title}`,
            message: `الموعد المحدد: ${new Date(v.nextFollowUpDate).toLocaleDateString('ar-EG')}`,
            dueDate: v.nextFollowUpDate,
            status: 'active',
          });
        }
      }

      res.json({
        storedAlerts,
        dynamicAlerts,
      });
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/patients/:id/alerts', auth, doctor, async (req, res, next) => {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({ message: 'معرف المريضة غير صحيح.' });
      }
      const title = String(req.body.title || '').trim();
      if (!title) return res.status(400).json({ message: 'عنوان التنبيه مطلوب.' });

      const alert = await ClinicalAlert.create({
        patient: req.params.id,
        pregnancy: req.body.pregnancy && isValidId(req.body.pregnancy) ? req.body.pregnancy : undefined,
        alertType: req.body.alertType || 'custom',
        severity: req.body.severity || 'warning',
        title,
        message: String(req.body.message || '').trim(),
        reason: String(req.body.reason || '').trim(),
        actionTaken: String(req.body.actionTaken || '').trim(),
        dueDate: req.body.dueDate ? new Date(req.body.dueDate) : undefined,
        status: 'active',
        createdBy: req.admin.id,
      });
      res.status(201).json(alert);
    } catch (error) {
      next(error);
    }
  });

  app.put('/api/alerts/:alertId', auth, doctor, async (req, res, next) => {
    try {
      if (!isValidId(req.params.alertId)) {
        return res.status(400).json({ message: 'معرف التنبيه غير صحيح.' });
      }
      const alert = await ClinicalAlert.findById(req.params.alertId);
      if (!alert) return res.status(404).json({ message: 'التنبيه غير موجود.' });

      if (req.body.reason !== undefined) alert.reason = String(req.body.reason).trim();
      if (req.body.actionTaken !== undefined) alert.actionTaken = String(req.body.actionTaken).trim();
      if (req.body.status !== undefined) {
        alert.status = req.body.status;
        if (req.body.status === 'resolved') {
          alert.resolvedAt = new Date();
          alert.resolvedBy = req.admin.id;
        }
      }
      await alert.save();
      res.json(alert);
    } catch (error) {
      next(error);
    }
  });

  app.delete('/api/alerts/:alertId', auth, doctor, async (req, res, next) => {
    try {
      if (!isValidId(req.params.alertId)) {
        return res.status(400).json({ message: 'معرف التنبيه غير صحيح.' });
      }
      const deleted = await ClinicalAlert.findByIdAndDelete(req.params.alertId);
      if (!deleted) return res.status(404).json({ message: 'التنبيه غير موجود.' });
      res.json({ message: 'تم حذف التنبيه.' });
    } catch (error) {
      next(error);
    }
  });
}
