import test from 'node:test';
import assert from 'node:assert/strict';
import { PAYMENT_METHODS, PAYMENT_PHONE_NUMBER, TICKET_TIERS } from '../data/defaults';
import {
  buildFooterSubtitle,
  buildPaymentMethodCopy,
  formatArabicCount,
  formatCurrencyEgp,
  formatOrderSummaryLabel,
  formatPromoTiersSummary,
  formatReserveButtonLabel,
  getAdminRoleLabel,
  getAuditActionLabel,
  getDirection,
  getGenreLabel,
  getPaymentMethodLabel,
  getSwatchName,
  getTierCopy,
  localizeKnownMessage,
  PAYMENT_COPY,
  resolveInitialLanguage,
  TICKET_ENTRY_TERMS,
  translations,
} from './translations';
import {
  normalizeEgyptianMobile,
  parseBoundedIntInput,
  toAsciiDigits,
  validateEgyptianMobile,
} from '../utils/bookingLogic';
import { AUDIT_ACTIONS } from '../utils/auditLog';

test('translations.en and translations.ar have identical non-empty keys', () => {
  const enKeys = Object.keys(translations.en).sort();
  const arKeys = Object.keys(translations.ar).sort();
  assert.deepEqual(arKeys, enKeys);

  for (const key of enKeys) {
    const k = key as keyof typeof translations.en;
    assert.equal(typeof translations.en[k], 'string');
    assert.equal(typeof translations.ar[k], 'string');
    assert.ok(translations.en[k].trim().length > 0, `Empty EN translation for ${key}`);
    assert.ok(translations.ar[k].trim().length > 0, `Empty AR translation for ${key}`);
  }
});

test('all InstaPay and Mobile Wallets numbers use +201040206700 and never legacy numbers', () => {
  assert.equal(PAYMENT_PHONE_NUMBER, '+201040206700');

  for (const method of PAYMENT_METHODS) {
    assert.equal(method.destination, '+201040206700');
    assert.ok(method.instructions.includes('+201040206700'));
    assert.ok(!method.instructions.includes('01041062000'));
    assert.ok(!method.instructions.includes('01554118042'));
    assert.ok(!method.instructions.includes('01007979070'));
  }

  for (const lang of ['en', 'ar'] as const) {
    for (const id of ['InstaPay', 'Mobile Wallets'] as const) {
      assert.equal(PAYMENT_COPY[lang][id].destination, '+201040206700');
      assert.ok(PAYMENT_COPY[lang][id].instructions.includes('+201040206700'));
      assert.ok(!PAYMENT_COPY[lang][id].instructions.includes('01041062000'));
      assert.ok(!PAYMENT_COPY[lang][id].instructions.includes('01554118042'));
      assert.ok(!PAYMENT_COPY[lang][id].instructions.includes('01007979070'));
    }
    assert.ok(translations[lang].footerSubtitle.includes('+201040206700'));
    assert.ok(!translations[lang].footerSubtitle.includes('01041062000'));
    assert.ok(!translations[lang].footerSubtitle.includes('01554118042'));
    assert.ok(!translations[lang].footerSubtitle.includes('01007979070'));
    assert.ok(translations[lang].whatsappReceiptAria.includes('+201016131000'));
    assert.ok(!translations[lang].whatsappReceiptAria.includes('01041062000'));
  }
});

test('TICKET_ENTRY_TERMS provides all 6 entry rules cleanly in both EN and AR', () => {
  assert.equal(TICKET_ENTRY_TERMS.en.items.length, 6);
  assert.equal(TICKET_ENTRY_TERMS.ar.items.length, 6);
  assert.equal(TICKET_ENTRY_TERMS.ar.title, 'شروط وتعليمات الدخول');
  assert.equal(TICKET_ENTRY_TERMS.en.title, 'Terms & Conditions');
  assert.ok(/[\u0600-\u06FF]/.test(TICKET_ENTRY_TERMS.ar.subtitle));
  for (const lang of ['en', 'ar'] as const) {
    for (const item of TICKET_ENTRY_TERMS[lang].items) {
      assert.ok(item.number.trim().length > 0);
      assert.ok(item.text.trim().length > 15);
    }
  }
  assert.ok(TICKET_ENTRY_TERMS.ar.items[0].text.includes('مينفعش تخرج وترجع تاني'));
  assert.ok(TICKET_ENTRY_TERMS.ar.items[3].text.includes('الأكل والشرب'));
  assert.ok(TICKET_ENTRY_TERMS.en.items[0].text.toLowerCase().includes('re-entry'));
  assert.ok(TICKET_ENTRY_TERMS.en.items[3].text.toLowerCase().includes('fireworks'));
});

