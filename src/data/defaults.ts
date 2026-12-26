import type {
  Announcement,
  Course,
  InstituteClass,
  SiteSettings,
  SuccessStory,
} from '../types/institute';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  instituteNameEn: 'MS LASANI VOCATIONAL, TRAINING, TECHNICAL AND GENERAL EDUCATION INSTITUTE',
  instituteNameUr: 'ایم ایس لسانی ووکیشنل، ٹریننگ، ٹیکنیکل اینڈ جنرل ایجوکیشن انسٹی ٹیوٹ',
  taglineEn: 'Practical Technical Mastery & Certified Vocational Trades — Maroot, Fort Abbas',
  taglineUr: 'مروٹ، فورٹ عباس میں عملی فنی مہارت اور مستند ووکیشنل تربیت کا مرکز',
  welcomeTitleEn: 'Building Skilled Professionals for Modern Trades & Enterprise',
  welcomeTitleUr: 'جدید ہنر اور باوقار روزگار کے لیے پیشہ ورانہ تربیت',
  welcomeBodyEn:
    'Welcome to MS LASANI VOCATIONAL, TRAINING, TECHNICAL AND GENERAL EDUCATION INSTITUTE. Our practical workshops, dedicated computer labs, and industry-aligned certifications equip youth and women across Maroot, Fort Abbas, and surrounding areas with real-world income skills.',
  welcomeBodyUr:
    'ایم ایس لسانی ووکیشنل، ٹریننگ، ٹیکنیکل اینڈ جنرل ایجوکیشن انسٹی ٹیوٹ میں خوش آمدید۔ ہماری جدید کمپیوٹر لیبز، عملی ورکشاپس اور مستند تربیتی پروگرام مروٹ، فورٹ عباس اور گردونواح کے طلبہ و طالبات کو باعزت روزگار اور خود کفالت کے قابل بناتے ہیں۔',
  aboutEn:
    'Founded to serve Maroot and Fort Abbas, MS LASANI VOCATIONAL, TRAINING, TECHNICAL AND GENERAL EDUCATION INSTITUTE delivers hands-on training across Information Technology, Professional Cosmetology, Garment Tailoring, and Culinary Arts. Every batch combines supervised studio practice, structured monthly evaluations, and career placement guidance.',
  aboutUr:
    'مروٹ اور فورٹ عباس میں فنی، ووکیشنل اور جنرل تعلیم کے فروغ کے لیے قائم ایم ایس لسانی ووکیشنل، ٹریننگ، ٹیکنیکل اینڈ جنرل ایجوکیشن انسٹی ٹیوٹ کمپیوٹر سائنس، بیوٹیشن، سلائی کڑھائی اور کوکنگ و بیکنگ کے شعبوں میں عملی تربیت فراہم کرتا ہے۔ ہر بیچ میں باقاعدہ حاضری، آن لائن امتحانات اور تجربہ کار اساتذہ کی نگرانی میں مکمل تربیت دی جاتی ہے۔',
  admissionNoticeEn:
    'Admissions Open for Spring & Summer 2026 Batches — Limited Seats per Practical Workshop. Apply Online Today.',
  admissionNoticeUr:
    'بہار اور موسم گرما 2026 کے نئے بیچز میں داخلے جاری ہیں — عملی ورکشاپس میں محدود نشستیں۔ آج ہی آن لائن درخواست جمع کروائیں۔',
  phone: '03028908964 / 03426405309',
  whatsapp: '03028908964',
  email: 'info@mslasani-maroot.edu.pk',
  addressEn: 'Civil Hospital Road, Madina Colony 319/HR Maroot, Fort Abbas',
  addressUr: 'سول ہسپتال روڈ، مدینہ کالونی 319/HR مروٹ، فورٹ عباس',
  mapLat: 29.1806,
  mapLng: 72.4264,
  facebookUrl: 'https://facebook.com',
  youtubeUrl: 'https://youtube.com',
  accentColor: '#D4AF37',
  logoUrl: '',
  heroImageUrl: '/src/assets/images/hero_institute_campus_1796817882238.jpg',
};

