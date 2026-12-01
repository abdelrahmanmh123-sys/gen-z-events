import {
  formatArabicCount,
  getPaymentMethodLabel,
  getTierCopy,
  type Language,
} from '../i18n/translations';
import type { Booking } from '../types';
import {
  buildUndoPaymentPatch,
  formatCheckInProgress,
  getBookingCheckedInCount,
  toAsciiDigits,
} from './bookingLogic';

export type GateScanStatus =
  | 'valid_ready'
  | 'invalid_already_used'
  | 'invalid_unpaid'
  | 'invalid_wrong_concert'
  | 'invalid_wrong_qr'
  | 'invalid_not_found'
  | 'invalid_unreadable';

export interface GateScanVerdict {
  status: GateScanStatus;
  isValid: boolean;
  tone: 'success' | 'warn' | 'error';
  verdictBadge: string;
  headline: string;
  reason: string;
  scannedCode?: string;
  booking?: Booking;
  admittedCount?: number;
  totalQuantity?: number;
  remainingEntries?: number;
}

const INVISIBLE_QR_MARKS_REGEX = /[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g;
const GENZ_TICKET_CODE_REGEX = /^(GZ|OFF)-[A-Z0-9_-]{3,28}$/i;
const STRUCTURED_OFFLINE_CODE_REGEX = /^[A-Z][A-Z0-9]{1,9}[-_][A-Z0-9_-]{2,24}$/i;

/**
 * Strips invisible Unicode directional/zero-width marks (common when copying codes from Arabic WhatsApp),
 * converts Arabic-Indic / Extended Arabic-Indic numerals to ASCII digits, and trims outer whitespace.
 */
export function normalizeScannedQrInput(rawCode: string): string {
  return toAsciiDigits(String(rawCode || '').replace(INVISIBLE_QR_MARKS_REGEX, '')).trim();
}

/**
 * Checks whether a scanned QR payload matches Gen Z Events ticket code format (GZ-*, OFF-*, or structured
 * custom offline sheet IDs like QENA-VIP-004). Foreign QR codes (URLs, Wi-Fi payloads, vCards, plain numbers,
 * or text with spaces) return false.
 */
export function isGenZTicketCodeFormat(rawCode: string): boolean {
  const cleaned = normalizeScannedQrInput(rawCode);
  if (!cleaned || cleaned.length < 5 || cleaned.length > 32 || /\s/.test(cleaned)) return false;
  return GENZ_TICKET_CODE_REGEX.test(cleaned) || STRUCTURED_OFFLINE_CODE_REGEX.test(cleaned);
}

/**
 * Truncates long foreign QR strings (e.g. URLs) safely for display in the gate verdict card.
 */
export function formatScannedCodePreview(rawCode: string, maxLen = 48): string {
  const cleaned = rawCode.trim().replace(/\s+/g, ' ');
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1)}…`;
}

export function buildAlreadyUsedVerdict(
  found: Booking,
  options: { lang: Language; checkedAt?: string; approvedBy?: string; scannedOnOtherGate?: boolean },
): GateScanVerdict {
  const isAr = options.lang === 'ar';
  const total = Math.max(1, Math.floor(found.quantity || 1));
  const usedCount = total;
  const counter = formatCheckInProgress(usedCount, total);
  const usedAt = options.checkedAt || found.checkedInAt || (isAr ? 'قبل كده' : 'earlier');
  const staffName = options.approvedBy ?? found.approvedBy;
  const byPart = staffName
    ? isAr
      ? ` عن طريق ${staffName}`
      : ` by ${staffName}`
    : '';

  if (total > 1) {
    return {
      status: 'invalid_already_used',
      isValid: false,
      tone: 'error',
      verdictBadge: isAr
        ? `مرفوضة — اتستخدمت بالكامل ${counter}`
        : `INVALID — ALREADY USED ${counter}`,
      headline: isAr
        ? `كل تذاكر الحجز ده دخلت خلاص ${counter}`
        : `All ${total} Entries Used ${counter}`,
      reason: options.scannedOnOtherGate
        ? isAr
          ? `كل الـ ${total} تذاكر ${counter} لحجز ${found.customerName} (${found.bookingCode}) لسه داخلين من بوابة تانية الساعة ${usedAt}${byPart}. مفيش تذاكر فاضلة — متدخّلوش.`
          : `All ${total} entries ${counter} for ${found.customerName} (${found.bookingCode}) were just completed on another scanner at ${usedAt}${byPart}. No entries remaining — do not admit.`
        : isAr
          ? `كل الـ ${total} تذاكر ${counter} لحجز ${found.customerName} (${found.bookingCode}) اتعملهم اسكان ودخلوا بالكامل (آخر دخول الساعة ${usedAt}${byPart}). مفيش تذاكر فاضلة على الـ QR ده.`
          : `All ${total} of ${total} entries ${counter} on ${found.customerName}'s pass (${found.bookingCode}) have already been scanned (last at ${usedAt}${byPart}). No entries remaining.`,
      scannedCode: found.bookingCode,
      booking: {
        ...found,
        checkedIn: true,
        checkedInCount: total,
        checkedInAt: options.checkedAt || found.checkedInAt,
      },
      admittedCount: total,
      totalQuantity: total,
      remainingEntries: 0,
    };
  }

  return {
    status: 'invalid_already_used',
    isValid: false,
    tone: 'error',
    verdictBadge: isAr ? 'مرفوضة — اتستخدمت قبل كده' : 'INVALID — ALREADY USED',
    headline: isAr
      ? 'التذكرة دي دخلت قبل كده'
      : 'Ticket Already Used Before',
    reason: options.scannedOnOtherGate
      ? isAr
        ? `التذكرة دي لسه داخلة من بوابة تانية الساعة ${usedAt}${byPart}. متدخّلوش.`
        : `This pass was just admitted on another scanner at ${usedAt}${byPart}. Do not admit.`
      : isAr
        ? `تذكرة ${found.customerName} (${found.bookingCode}) اتعملها اسكان ودخلت فعلاً الساعة ${usedAt}${byPart}. مينفعش نفس الـ QR يدخل تاني.`
        : `${found.customerName}'s pass (${found.bookingCode}) was already scanned and admitted at ${usedAt}${byPart}. This QR cannot be reused.`,
    scannedCode: found.bookingCode,
    booking: {
      ...found,
      checkedIn: true,
      checkedInCount: total,
      checkedInAt: options.checkedAt || found.checkedInAt,
    },
    admittedCount: total,
    totalQuantity: total,
    remainingEntries: 0,
  };
}

