import DiagnosisTemplate from './models/DiagnosisTemplate.js';
import MedicationTemplate from './models/MedicationTemplate.js';

export const DEFAULT_DIAGNOSES = [
  // اضطرابات الدورة والتبويض
  {
    type: 'diagnosis',
    nameAr: 'اضطرابات الدورة الشهرية',
    nameEn: 'Menstrual Disorders',
    category: 'اضطرابات الدورة والتبويض',
    defaultNotes: 'تقييم انتظام الدورة، كمية النزيف، والفحوصات الهرمونية عند الحاجة.',
    isSystemDefault: true,
  },
  {
    type: 'diagnosis',
    nameAr: 'انقطاع الدورة الشهرية',
    nameEn: 'Amenorrhea',
    category: 'اضطرابات الدورة والتبويض',
    defaultNotes: 'استبعاد الحمل أولاً ثم تقييم المحور الهرموني والرحم.',
    isSystemDefault: true,
  },
  {
    type: 'diagnosis',
    nameAr: 'تأخر الدورة الشهرية',
    nameEn: 'Delayed Menstruation / Oligomenorrhea',
    category: 'اضطرابات الدورة والتبويض',
    defaultNotes: 'عمل اختبار حمل وتقييم التبويض بالسونار.',
    isSystemDefault: true,
  },
  {
    type: 'diagnosis',
    nameAr: 'تكيس المبايض (PCOS)',
    nameEn: 'Polycystic Ovary Syndrome (PCOS)',
    category: 'اضطرابات الدورة والتبويض',
    defaultNotes: 'تقييم معايير روتردام، مقاومة الأنسولين، ونمط الحياة.',
    isSystemDefault: true,
  },
  {
    type: 'diagnosis',
    nameAr: 'اضطرابات التبويض',
    nameEn: 'Ovulatory Dysfunction',
    category: 'اضطرابات الدورة والتبويض',
    defaultNotes: 'متابعة التبويض بالسونار المهبلي وتحاليل اليوم الثاني/الواحد والعشرين.',
    isSystemDefault: true,
  },
  {
    type: 'diagnosis',
    nameAr: 'تأخر الإنجاب',
    nameEn: 'Infertility / Subfertility',
    category: 'اضطرابات الدورة والتبويض',
    defaultNotes: 'تقييم التبويض، قنوات فالوب، وتحليل السائل المنوي للزوج.',
    isSystemDefault: true,
  },
  {
    type: 'diagnosis',
    nameAr: 'متابعة التبويض',
    nameEn: 'Folliculometry / Ovulation Tracking',
    category: 'اضطرابات الدورة والتبويض',
    defaultNotes: 'قياس حجم الحويصلات وسمك بطانة الرحم.',
    isSystemDefault: true,
  },

  // الالتهابات والأمراض النسائية
  {
    type: 'diagnosis',
    nameAr: 'التهابات المهبل',
    nameEn: 'Vaginitis',
    category: 'الالتهابات والأمراض النسائية',
    defaultNotes: 'تحديد نوع الالتهاب (فطري، بكتيري، أو طفيلي) مع تعليمات النظافة الشخصية.',
    isSystemDefault: true,
  },
  {
    type: 'diagnosis',
    nameAr: 'التهابات عنق الرحم',
    nameEn: 'Cervicitis',
    category: 'الالتهابات والأمراض النسائية',
    defaultNotes: 'فحص عنق الرحم وتقييم الحاجة لمسحة عنق الرحم.',
    isSystemDefault: true,
  },
  {
    type: 'diagnosis',
    nameAr: 'إفرازات مهبلية',
    nameEn: 'Vaginal Discharge',
    category: 'الالتهابات والأمراض النسائية',
    defaultNotes: 'تقييم اللون والرائحة والأعراض المصاحبة مثل الحكة أو الحرقان.',
    isSystemDefault: true,
  },
  {
    type: 'diagnosis',
    nameAr: 'آلام الحوض',
    nameEn: 'Pelvic Pain',
    category: 'الالتهابات والأمراض النسائية',
    defaultNotes: 'تحديد طبيعة الألم (حاد/مزمن) وعلاقته بالدورة الشهرية.',
    isSystemDefault: true,
  },
  {
    type: 'diagnosis',
    nameAr: 'النزيف الرحمي',
    nameEn: 'Abnormal Uterine Bleeding (AUB)',
    category: 'الالتهابات والأمراض النسائية',
    defaultNotes: 'تقييم بطانة الرحم بالسونار وصورة الدم الكاملة.',
    isSystemDefault: true,
  },

  // الأورام والأكياس وبطانة الرحم
  {
    type: 'diagnosis',
    nameAr: 'الأورام الليفية',
    nameEn: 'Uterine Fibroids / Leiomyoma',
    category: 'الأورام والأكياس وبطانة الرحم',
    defaultNotes: 'تحديد عدد وحجم وموقع الأورام الليفية بالسونار.',
    isSystemDefault: true,
  },
  {
    type: 'diagnosis',
    nameAr: 'أكياس المبيض',
    nameEn: 'Ovarian Cysts',
    category: 'الأورام والأكياس وبطانة الرحم',
    defaultNotes: 'تحديد نوع الكيس (وظيفي/بسيط/مركب) وحجمه والمتابعة الدورية.',
    isSystemDefault: true,
  },
  {
    type: 'diagnosis',
    nameAr: 'بطانة الرحم المهاجرة',
    nameEn: 'Endometriosis',
    category: 'الأورام والأكياس وبطانة الرحم',
    defaultNotes: 'متابعة الأعراض والألم وتقييم المبيضين بالسونار.',
    isSystemDefault: true,
  },

  // الحمل ومضاعفاته
  {
    type: 'diagnosis',
    nameAr: 'متابعة الحمل',
    nameEn: 'Antenatal Care / Pregnancy Follow-up',
    category: 'الحمل ومضاعفاته',
    defaultNotes: 'متابعة نمو الجنين، القياسات الحيوية للأم، والتحاليل الدورية.',
    isSystemDefault: true,
  },
  {
    type: 'diagnosis',
    nameAr: 'الغثيان والقيء أثناء الحمل',
    nameEn: 'Nausea and Vomiting of Pregnancy / Hyperemesis Gravidarum',
    category: 'الحمل ومضاعفاته',
    defaultNotes: 'تقييم درجة الجفاف والأسيتون في البول وتعويض السوائل عند الحاجة.',
    isSystemDefault: true,
  },
  {
    type: 'diagnosis',
    nameAr: 'ارتفاع ضغط الدم أثناء الحمل',
    nameEn: 'Gestational Hypertension / Preeclampsia Risk',
    category: 'الحمل ومضاعفاته',
    defaultNotes: 'متابعة ضغط الدم بانتظام وفحص زلال البول ووظائف الكلى والكبد.',
    isSystemDefault: true,
  },
  {
    type: 'diagnosis',
    nameAr: 'سكري الحمل',
    nameEn: 'Gestational Diabetes Mellitus (GDM)',
    category: 'الحمل ومضاعفاته',
    defaultNotes: 'متابعة منحنى السكر الصائم وبعد الأكل والالتزام بالنظام الغذائي.',
    isSystemDefault: true,
  },
  {
    type: 'diagnosis',
    nameAr: 'الأنيميا أثناء الحمل',
    nameEn: 'Anemia in Pregnancy',
    category: 'الحمل ومضاعفاته',
    defaultNotes: 'متابعة نسبة الهيموجلوبين ومخزون الحديد وتعديل الدعم الغذائي.',
    isSystemDefault: true,
  },

  // ما بعد الولادة وتنظيم الأسرة
  {
    type: 'diagnosis',
    nameAr: 'متابعة ما بعد الولادة',
    nameEn: 'Postpartum Follow-up',
    category: 'ما بعد الولادة وتنظيم الأسرة',
    defaultNotes: 'فحص التئام الجرح، انقباض الرحم، والحالة العامة للأم.',
    isSystemDefault: true,
  },
  {
    type: 'diagnosis',
    nameAr: 'اضطرابات الرضاعة',
    nameEn: 'Lactation Disorders / Mastitis',
    category: 'ما بعد الولادة وتنظيم الأسرة',
    defaultNotes: 'تقييم الثدي والرضاعة الطبيعية وإعطاء الإرشادات المناسبة.',
    isSystemDefault: true,
  },
  {
    type: 'diagnosis',
    nameAr: 'متابعة تنظيم الأسرة',
    nameEn: 'Family Planning / Contraception',
    category: 'ما بعد الولادة وتنظيم الأسرة',
    defaultNotes: 'مناقشة الوسيلة الأنسب لحالة المريضة ومتابعة اللولب أو الوسائل الهرمونية.',
    isSystemDefault: true,
  },
];