export const DEFAULT_COURSES: Course[] = [
  {
    id: 'course_computer',
    code: 'IT-101',
    category: 'Information Technology',
    titleEn: 'Computer Courses (Office, Graphics & Web)',
    titleUr: 'کمپیوٹر کورسز (آفس آٹومیشن، گرافکس اور ویب)',
    descriptionEn:
      'Hands-on training in Microsoft Office Suite, Urdu InPage, Adobe Photoshop & Illustrator, Web Fundamentals, and Freelancing essentials in our dedicated workstation lab.',
    descriptionUr:
      'کمپیوٹر لیب میں ایم ایس آفس، اردو ان پیج، گرافک ڈیزائننگ (فوٹوشاپ اور السٹریٹر)، ویب ڈیزائننگ اور فری لانسنگ کی مکمل عملی تربیت۔',
    durationEn: '6 Months (Morning & Evening)',
    durationUr: '6 ماہ (صبح و شام)',
    eligibilityEn: 'Middle / Matriculation or Equivalent',
    eligibilityUr: 'مڈل / میٹرک یا مساوی تعلیم',
    feeAmount: 3500,
    admissionOpen: true,
    imageUrl: '/src/assets/images/course_computer_lab_1796817882581.jpg',
  },
  {
    id: 'course_beautician',
    code: 'BT-201',
    category: 'Cosmetology & Grooming',
    titleEn: 'Beautician & Skin Care Course',
    titleUr: 'بیوٹیشن اور سکن کیئر کورس',
    descriptionEn:
      'Comprehensive salon mastery covering bridal makeup, hair styling & treatment, facial aesthetics, henna artistry, and professional salon hygiene & client management.',
    descriptionUr:
      'برائیڈل میک اپ، ہیئر سٹائلنگ، فیشل سکن کیئر، مہندی آرٹ اور پروفیشنل سیلون مینجمنٹ کی مکمل عملی تربیت۔',
    durationEn: '4 Months (Practical Studio)',
    durationUr: '4 ماہ (پریکٹیکل اسٹوڈیو)',
    eligibilityEn: 'Primary / Middle Pass (Female Batch)',
    eligibilityUr: 'پرائمری / مڈل پاس (طالبات بیچ)',
    feeAmount: 4000,
    admissionOpen: true,
    imageUrl: '/src/assets/images/course_beautician_studio_1796817883830.jpg',
  },
  {
    id: 'course_stitching',
    code: 'ST-301',
    category: 'Apparel & Fashion',
    titleEn: 'Stitching & Tailoring Course',
    titleUr: 'سلائی کڑھائی اور ٹیلرنگ کورس',
    descriptionEn:
      'Precision drafting, pattern cutting, ladies & gents garment construction, industrial sewing machine operation, finishing, and boutique entrepreneurship.',
    descriptionUr:
      'کپڑوں کی کٹنگ، پیٹرن ڈرافٹنگ، لیڈیز و جینٹس سوٹ سلائی، جدید سلائی مشین کا استعمال اور بوتیک کاروبار کی عملی تربیت۔',
    durationEn: '6 Months (Workshop Track)',
    durationUr: '6 ماہ (ورکشاپ ٹریک)',
    eligibilityEn: 'Basic Literacy / Open to All',
    eligibilityUr: 'بنیادی خواندگی / سب کے لیے کھلا',
    feeAmount: 3000,
    admissionOpen: true,
    imageUrl: '/src/assets/images/course_stitching_tailoring_1796817882985.jpg',
  },
  {
    id: 'course_cooking',
    code: 'CK-401',
    category: 'Culinary Arts',
    titleEn: 'Cooking & Baking Course',
    titleUr: 'کوکنگ اور بیکنگ کورس',
    descriptionEn:
      'Commercial kitchen fundamentals including Pakistani & continental cuisine, artisan bread, celebration cakes, pastry decoration, food safety, and home-bakery business skills.',
    descriptionUr:
      'پاکستانی و کانٹینینٹل کھانے، کیک اور پیسٹری بیکنگ، فوڈ سیفٹی اور ہوم بیکری کاروبار شروع کرنے کی مکمل عملی تربیت۔',
    durationEn: '3 Months (Kitchen Lab)',
    durationUr: '3 ماہ (کچن لیب)',
    eligibilityEn: 'Basic Literacy / Open to All',
    eligibilityUr: 'بنیادی خواندگی / سب کے لیے کھلا',
    feeAmount: 4500,
    admissionOpen: true,
    imageUrl: '/src/assets/images/course_cooking_baking_1796817883797.jpg',
  },
];

