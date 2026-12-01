import type { TierId } from '../types';
import { getTierCopy, type Language } from './catalogCopy';
import { enTranslations } from './en';
import { arTranslations } from './ar';

const EN_TO_AR_MESSAGES: Record<string, string> = {
  'Promo code is invalid or currently inactive.': 'كود الخصم غلط أو مش شغال دلوقتي.',
  'Please enter your full name (2–100 characters).': 'اكتب اسمك بالكامل (من 2 لـ 100 حرف).',
  'Please enter a valid Egyptian mobile number.': 'اكتب رقم موبايل مصري صح.',
  'Enter your Egyptian mobile number.': 'اكتب رقم موبايلك المصري.',
  'Enter a valid 11-digit Egyptian mobile number starting with 010, 011, 012, or 015.':
    'اكتب رقم موبايل مصري صح (11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015).',
  'Please enter your real mobile number rather than repeated digits.':
    'اكتب رقم موبايلك الحقيقي من غير أرقام مكررة.',
  'Please enter a valid email address.': 'اكتب إيميل صح.',
  'Please enter a properly formatted email address.': 'اكتب الإيميل بصيغة صح.',
  'Email address cannot contain consecutive dots.': 'الإيميل مينفعش يكون فيه نقطتين ورا بعض.',
  'Please use a real personal email address (test or temporary email domains are not accepted).':
    'استخدم إيميلك الشخصي الحقيقي (الإيميلات المؤقتة أو التجريبية مش مقبولة).',
  'Please enter your InstaPay / Wallet transfer reference or sender number.':
    'اكتب رقم عملية التحويل أو رقم الموبايل اللي حوّلت منه على إنستاباي أو المحفظة.',
  'That ticket quantity is not currently available for this show. Try selecting fewer passes.':
    'عدد التذاكر ده مش متاح دلوقتي للحفلة دي. جرّب تختار عدد أقل.',
  'Please enter a valid email address or leave it blank.':
    'اكتب إيميل صح أو سيبه فاضي.',
  'Enter your real first and last name (4–60 characters).':
    'اكتب اسمك الأول والأخير الحقيقي (من 4 لـ 60 حرف).',
  'Full name can only contain letters, spaces, hyphens, or apostrophes (no numbers or symbols).':
    'الاسم لازم يكون حروف ومسافات بس من غير أرقام أو رموز.',
  'Please enter both your first and last name.': 'اكتب اسمك الأول والأخير.',
  'Each part of your name must be at least 2 letters.': 'كل جزء من اسمك لازم يكون حرفين على الأقل.',
  'Please enter a real name without repeated filler letters.': 'اكتب اسم حقيقي من غير حروف مكررة عشوائي.',
  'Please enter your real full name rather than placeholder text.': 'اكتب اسمك الحقيقي بالكامل.',
  'Password must be at least 8 characters long.': 'كلمة السر لازم تكون 8 حروف على الأقل.',
  'Password must include both letters and at least one number.':
    'كلمة السر لازم يكون فيها حروف ورقم واحد على الأقل.',
  'Choose a stronger password — avoid common or repeated patterns.':
    'اختار كلمة سر أقوى — ابعد عن الكلمات السهلة أو المكررة.',
  'Passwords do not match.': 'كلمتين السر مش زي بعض.',
  'Enter a valid city name (letters only, 2–60 characters).':
    'اكتب اسم مدينة صح (حروف بس، من 2 لـ 60 حرف).',
  'Email/Password sign-in is not enabled yet in Firebase Console. Enable Email/Password under Authentication -> Sign-in method, or use Continue with Google.':
    'الدخول بالإيميل وكلمة السر لسه مش متفعّل في Firebase. كمّل بحساب جوجل أو فعّله من الإعدادات.',
  'This app domain must be added under Firebase Console -> Authentication -> Settings -> Authorized domains.':
    'لازم تضيف دومين الموقع في Authorized domains جوه إعدادات Firebase Authentication.',
  'An account with this email already exists. Try signing in instead.':
    'الإيميل ده متسجل قبل كده، جرّب تسجل دخول.',
  'Invalid email or password. Double-check your credentials and try again.':
    'الإيميل أو كلمة السر غلط، راجعهم وجرّب تاني.',
  'Password must be at least 8 characters long and include both letters and numbers.':
    'كلمة السر لازم تكون 8 حروف على الأقل وفيها حروف وأرقام.',
  'Sign-in popup was closed before completing.': 'نافذة تسجيل الدخول اتقفلت قبل ما تكمل.',
  'Your browser blocked the sign-in popup. Please allow popups for this site or sign in with Email & Password.':
    'المتصفح قفل نافذة تسجيل الدخول، اسمح بالنوافذ المنبثقة (Popups) للموقع أو سجّل بالإيميل وكلمة السر.',
  'Network error while connecting to authentication service. Check your internet connection and try again.':
    'في مشكلة في النت أثناء تسجيل الدخول، اتأكد من اتصالك بالنت وجرّب تاني.',
  'This account has been disabled. Please contact Gen Z Events support.':
    'الحساب ده اتوقف. تواصل مع دعم Gen Z Events.',
  'Too many attempts. Please wait a moment and try again.':
    'محاولات كتير ورا بعض. استنى شوية وجرّب تاني.',
  'Daily Firestore free-tier quota exceeded. Quota resets tomorrow.':
    'الحد اليومي لقاعدة البيانات خلص، وهيرجع يشتغل تلقائي بكرة.',
  'Permission denied. Make sure your account is signed in and verified.':
    'معندكش صلاحية تعمل ده. اتأكد إنك مسجّل دخول وإيميلك مفعّل.',
  'This booking no longer exists or was already deleted.':
    'الحجز ده مبقاش موجود أو اتمسح قبل كده.',
  'Booking code already exists. Please try again.':
    'كود الحجز موجود قبل كده، جرّب تاني.',
  'This ticket has not been confirmed as paid yet.':
    'التذكرة دي دفعها لسه متأكدش.',
  'This ticket is already fully checked in.':
    'التذكرة دي دخلت بالكامل قبل كده.',
  'Unable to reach the server. Check your internet connection and try again.':
    'مش قادرين نوصل للسيرفر دلوقتي. اتأكد من النت وجرّب تاني.',
  'Request timed out. Please check your connection and try again.':
    'الطلب أخد وقت طويل وفصل. اتأكد من النت وجرّب تاني.',
  'This record was just updated on another device. Please try again.':
    'الحجز ده لسه متعدّل من جهاز تاني، جرّب تاني.',
  'Spreadsheet file is too large (max 10 MB).':
    'حجم ملف الإكسل كبير أوي (الحد الأقصى 10 ميجا).',
  'Please upload an Excel (.xlsx / .xls) or CSV (.csv) spreadsheet.':
    'ارفع ملف إكسل (.xlsx / .xls) أو ملف CSV (.csv).',
  'The uploaded spreadsheet has no worksheets.':
    'ملف الإكسل اللي رفعته فاضي ومفيهوش شيتات.',
  'No data rows found in the first worksheet.':
    'ملقيناش صفوف بيانات في أول شيت.',
  'Please split spreadsheets larger than 2,000 rows into smaller batches.':
    'قسّم الملفات اللي فيها أكتر من 2,000 صف على دفعات أصغر.',
  // Poster image compression errors (src/utils/passExport.ts)
  'Please select a JPG, PNG, or WebP image file.':
    'اختار صورة بصيغة JPG أو PNG أو WebP.',
  'Could not process image.':
    'معرفناش نعالج الصورة دي.',
  'Image is still too large after compression. Please pick a smaller or simpler poster image.':
    'حجم الصورة لسه كبير بعد الضغط، اختار صورة أصغر أو أخف للبوستر.',
  'Invalid image file.':
    'ملف الصورة مش سليم أو بايظ.',
  'Failed to read image file.':
    'معرفناش نقرا ملف الصورة.',
  // Offline Excel parser static row error (src/utils/booking/offlineParser.ts)
  'Missing or invalid customer name (at least 2 characters).':
    'اسم العميل ناقص أو أقل من حرفين.',
};

