import mongoose from 'mongoose';

const clinicSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, unique: true },
  location: { type: String, required: true, trim: true },
  specialty: { type: String, trim: true, default: 'عيادة عامة' },
  phone: { type: String, trim: true, default: '' },
  active: { type: Boolean, default: true },

  // Dynamic Operational Scheduling Rules & Capacity Configuration
  workDays: {
    type: [Number],
    default: [0, 1, 2, 3, 4, 6] // 0=Sunday (الأحد), 1=Monday (الاثنين), 2=Tuesday (الثلاثاء), 3=Wednesday (الأربعاء), 4=Thursday (الخميس), 5=Friday (الجمعة), 6=Saturday (السبت)
  },
  shiftStart: { type: String, default: '16:00' }, // 04:00 PM
  shiftEnd: { type: String, default: '22:00' },   // 10:00 PM
  casesPerHour: { type: Number, default: 4, min: 1, max: 60 } // Intake capacity per hour
}, { timestamps: true });

export default mongoose.models.Clinic || mongoose.model('Clinic', clinicSchema);