export const DEFAULT_CLASSES: InstituteClass[] = [
  {
    id: 'class_it_morning',
    courseId: 'course_computer',
    courseTitle: 'Computer Courses (Office, Graphics & Web)',
    nameEn: 'IT Morning Batch A',
    nameUr: 'کمپیوٹر مارننگ بیچ A',
    batchCode: 'IT-2026-M1',
    scheduleEn: 'Mon – Sat · 09:00 AM – 12:00 PM',
    scheduleUr: 'پیر تا ہفتہ · صبح 09:00 تا دوپہر 12:00',
    teacherUid: '',
    teacherName: 'Faculty Assigned by Admin',
    maxCapacity: 30,
    status: 'active',
  },
  {
    id: 'class_bt_morning',
    courseId: 'course_beautician',
    courseTitle: 'Beautician & Skin Care Course',
    nameEn: 'Beautician Studio Batch B',
    nameUr: 'بیوٹیشن اسٹوڈیو بیچ B',
    batchCode: 'BT-2026-M1',
    scheduleEn: 'Mon – Sat · 10:00 AM – 01:00 PM',
    scheduleUr: 'پیر تا ہفتہ · صبح 10:00 تا دوپہر 01:00',
    teacherUid: '',
    teacherName: 'Faculty Assigned by Admin',
    maxCapacity: 25,
    status: 'active',
  },
  {
    id: 'class_st_afternoon',
    courseId: 'course_stitching',
    courseTitle: 'Stitching & Tailoring Course',
    nameEn: 'Tailoring Workshop Batch C',
    nameUr: 'ٹیلرنگ ورکشاپ بیچ C',
    batchCode: 'ST-2026-A1',
    scheduleEn: 'Mon – Sat · 02:00 PM – 05:00 PM',
    scheduleUr: 'پیر تا ہفتہ · دوپہر 02:00 تا شام 05:00',
    teacherUid: '',
    teacherName: 'Faculty Assigned by Admin',
    maxCapacity: 28,
    status: 'active',
  },
  {
    id: 'class_ck_morning',
    courseId: 'course_cooking',
    courseTitle: 'Cooking & Baking Course',
    nameEn: 'Culinary & Baking Batch D',
    nameUr: 'کوکنگ اینڈ بیکنگ بیچ D',
    batchCode: 'CK-2026-M1',
    scheduleEn: 'Mon – Fri · 11:00 AM – 02:00 PM',
    scheduleUr: 'پیر تا جمعہ · صبح 11:00 تا دوپہر 02:00',
    teacherUid: '',
    teacherName: 'Faculty Assigned by Admin',
    maxCapacity: 20,
    status: 'active',
  },
];

export const DEFAULT_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann_spring_2026',
    titleEn: 'New Vocational Session Admissions Open — Maroot, Fort Abbas Campus',
    titleUr: 'نئے ووکیشنل سیشن میں داخلے کھل گئے — مروٹ، فورٹ عباس کیمپس',
    bodyEn:
      'Online admission forms are now open for Computer Courses, Beautician, Stitching & Tailoring, and Cooking & Baking. Submit your form online to receive an instant Application Number.',
    bodyUr:
      'کمپیوٹر کورسز، بیوٹیشن، سلائی کڑھائی اور کوکنگ و بیکنگ کے لیے آن لائن داخلہ فارم دستیاب ہیں۔ فوری درخواست نمبر حاصل کرنے کے لیے آج ہی اپلائی کریں۔',
    audience: 'all',
    important: true,
    expiresAt: '2027-06-30',
    active: true,
    authorUid: 'system',
    authorName: 'Admissions Office',
  },
  {
    id: 'ann_exam_portal',
    titleEn: 'Monthly Online Assessment Schedule Active for Enrolled Batches',
    titleUr: 'زیرِ تعلیم بیچز کے ماہانہ آن لائن امتحانات کا شیڈول جاری',
    bodyEn:
      'Enrolled students can log in to the Student Dashboard to attempt scheduled MCQ and written tests and review published results.',
    bodyUr:
      'داخلہ یافتہ طلبہ اپنے اسٹوڈنٹ ڈیش بورڈ میں لاگ ان کر کے آن لائن ایم سی کیوز اور تحریری امتحانات دے سکتے ہیں اور شائع شدہ نتائج دیکھ سکتے ہیں۔',
    audience: 'students',
    important: false,
    expiresAt: '2027-12-31',
    active: true,
    authorUid: 'system',
    authorName: 'Examination Controller',
  },
];

