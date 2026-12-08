import mongoose from 'mongoose';

const pregnancyLabSchema = new mongoose.Schema({
  name: { type: String, trim: true, required: true },
  testDate: { type: Date, default: Date.now },
  result: { type: String, trim: true, default: '' },
  notes: { type: String, trim: true, default: '' },
  reviewed: { type: Boolean, default: false },
}, { _id: true });

const pregnancyVisitSchema = new mongoose.Schema({
  pregnancy: { type: mongoose.Schema.Types.ObjectId, ref: 'Pregnancy', required: true, index: true },
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
  linkedVisit: { type: mongoose.Schema.Types.ObjectId, ref: 'Visit' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  visitDate: { type: Date, default: Date.now },
  gestationalAgeWeeks: { type: Number, min: 0 },
  gestationalAgeDays: { type: Number, min: 0, max: 6 },
  chiefComplaint: { type: String, trim: true, default: '' },
  symptoms: { type: [String], default: [] },
  vitals: {
    weightKg: { type: Number, min: 0 },
    systolicBp: { type: Number, min: 0 },
    diastolicBp: { type: Number, min: 0 },
    temperatureC: { type: Number, min: 0 },
    pulseBpm: { type: Number, min: 0 },
    edema: { type: String, trim: true, default: '' },
  },
  fetal: {
    fhrBpm: { type: Number, min: 0 },
    movement: { type: String, trim: true, default: '' },
    fundalHeightCm: { type: Number, min: 0 },
    presentation: { type: String, trim: true, default: '' },
    fetalCount: { type: Number, min: 0 },
  },
  ultrasound: {
    date: { type: Date },
    gaByUs: { type: String, trim: true, default: '' },
    measurements: { type: String, trim: true, default: '' },
    estimatedFetalWeightGrams: { type: Number, min: 0 },
    placentaState: { type: String, trim: true, default: '' },
    amnioticFluid: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, default: '' },
  },
  labTests: { type: [pregnancyLabSchema], default: [] },
  diagnosis: { type: String, trim: true, default: '' },
  treatment: { type: String, trim: true, default: '' },
  instructions: { type: String, trim: true, default: '' },
  nextFollowUpDate: { type: Date },
  doctorNotes: { type: String, trim: true, default: '' },
}, { timestamps: true });

pregnancyVisitSchema.index({ pregnancy: 1, visitDate: -1 });

export default mongoose.models.PregnancyVisit || mongoose.model('PregnancyVisit', pregnancyVisitSchema);
