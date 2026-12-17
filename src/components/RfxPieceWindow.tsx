import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Crosshair,
  Flame,
  FlipHorizontal,
  FlipVertical,
  GripHorizontal,
  Hash,
  Lightbulb,
  Move,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Tv,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { AppLanguage } from '../i18n/translations';
import { LED_MEDIA_FILE_ACCEPT, formatMediaFileSize } from '../utils/ledMediaHelpers';
import {
  CATALOG_ITEMS,
  FIREWORK_STYLE_OPTIONS,
  isAnyLedWallType,
  isProLaserType,
  type BlockType,
  type ConsoleState,
  type FireworkStyleId,
  type FixtureCalibration,
  type LaserPattern,
  type LedMediaState,
  type LedWallConfig,
  type PieceFxConfig,
  type PieceLightMode,
  type PiecePyroMode,
  type VoxelBlock,
} from '../types/stage';
import { resolveEffectiveCalibration } from '../stage/calibration';
import { resolvePieceFxConfig } from '../stage/fxResolver';
import {
  FX_QUICK_GROUPS,
  beamThicknessToAngleDeg,
  clampFloatingWindowPosition,
  computeAlignmentPatchForBlocks,
  computeAutoPatchUpdates,
  computeDmxPatchMap,
  countFireworkLaunchers,
  formatDmxAddress,
  getCenteredFloatingPosition,
  getFxSimpleTabForType,
  isAtmosFxType,
  isPyroFxTabType,
  panOffsetToDegrees,
  tiltOffsetToDegrees,
  type FloatingWindowPosition,
  type RigAlignmentPreset,
} from '../stage/fxSetupHelpers';

interface RfxPieceWindowProps {
  open: boolean;
  block: VoxelBlock | null;
  blocks: VoxelBlock[];
  consoleState: ConsoleState;
  ledConfig: LedWallConfig;
  ledMediaState: LedMediaState;
  onClose: () => void;
  onUpdateBlockCalibration: (blockId: string, patch: Partial<FixtureCalibration>) => void;
  onBatchUpdateBlockCalibrations: (updates: Record<string, Partial<FixtureCalibration>>) => void;
  onUpdateBlockFxConfig: (blockId: string, patch: Partial<PieceFxConfig> | undefined) => void;
  onApplyRfxToSameType: (source: VoxelBlock) => void;
  onChangeConsole: (patch: Partial<ConsoleState>) => void;
  onChangeLedConfig: (patch: Partial<LedWallConfig>) => void;
  onUploadLedMedia: (file: File) => void;
  onClearLedMedia?: () => void;
  onAddBackstageMortars: (andFire?: boolean) => void;
  onFireFireworks: () => void;
}

const CATALOG_SHORT_LABEL_MAP = new Map<BlockType, string>(
  CATALOG_ITEMS.map((c) => [c.type, c.shortLabel])
);

const PIECE_LASER_MODES: Array<{ id: LaserPattern | 'inherit'; label: string }> = [
  { id: 'single_beam', label: 'Laser Gun' },
  { id: 'sine_wave_sheet', label: 'Flatwave' },
  { id: 'fan', label: 'Flat Fan' },
  { id: 'liquid_sky', label: 'Liquid Sky' },
  { id: 'tunnel', label: '3D Tunnel' },
  { id: 'x_beams', label: 'X-Beams' },
  { id: 'double_helix', label: 'Helix' },
  { id: 'kaleidoscope', label: 'Kaleidoscope' },
  { id: 'sky_pillars', label: 'Sky Pillars' },
  { id: 'blackout', label: 'Off / Blackout' },
  { id: 'inherit', label: 'Console' },
];

const PIECE_LIGHT_MODES: Array<{ id: PieceLightMode; label: string }> = [
  { id: 'beam', label: 'Beam' },
  { id: 'wash', label: 'Wash' },
  { id: 'strobe', label: 'Strobe' },
  { id: 'blinder', label: 'Blinder' },
  { id: 'sweep', label: 'Sweep' },
  { id: 'circle', label: 'Circle' },
  { id: 'off', label: 'Off' },
  { id: 'inherit', label: 'Console' },
];

const PIECE_PYRO_MODES: Array<{ id: PiecePyroMode; label: string }> = [
  { id: 'active', label: 'Fire / Active' },
  { id: 'pulse', label: 'Beat Pulse' },
  { id: 'off', label: 'Off' },
  { id: 'inherit', label: 'Console' },
];