export const DEFAULT_SUCCESS_STORIES: SuccessStory[] = [
  {
    id: 'story_1',
    studentName: 'Ayesha Bibi',
    courseTitleEn: 'Stitching & Tailoring Course',
    courseTitleUr: 'سلائی کڑھائی اور ٹیلرنگ کورس',
    batchYear: 'Batch 2025',
    outcomeEn: 'Established independent ladies tailoring boutique in Maroot serving 45+ monthly clients',
    outcomeUr: 'مروٹ میں اپنا کامیاب لیڈیز بوتیک قائم کیا اور ماہانہ 45 سے زائد کلائنٹس کو خدمات فراہم کر رہی ہیں',
    quoteEn:
      'Before joining MS LASANI VOCATIONAL, TRAINING, TECHNICAL AND GENERAL EDUCATION INSTITUTE, I only knew basic hand stitching. After six months of pattern drafting and industrial machine practice, I launched my own home boutique and support my entire household.',
    quoteUr:
      'ایم ایس لسانی ووکیشنل، ٹریننگ، ٹیکنیکل اینڈ جنرل ایجوکیشن انسٹی ٹیوٹ میں داخلے سے پہلے مجھے صرف سادہ سلائی آتی تھی۔ چھ ماہ کی عملی تربیت کے بعد میں نے اپنا بوتیک شروع کیا اور اب اپنے خاندان کی کفالت کر رہی ہوں۔',
    featured: true,
  },
  {
    id: 'story_2',
    studentName: 'Muhammad Bilal',
    courseTitleEn: 'Computer Courses (Office, Graphics & Web)',
    courseTitleUr: 'کمپیوٹر کورسز (آفس آٹومیشن، گرافکس اور ویب)',
    batchYear: 'Batch 2025',
    outcomeEn: 'Working as Junior Graphic Designer & Freelance Document Specialist',
    outcomeUr: 'جونیئر گرافک ڈیزائنر اور فری لانس ڈاکیومنٹ اسپیشلسٹ کے طور پر برسرِ روزگار',
    quoteEn:
      'The structured lab hours and practical graphic design assignments gave me real client-ready skills without needing to relocate to a major city.',
    quoteUr:
      'کمپیوٹر لیب کی باقاعدہ پریکٹس اور اساتذہ کی رہنمائی نے مجھے اپنے ہی علاقے مروٹ میں رہتے ہوئے پروفیشنل گرافک ڈیزائننگ سکھا دی۔',
    featured: true,
  },
  {
    id: 'story_3',
    studentName: 'Sadia Parveen',
    courseTitleEn: 'Cooking & Baking Course',
    courseTitleUr: 'کوکنگ اور بیکنگ کورس',
    batchYear: 'Batch 2025',
    outcomeEn: 'Runs custom celebration cake & bakery orders across Maroot & Fort Abbas',
    outcomeUr: 'مروٹ اور فورٹ عباس میں کسٹم کیک اور ہوم بیکری کا کامیاب کاروبار چلا رہی ہیں',
    quoteEn:
      'Learning exact oven temperatures, costing, and hygienic frosting techniques turned my baking hobby into a reliable local business.',
    quoteUr:
      'بیکنگ کی درست تکنیک اور لاگت کے حساب کتاب کی تربیت نے میرے شوق کو ایک مستحکم مقامی کاروبار میں بدل دیا۔',
    featured: true,
  },
];