export function buildGateScanSuccessVerdict(
  found: Booking,
  admittedCount: number,
  options: { lang: Language; checkedInAt?: string; paidAndAdmitted?: boolean },
): GateScanVerdict {
  const isAr = options.lang === 'ar';
  const total = Math.max(1, Math.floor(found.quantity || 1));
  const clampedCount = Math.max(1, Math.min(total, Math.floor(admittedCount)));
  const remaining = Math.max(0, total - clampedCount);
  const isFullyEntered = remaining === 0;
  const counter = formatCheckInProgress(clampedCount, total);
  const tierLabel = getTierCopy(found.tier, options.lang).name;

  let verdictBadge: string;
  if (options.paidAndAdmitted) {
    verdictBadge =
      total > 1
        ? isAr
          ? `تذكرة سليمة ${counter} — اتأكد الدفع ودخل`
          : `VALID ${counter} — PAID & ADMITTED`
        : isAr
          ? 'تذكرة سليمة — اتأكد الدفع ودخل'
          : 'VALID — PAID & CHECKED IN';
  } else if (total > 1) {
    verdictBadge = isFullyEntered
      ? isAr
        ? `تذكرة سليمة ${counter} — الكل دخل`
        : `VALID TICKET ${counter} — ALL ENTERED`
      : isAr
        ? `تذكرة سليمة ${counter} — دخّله`
        : `VALID TICKET ${counter} — ENTRY APPROVED`;
  } else {
    verdictBadge = isAr ? 'تذكرة سليمة — دخّله' : 'VALID TICKET — ENTRY APPROVED';
  }

  const headline =
    total > 1
      ? isAr
        ? `أهلاً ${found.customerName} — ${total}× ${tierLabel} ${counter}`
        : `Welcome ${found.customerName} — ${total}x ${tierLabel} ${counter}`
      : isAr
        ? `أهلاً ${found.customerName} — ${total}× ${tierLabel}`
        : `Welcome ${found.customerName} — ${total}x ${tierLabel}`;

  let reason: string;
  if (total > 1 && remaining > 0) {
    const remainingAr = formatArabicCount(remaining, {
      one: 'تذكرة واحدة',
      singular: 'تذكرة',
      dual: 'تذكرتين',
      plural: 'تذاكر',
    });
    reason = isAr
      ? `اتسجل دخول ${counter} لحفلة «${found.concertTitle}» (كود: ${found.bookingCode}). فاضل ${remainingAr} على نفس الـ QR.`
      : `Entry ${counter} verified & admitted for "${found.concertTitle}" (Code: ${found.bookingCode}). ${remaining} ${remaining === 1 ? 'entry' : 'entries'} remaining on this QR.`;
  } else if (total > 1) {
    reason = isAr
      ? `اتسجل آخر دخول ${counter} لحفلة «${found.concertTitle}» (كود: ${found.bookingCode}). كده كل الـ ${total} تذاكر على الكود ده دخلوا.`
      : `Final entry ${counter} verified & admitted for "${found.concertTitle}" (Code: ${found.bookingCode}). All ${total} tickets on this QR have now entered.`;
  } else if (options.paidAndAdmitted) {
    reason = isAr
      ? `اتأكد الدفع واتسجل الدخول بنجاح للحجز ${found.bookingCode} (${found.concertTitle}).`
      : `Payment confirmed and entry approved for ${found.bookingCode} (${found.concertTitle}).`;
  } else {
    reason = isAr
      ? `التذكرة اتأكدت واتسجل دخولها لحفلة «${found.concertTitle}» (كود: ${found.bookingCode}).`
      : `Pass verified and checked in for "${found.concertTitle}" (Code: ${found.bookingCode}).`;
  }

  return {
    status: 'valid_ready',
    isValid: true,
    tone: 'success',
    verdictBadge,
    headline,
    reason,
    scannedCode: found.bookingCode,
    booking: {
      ...found,
      paymentStatus: 'Paid',
      checkedIn: isFullyEntered,
      checkedInCount: clampedCount,
      checkedInAt: options.checkedInAt ?? found.checkedInAt,
    },
    admittedCount: clampedCount,
    totalQuantity: total,
    remainingEntries: remaining,
  };
}