test('language resolution, directionality, currency, and label helpers work cleanly', () => {
  assert.equal(resolveInitialLanguage('ar'), 'ar');
  assert.equal(resolveInitialLanguage('en'), 'en');
  assert.equal(resolveInitialLanguage(null), 'en');
  assert.equal(resolveInitialLanguage('fr'), 'en');

  assert.equal(getDirection('en'), 'ltr');
  assert.equal(getDirection('ar'), 'rtl');

  assert.equal(formatCurrencyEgp(1250, 'en'), '1,250 EGP');
  assert.equal(formatCurrencyEgp(1250, 'ar'), '1,250 ج.م');

  for (const tier of TICKET_TIERS) {
    assert.ok(getTierCopy(tier.id, 'en').name.length > 0);
    assert.ok(getTierCopy(tier.id, 'ar').name.length > 0);
    assert.ok(getTierCopy(tier.id, 'ar').details.length > 0);
  }

  assert.equal(getPaymentMethodLabel('InstaPay', 'ar'), 'إنستاباي (InstaPay)');
  assert.equal(getPaymentMethodLabel('Mobile Wallets', 'ar'), 'المحافظ الإلكترونية');
  assert.equal(getPaymentMethodLabel('Offline', 'ar'), 'مبيعات أوفلاين');

  assert.equal(getGenreLabel('All', 'ar'), 'الكل');
  assert.equal(getGenreLabel('Indie Pop / Rap', 'ar'), 'بوب / راب');
  assert.equal(getGenreLabel('Custom Genre', 'ar'), 'Custom Genre');

  assert.equal(getAdminRoleLabel('Super Admin', 'ar'), 'مدير عام');
  assert.equal(getAdminRoleLabel('Gate Staff', 'ar'), 'فريق البوابة');

  assert.equal(getSwatchName('Amber Gold', 'ar'), 'دهبي');
  assert.equal(getSwatchName('Amber Gold', 'en'), 'Amber Gold');

  assert.equal(
    localizeKnownMessage('Promo code is invalid or currently inactive.', 'ar'),
    'كود الخصم غلط أو مش شغال دلوقتي.',
  );
  assert.equal(
    localizeKnownMessage('GENZ15 applied (-150 EGP)', 'ar'),
    'اتطبّق الخصم: GENZ15 (-150 ج.م)',
  );
  assert.equal(
    localizeKnownMessage('Quantity must be between 1 and 8.', 'ar'),
    'عدد التذاكر لازم يكون بين 1 و 8.',
  );
  assert.ok(
    localizeKnownMessage(
      'Your browser blocked the sign-in popup. Please allow popups for this site or sign in with Email & Password.',
      'ar',
    ).includes('نافذة تسجيل الدخول'),
  );
  assert.ok(
    localizeKnownMessage(
      'Network error while connecting to authentication service. Check your internet connection and try again.',
      'ar',
    ).includes('مشكلة في النت'),
  );
});

test('Arabic-Indic and Persian digits normalize cleanly in mobile & numeric parsers', () => {
  assert.equal(toAsciiDigits('٠١٠٤٠٢٠٦٧٠٠'), '01040206700');
  assert.equal(toAsciiDigits('۰۱۲۳۴۵۶۷۸۹'), '0123456789');
  assert.equal(normalizeEgyptianMobile('٠١٠٤٠٢٠٦٧٠٠'), '01040206700');
  assert.equal(normalizeEgyptianMobile('+٢٠١٠٤٠٢٠٦٧٠٠'), '01040206700');

  const validAr = validateEgyptianMobile('٠١٠٤٠٢٠٦٧٠٠');
  assert.equal(validAr.valid, true);
  assert.equal(validAr.normalized, '01040206700');

  const invalid = validateEgyptianMobile('12345');
  assert.equal(invalid.valid, false);
  assert.ok(!invalid.error?.includes('010XXXXXXXX'));

  assert.deepEqual(parseBoundedIntInput('٢٥٠', 1, 1000), { valid: true, value: 250 });
  assert.deepEqual(parseBoundedIntInput('٠', 1, 1000), { valid: false, value: 1 });
});

