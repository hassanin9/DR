import mongoose from 'mongoose';

const pregnancySchema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  startDate: { type: Date, default: Date.now },
  lmpDate: { type: Date },
  eddDate: { type: Date },
  eddSource: { type: String, enum: ['LMP', 'Ultrasound', 'Manual'], default: 'LMP' },
  gravida: { type: Number, min: 0, default: 1 },
  para: { type: Number, min: 0, default: 0 },
  abortions: { type: Number, min: 0, default: 0 },
  pregnancyType: { type: String, enum: ['مفرد', 'توأم', 'متعدد'], default: 'مفرد' },
  riskLevel: { type: String, enum: ['منخفضة', 'متوسطة', 'عالية'], default: 'منخفضة' },
  riskNotes: { type: String, trim: true, default: '' },
  notes: { type: String, trim: true, default: '' },
  status: {
    type: String,
    enum: ['حمل مستمر', 'تمت الولادة', 'إجهاض', 'حمل منتهٍ لسبب آخر'],
    default: 'حمل مستمر',
  },
  nextFollowUpDate: { type: Date },
  outcome: {
    endDate: { type: Date },
    outcomeType: { type: String, trim: true, default: '' },
    deliveryType: { type: String, trim: true, default: '' },
    babyWeight: { type: String, trim: true, default: '' },
    babyGender: { type: String, trim: true, default: '' },
    complications: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, default: '' },
  },
}, { timestamps: true });

pregnancySchema.index({ patient: 1, createdAt: -1 });

export default mongoose.models.Pregnancy || mongoose.model('Pregnancy', pregnancySchema);