/**
 * Builds an O(1) uppercase bookingCode -> Booking map for instant gate lookups
 * across large concert rosters with 8+ simultaneous scanners.
 */
export function buildBookingCodeLookupMap(bookings: readonly Booking[]): Map<string, Booking> {
  const map = new Map<string, Booking>();
  for (const booking of bookings) {
    const key = booking.bookingCode.trim().toUpperCase();
    if (key) map.set(key, booking);
  }
  return map;
}

/**
 * Evaluates a scanned QR or manually entered ticket code against the live bookings roster
 * and produces an unmistakable VALID / INVALID verdict with a clear human-readable reason.
 */
export function evaluateGateQrScan(
  rawCode: string,
  bookings: Booking[],
  options: {
    lang: Language;
    canConfirmPayments: boolean;
    activeConcertId?: string;
    activeConcertTitle?: string;
    bookingsByCode?: ReadonlyMap<string, Booking>;
  },
): GateScanVerdict {
  const isAr = options.lang === 'ar';
  const cleaned = normalizeScannedQrInput(rawCode);
  const normalized = cleaned.toUpperCase();
  const preview = formatScannedCodePreview(cleaned || rawCode);

  const found = options.bookingsByCode
    ? options.bookingsByCode.get(normalized)
    : bookings.find((b) => b.bookingCode.trim().toUpperCase() === normalized);

  if (!found) {
    if (!isGenZTicketCodeFormat(cleaned)) {
      return {
        status: 'invalid_wrong_qr',
        isValid: false,
        tone: 'error',
        verdictBadge: isAr ? 'مرفوضة — QR غلط' : 'INVALID — WRONG QR',
        headline: isAr
          ? 'الـ QR ده مش تبع تذاكر Gen Z Events'
          : 'Not a Gen Z Events Ticket QR',
        reason: isAr
          ? `الكود الممسوح («${preview}») مش تبع نظام تذاكرنا ومش بصيغة تذاكر الحفلة. اتأكد إنك بتعمل اسكان لتذكرة Gen Z Events الرسمية.`
          : `The scanned QR ("${preview}") does not belong to our ticket system. Please scan an official Gen Z Events pass.`,
        scannedCode: preview,
      };
    }

    return {
      status: 'invalid_not_found',
      isValid: false,
      tone: 'error',
      verdictBadge: isAr ? 'مرفوضة — مش متسجلة' : 'INVALID — NOT FOUND',
      headline: isAr
        ? 'كود التذكرة مش موجود عندنا في السيستم'
        : 'Ticket Code Not Found in Our System',
      reason: isAr
        ? `الكود «${normalized}» مش متسجل ضمن تذاكرنا الشغالة — ممكن التذكرة تكون مزورة أو اتلغت أو الكود مكتوب غلط.`
        : `Code "${normalized}" is not registered in our active ticket database — this pass may be counterfeit, cancelled, not from our tickets, or mistyped.`,
      scannedCode: normalized,
    };
  }

  const total = Math.max(1, Math.floor(found.quantity || 1));
  const currentCount = getBookingCheckedInCount(found);

  if (
    options.activeConcertId &&
    options.activeConcertId !== 'all' &&
    found.concertId !== options.activeConcertId
  ) {
    const gateConcertLabel =
      options.activeConcertTitle || (isAr ? 'الحفلة المختارة على البوابة' : 'the selected gate event');
    return {
      status: 'invalid_wrong_concert',
      isValid: false,
      tone: 'warn',
      verdictBadge: isAr ? 'مرفوضة — حفلة مختلفة' : 'WRONG EVENT — DO NOT ADMIT',
      headline: isAr
        ? `التذكرة دي لحفلة «${found.concertTitle}»`
        : `Pass Is for "${found.concertTitle}"`,
      reason: isAr
        ? `تذكرة ${found.customerName} (${found.bookingCode}) خاصة بحفلة «${found.concertTitle}» (${found.concertDate}) مش «${gateConcertLabel}». مدخلش وماتخصمتش أي تذكرة.`
        : `${found.customerName}'s pass (${found.bookingCode}) belongs to "${found.concertTitle}" (${found.concertDate}), not "${gateConcertLabel}". Ticket was NOT consumed.`,
      scannedCode: found.bookingCode,
      booking: found,
      admittedCount: currentCount,
      totalQuantity: total,
      remainingEntries: Math.max(0, total - currentCount),
    };
  }

  if (currentCount >= total) {
    return buildAlreadyUsedVerdict(found, { lang: options.lang });
  }

  if (found.paymentStatus !== 'Paid') {
    const methodLabel = getPaymentMethodLabel(found.paymentMethod, options.lang);
    return {
      status: 'invalid_unpaid',
      isValid: false,
      tone: 'warn',
      verdictBadge: isAr ? 'مرفوضة — لسه مدفعتش' : 'INVALID — UNPAID',
      headline: isAr
        ? 'الدفع بتاع التذكرة دي لسه متأكدش'
        : 'Payment Not Confirmed Yet',
      reason: options.canConfirmPayments
        ? isAr
          ? `حجز ${found.customerName} (${found.bookingCode}) لسه قيد المراجعة (${methodLabel} · رقم التحويل: ${found.transferRef}). أكّد الدفع تحت الأول قبل ما تدخّله.`
          : `${found.customerName}'s reservation (${found.bookingCode}) is still UNPAID (${methodLabel} · Ref: ${found.transferRef}). Confirm payment below before admitting.`
        : isAr
          ? `حجز ${found.customerName} (${found.bookingCode}) لسه قيد المراجعة (${methodLabel} · رقم التحويل: ${found.transferRef}). مينفعش يدخل غير لما المدير العام يأكد الدفع.`
          : `${found.customerName}'s reservation (${found.bookingCode}) is still UNPAID (${methodLabel} · Ref: ${found.transferRef}). Entry requires Super Admin payment confirmation.`,
      scannedCode: found.bookingCode,
      booking: found,
      admittedCount: currentCount,
      totalQuantity: total,
      remainingEntries: Math.max(0, total - currentCount),
    };
  }

  return buildGateScanSuccessVerdict(found, currentCount + 1, { lang: options.lang });
}