test('buildPaymentMethodCopy and buildFooterSubtitle interpolate live InstaPay & Vodafone Cash numbers in EN and AR', () => {
  const customConfig = {
    instapayNumber: 'genzevents@instapay',
    walletNumber: '+201099887766',
  };

  const enInsta = buildPaymentMethodCopy('InstaPay', 'en', customConfig);
  assert.equal(enInsta.destination, 'genzevents@instapay');
  assert.ok(enInsta.instructions.includes('genzevents@instapay'));

  const arWallet = buildPaymentMethodCopy('Mobile Wallets', 'ar', customConfig);
  assert.equal(arWallet.destination, '+201099887766');
  assert.ok(arWallet.instructions.includes('+201099887766'));

  const enFooter = buildFooterSubtitle('en', customConfig);
  assert.ok(enFooter.includes('genzevents@instapay'));
  assert.ok(enFooter.includes('+201099887766'));

  const arFooter = buildFooterSubtitle('ar', customConfig);
  assert.ok(arFooter.includes('genzevents@instapay'));
  assert.ok(arFooter.includes('+201099887766'));

  // Falls back gracefully to default PAYMENT_PHONE_NUMBER when blank
  const fallback = buildPaymentMethodCopy('InstaPay', 'en', { instapayNumber: '', walletNumber: '' });
  assert.equal(fallback.destination, PAYMENT_PHONE_NUMBER);
});

test('formatPromoTiersSummary and localizeKnownMessage handle individual and multi-tier promo scopes in EN and AR', () => {
  assert.equal(formatPromoTiersSummary([], 'en'), 'All Tiers');
  assert.equal(formatPromoTiersSummary([], 'ar'), 'كل الفئات');
  assert.equal(formatPromoTiersSummary(['Silver', 'Gold', 'VIP', 'Lounge'], 'en'), 'All Tiers');

  assert.equal(formatPromoTiersSummary(['Silver'], 'en'), 'Silver Only');
  assert.equal(formatPromoTiersSummary(['Silver'], 'ar'), 'سيلفر (Silver) بس');
  assert.equal(formatPromoTiersSummary(['VIP'], 'en'), 'Fan Pit Only');
  assert.equal(formatPromoTiersSummary(['VIP'], 'ar'), 'فان بيت (Fan Pit) بس');
  assert.equal(formatPromoTiersSummary(['Gold', 'Lounge'], 'en'), 'Gold & Lounge');
  assert.equal(formatPromoTiersSummary(['Silver', 'Gold', 'VIP'], 'en'), 'Silver, Gold & Fan Pit');

  assert.equal(
    localizeKnownMessage('FANPIT50 applies only to VIP passes.', 'en'),
    'FANPIT50 applies only to Fan Pit passes.',
  );
  assert.equal(
    localizeKnownMessage('FANPIT50 applies only to VIP passes.', 'ar'),
    'الكود FANPIT50 شغال بس على فئة فان بيت (Fan Pit).',
  );
  assert.equal(
    localizeKnownMessage('TRIO20 applies only to Silver, Gold & VIP passes.', 'ar'),
    'الكود TRIO20 شغال بس على فئات سيلفر (Silver)، جولد (Gold) و فان بيت (Fan Pit).',
  );
});

test('getAuditActionLabel returns non-empty EN and AR labels for every audit action', () => {
  for (const action of AUDIT_ACTIONS) {
    assert.ok(getAuditActionLabel(action, 'en').trim().length > 0, `Missing EN label for ${action}`);
    assert.ok(getAuditActionLabel(action, 'ar').trim().length > 0, `Missing AR label for ${action}`);
  }
  assert.equal(getAuditActionLabel('payment_undone', 'en'), 'Payment Undone');
  assert.equal(getAuditActionLabel('payment_undone', 'ar'), 'إلغاء تأكيد الدفع');
});

test('localizeKnownMessage translates Firestore, Excel, poster compression, and offline row errors to Egyptian Arabic', () => {
  const messages = [
    'This booking no longer exists or was already deleted.',
    'Booking code already exists. Please try again.',
    'This ticket has not been confirmed as paid yet.',
    'This ticket is already fully checked in.',
    'Unable to reach the server. Check your internet connection and try again.',
    'Request timed out. Please check your connection and try again.',
    'This record was just updated on another device. Please try again.',
    'Spreadsheet file is too large (max 10 MB).',
    'Please upload an Excel (.xlsx / .xls) or CSV (.csv) spreadsheet.',
    'The uploaded spreadsheet has no worksheets.',
    'No data rows found in the first worksheet.',
    'Please split spreadsheets larger than 2,000 rows into smaller batches.',
    'Please select a JPG, PNG, or WebP image file.',
    'Image is still too large after compression. Please pick a smaller or simpler poster image.',
    'Invalid image file.',
    'Missing or invalid customer name (at least 2 characters).',
    'Missing or invalid mobile number for "سارة علي" (need at least 6 digits).',
    'Unknown ticket category "Bronze" for "أحمد". Use Silver, Gold, VIP, or Lounge.',
    'Invalid quantity "0" for "أحمد" (must be an integer 1–50).',
    'Invalid total amount "abc" for "أحمد".',
  ];
  for (const enMsg of messages) {
    const arMsg = localizeKnownMessage(enMsg, 'ar');
    assert.notEqual(arMsg, enMsg, `Missing Arabic localization for: ${enMsg}`);
    assert.ok(/[\u0600-\u06FF]/.test(arMsg), `Expected Arabic script for: ${enMsg}`);
    assert.equal(/[٠-٩]/.test(arMsg), false, `Unexpected Arabic-Indic digit in localized error: ${arMsg}`);
  }
});

