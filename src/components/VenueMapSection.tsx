import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  DoorOpen,
  Download,
  HeartPulse,
  Layers,
  MapPin,
  Maximize2,
  ShieldCheck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { DEFAULT_TIER_COLORS, VENUE_MAP_IMAGE_PATH } from '../data/defaults';
import { useLanguage } from '../i18n/LanguageContext';
import { getTierCopy } from '../i18n/translations';
import type { Concert, TierId } from '../types';
import { getTierColorHex } from '../utils/bookingLogic';

interface VenueMapSectionProps {
  concerts: Concert[];
}

export const VenueMapSection: React.FC<VenueMapSectionProps> = ({ concerts }) => {
  const { lang, t } = useLanguage();
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  const singleConcert = concerts.length === 1 ? concerts[0] : null;
  const getZoneColor = (tierId: TierId) =>
    singleConcert?.tierColors
      ? getTierColorHex(singleConcert, tierId)
      : DEFAULT_TIER_COLORS[tierId];

  const handleCloseLightbox = () => {
    setLightboxOpen(false);
    setZoomed(false);
  };

  useEffect(() => {
    if (!lightboxOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLightboxOpen(false);
        setZoomed(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [lightboxOpen]);

  const zoneRows: ReadonlyArray<{ tierId: TierId; position: string }> = [
    { tierId: 'Lounge', position: t.venueZoneLoungePos },
    { tierId: 'VIP', position: t.venueZoneFanPitPos },
    { tierId: 'Gold', position: t.venueZoneGoldPos },
    { tierId: 'Silver', position: t.venueZoneSilverPos },
  ];

  const venueNotes = [
    { key: 'same-gate', icon: DoorOpen, text: t.venueNoteSameGate },
    { key: 'barrier', icon: ShieldCheck, text: t.venueNoteBarrier },
    { key: 'pitch-only', icon: Layers, text: t.venueNotePitchOnly },
    { key: 'safety', icon: HeartPulse, text: t.venueNoteSafety },
  ];

  return (
    <section
      id="venue-map"
      className="scroll-mt-20 py-16 sm:py-20 border-t border-white/10 bg-[#090B10]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Section Header */}
        <div className="max-w-2xl space-y-2">
          <p className="text-xs uppercase tracking-[0.2em] rtl:tracking-normal text-neutral-400 font-semibold">
            {t.venueMapKicker}
          </p>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
            {t.venueMapTitle}
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">{t.venueMapSubtitle}</p>
        </div>

        {/* 12-Column Responsive Layout: Map Visual + Entrances/Zones Guide */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Interactive Venue Map Visual */}
          <div className="lg:col-span-7">
            <div className="bg-[#101218] border border-white/12 rounded-2xl overflow-hidden shadow-2xl">
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label={t.venueMapExpandAria}
                className="block w-full group text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70"
              >
                <div className="overflow-hidden bg-[#08090C]">
                  <img
                    src={VENUE_MAP_IMAGE_PATH}
                    alt={t.venueMapImgAlt}
                    width={1024}
                    height={1024}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-auto aspect-square object-contain bg-[#08090C] block transition-transform duration-300 group-hover:scale-[1.01]"
                  />
                </div>
                <div className="px-4 py-3 border-t border-white/10 bg-[#101218] flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-slate-300 truncate">
                    {t.venueMapLightboxTitle}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] border border-white/15 text-xs font-semibold text-white shrink-0 group-hover:bg-white group-hover:text-[#08090C] transition-colors">
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>{t.venueMapTapToZoom}</span>
                  </span>
                </div>
              </button>
            </div>
          </div>

          {/* Bilingual Entrances, Ticket Holder Zones & Important Notes */}
          <div className="lg:col-span-5 space-y-5">
            {/* Designated Entrances */}
            <div className="bg-[#101218] border border-white/10 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-neutral-300 shrink-0" />
                <h3 className="font-display font-bold text-base text-white">
                  {t.venueEntrancesHeading}
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                {/* Boys Gate */}
                <div className="rounded-xl border border-blue-500/30 bg-blue-500/[0.06] p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-display font-bold text-sm text-blue-200">
                      <span
                        className="w-2.5 h-2.5 rounded-full bg-blue-400 shrink-0"
                        aria-hidden="true"
                      />
                      {t.venueBoysGateTitle}
                    </span>
                    <span className="px-2 py-0.5 rounded-md border border-blue-400/30 bg-blue-500/15 text-[11px] font-semibold text-blue-200 whitespace-nowrap">
                      {t.venueGateEntryExitBadge}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                    {t.venueBoysGateLocation}
                  </p>
                </div>

                {/* Girls Gate */}
                <div className="rounded-xl border border-pink-500/30 bg-pink-500/[0.06] p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-display font-bold text-sm text-pink-200">
                      <span
                        className="w-2.5 h-2.5 rounded-full bg-pink-400 shrink-0"
                        aria-hidden="true"
                      />
                      {t.venueGirlsGateTitle}
                    </span>
                    <span className="px-2 py-0.5 rounded-md border border-pink-400/30 bg-pink-500/15 text-[11px] font-semibold text-pink-200 whitespace-nowrap">
                      {t.venueGateEntryExitBadge}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                    {t.venueGirlsGateLocation}
                  </p>
                </div>
              </div>
            </div>

            {/* Where Ticket Holders Stand */}
            <div className="bg-[#101218] border border-white/10 rounded-xl p-5 space-y-4">
              <div className="space-y-1">
                <h3 className="font-display font-bold text-base text-white">
                  {t.venueZonesHeading}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">{t.venueZonesSub}</p>
              </div>

              <ul className="divide-y divide-white/8">
                {zoneRows.map((zone) => {
                  const tierCopy = getTierCopy(zone.tierId, lang);
                  const tierHex = getZoneColor(zone.tierId);
                  return (
                    <li
                      key={zone.tierId}
                      className="py-2.5 first:pt-0 last:pb-0 flex items-start gap-3"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0"
                        style={{ backgroundColor: tierHex }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-display font-bold text-sm" style={{ color: tierHex }}>
                          {tierCopy.name}
                        </p>
                        <p className="text-xs text-slate-300 leading-relaxed">{zone.position}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="pt-2 border-t border-white/8">
                <a
                  href="#passes"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:text-neutral-300 transition-colors"
                >
                  <span>{t.venueCompareTiersLink}</span>
                  <ArrowDown className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Important Venue Notes */}
            <div className="bg-[#101218] border border-white/10 rounded-xl p-5 space-y-3">
              <h3 className="font-display font-bold text-sm text-white">
                {t.venueNotesHeading}
              </h3>
              <ul className="space-y-2.5">
                {venueNotes.map((note) => {
                  const Icon = note.icon;
                  return (
                    <li
                      key={note.key}
                      className="flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed"
                    >
                      <Icon className="w-4 h-4 text-neutral-400 shrink-0 mt-0.5" />
                      <span>{note.text}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Full-Screen Zoom Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label={t.venueMapLightboxTitle}
          onClick={(event) => {
            if (event.target === event.currentTarget) handleCloseLightbox();
          }}
        >
          <div className="max-w-4xl w-full bg-[#101218] border border-white/15 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
            <div className="px-4 sm:px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
              <p className="font-display font-bold text-sm text-white">
                {t.venueMapLightboxTitle}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setZoomed((prev) => !prev)}
                  aria-pressed={zoomed}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 bg-white/[0.05] hover:bg-white/[0.12] text-xs font-semibold text-white transition-colors"
                >
                  {zoomed ? (
                    <ZoomOut className="w-3.5 h-3.5" />
                  ) : (
                    <ZoomIn className="w-3.5 h-3.5" />
                  )}
                  <span>{zoomed ? t.venueMapZoomReset : t.venueMapZoomIn}</span>
                </button>
                <a
                  href={VENUE_MAP_IMAGE_PATH}
                  download="genz-events-venue-map.jpg"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-neutral-200 text-xs font-semibold text-[#08090C] transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{t.venueMapDownload}</span>
                </a>
                <button
                  type="button"
                  onClick={handleCloseLightbox}
                  aria-label={t.venueMapCloseAria}
                  className="p-1.5 rounded-lg border border-white/12 text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-[#08090C] p-3 sm:p-5">
              <img
                src={VENUE_MAP_IMAGE_PATH}
                alt={t.venueMapImgAlt}
                width={1024}
                height={1024}
                onClick={() => setZoomed((prev) => !prev)}
                className={
                  zoomed
                    ? 'w-[175%] sm:w-[145%] max-w-none h-auto rounded-lg block cursor-zoom-out'
                    : 'max-h-[76vh] w-auto max-w-full mx-auto h-auto rounded-lg block object-contain cursor-zoom-in'
                }
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