/**
 * Builds an explicit warn verdict after staff reverts a confirmed payment back to Pending.
 * The reservation stays intact while the fan's QR is locked again immediately.
 */
export function buildPaymentRevertedVerdict(found: Booking, lang: Language): GateScanVerdict {
  const isAr = lang === 'ar';
  const total = Math.max(1, Math.floor(found.quantity || 1));
  const revertedBooking: Booking = {
    ...found,
    ...buildUndoPaymentPatch(),
  };
  return {
    status: 'invalid_unpaid',
    isValid: false,
    tone: 'warn',
    verdictBadge: isAr ? 'اتلغى تأكيد الدفع — QR مقفول' : 'PAYMENT REVERTED — QR LOCKED',
    headline: `${found.customerName} (${found.bookingCode})`,
    reason: isAr
      ? 'رجّعنا الحجز تاني لحالة «جاري مراجعة الدفع» وقفلنا الـ QR عند العميل على طول، بس الحجز لسه موجود.'
      : 'Payment confirmation was undone and this ticket is back to Pending Verification. The fan QR code is now hidden immediately while keeping their reservation intact.',
    scannedCode: found.bookingCode,
    booking: revertedBooking,
    admittedCount: 0,
    totalQuantity: total,
    remainingEntries: total,
  };
}