test('Egyptian Arabic quantity & word-order helpers handle 1, 2, 3-10, and 11+ cleanly', () => {
  assert.equal(
    formatArabicCount(1, { one: 'سجل واحد', singular: 'سجل', dual: 'سجلين', plural: 'سجلات' }),
    'سجل واحد',
  );
  assert.equal(
    formatArabicCount(2, { one: 'سجل واحد', singular: 'سجل', dual: 'سجلين', plural: 'سجلات' }),
    'سجلين',
  );
  assert.equal(
    formatArabicCount(5, { one: 'سجل واحد', singular: 'سجل', dual: 'سجلين', plural: 'سجلات' }),
    '5 سجلات',
  );
  assert.equal(
    formatArabicCount(15, { one: 'سجل واحد', singular: 'سجل', dual: 'سجلين', plural: 'سجلات' }),
    '15 سجل',
  );

  assert.equal(formatOrderSummaryLabel(1, 'جولد (Gold)', 'ar'), 'تذكرة جولد (Gold)');
  assert.equal(formatOrderSummaryLabel(2, 'جولد (Gold)', 'ar'), 'تذكرتين جولد (Gold)');
  assert.equal(formatOrderSummaryLabel(3, 'جولد (Gold)', 'ar'), '3 تذاكر جولد (Gold)');
  assert.equal(formatOrderSummaryLabel(11, 'جولد (Gold)', 'ar'), '11 تذكرة جولد (Gold)');
  assert.equal(formatOrderSummaryLabel(2, 'Gold', 'en'), '2x Gold Passes');

  assert.equal(formatReserveButtonLabel(1, 'جولد (Gold)', 'ar'), 'احجز تذكرة جولد (Gold)');
  assert.equal(formatReserveButtonLabel(2, 'جولد (Gold)', 'ar'), 'احجز تذكرتين جولد (Gold)');
  assert.equal(formatReserveButtonLabel(4, 'فان بيت (Fan Pit)', 'ar'), 'احجز 4 تذاكر فان بيت (Fan Pit)');
  assert.equal(formatReserveButtonLabel(1, 'Gold', 'en'), 'Reserve 1 Gold Pass');
});

test('Arabic UI dictionaries and entry terms use unified Western digits (no Arabic-Indic digits)', () => {
  for (const [key, value] of Object.entries(translations.ar)) {
    assert.equal(/[٠-٩]/.test(value), false, `Arabic-Indic digit leaked in arTranslations.${key}: ${value}`);
  }
  for (const item of TICKET_ENTRY_TERMS.ar.items) {
    assert.equal(/[٠-٩]/.test(item.number), false, `Arabic-Indic numeral in entry term number: ${item.number}`);
    assert.equal(/[٠-٩]/.test(item.text), false, `Arabic-Indic numeral in entry term text: ${item.text}`);
  }
});

test('Venue Map & Entrances section copy covers Boys/Girls gates, zones, and nav label in EN and AR', () => {
  assert.equal(translations.en.navVenueMap, 'Venue Map');
  assert.equal(translations.ar.navVenueMap, 'خريطة الحفلة');
  assert.ok(translations.en.venueBoysGateLocation.includes('El-Mahatta Bridge'));
  assert.ok(translations.ar.venueBoysGateLocation.includes('تحت كوبري المحطة'));
  assert.ok(translations.en.venueGirlsGateLocation.includes('Passports Office'));
  assert.ok(translations.ar.venueGirlsGateLocation.includes('جنب الجوازات'));
  assert.ok(translations.en.venueNoteBarrier.toLowerCase().includes('security barrier'));
  assert.ok(translations.ar.venueNoteBarrier.includes('حاجز أمني'));
});