export const DEFAULT_VISIT_TEMPLATES = [
  {
    type: 'visit_template',
    nameAr: 'قالب متابعة حمل روتينية',
    nameEn: 'Routine Antenatal Visit Template',
    category: 'قوالب زيارة',
    templateFields: {
      chiefComplaint: 'متابعة حمل دورية',
      symptoms: [],
      symptomDuration: '',
      clinicalExamination: 'الحالة العامة مستقرة، قياس الضغط والوزن، سونار للاطمئنان على الجنين ونبضه.',
      preliminaryDiagnosis: 'متابعة الحمل',
      finalDiagnosis: 'متابعة حمل طبيعية',
      treatmentPlan: 'الاستمرار على الفيتامينات والمكملات المقررة حسب عمر الحمل.',
      instructions: 'الالتزام بالتغذية الصحية، شرب الماء الكافي، ومراجعة العيادة عند ظهور أي أعراض طارئة.',
    },
    isSystemDefault: true,
  },
  {
    type: 'visit_template',
    nameAr: 'قالب التهابات نسائية وإفرازات',
    nameEn: 'Gynecological Infection Template',
    category: 'قوالب زيارة',
    templateFields: {
      chiefComplaint: 'إفرازات مهبلية وحكة',
      symptoms: ['إفرازات', 'ألم'],
      symptomDuration: 'منذ عدة أيام',
      clinicalExamination: 'فحص موضعي وتقييم طبيعة الإفرازات وعنق الرحم.',
      preliminaryDiagnosis: 'التهابات المهبل',
      finalDiagnosis: 'التهابات مهبلية',
      treatmentPlan: 'علاج موضعي/فموي مناسب حسب التقييم السريري.',
      instructions: 'الحفاظ على الجفاف والنظافة الشخصية، وتجنب الغسولات المهبلية القاسية.',
    },
    isSystemDefault: true,
  },
  {
    type: 'visit_template',
    nameAr: 'قالب اضطرابات الدورة / تكيس المبايض',
    nameEn: 'Cycle / PCOS Evaluation Template',
    category: 'قوالب زيارة',
    templateFields: {
      chiefComplaint: 'عدم انتظام أو تأخر الدورة الشهرية',
      symptoms: ['اضطراب الدورة', 'تأخر الدورة'],
      symptomDuration: 'آخر دورتين',
      clinicalExamination: 'فحص بالسونار للرحم والمبيضين وتقييم سمك بطانة الرحم.',
      preliminaryDiagnosis: 'اضطرابات الدورة الشهرية',
      finalDiagnosis: 'اضطرابات الدورة الشهرية',
      treatmentPlan: 'طلب التحاليل الهرمونية اللازمة وتحديد خطة تنظيم الدورة بعد مراجعة النتائج.',
      instructions: 'تنظيم الوزن والنوم والمتابعة بالتحاليل في الزيارة القادمة.',
    },
    isSystemDefault: true,
  },
];