/**
 * Builds an explicit INVALID verdict when an uploaded image has no readable QR code.
 */
export function buildUnreadableQrVerdict(lang: Language, customReason?: string): GateScanVerdict {
  const isAr = lang === 'ar';
  return {
    status: 'invalid_unreadable',
    isValid: false,
    tone: 'error',
    verdictBadge: isAr ? 'مرفوضة — مش قادر يقرا الـ QR' : 'INVALID — NO QR DETECTED',
    headline: isAr ? 'ملقيناش كود QR واضح في الصورة' : 'No Valid QR Code Detected',
    reason:
      customReason ||
      (isAr
        ? 'مش لاقيين كود QR واضح في الصورة اللي رفعتها. اتأكد إن التذكرة واضحة أو اكتب الكود يدوي.'
        : 'Could not read a QR code from the uploaded image. Ensure the ticket QR is clear or enter the booking code manually.'),
  };
}

/**
 * Progressive camera stream constraint fallbacks for Samsung Internet, Android Chrome, iOS Safari, and desktop webcams.
 */
export function getCameraConstraintFallbacks(): MediaStreamConstraints[] {
  return [
    {
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    },
    {
      video: { facingMode: 'environment' },
      audio: false,
    },
    {
      video: true,
      audio: false,
    },
  ];
}

export interface CameraErrorInfo {
  title: string;
  detail: string;
  canRetry: boolean;
}

/**
 * Classifies camera access errors accurately across Samsung Browser, Safari, Chrome, and preview iframes.
 */
export function classifyCameraError(
  err: unknown,
  options: { lang: Language; isEmbedded: boolean; isSecureContext: boolean },
): CameraErrorInfo {
  const isAr = options.lang === 'ar';
  const name =
    err && typeof err === 'object' && 'name' in err
      ? String((err as { name?: unknown }).name || '')
      : '';

  if (!options.isSecureContext || name === 'SecurityError') {
    return {
      title: isAr ? 'الكاميرا المباشرة محتاجة رابط HTTPS آمن' : 'Live Camera Requires HTTPS',
      detail: isAr
        ? 'افتح الموقع على رابط HTTPS آمن، أو استخدم «صوّر الـ QR بالكاميرا» تحت.'
        : 'Open the site over HTTPS to use the live viewfinder, or tap "Snap QR with Camera" below.',
      canRetry: false,
    };
  }

  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return {
      title: isAr ? 'مفيش كاميرا على الجهاز ده' : 'No Camera Detected',
      detail: isAr
        ? 'ملقيناش كاميرا شغالة على الجهاز ده. تقدر ترفع صورة التذكرة PNG أو تكتب الكود يدوي.'
        : 'No camera was found on this device. Use Scan Ticket PNG or enter the booking code manually.',
      canRetry: true,
    };
  }

  if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') {
    return {
      title: isAr ? 'الكاميرا شغالة في تطبيق تاني' : 'Camera Is Busy',
      detail: isAr
        ? 'اقفل أي تطبيق أو تاب تاني بيستخدم الكاميرا ودوس «جرّب الكاميرا تاني»، أو استخدم «صوّر الـ QR بالكاميرا».'
        : 'Close other apps or browser tabs using the camera and tap Retry, or use "Snap QR with Camera" below.',
      canRetry: true,
    };
  }

  if (options.isEmbedded) {
    return {
      title: isAr ? 'المعاينة المدمجة قافلة الكاميرا المباشرة' : 'Embedded Frame Blocked Live Camera',
      detail: isAr
        ? 'افتح الموقع في تاب متصفح مستقل عشان الكاميرا تشتغل لايف، أو استخدم «صوّر الـ QR بالكاميرا» تحت على طول.'
        : 'Open the site directly in your browser tab for live video scanning, or use "Snap QR with Camera" right below.',
      canRetry: true,
    };
  }

  return {
    title: isAr ? 'صلاحية الكاميرا مقفولة في المتصفح' : 'Camera Permission Is Blocked in Browser',
    detail: isAr
      ? 'دوس على علامة القفل جنب لينك الموقع ← الأذونات ← اسمح بالكاميرا، وبعدين دوس «جرّب الكاميرا تاني» — أو استخدم «صوّر الـ QR بالكاميرا» دلوقتي.'
      : 'Tap the lock icon in your browser address bar → Permissions → Allow Camera, then tap Retry — or use "Snap QR with Camera" right now.',
    canRetry: true,
  };
}

