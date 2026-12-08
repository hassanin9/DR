import mongoose from 'mongoose';

const historyItemSchema = new mongoose.Schema({
  text: { type: String, required: true, trim: true },
  severity: { type: String, trim: true, default: '' },
  date: { type: String, trim: true, default: '' },
  notes: { type: String, trim: true, default: '' },
  source: { type: String, trim: true, default: 'الطبيب' },
  recordedAt: { type: Date, default: Date.now },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
}, { _id: true });

const patientSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true },
  age: { type: Number, required: true, min: 0, max: 150 },
  gender: { type: String, trim: true, default: '' },
  nationality: { type: String, required: true, trim: true, default: 'مصري' },
  nationalId: { type: String, trim: true, unique: true, sparse: true },
  birthDate: Date,
  phone: { type: String, required: true, trim: true },
  clinic: { type: mongoose.Schema.Types.ObjectId, ref: 'Clinic' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: false },
  medicalNotes: { type: String, trim: true, default: '' },
  obgynHistory: {
    chronicDiseases: { type: [historyItemSchema], default: [] },
    previousSurgeries: { type: [historyItemSchema], default: [] },
    allergies: { type: [historyItemSchema], default: [] },
    currentMedications: { type: [historyItemSchema], default: [] },
    importantNotes: { type: [historyItemSchema], default: [] },
    gynecologicalHistory: {
      notes: { type: String, trim: true, default: '' },
      source: { type: String, trim: true, default: 'المريضة' },
      recordedAt: { type: Date },
    },
    menstrualHistory: {
      lastPeriodDate: { type: Date },
      cycleLengthDays: { type: Number, min: 15, max: 90 },
      regularity: { type: String, trim: true, default: '' },
      notes: { type: String, trim: true, default: '' },
      source: { type: String, trim: true, default: 'المريضة' },
      recordedAt: { type: Date },
    },
    obstetricSummary: {
      gravida: { type: Number, min: 0, default: 0 },
      para: { type: Number, min: 0, default: 0 },
      abortions: { type: Number, min: 0, default: 0 },
      living: { type: Number, min: 0, default: 0 },
      notes: { type: String, trim: true, default: '' },
      source: { type: String, trim: true, default: 'الطبيب' },
      recordedAt: { type: Date },
    },
  },
}, { timestamps: true });

// Optimize query & sorting indexes for high-scale pagination
patientSchema.index({ createdAt: -1 });
patientSchema.index({ fullName: 1 });
patientSchema.index({ phone: 1 });
patientSchema.index({ gender: 1, createdAt: -1 });
patientSchema.index({ clinic: 1, createdAt: -1 });

export default mongoose.models.Patient || mongoose.model('Patient', patientSchema);