const VALID_TIER_IDS: readonly TierId[] = ['Silver', 'Gold', 'VIP', 'Lounge'];

function formatLocalizedTierList(tiers: readonly TierId[], lang: Language): string {
  const names = tiers.map((tierId) => getTierCopy(tierId, lang).name);
  if (names.length <= 1) return names[0] ?? '';
  if (lang === 'ar') {
    if (names.length === 2) return `${names[0]} و ${names[1]}`;
    return `${names.slice(0, -1).join('، ')} و ${names[names.length - 1]}`;
  }
  if (names.length === 2) return `${names[0]} & ${names[1]}`;
  return `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`;
}

export function formatPromoTiersSummary(tiers: readonly TierId[], lang: Language): string {
  const unique = VALID_TIER_IDS.filter((tierId) => tiers.includes(tierId));
  if (unique.length === 0 || unique.length === VALID_TIER_IDS.length) {
    return lang === 'ar' ? arTranslations.allTiersWord : enTranslations.allTiersWord;
  }
  if (unique.length === 1) {
    return `${getTierCopy(unique[0], lang).name} ${lang === 'ar' ? arTranslations.promoOnlySuffix : enTranslations.promoOnlySuffix}`;
  }
  return formatLocalizedTierList(unique, lang);
}

export function localizeKnownMessage(msg: string, lang: Language): string {
  if (!msg) return msg;
  const appliesOnly = /^([A-Z0-9_-]+) applies only to (.+) passes\.$/.exec(msg);
  if (appliesOnly) {
    const rawParts = appliesOnly[2]
      .split(/\s*(?:,|&)\s*/)
      .map((part) => part.trim())
      .filter(Boolean);
    const matchedTiers = rawParts.filter((part): part is TierId =>
      (VALID_TIER_IDS as readonly string[]).includes(part),
    );
    const localizedList =
      matchedTiers.length === rawParts.length && matchedTiers.length > 0
        ? formatLocalizedTierList(matchedTiers, lang)
        : appliesOnly[2];
    if (lang === 'en') {
      return `${appliesOnly[1]} applies only to ${localizedList} passes.`;
    }
    const tierWord = matchedTiers.length === 1 ? 'فئة' : 'فئات';
    return `الكود ${appliesOnly[1]} شغال بس على ${tierWord} ${localizedList}.`;
  }
  if (lang === 'en') return msg;
  if (EN_TO_AR_MESSAGES[msg]) return EN_TO_AR_MESSAGES[msg];
  if (msg.startsWith('Quantity must be between 1 and ')) {
    const max = msg.replace('Quantity must be between 1 and ', '').replace('.', '');
    return `عدد التذاكر لازم يكون بين 1 و ${max}.`;
  }
  const promoApplied = /^(.+) applied \(-(.+) EGP\)$/.exec(msg);
  if (promoApplied) {
    return `اتطبّق الخصم: ${promoApplied[1]} (-${promoApplied[2]} ج.م)`;
  }

  // Offline Excel row errors (src/utils/booking/offlineParser.ts)
  const offlineMobile = /^Missing or invalid mobile number for "(.+)" \(need at least 6 digits\)\.$/.exec(msg);
  if (offlineMobile) {
    return `رقم الموبايل ناقص أو غلط للعميل «${offlineMobile[1]}» (لازم 6 أرقام على الأقل).`;
  }
  const offlineTier = /^Unknown ticket category "([^"]*)" for "(.+)"\. Use Silver, Gold, VIP, or Lounge\.$/.exec(msg);
  if (offlineTier) {
    return `فئة التذكرة مش معروفة («${offlineTier[1] || 'فاضي'}») للعميل «${offlineTier[2]}». استخدم Silver أو Gold أو Fan Pit أو Lounge.`;
  }
  const offlineQty = /^Invalid quantity "([^"]*)" for "(.+)" \(must be an integer 1–(\d+)\)\.$/.exec(msg);
  if (offlineQty) {
    return `العدد غلط («${offlineQty[1]}») للعميل «${offlineQty[2]}» (لازم يكون رقم صحيح بين 1 و ${offlineQty[3]}).`;
  }
  const offlineAmt = /^Invalid total amount "([^"]*)" for "(.+)"\.$/.exec(msg);
  if (offlineAmt) {
    return `المبلغ غلط («${offlineAmt[1]}») للعميل «${offlineAmt[2]}».`;
  }

  return msg;
}