const PIECE_COLOR_SWATCHES: Array<{ hex: string; label: string }> = [
  { hex: '#00f0ff', label: 'Cyan' },
  { hex: '#ff1e42', label: 'Red' },
  { hex: '#10ff70', label: 'Green' },
  { hex: '#a855f7', label: 'UV' },
  { hex: '#fbbf24', label: 'Gold' },
  { hex: '#3b82f6', label: 'Blue' },
  { hex: '#ec4899', label: 'Pink' },
  { hex: '#ffffff', label: 'White' },
];

const ALIGNMENT_PRESETS: Array<{ id: RigAlignmentPreset; label: string; icon: string }> = [
  { id: 'parallel', label: 'Parallel', icon: '‖' },
  { id: 'fan_out', label: 'Fan Out', icon: '⋁' },
  { id: 'cross_aim', label: 'Cross Aim', icon: '✕' },
  { id: 'center_focus', label: 'Center', icon: '◎' },
];

interface RfxSliderProps {
  label: string;
  badgeText: string;
  value: number;
  min: number;
  max: number;
  step: number;
  accent?: 'cyan' | 'amber' | 'violet' | 'rose';
  bipolar?: boolean;
  ariaLabel: string;
  onChange: (value: number) => void;
}

const SLIDER_STYLES: Record<
  NonNullable<RfxSliderProps['accent']>,
  { fill: string; badge: string; thumb: string }
> = {
  cyan: {
    fill: 'from-sky-500 to-sky-600',
    badge: 'text-sky-800 border-sky-200 bg-sky-50',
    thumb: 'bg-white border-sky-600 shadow-sm',
  },
  amber: {
    fill: 'from-amber-400 to-amber-500',
    badge: 'text-amber-800 border-amber-200 bg-amber-50',
    thumb: 'bg-white border-amber-600 shadow-sm',
  },
  violet: {
    fill: 'from-violet-500 to-violet-600',
    badge: 'text-violet-800 border-violet-200 bg-violet-50',
    thumb: 'bg-white border-violet-600 shadow-sm',
  },
  rose: {
    fill: 'from-rose-500 to-rose-600',
    badge: 'text-rose-800 border-rose-200 bg-rose-50',
    thumb: 'bg-white border-rose-600 shadow-sm',
  },
};