export const DEFAULT_MEDICATIONS = [
  {
    name: 'حمض الفوليك (Folic Acid)',
    scientificName: 'Folic Acid',
    tradeName: 'Folicum / Folitab',
    category: 'فيتامينات ومكملات الحمل',
    pregnancySafe: 'آمن',
    lactationSafe: 'آمن',
    instructions: 'يُراجع الطبيب الجرعة المناسبة (غالباً في الثلث الأول أو قبل الحمل).',
    warnings: 'يُراعى استشارة الطبيب في حالات الأنيميا الخاصة.',
    doctorNotes: 'مكمل أساسي للوقاية من عيوب الأنبوب العصبي.',
    isSystemDefault: true,
  },
  {
    name: 'مكملات الحديد (Iron Supplement)',
    scientificName: 'Ferrous / Ferric Polymaltose',
    tradeName: 'Feroglobin / Haemojet / Ferose',
    category: 'فيتامينات ومكملات الحمل',
    pregnancySafe: 'آمن',
    lactationSafe: 'آمن',
    instructions: 'يُفضل تناوله بعيداً عن منتجات الألبان والشاي والقهوة لتحسين الامتصاص.',
    warnings: 'قد يسبب اضطراب خفيف بالمعدة أو تغير لون البراز.',
    doctorNotes: 'يُحدد بعد مراجعة صورة الدم الكاملة والهيموجلوبين.',
    isSystemDefault: true,
  },
  {
    name: 'كالسيوم + فيتامين د (Calcium + Vit D3)',
    scientificName: 'Calcium Carbonate + Cholecalciferol',
    tradeName: 'Osteocare / Cal-D-Vita',
    category: 'فيتامينات ومكملات الحمل',
    pregnancySafe: 'آمن',
    lactationSafe: 'آمن',
    instructions: 'يُفضل فصله عن مكملات الحديد بساعتين على الأقل.',
    warnings: 'الحذر في حالات حصوات الكلى أو ارتفاع الكالسيوم.',
    doctorNotes: 'يُستخدم لدعم العظام خلال الحمل والرضاعة.',
    isSystemDefault: true,
  },
  {
    name: 'مثبت حمل / بروجستيرون (Progesterone)',
    scientificName: 'Natural Micronized Progesterone / Dydrogesterone',
    tradeName: 'Prontogest / Duphaston / Utrogestan',
    category: 'دعم الحمل والهرمونات',
    pregnancySafe: 'آمن',
    lactationSafe: 'بحذر',
    instructions: 'الالتزام بالطريقة والمواعيد التي يحددها الطبيب بدقة.',
    warnings: 'لا يُوقف فجأة دون استشارة الطبيب.',
    doctorNotes: 'يُقيم استخدامه حسب التاريخ المرضي وحالة الحمل.',
    isSystemDefault: true,
  },
  {
    name: 'باراسيتامول (Paracetamol)',
    scientificName: 'Acetaminophen',
    tradeName: 'Panadol / Abimol',
    category: 'مسكنات آمنة نسبياً',
    pregnancySafe: 'آمن',
    lactationSafe: 'آمن',
    instructions: 'عند اللزوم للألم أو ارتفاع الحرارة حسب إرشادات الطبيب.',
    warnings: 'عدم تجاوز الحد الأقصى اليومي ومراعاة وظائف الكبد.',
    doctorNotes: 'الخيار الأول المسكن أثناء الحمل والرضاعة عند الحاجة.',
    isSystemDefault: true,
  },
  {
    name: 'أقراص مضاد للقيء للحمل (Doxylamine / B6 / Ondansetron)',
    scientificName: 'Doxylamine + Pyridoxine',
    tradeName: 'Navidoxine / Vomibreak',
    category: 'أدوية الجهاز الهضمي والحمل',
    pregnancySafe: 'آمن',
    lactationSafe: 'بحذر',
    instructions: 'يُؤخذ حسب إرشاد الطبيب مع تقسيم الوجبات إلى وجبات صغيرة.',
    warnings: 'قد يسبب النعاس.',
    doctorNotes: 'تقييم الأسيتون والسوائل في الحالات الشديدة.',
    isSystemDefault: true,
  },
  {
    name: 'مضاد حيوي آمن (Amoxicillin / Clavulanate / Cephalosporin)',
    scientificName: 'Amoxicillin / Cefuroxime',
    tradeName: 'Augmentin / Zinnat',
    category: 'مضادات حيوية',
    pregnancySafe: 'آمن',
    lactationSafe: 'آمن',
    instructions: 'إكمال الكورس العلاجي كاملاً حسب قرار الطبيب.',
    warnings: 'التأكد التام من عدم وجود حساسية للبنسلين أو السيفالوسبورين.',
    doctorNotes: 'يُراجع تاريخ الحساسية قبل الاعتماد.',
    isSystemDefault: true,
  },
  {
    name: 'إيبوبروفين / مضادات الالتهاب غير الستيرويدية (NSAIDs)',
    scientificName: 'Ibuprofen / Diclofenac',
    tradeName: 'Brufen / Cataflam',
    category: 'مسكنات ومضادات التهاب',
    pregnancySafe: 'ممنوع',
    lactationSafe: 'بحذر',
    instructions: 'يُستخدم في الحالات النسائية غير الحوامل أو بعد الولادة حسب تقييم الطبيب.',
    warnings: 'ممنوع في الحمل خصوصاً الثلث الثالث لتأثيره على القناة الشريانية للجنين والسائل الأمنيوسي.',
    doctorNotes: 'تنبيه: تجنبه أثناء الحمل.',
    isSystemDefault: true,
  },
];

let seededOnce = false;

export async function ensureObgynDefaultsSeeded() {
  if (seededOnce) return;
  try {
    const diagCount = await DiagnosisTemplate.countDocuments();
    if (diagCount === 0) {
      await DiagnosisTemplate.insertMany([...DEFAULT_DIAGNOSES, ...DEFAULT_VISIT_TEMPLATES]);
    }
    const medCount = await MedicationTemplate.countDocuments();
    if (medCount === 0) {
      await MedicationTemplate.insertMany(DEFAULT_MEDICATIONS);
    }
    seededOnce = true;
  } catch (err) {
    console.error('[OBGYN Seed Error]:', err.message);
  }
}
