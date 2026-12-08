import mongoose from 'mongoose';

const medicationTemplateSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  scientificName: { type: String, trim: true, default: '' },
  tradeName: { type: String, trim: true, default: '' },
  category: { type: String, trim: true, default: 'عام' },
  doctorNotes: { type: String, trim: true, default: '' },
  instructions: { type: String, trim: true, default: '' },
  warnings: { type: String, trim: true, default: '' },
  pregnancySafe: { type: String, enum: ['آمن', 'بحذر', 'ممنوع', 'غير محدد'], default: 'غير محدد' },
  lactationSafe: { type: String, enum: ['آمن', 'بحذر', 'ممنوع', 'غير محدد'], default: 'غير محدد' },
  isSystemDefault: { type: Boolean, default: false },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
}, { timestamps: true });

medicationTemplateSchema.index({ name: 1, category: 1 });

export default mongoose.models.MedicationTemplate || mongoose.model('MedicationTemplate', medicationTemplateSchema);