const RfxSlider: React.FC<RfxSliderProps> = ({
  label,
  badgeText,
  value,
  min,
  max,
  step,
  accent = 'cyan',
  bipolar = false,
  ariaLabel,
  onChange,
}) => {
  const styles = SLIDER_STYLES[accent];
  const span = Math.max(0.0001, max - min);
  const pct = Math.max(0, Math.min(100, ((value - min) / span) * 100));
  const fillStyle: React.CSSProperties = bipolar
    ? pct >= 50
      ? { left: '50%', width: `${pct - 50}%` }
      : { left: `${pct}%`, width: `${50 - pct}%` }
    : { left: '0%', width: `${pct}%` };

  return (
    <div className="flex flex-col gap-1 select-none">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10.5px] font-semibold text-slate-700 truncate">{label}</span>
        <span
          className={`px-1.5 py-0.5 rounded border font-mono-tabular text-[10px] font-bold leading-none whitespace-nowrap ${styles.badge}`}
        >
          {badgeText}
        </span>
      </div>
      <div className="relative h-6 rounded-lg bg-slate-100 border border-slate-200 shadow-inner overflow-hidden flex items-center px-1.5">
        {bipolar && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1 bottom-1 w-px bg-slate-400/60"
          />
        )}
        <div className="pointer-events-none relative w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
          <div
            className={`absolute top-0 bottom-0 rounded-full bg-gradient-to-r transition-[left,width] duration-75 ${styles.fill}`}
            style={fillStyle}
          />
        </div>
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-4 rounded-sm border-2 transition-[left] duration-75 ${styles.thumb}`}
          style={{ left: `calc(${pct}% * 0.92 + 4%)` }}
        />
        <input
          type="range"
          aria-label={ariaLabel}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
        />
      </div>
    </div>
  );
};

function getFriendlyLabel(type: BlockType, lang: AppLanguage): string {
  const item = CATALOG_ITEMS.find((c) => c.type === type);
  if (lang === 'ar' && type === 'led_wall') return 'شاشة LED';
  return item?.shortLabel ?? CATALOG_SHORT_LABEL_MAP.get(type) ?? type;
}

export const RfxPieceWindow: React.FC<RfxPieceWindowProps> = ({
  open,
  block,
  blocks,
  consoleState,
  ledConfig,
  ledMediaState,
  onClose,
  onUpdateBlockCalibration,
  onBatchUpdateBlockCalibrations,
  onUpdateBlockFxConfig,
  onApplyRfxToSameType,
  onChangeConsole,
  onChangeLedConfig,
  onUploadLedMedia,
  onClearLedMedia,
  onAddBackstageMortars,
  onFireFireworks,
}) => {
  const { language, t } = useI18n();
  const isAr = language === 'ar';
  const mediaInputRef = useRef<HTMLInputElement | null>(null);
  const windowRef = useRef<HTMLDivElement | null>(null);

  const [rigGlobalOpen, setRigGlobalOpen] = useState(false);
  const [winPos, setWinPos] = useState<FloatingWindowPosition>(() => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 760;
    return clampFloatingWindowPosition({
      x: Math.max(12, vw - 404),
      y: 64,
      width: Math.min(392, vw - 16),
      height: Math.min(540, vh - 110),
      viewportWidth: vw,
      viewportHeight: vh,
    });
  });

  const dragStateRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
  } | null>(null);

  useEffect(() => {
    const handleResize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const rect = windowRef.current?.getBoundingClientRect();
      const panelW = rect?.width || Math.min(392, vw - 16);
      const panelH = rect?.height || Math.min(520, vh - 96);
      setWinPos((prev) =>
        clampFloatingWindowPosition({
          x: prev.x,
          y: prev.y,
          width: panelW,
          height: panelH,
          viewportWidth: vw,
          viewportHeight: vh,
        })
      );
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const panelW = Math.min(392, vw - 16);
    const panelH = Math.min(520, vh - 32);
    setWinPos((prev) =>
      clampFloatingWindowPosition({
        x: prev.x,
        y: vh < 520 ? Math.min(prev.y, 12) : prev.y,
        width: panelW,
        height: panelH,
        viewportWidth: vw,
        viewportHeight: vh,
      })
    );
  }, [open]);

  const dmxPatchMap = useMemo(() => computeDmxPatchMap(blocks), [blocks]);

  const sameTypeCount = useMemo(() => {
    if (!block) return 0;
    return blocks.filter((b) => b.type === block.type).length;
  }, [blocks, block]);

  const mortarCount = useMemo(() => countFireworkLaunchers(blocks), [blocks]);

  if (!open || !block) return null;

  const isLaser = isProLaserType(block.type);
  const isLedWall = isAnyLedWallType(block.type);
  const isPyro = isPyroFxTabType(block.type);
  const isAtmos = isAtmosFxType(block.type);
  const isLight = !isLaser && !isLedWall && !isPyro && !isAtmos;

  const cal = resolveEffectiveCalibration(block, consoleState);
  const pieceFx = resolvePieceFxConfig(block, consoleState);
  const rawFx = block.fxConfig ?? {};
  const dmxAddr =
    block.calibration?.dmxUniverse && block.calibration?.dmxChannel
      ? formatDmxAddress(block.calibration.dmxUniverse, block.calibration.dmxChannel)
      : dmxPatchMap.get(block.id)?.formatted ?? formatDmxAddress(1, 1);

  const label = getFriendlyLabel(block.type, language);
  const mirrorEnabled = Boolean(consoleState.mirrorRigEditing);
  const safetyEnabled = Boolean(consoleState.laserSafetyEnabled);
  const safetyHeight = Math.max(0.5, Math.min(5.0, consoleState.laserSafetyHeight ?? 1.8));
  const panDeg = panOffsetToDegrees(cal.panOffset);
  const tiltDeg = tiltOffsetToDegrees(cal.tiltOffset);
  const beamAngleDeg = beamThicknessToAngleDeg(cal.beamThickness);
  const isVideoPlaying = ledConfig.videoPlaying ?? true;
  const isUnifiedWall = (ledConfig.mappingMode ?? 'unified') === 'unified';
  const showColor = rawFx.color ?? pieceFx.color ?? '#00f0ff';
  const unitTab = getFxSimpleTabForType(block.type);

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: winPos.x,
      startY: winPos.y,
    };
  };

  const handleHeaderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const rect = windowRef.current?.getBoundingClientRect();
    const panelW = rect?.width || Math.min(392, window.innerWidth - 16);
    const panelH = rect?.height || Math.min(520, window.innerHeight - 96);
    setWinPos(
      clampFloatingWindowPosition({
        x: drag.startX + (e.clientX - drag.startClientX),
        y: drag.startY + (e.clientY - drag.startClientY),
        width: panelW,
        height: panelH,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
      })
    );
  };

  const handleHeaderPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current?.pointerId === e.pointerId) {
      dragStateRef.current = null;
    }
  };

  const handleCenterWindow = () => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rect = windowRef.current?.getBoundingClientRect();
    const panelW = rect?.width || Math.min(392, vw - 16);
    const panelH = rect?.height || Math.min(520, vh - 96);
    setWinPos(
      getCenteredFloatingPosition({
        width: panelW,
        height: panelH,
        viewportWidth: vw,
        viewportHeight: vh,
      })
    );
  };

  const handleMediaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onUploadLedMedia(file);
    e.target.value = '';
  };

  const handleAutoPatch = () => {
    const autoUpdates = computeAutoPatchUpdates(blocks);
    if (autoUpdates.length === 0) return;
    const record: Record<string, Partial<FixtureCalibration>> = {};
    for (const u of autoUpdates) {
      record[u.id] = { dmxUniverse: u.dmxUniverse, dmxChannel: u.dmxChannel };
    }
    onBatchUpdateBlockCalibrations(record);
  };

  const handleApplyAlignment = (preset: RigAlignmentPreset) => {
    const patches = computeAlignmentPatchForBlocks(blocks, unitTab, preset);
    if (patches.length === 0) {
      onUpdateBlockCalibration(block.id, { panOffset: 0, tiltOffset: 0 });
      return;
    }
    const record: Record<string, Partial<FixtureCalibration>> = {};
    for (const p of patches) {
      record[p.id] = { panOffset: p.panOffset, tiltOffset: p.tiltOffset };
    }
    onBatchUpdateBlockCalibrations(record);
  };

  const handleTriggerAtmosBurst = () => {
    onChangeConsole({ masterPower: true });
    if (block.type === 'low_fog_chiller' || block.type === 'haze_machine') {
      onChangeConsole({
        masterPower: true,
        megaSmokeActive: !consoleState.megaSmokeActive,
      });
      return;
    }
    onChangeConsole({ masterPower: true, cryoBurst: true });
    window.setTimeout(() => {
      onChangeConsole({ cryoBurst: false });
    }, 1600);
  };

  return (
    <>
      <input
        ref={mediaInputRef}
        type="file"
        accept={LED_MEDIA_FILE_ACCEPT}
        onChange={handleMediaChange}
        className="hidden"
        aria-label="Upload Video or Image for LED Screen"
      />

      <div
        ref={windowRef}
        data-testid="rfx-piece-window"
        role="dialog"
        aria-label={`RFX Controls — ${label}`}
        style={{
          transform: `translate3d(${winPos.x}px, ${winPos.y}px, 0)`,
        }}
        className="fixed top-0 left-0 z-50 w-[min(calc(100vw-16px),392px)] max-h-[min(86dvh,640px)] flex flex-col rounded-2xl bg-white/97 border border-slate-200 shadow-[0_24px_60px_rgba(15,23,42,0.34)] text-slate-900 overflow-hidden backdrop-blur-md"
      >
        {/* Draggable Window Title Bar */}
        <div
          onPointerDown={handleHeaderPointerDown}
          onPointerMove={handleHeaderPointerMove}
          onPointerUp={handleHeaderPointerUp}
          onPointerCancel={handleHeaderPointerUp}
          className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50/95 border-b border-slate-200 cursor-grab active:cursor-grabbing select-none shrink-0"
        >
          <div className="flex items-center gap-2 min-w-0">
            <GripHorizontal className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="px-1.5 py-0.5 rounded bg-violet-600 text-white text-[10px] font-display font-bold tracking-wide shrink-0">
              RFX
            </span>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-display font-bold text-slate-900 truncate">
                {label}
              </span>
              <span className="text-[10px] font-mono-tabular text-slate-500 truncate">
                {dmxAddr} · ({block.gx.toFixed(1)}, {block.gy.toFixed(1)}, {block.gz.toFixed(1)})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleCenterWindow}
              title="Center RFX Window"
              aria-label="Center RFX Window"
              className="w-7 h-7 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer"
            >
              <Crosshair className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              data-testid="rfx-close-btn"
              onClick={onClose}
              aria-label="Close RFX Window"
              title="Close RFX"
              className="w-7 h-7 rounded-lg bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-300 text-slate-600 hover:text-rose-700 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto console-scroll p-3 flex flex-col gap-3">
          {/* Quick Scope & Power Strip */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onUpdateBlockFxConfig(block.id, { enabled: !pieceFx.enabled })
                }
                aria-pressed={pieceFx.enabled}
                className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                  pieceFx.enabled
                    ? 'bg-emerald-600 border-emerald-700 text-white'
                    : 'bg-rose-50 border-rose-300 text-rose-700'
                }`}
              >
                {pieceFx.enabled ? 'Unit ON' : 'Unit OFF'}
              </button>

              {(isLaser || isLight) && (
                <button
                  type="button"
                  onClick={() => onUpdateBlockFxConfig(block.id, { chop: !pieceFx.chop })}
                  aria-pressed={pieceFx.chop}
                  className={`h-7 px-2 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                    pieceFx.chop
                      ? 'bg-amber-500 border-amber-600 text-slate-950 font-bold'
                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                  }`}
                >
                  Chop
                </button>
              )}

              <button
                type="button"
                onClick={() => onUpdateBlockFxConfig(block.id, undefined)}
                title="Reset this unit's FX overrides back to global Console"
                className="h-7 px-2 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-600 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onChangeConsole({ mirrorRigEditing: !mirrorEnabled })}
                aria-pressed={mirrorEnabled}
                title="Mirror Pan/Tilt edits to opposite L/R twin"
                className={`h-7 px-2 rounded-lg border text-[10.5px] font-semibold flex items-center gap-1 cursor-pointer ${
                  mirrorEnabled
                    ? 'bg-sky-600 border-sky-700 text-white'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                }`}
              >
                <FlipHorizontal className="w-3 h-3" />
                <span>Mirror L↔R</span>
              </button>

              {sameTypeCount > 1 && (
                <button
                  type="button"
                  data-testid="rfx-apply-all-same-btn"
                  onClick={() => onApplyRfxToSameType(block)}
                  title={`Copy this unit's RFX settings to all ${sameTypeCount} ${label} units`}
                  className="h-7 px-2 rounded-lg bg-violet-50 hover:bg-violet-100 border border-violet-300 text-[10.5px] font-bold text-violet-800 cursor-pointer whitespace-nowrap"
                >
                  All {sameTypeCount}×
                </button>
              )}
            </div>
          </div>

          {/* 1. LASER CONTROLS */}
          {isLaser && (
            <div className="flex flex-col gap-2.5">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Laser Pattern
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {PIECE_LASER_MODES.map((m) => {
                    const active =
                      m.id === 'inherit'
                        ? !rawFx.laserPattern
                        : rawFx.laserPattern === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          onUpdateBlockFxConfig(block.id, {
                            laserPattern: m.id === 'inherit' ? undefined : m.id,
                            ...(m.id !== 'inherit' && m.id !== 'blackout' ? { enabled: true } : {}),
                          })
                        }
                        className={`px-1.5 py-1.5 rounded-lg border text-[10.5px] font-semibold cursor-pointer truncate transition-colors ${
                          active
                            ? 'bg-sky-600 border-sky-700 text-white shadow-sm'
                            : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {block.type === 'ivl_photon' && (
                <RfxSlider
                  label="IVL Curtain Spread"
                  badgeText={`${Math.round((consoleState.ivlCurtainTilt ?? 0.15) * 100)}%`}
                  ariaLabel="IVL Curtain Spread"
                  value={consoleState.ivlCurtainTilt ?? 0.15}
                  min={-1}
                  max={1}
                  step={0.02}
                  bipolar
                  accent="violet"
                  onChange={(val) => onChangeConsole({ ivlCurtainTilt: val })}
                />
              )}

              {block.type === 'kvant_logolas' && (
                <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
                  <Type className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <input
                    type="text"
                    maxLength={14}
                    value={consoleState.logoLasText ?? 'BEYOND3D'}
                    onChange={(e) => onChangeConsole({ logoLasText: e.target.value })}
                    placeholder="DJ Logo Text"
                    aria-label="Laser Logo Text"
                    className="flex-1 bg-transparent text-xs font-display font-bold text-slate-900 outline-none"
                  />
                </div>
              )}
            </div>
          )}

          {/* 2. LIGHT / MOVER / BLINDER CONTROLS */}
          {isLight && (
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Light Effect Mode
              </span>
              <div className="grid grid-cols-4 gap-1">
                {PIECE_LIGHT_MODES.map((m) => {
                  const active =
                    m.id === 'inherit'
                      ? !rawFx.lightMode || rawFx.lightMode === 'inherit'
                      : rawFx.lightMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        onUpdateBlockFxConfig(block.id, {
                          lightMode: m.id,
                          ...(m.id !== 'inherit' && m.id !== 'off' ? { enabled: true } : {}),
                        })
                      }
                      className={`px-1.5 py-1.5 rounded-lg border text-[10.5px] font-semibold cursor-pointer truncate transition-colors ${
                        active
                          ? 'bg-amber-500 border-amber-600 text-slate-950 font-bold'
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. FIREWORKS & PYRO CONTROLS */}
          {isPyro && (
            <div className="flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-1.5 p-2 rounded-xl bg-amber-50/70 border border-amber-200">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-950">
                  <Flame className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>
                    {mortarCount > 0 ? `${mortarCount} Launchers Ready` : 'Stage Pyro Unit'}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    data-testid="rfx-test-salvo-btn"
                    onClick={onFireFireworks}
                    className="h-7 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Test Salvo</span>
                  </button>
                  {mortarCount === 0 && (
                    <button
                      type="button"
                      onClick={() => onAddBackstageMortars(true)}
                      className="h-7 px-2 rounded-lg bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>+2 & Fire</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Pyro Mode
                </span>
                <div className="grid grid-cols-4 gap-1">
                  {PIECE_PYRO_MODES.map((m) => {
                    const active =
                      m.id === 'inherit'
                        ? !rawFx.pyroMode || rawFx.pyroMode === 'inherit'
                        : rawFx.pyroMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          onUpdateBlockFxConfig(block.id, {
                            pyroMode: m.id,
                            ...(m.id !== 'inherit' && m.id !== 'off' ? { enabled: true } : {}),
                          })
                        }
                        className={`px-1.5 py-1.5 rounded-lg border text-[10.5px] font-semibold cursor-pointer truncate ${
                          active
                            ? 'bg-rose-600 border-rose-700 text-white'
                            : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Aerial Shell Style
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {FIREWORK_STYLE_OPTIONS.map((opt) => {
                    const active = (consoleState.fireworkStyle ?? 'auto') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onChangeConsole({ fireworkStyle: opt.id as FireworkStyleId })
                        }
                        className={`px-1.5 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer truncate ${
                          active
                            ? 'bg-amber-500 border-amber-600 text-white font-bold'
                            : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <RfxSlider
                label="Burst Altitude"
                badgeText={`${Math.round((consoleState.fireworkAltitude ?? 1) * 100)}%`}
                ariaLabel="Firework Burst Altitude"
                value={consoleState.fireworkAltitude ?? 1}
                min={0.65}
                max={1.5}
                step={0.05}
                accent="amber"
                onChange={(val) => onChangeConsole({ fireworkAltitude: val })}
              />
            </div>
          )}

          {/* 4. ATMOSPHERIC / CRYO / FOG / CONFETTI CONTROLS */}
          {isAtmos && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-sky-50/70 border border-sky-200">
                <span className="text-[11px] font-semibold text-sky-950">
                  Atmospheric Effect Preview
                </span>
                <button
                  type="button"
                  onClick={handleTriggerAtmosBurst}
                  className="h-7 px-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold cursor-pointer"
                >
                  Trigger Test Burst
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {PIECE_PYRO_MODES.map((m) => {
                  const active =
                    m.id === 'inherit'
                      ? !rawFx.pyroMode || rawFx.pyroMode === 'inherit'
                      : rawFx.pyroMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        onUpdateBlockFxConfig(block.id, {
                          pyroMode: m.id,
                          ...(m.id !== 'inherit' && m.id !== 'off' ? { enabled: true } : {}),
                        })
                      }
                      className={`px-1.5 py-1.5 rounded-lg border text-[10.5px] font-semibold cursor-pointer truncate ${
                        active
                          ? 'bg-sky-600 border-sky-700 text-white'
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5. LED VIDEO WALL CONTROLS */}
          {isLedWall && (
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => mediaInputRef.current?.click()}
                  className="flex-1 h-8 px-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isAr ? 'رفع فيديو MP4 / صورة' : 'Upload MP4 / Image'}</span>
                </button>
                {ledMediaState.kind !== 'none' && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeLedConfig({ videoPlaying: !isVideoPlaying })
                      }
                      aria-label={isVideoPlaying ? 'Pause LED video' : 'Play LED video'}
                      className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 flex items-center justify-center cursor-pointer"
                    >
                      {isVideoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    {onClearLedMedia && (
                      <button
                        type="button"
                        onClick={onClearLedMedia}
                        aria-label="Clear LED media"
                        className="w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </>
                )}
              </div>

              {ledMediaState.kind !== 'none' && (
                <div className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-[10.5px] text-slate-600">
                  <span className="truncate font-semibold text-slate-800">
                    {ledMediaState.name}
                  </span>
                  {ledMediaState.sizeBytes && (
                    <span className="font-mono-tabular shrink-0 ml-2">
                      {formatMediaFileSize(ledMediaState.sizeBytes)}
                    </span>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onChangeLedConfig({ mappingMode: 'unified' })}
                  className={`h-7 px-2 rounded-lg border text-[10.5px] font-semibold cursor-pointer ${
                    isUnifiedWall
                      ? 'bg-violet-600 border-violet-700 text-white'
                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                  }`}
                >
                  Unified Wall
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLedConfig({ mappingMode: 'per_panel' })}
                  className={`h-7 px-2 rounded-lg border text-[10.5px] font-semibold cursor-pointer ${
                    !isUnifiedWall
                      ? 'bg-violet-600 border-violet-700 text-white'
                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                  }`}
                >
                  Per Panel
                </button>
              </div>

              <RfxSlider
                label="LED Brightness"
                badgeText={`${Math.round((consoleState.ledBrightness ?? 1) * 100)}%`}
                ariaLabel="LED Screen Brightness"
                value={consoleState.ledBrightness ?? 1}
                min={0.1}
                max={2}
                step={0.05}
                accent="cyan"
                onChange={(val) => onChangeConsole({ ledBrightness: val })}
              />

              <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
                <Tv className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <input
                  type="text"
                  maxLength={18}
                  value={consoleState.logoLasText ?? 'BEYOND3D'}
                  onChange={(e) => onChangeConsole({ logoLasText: e.target.value })}
                  placeholder="DJ Brand on Screen"
                  aria-label="DJ Brand Text on LED Screen"
                  className="flex-1 bg-transparent text-xs font-semibold text-slate-900 outline-none"
                />
              </div>
            </div>
          )}

          {/* COLOR + INTENSITY / SPEED / SPREAD (Non-LED units) */}
          {!isLedWall && (
            <div className="flex flex-col gap-2.5 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Color Override
                </span>
                <div className="flex items-center gap-1">
                  {PIECE_COLOR_SWATCHES.map((sw) => {
                    const active = rawFx.color?.toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() => onUpdateBlockFxConfig(block.id, { color: sw.hex })}
                        title={sw.label}
                        aria-label={`Color ${sw.label}`}
                        className={`w-5 h-5 rounded-full border cursor-pointer transition-transform ${
                          active ? 'scale-115 ring-2 ring-sky-500 border-white' : 'border-slate-300 hover:scale-105'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    );
                  })}
                  <input
                    type="color"
                    value={showColor}
                    onChange={(e) => onUpdateBlockFxConfig(block.id, { color: e.target.value })}
                    aria-label="Custom Unit Color"
                    className="w-6 h-5 rounded border border-slate-300 cursor-pointer p-0 bg-transparent"
                  />
                  {rawFx.color && (
                    <button
                      type="button"
                      onClick={() => onUpdateBlockFxConfig(block.id, { color: undefined })}
                      className="text-[10px] font-semibold text-slate-500 hover:text-slate-900 px-1 cursor-pointer"
                    >
                      Auto
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <RfxSlider
                  label="Intensity"
                  badgeText={`${Math.round(pieceFx.intensityMul * 100)}%`}
                  ariaLabel="Unit Intensity"
                  value={pieceFx.intensityMul}
                  min={0.1}
                  max={2}
                  step={0.05}
                  accent="amber"
                  onChange={(val) => onUpdateBlockFxConfig(block.id, { intensityMul: val })}
                />
                <RfxSlider
                  label="Speed"
                  badgeText={`${Math.round(pieceFx.speedMul * 100)}%`}
                  ariaLabel="Unit Speed"
                  value={pieceFx.speedMul}
                  min={0.25}
                  max={2.2}
                  step={0.05}
                  accent="cyan"
                  onChange={(val) => onUpdateBlockFxConfig(block.id, { speedMul: val })}
                />
                <RfxSlider
                  label="Spread"
                  badgeText={`${Math.round(pieceFx.spreadMul * 100)}%`}
                  ariaLabel="Unit Beam Spread"
                  value={pieceFx.spreadMul}
                  min={0.25}
                  max={2.2}
                  step={0.05}
                  accent="violet"
                  onChange={(val) => onUpdateBlockFxConfig(block.id, { spreadMul: val })}
                />
              </div>
            </div>
          )}

          {/* AIM & BEAM CALIBRATION (Lasers & Lights) */}
          {(isLaser || isLight) && (
            <div className="flex flex-col gap-2 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Move className="w-3 h-3 text-sky-600" />
                  <span>Aim & Beam Angle</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateBlockCalibration(block.id, {
                      panOffset: 0,
                      tiltOffset: 0,
                      beamThickness: 1,
                      invertPan: false,
                      invertTilt: false,
                    })
                  }
                  className="text-[10px] font-semibold text-sky-700 hover:underline cursor-pointer"
                >
                  Reset Aim
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <RfxSlider
                  label={t.panLabel}
                  badgeText={`${panDeg > 0 ? '+' : ''}${panDeg}°`}
                  ariaLabel={t.panLabel}
                  value={cal.panOffset}
                  min={-1.6}
                  max={1.6}
                  step={0.02}
                  bipolar
                  accent="cyan"
                  onChange={(val) => onUpdateBlockCalibration(block.id, { panOffset: val })}
                />
                <RfxSlider
                  label={t.tiltLabel}
                  badgeText={`${tiltDeg > 0 ? '+' : ''}${tiltDeg}°`}
                  ariaLabel={t.tiltLabel}
                  value={cal.tiltOffset}
                  min={-1.2}
                  max={1.2}
                  step={0.02}
                  bipolar
                  accent="amber"
                  onChange={(val) => onUpdateBlockCalibration(block.id, { tiltOffset: val })}
                />
              </div>

              <RfxSlider
                label={t.beamAngleLabel}
                badgeText={`${beamAngleDeg}°`}
                ariaLabel={t.beamAngleLabel}
                value={cal.beamThickness}
                min={0.35}
                max={2.4}
                step={0.05}
                accent="violet"
                onChange={(val) => onUpdateBlockCalibration(block.id, { beamThickness: val })}
              />

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateBlockCalibration(block.id, { invertPan: !cal.invertPan })
                  }
                  aria-pressed={cal.invertPan}
                  className={`h-7 px-2 rounded-lg border text-[10.5px] font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                    cal.invertPan
                      ? 'bg-sky-600 border-sky-700 text-white'
                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                  }`}
                >
                  <FlipHorizontal className="w-3 h-3" />
                  <span>{t.invertPan}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateBlockCalibration(block.id, { invertTilt: !cal.invertTilt })
                  }
                  aria-pressed={cal.invertTilt}
                  className={`h-7 px-2 rounded-lg border text-[10.5px] font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                    cal.invertTilt
                      ? 'bg-amber-500 border-amber-600 text-slate-950 font-bold'
                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                  }`}
                >
                  <FlipVertical className="w-3 h-3" />
                  <span>{t.invertTilt}</span>
                </button>
              </div>
            </div>
          )}

          {/* DMX GROUP BUTTON ASSIGNMENT (All RFX pieces) */}
          <div className="flex flex-col gap-1.5 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <span>{t.dmxPatchLabel}</span>
              <span className="font-mono-tabular text-sky-700">{dmxAddr}</span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {FX_QUICK_GROUPS.map((grp) => {
                const active = cal.dmxGroup === grp.id;
                return (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() => onUpdateBlockCalibration(block.id, { dmxGroup: grp.id })}
                    className={`h-7 px-1 rounded-lg border text-[10.5px] font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                      active
                        ? grp.activeClass
                        : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full shrink-0 ${grp.dotClass}`} />
                    <span>Btn {grp.buttonNumber}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* COLLAPSIBLE RIG GLOBAL TOOLS (Safety Horizon, Occlusion, Auto-Patch, Presets) */}
          <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setRigGlobalOpen((v) => !v)}
              aria-expanded={rigGlobalOpen}
              className="w-full h-7 px-2 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700 flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-violet-600" />
                <span>Rig Global (DMX, Safety & Aim Presets)</span>
              </span>
              {rigGlobalOpen ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            {rigGlobalOpen && (
              <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleAutoPatch}
                    className="h-7 px-2.5 rounded-lg bg-white hover:bg-sky-50 border border-slate-200 hover:border-sky-300 text-[10.5px] font-bold text-slate-800 flex items-center gap-1 cursor-pointer"
                  >
                    <Hash className="w-3 h-3 text-sky-600" />
                    <span>Auto-Patch DMX</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onChangeConsole({ laserSafetyEnabled: !safetyEnabled })
                    }
                    aria-pressed={safetyEnabled}
                    className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-semibold flex items-center gap-1 cursor-pointer ${
                      safetyEnabled
                        ? 'bg-emerald-600 border-emerald-700 text-white'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    <ShieldAlert className="w-3 h-3" />
                    <span>Safety Horizon</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onChangeConsole({
                        laserOcclusion: consoleState.laserOcclusion === false,
                      })
                    }
                    aria-pressed={consoleState.laserOcclusion !== false}
                    className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-semibold cursor-pointer ${
                      consoleState.laserOcclusion !== false
                        ? 'bg-violet-600 border-violet-700 text-white'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    Solid Stop
                  </button>
                </div>

                {safetyEnabled && (
                  <RfxSlider
                    label="Safety Plane Height"
                    badgeText={`${safetyHeight.toFixed(1)}m`}
                    ariaLabel="Laser Safety Horizon Height"
                    value={safetyHeight}
                    min={0.5}
                    max={5.0}
                    step={0.1}
                    accent="rose"
                    onChange={(val) => onChangeConsole({ laserSafetyHeight: val })}
                  />
                )}

                <div className="flex flex-col gap-1">
                  <span className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                    Rig Symmetry Aim
                  </span>
                  <div className="grid grid-cols-4 gap-1">
                    {ALIGNMENT_PRESETS.map((ap) => (
                      <button
                        key={ap.id}
                        type="button"
                        onClick={() => handleApplyAlignment(ap.id)}
                        className="h-7 px-1 rounded-lg bg-white hover:bg-sky-50 border border-slate-200 text-[10px] font-semibold text-slate-700 flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <span>{ap.icon}</span>
                        <span>{ap.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};