/**
 * Downscales high-resolution mobile camera photos (e.g. 12MP-50MP Samsung photos) to an optimal size for fast, reliable jsQR decoding.
 */
export function computeDecodedImageDimensions(
  width: number,
  height: number,
  maxDim = 1400,
): { width: number; height: number } {
  if (width <= 0 || height <= 0) return { width: 1, height: 1 };
  const largest = Math.max(width, height);
  if (largest <= maxDim) {
    return { width: Math.round(width), height: Math.round(height) };
  }
  const scale = maxDim / largest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export const CAMERA_DECODE_INTERVAL_MS = 150;
export const CAMERA_ABSENCE_UNLOCK_MS = 1500;

export interface CameraScanControllerState {
  lastDecodeAtMs: number;
  heldCode: string;
  absentSinceMs: number | null;
}

export function createCameraScanControllerState(): CameraScanControllerState {
  return {
    lastDecodeAtMs: -Infinity,
    heldCode: '',
    absentSinceMs: null,
  };
}

/**
 * Throttles live camera jsQR decoding (~150ms interval) and prevents decoding while a
 * Firestore check-in transaction is in-flight so fast-queue scans are never swallowed.
 */
export function shouldDecodeCameraFrame(
  state: CameraScanControllerState,
  nowMs: number,
  isVerifying: boolean,
  intervalMs = CAMERA_DECODE_INTERVAL_MS,
): boolean {
  if (isVerifying) return false;
  return nowMs - state.lastDecodeAtMs >= intervalMs;
}

export interface CameraScanStepResult {
  nextState: CameraScanControllerState;
  acceptedCode: string | null;
  unlockedByAbsence: boolean;
}

/**
 * Presence-Hold state machine for live gate camera scanning:
 * - While the same QR stays in view, it will NEVER auto-re-trigger (prevents accidental
 *   multi-ticket auto-burning and false red alarms on 1x passes).
 * - A different QR code triggers immediately for fast-moving queues.
 * - Removing the QR from view continuously for `absenceUnlockMs` (default 1500ms) unlocks
 *   the hold cleanly without requiring an extra button tap.
 */
export function stepCameraScanState(
  state: CameraScanControllerState,
  decodedRaw: string | null | undefined,
  nowMs: number,
  options: { isVerifying: boolean; absenceUnlockMs?: number } = { isVerifying: false },
): CameraScanStepResult {
  if (options.isVerifying) {
    return { nextState: state, acceptedCode: null, unlockedByAbsence: false };
  }

  const unlockMs = options.absenceUnlockMs ?? CAMERA_ABSENCE_UNLOCK_MS;
  const cleaned = decodedRaw ? normalizeScannedQrInput(decodedRaw) : '';

  if (!cleaned) {
    if (!state.heldCode) {
      return {
        nextState: { ...state, lastDecodeAtMs: nowMs, absentSinceMs: null },
        acceptedCode: null,
        unlockedByAbsence: false,
      };
    }
    const absentSince = state.absentSinceMs ?? nowMs;
    if (nowMs - absentSince >= unlockMs) {
      return {
        nextState: { lastDecodeAtMs: nowMs, heldCode: '', absentSinceMs: null },
        acceptedCode: null,
        unlockedByAbsence: true,
      };
    }
    return {
      nextState: { ...state, lastDecodeAtMs: nowMs, absentSinceMs: absentSince },
      acceptedCode: null,
      unlockedByAbsence: false,
    };
  }

  if (state.heldCode && cleaned.toUpperCase() === state.heldCode.toUpperCase()) {
    return {
      nextState: { ...state, lastDecodeAtMs: nowMs, absentSinceMs: null },
      acceptedCode: null,
      unlockedByAbsence: false,
    };
  }

  return {
    nextState: { lastDecodeAtMs: nowMs, heldCode: cleaned, absentSinceMs: null },
    acceptedCode: cleaned,
    unlockedByAbsence: false,
  };
}
