/**
 * Migration Script: Move dentalChart & treatmentPlans from patients → patienthistories
 * 
 * Run with:  node server/migrate-patient-history.js
 * 
 * What it does:
 * 1. Loads all patients that still have dentalChart or treatmentPlans in their document
 * 2. For each patient, upserts a PatientHistory with that data
 * 3. Unsets dentalChart and treatmentPlans from the patient document
 * 4. Reports a full summary
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const MONGO_URI = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017/docpoint';

// ── Minimal inline schemas (avoid importing models that may have already dropped fields) ──

const OLD_patientSchema = new mongoose.Schema({}, { strict: false });
const OldPatient = mongoose.model('Patient', OLD_patientSchema);

const toothRecordSchema = new mongoose.Schema({
  toothNumber: Number,
  status: { type: String, default: 'healthy' },
  diagnosis: { type: String, default: '' },
  notes: { type: String, default: '' },
  procedures: [String],
  lastUpdated: { type: Date, default: Date.now }
}, { _id: false });

const treatmentPlanItemSchema = new mongoose.Schema({
  title: String,
  procedureName: String,
  targetTeeth: [Number],
  status: { type: String, default: 'pending' },
  cost: { type: Number, default: 0 },
  notes: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
  completedAt: Date
});

const historySchema = new mongoose.Schema({
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', unique: true, index: true },
  dentalChart: { type: Map, of: toothRecordSchema, default: {} },
  treatmentPlans: [treatmentPlanItemSchema],
  generalNotes: { type: String, default: '' },
  notes: { type: String, default: '' },
  notesSpi: { type: String, default: '' },
  updatedBy: { type: String, default: 'migration' }
}, { timestamps: true });

const PatientHistory = mongoose.model('PatientHistory', historySchema);

// ── Status mappers ──
const mapPlanStatus = (s = '') => {
  if (s === 'تم' || s === 'completed') return 'completed';
  if (s === 'نعمل عليه' || s === 'in-progress') return 'in-progress';
  return 'pending';
};

const mapToothStatus = (s = '') => {
  if (s === 'تم' || s === 'completed') return 'completed';
  if (s === 'نعمل عليه' || s === 'active') return 'active';
  if (s === 'لم نصل' || s === 'planned') return 'planned';
  if (s === 'مخلوع' || s === 'extracted') return 'extracted';
  return 'healthy';
};

async function migrate() {
  await mongoose.connect(MONGO_URI);
  console.log('✅ Connected to MongoDB:', MONGO_URI.replace(/:[^:@]*@/, ':***@'));

  // Find patients that still have legacy fields
  const patients = await OldPatient.find({
    $or: [
      { treatmentPlans: { $exists: true, $not: { $size: 0 } } },
      { dentalChart: { $exists: true } }
    ]
  }).lean();

  console.log(`\n📋 Found ${patients.length} patient(s) with legacy clinical data to migrate.\n`);

  let migrated = 0;
  let skipped = 0;
  let errors = 0;

  for (const patient of patients) {
    try {
      const patientId = patient._id;

      // Build treatment plans
      const plans = (patient.treatmentPlans || []).map((plan) => {
        let teeth = Array.isArray(plan.targetTeeth)
          ? plan.targetTeeth.map(Number).filter((n) => !isNaN(n) && n > 0)
          : [];
        if (teeth.length === 0 && plan.targetTooth && plan.targetTooth !== 'عام') {
          teeth = String(plan.targetTooth).split(',').map((t) => Number(t.trim())).filter((t) => !isNaN(t) && t > 0);
        }
        return {
          title: plan.procedureName || plan.title || 'إجراء طبي',
          procedureName: plan.procedureName || plan.title || 'إجراء طبي',
          targetTeeth: teeth,
          status: mapPlanStatus(plan.status),
          cost: Number(plan.estimatedCost || plan.cost || 0),
          notes: plan.notes || '',
          createdAt: plan.createdAt || new Date(),
        };
      });

      // Build dental chart
      const dentalChartData = {};
      const rawChart = patient.dentalChart;
      if (rawChart && typeof rawChart === 'object') {
        const entries = rawChart instanceof Map ? rawChart.entries() : Object.entries(rawChart);
        for (const [key, val] of entries) {
          if (!val) continue;
          dentalChartData[key] = {
            toothNumber: Number(key),
            status: mapToothStatus(val.status),
            diagnosis: val.diagnosis || '',
            notes: val.notes || '',
            procedures: val.procedureName ? [val.procedureName] : [],
            lastUpdated: val.updatedAt || new Date(),
          };
        }
      }

      // Upsert PatientHistory (don't overwrite existing history that may have newer data)
      const existing = await PatientHistory.findOne({ patientId });
      if (existing) {
        let updated = false;
        // Only migrate plans if history has none
        if (existing.treatmentPlans.length === 0 && plans.length > 0) {
          existing.treatmentPlans = plans;
          updated = true;
        }
        // Only migrate chart if history has none
        if ((!existing.dentalChart || existing.dentalChart.size === 0) && Object.keys(dentalChartData).length > 0) {
          existing.dentalChart = dentalChartData;
          updated = true;
        }
        if (!existing.generalNotes && patient.medicalNotes) {
          existing.generalNotes = patient.medicalNotes;
          updated = true;
        }
        if (updated) {
          existing.updatedBy = 'migration';
          await existing.save();
          console.log(`  ↻  Updated existing history for patient ${patient.fullName || patientId}`);
        } else {
          console.log(`  ⏭  Skipped (history already populated): ${patient.fullName || patientId}`);
          skipped++;
        }
      } else {
        await PatientHistory.create({
          patientId,
          treatmentPlans: plans,
          dentalChart: dentalChartData,
          generalNotes: patient.medicalNotes || '',
          notes: '',
          notesSpi: '',
          updatedBy: 'migration',
        });
        console.log(`  ✓  Created new history for patient ${patient.fullName || patientId}`);
      }

      // Remove legacy fields from Patient document using $unset
      await OldPatient.updateOne(
        { _id: patientId },
        { $unset: { dentalChart: '', treatmentPlans: '' } }
      );

      migrated++;
    } catch (err) {
      console.error(`  ✗  Error migrating patient ${patient._id}:`, err.message);
      errors++;
    }
  }

  console.log('\n─────────────────────────────────────');
  console.log(`Migration complete:`);
  console.log(`  ✓ Migrated : ${migrated}`);
  console.log(`  ⏭ Skipped  : ${skipped}`);
  console.log(`  ✗ Errors   : ${errors}`);
  console.log('─────────────────────────────────────\n');

  await mongoose.disconnect();
  process.exit(errors > 0 ? 1 : 0);
}

migrate().catch((err) => {
  console.error('Fatal migration error:', err);
  process.exit(1);
});
