import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Flame,
  Layers,
  Lightbulb,
  Power,
  RotateCcw,
  RotateCw,
  Snowflake,
  Sparkles,
  Sun,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {
  ARENA_FLOOR_PRESETS,
  ARENA_SKY_MOODS,
  CATALOG_ITEMS,
  GOBO_PATTERNS,
  VENUE_SURROUNDINGS,
  WRISTBAND_MODES,
  type ArenaFloorId,
  type ArenaSkyMoodId,
  type ConsoleState,
  type GoboPatternId,
  type VenueSurroundingId,
  type VoxelBlock,
  type WristbandModeId,
} from '../types/stage';
import {
  clampRepeatCount,
  getDefaultRepeatDirection,
  type RepeatDirection,
} from '../stage/builderArrayTools';

const DIRECTION_OPTIONS: Array<{
  id: RepeatDirection;
  label: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'up', label: 'Up', title: 'Stack Up (+Y)', icon: ArrowUp },
  { id: 'down', label: 'Down', title: 'Stack Down (-Y)', icon: ArrowDown },
  { id: 'left', label: 'Left', title: 'Repeat Left (-X)', icon: ArrowLeft },
  { id: 'right', label: 'Right', title: 'Repeat Right (+X)', icon: ArrowRight },
  { id: 'forward', label: 'Fwd', title: 'Repeat Forward (-Z)', icon: ArrowUp },
  { id: 'back', label: 'Back', title: 'Repeat Back (+Z)', icon: ArrowDown },
];

const QUICK_COUNTS = [2, 4, 6, 9, 10] as const;

interface RemoteArrayRepeatPopoverProps {
  open: boolean;
  targetBlock: VoxelBlock | null;
  onClose: () => void;
  onApplyArrayRepeat: (sourceId: string, direction: RepeatDirection, count: number) => void;
}

export const RemoteArrayRepeatPopover: React.FC<RemoteArrayRepeatPopoverProps> = ({
  open,
  targetBlock,
  onClose,
  onApplyArrayRepeat,
}) => {
  const [direction, setDirection] = useState<RepeatDirection>('up');
  const [count, setCount] = useState<number>(9);

  useEffect(() => {
    if (!targetBlock) return;
    const defDir = getDefaultRepeatDirection(targetBlock.type);
    setDirection(defDir);
    setCount(defDir === 'up' ? 9 : 4);
  }, [targetBlock?.id, targetBlock?.type]);

  if (!open || !targetBlock) return null;

  const pieceLabel =
    CATALOG_ITEMS.find((item) => item.type === targetBlock.type)?.shortLabel ?? targetBlock.type;

  return (
    <div
      role="dialog"
      aria-label="Remote Stack and Repeat Array"
      data-testid="remote-array-popover"
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-3"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-[min(calc(100vw-24px),300px)] rounded-2xl bg-[#0e1526] border border-cyan-500/40 shadow-[0_24px_60px_rgba(2,6,23,0.75)] p-3 flex flex-col gap-2.5 text-slate-100">
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800">
          <div className="flex items-center gap-1.5 min-w-0">
            <Layers className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="text-xs font-display font-bold truncate">
              +*| {pieceLabel}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[10.5px] font-mono-tabular font-bold text-cyan-300">
              Total {count + 1}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Stack Popover"
              className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
            Direction
          </span>
          <div className="grid grid-cols-3 gap-1">
            {DIRECTION_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = direction === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDirection(opt.id)}
                  title={opt.title}
                  className={`h-8 px-1.5 rounded-lg border text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                    active
                      ? 'bg-sky-600 border-sky-400 text-white'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                >
                  <Icon className="w-3 h-3 shrink-0" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
            Copies to Add
          </span>
          <div className="flex flex-wrap items-center gap-1">
            {QUICK_COUNTS.map((preset) => {
              const active = count === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCount(preset)}
                  className={`h-7 px-2 rounded-lg border text-[11px] font-mono-tabular font-bold cursor-pointer transition-colors ${
                    active
                      ? 'bg-violet-600 border-violet-400 text-white'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                >
                  +{preset}
                </button>
              );
            })}
            <input
              type="number"
              min={1}
              max={24}
              value={count}
              onChange={(e) => setCount(clampRepeatCount(Number(e.target.value)))}
              aria-label="Custom repeat count"
              className="w-14 h-7 px-1.5 rounded-lg bg-slate-900 border border-slate-700 focus:border-cyan-400 text-[11px] font-mono-tabular font-bold text-white text-center outline-none"
            />
          </div>
        </div>

        <button
          type="button"
          data-testid="remote-array-apply-btn"
          onClick={() => {
            onApplyArrayRepeat(targetBlock.id, direction, clampRepeatCount(count));
            onClose();
          }}
          className="w-full h-9 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display text-xs font-bold cursor-pointer transition-colors shadow-lg"
        >
          Add {count} (Total {count + 1})
        </button>
      </div>
    </div>
  );
};

interface RemoteSmooth3dRotPopoverProps {
  open: boolean;
  buildRotX: number;
  buildRotY: number;
  buildRotZ: number;
  selectedCount: number;
  onClose: () => void;
  onSetBuildRotation: (rx: number, ry: number, rz: number) => void;
  onRotateGroup90?: () => void;
  onRotateSelectedAxis?: (axis: 'x' | 'y' | 'z', deltaRad: number) => void;
}

function toSignedDeg(rad: number): number {
  let d = Math.round((rad * 180) / Math.PI) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

export const RemoteSmooth3dRotPopover: React.FC<RemoteSmooth3dRotPopoverProps> = ({
  open,
  buildRotX,
  buildRotY,
  buildRotZ,
  selectedCount,
  onClose,
  onSetBuildRotation,
  onRotateGroup90,
  onRotateSelectedAxis,
}) => {
  if (!open) return null;

  const degX = toSignedDeg(buildRotX);
  const degY = toSignedDeg(buildRotY);
  const degZ = toSignedDeg(buildRotZ);

  return (
    <div
      role="dialog"
      aria-label="Remote Smooth 3D Rotation"
      data-testid="remote-3d-rot-popover"
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-3"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-[min(calc(100vw-24px),320px)] max-h-[88dvh] overflow-y-auto console-scroll rounded-2xl bg-[#0e1526] border border-fuchsia-500/40 shadow-[0_24px_60px_rgba(2,6,23,0.75)] p-3 flex flex-col gap-2.5 text-slate-100">
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800">
          <div className="flex items-center gap-1.5">
            <RotateCw className="w-3.5 h-3.5 text-fuchsia-400" />
            <span className="text-xs font-display font-bold">
              3D Orientation ({degX}/{degY}/{degZ}°)
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onSetBuildRotation(0, 0, 0)}
              className="h-6 px-2 rounded-md bg-slate-800 hover:bg-slate-700 text-[10px] font-semibold text-slate-200 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>0°</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close 3D Orientation"
              className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {(
          [
            { key: 'X', label: 'Pitch X (Up/Down)', val: degX, text: 'text-rose-300', accent: 'accent-rose-500' },
            { key: 'Y', label: 'Yaw Y (Spin L/R)', val: degY, text: 'text-sky-300', accent: 'accent-sky-500' },
            { key: 'Z', label: 'Roll Z (Tilt L/R)', val: degZ, text: 'text-emerald-300', accent: 'accent-emerald-500' },
          ] as const
        ).map((ax) => (
          <div key={ax.key} className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className={`font-semibold ${ax.text}`}>{ax.label}</span>
              <div className="flex items-center gap-1 font-mono-tabular">
                <button
                  type="button"
                  onClick={() => {
                    const nextDeg = Math.max(-180, ax.val - 15);
                    const rad = (nextDeg * Math.PI) / 180;
                    onSetBuildRotation(
                      ax.key === 'X' ? rad : buildRotX,
                      ax.key === 'Y' ? rad : buildRotY,
                      ax.key === 'Z' ? rad : buildRotZ
                    );
                  }}
                  className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-200 cursor-pointer"
                >
                  -15°
                </button>
                <span className="w-9 text-center font-bold text-white">{ax.val}°</span>
                <button
                  type="button"
                  onClick={() => {
                    const nextDeg = Math.min(180, ax.val + 15);
                    const rad = (nextDeg * Math.PI) / 180;
                    onSetBuildRotation(
                      ax.key === 'X' ? rad : buildRotX,
                      ax.key === 'Y' ? rad : buildRotY,
                      ax.key === 'Z' ? rad : buildRotZ
                    );
                  }}
                  className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-200 cursor-pointer"
                >
                  +15°
                </button>
              </div>
            </div>
            <input
              type="range"
              min={-180}
              max={180}
              step={1}
              value={ax.val}
              onChange={(e) => {
                const rad = (Number(e.target.value) * Math.PI) / 180;
                onSetBuildRotation(
                  ax.key === 'X' ? rad : buildRotX,
                  ax.key === 'Y' ? rad : buildRotY,
                  ax.key === 'Z' ? rad : buildRotZ
                );
              }}
              aria-label={`Remote ${ax.label}`}
              className={`w-full h-1.5 cursor-pointer ${ax.accent}`}
            />
          </div>
        ))}

        <div className="grid grid-cols-4 gap-1 pt-1 border-t border-slate-800">
          {[
            { label: '0° Flat', rx: 0, rz: 0 },
            { label: '45° Incl.', rx: Math.PI / 4, rz: 0 },
            { label: '90° Vert.', rx: Math.PI / 2, rz: 0 },
            { label: '180° Flip', rx: Math.PI, rz: 0 },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => onSetBuildRotation(preset.rx, buildRotY, preset.rz)}
              className="py-1.5 px-1 rounded-lg bg-slate-900 hover:bg-fuchsia-950/70 border border-slate-700 text-[10px] font-semibold text-slate-200 cursor-pointer truncate"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {selectedCount > 0 && (onRotateGroup90 || onRotateSelectedAxis) && (
          <div className="pt-2 border-t border-slate-800 flex flex-col gap-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
              Rotate Selected Group ({selectedCount})
            </span>
            {onRotateGroup90 && (
              <button
                type="button"
                onClick={onRotateGroup90}
                className="h-8 rounded-lg bg-sky-600/85 hover:bg-sky-500 text-white text-[11px] font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Rotate Group 90°</span>
              </button>
            )}
            {onRotateSelectedAxis && (
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { axis: 'x', label: 'X', cls: 'text-rose-300 border-rose-500/40' },
                    { axis: 'y', label: 'Y', cls: 'text-sky-300 border-sky-500/40' },
                    { axis: 'z', label: 'Z', cls: 'text-emerald-300 border-emerald-500/40' },
                  ] as const
                ).map((item) => (
                  <div key={item.axis} className="grid grid-cols-2 gap-0.5">
                    <button
                      type="button"
                      onClick={() => onRotateSelectedAxis(item.axis, -Math.PI / 12)}
                      className={`py-1 rounded bg-slate-900 border text-[9.5px] font-mono-tabular font-bold cursor-pointer ${item.cls}`}
                    >
                      -{item.label}15°
                    </button>
                    <button
                      type="button"
                      onClick={() => onRotateSelectedAxis(item.axis, Math.PI / 12)}
                      className={`py-1 rounded bg-slate-900 border text-[9.5px] font-mono-tabular font-bold cursor-pointer ${item.cls}`}
                    >
                      +{item.label}15°
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

interface RemoteQuickFxPopoverProps {
  open: boolean;
  consoleState: ConsoleState;
  workLightEnabled: boolean;
  onClose: () => void;
  onTogglePower: () => void;
  onToggleWorkLight: () => void;
  onChangeConsole: (patch: Partial<ConsoleState>) => void;
}

export const RemoteQuickFxPopover: React.FC<RemoteQuickFxPopoverProps> = ({
  open,
  consoleState,
  workLightEnabled,
  onClose,
  onTogglePower,
  onToggleWorkLight,
  onChangeConsole,
}) => {
  if (!open) return null;

  const fireVolley = () => {
    onChangeConsole({
      masterPower: true,
      masterDimmer: Math.max(0.9, consoleState.masterDimmer ?? 0.9),
      fireworksSeq: (consoleState.fireworksSeq ?? 0) + 1,
    });
  };

  const triggerDrop = () => {
    onChangeConsole({
      masterPower: true,
      masterDimmer: Math.max(0.95, consoleState.masterDimmer ?? 0.95),
      heavyDropSeq: (consoleState.heavyDropSeq ?? 0) + 1,
    });
  };

  return (
    <div
      role="dialog"
      aria-label="Instant Stage FX Control"
      data-testid="remote-quick-fx-popover"
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-3"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-[min(calc(100vw-24px),360px)] max-h-[88dvh] overflow-y-auto console-scroll rounded-2xl bg-[#0e1526] border border-amber-500/40 shadow-[0_24px_60px_rgba(2,6,23,0.75)] p-3 flex flex-col gap-2.5 text-slate-100">
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800">
          <div className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-xs font-display font-bold">Instant FX Control</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Instant FX Control"
            className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Master & Worklight */}
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={onTogglePower}
            className={`h-9 rounded-xl border text-[11px] font-display font-bold flex items-center justify-center gap-1 cursor-pointer ${
              consoleState.masterPower
                ? 'bg-emerald-600 border-emerald-400 text-white'
                : 'bg-slate-900 border-slate-700 text-slate-200'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{consoleState.masterPower ? 'POWER ON' : 'POWER OFF'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleWorkLight}
            className={`h-9 rounded-xl border text-[11px] font-display font-bold flex items-center justify-center gap-1 cursor-pointer ${
              workLightEnabled
                ? 'bg-amber-500 border-amber-300 text-slate-950'
                : 'bg-slate-900 border-slate-700 text-slate-200'
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span>Work Light</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onChangeConsole({
                momentaryBlackoutHold: !consoleState.momentaryBlackoutHold,
              })
            }
            className={`h-9 rounded-xl border text-[11px] font-display font-bold cursor-pointer ${
              consoleState.momentaryBlackoutHold
                ? 'bg-rose-600 border-rose-400 text-white'
                : 'bg-slate-900 border-slate-700 text-rose-300'
            }`}
          >
            BLACKOUT
          </button>
        </div>

        {/* Hold or Toggle Momentary FX */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={fireVolley}
            className="h-10 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-lg"
          >
            <Sparkles className="w-4 h-4" />
            <span>Fireworks Volley</span>
          </button>
          <button
            type="button"
            onClick={triggerDrop}
            className="h-10 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-lg"
          >
            <Zap className="w-4 h-4" />
            <span>Heavy Drop</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { key: 'manualStrobeHold', label: 'Strobe', icon: Zap, activeCls: 'bg-cyan-500 border-cyan-300 text-slate-950' },
              { key: 'manualBlinderHold', label: 'Blinder', icon: Sun, activeCls: 'bg-amber-400 border-amber-200 text-slate-950' },
              { key: 'laserOverdriveHold', label: 'Laser OD', icon: Sparkles, activeCls: 'bg-emerald-500 border-emerald-300 text-slate-950' },
              { key: 'flamesBurst', label: 'Flames', icon: Flame, activeCls: 'bg-orange-500 border-orange-300 text-slate-950' },
              { key: 'cryoBurst', label: 'Cryo CO2', icon: Snowflake, activeCls: 'bg-sky-400 border-sky-200 text-slate-950' },
              { key: 'sparksBurst', label: 'Sparks', icon: Sparkles, activeCls: 'bg-yellow-400 border-yellow-200 text-slate-950' },
            ] satisfies Array<{
              key: 'manualStrobeHold' | 'manualBlinderHold' | 'laserOverdriveHold' | 'flamesBurst' | 'cryoBurst' | 'sparksBurst';
              label: string;
              icon: React.ComponentType<{ className?: string }>;
              activeCls: string;
            }>
          ).map((fx) => {
            const active = Boolean(consoleState[fx.key]);
            const Icon = fx.icon;
            return (
              <button
                key={fx.key}
                type="button"
                onClick={() =>
                  onChangeConsole({
                    masterPower: true,
                    [fx.key]: !active,
                  })
                }
                aria-pressed={active}
                className={`h-9 rounded-xl border text-[11px] font-display font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                  active ? fx.activeCls : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{fx.label}</span>
              </button>
            );
          })}
        </div>

        {/* Continuous Atmos */}
        <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-slate-800">
          <button
            type="button"
            onClick={() =>
              onChangeConsole({
                masterPower: true,
                megaSmokeActive: !consoleState.megaSmokeActive,
              })
            }
            className={`h-8 rounded-lg border text-[10.5px] font-semibold flex items-center justify-center gap-1 cursor-pointer ${
              consoleState.megaSmokeActive
                ? 'bg-sky-600 border-sky-400 text-white'
                : 'bg-slate-900 border-slate-700 text-slate-300'
            }`}
          >
            <Wind className="w-3 h-3" />
            <span>Haze / Fog</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onChangeConsole({
                masterPower: true,
                flameCannonHold: !consoleState.flameCannonHold,
              })
            }
            className={`h-8 rounded-lg border text-[10.5px] font-semibold cursor-pointer ${
              consoleState.flameCannonHold
                ? 'bg-orange-600 border-orange-400 text-white'
                : 'bg-slate-900 border-slate-700 text-slate-300'
            }`}
          >
            Flame Jet
          </button>
          <button
            type="button"
            onClick={() =>
              onChangeConsole({
                masterPower: true,
                streamersSeq: (consoleState.streamersSeq ?? 0) + 1,
              })
            }
            className="h-8 rounded-lg bg-fuchsia-950/70 hover:bg-fuchsia-900 border border-fuchsia-500/40 text-fuchsia-200 text-[10.5px] font-semibold cursor-pointer"
          >
            Streamers
          </button>
        </div>

        {/* Master Dimmer Slider */}
        <div className="flex flex-col gap-1 pt-1 border-t border-slate-800">
          <div className="flex items-center justify-between text-[10.5px]">
            <span className="font-semibold text-slate-400 uppercase tracking-wider">
              Master Dimmer
            </span>
            <span className="font-mono-tabular font-bold text-cyan-300">
              {Math.round((consoleState.masterDimmer ?? 0.85) * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={consoleState.masterDimmer ?? 0.85}
            onChange={(e) => onChangeConsole({ masterDimmer: Number(e.target.value) })}
            aria-label="Remote Master Dimmer"
            className="w-full h-1.5 accent-cyan-400 cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
};

interface RemoteVenueAtmosphereModalProps {
  open: boolean;
  builderFloorMode: 'cad_grid' | 'venue_floor';
  cadOutlinesEnabled: boolean;
  floorPreset: ArenaFloorId;
  skyMood: ArenaSkyMoodId;
  venueSurrounding: VenueSurroundingId;
  timeOfDay: number;
  autoSunsetCycle: boolean;
  wristbandMode: WristbandModeId;
  goboPattern: GoboPatternId;
  waterfallPyroActive: boolean;
  arenaBalloonsActive: boolean;
  kineticWaveActive: boolean;
  projectionMapping: boolean;
  multiCamAuto: boolean;
  fpvDroneCam: boolean;
  spatialAudioEnabled: boolean;
  shareCopied?: boolean;
  onClose: () => void;
  onToggleBuilderFloorMode: () => void;
  onToggleCadOutlines: () => void;
  onApplyStageLabLook: () => void;
  onChangeFloorPreset: (next: ArenaFloorId) => void;
  onChangeSkyMood: (next: ArenaSkyMoodId) => void;
  onPatchAtmosphere: (patch: Partial<ConsoleState>) => void;
  onTriggerStreamers: () => void;
  onShareStageLink?: () => void;
}

export const RemoteVenueAtmosphereModal: React.FC<RemoteVenueAtmosphereModalProps> = ({
  open,
  builderFloorMode,
  cadOutlinesEnabled,
  floorPreset,
  skyMood,
  venueSurrounding,
  timeOfDay,
  autoSunsetCycle,
  wristbandMode,
  goboPattern,
  waterfallPyroActive,
  arenaBalloonsActive,
  kineticWaveActive,
  projectionMapping,
  multiCamAuto,
  fpvDroneCam,
  spatialAudioEnabled,
  shareCopied = false,
  onClose,
  onToggleBuilderFloorMode,
  onToggleCadOutlines,
  onApplyStageLabLook,
  onChangeFloorPreset,
  onChangeSkyMood,
  onPatchAtmosphere,
  onTriggerStreamers,
  onShareStageLink,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-label="Remote Venue Floor and Atmosphere"
      data-testid="remote-venue-modal"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2.5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-[min(calc(100vw-20px),480px)] max-h-[88dvh] overflow-y-auto console-scroll rounded-2xl bg-[#0e1526] border border-cyan-500/40 shadow-[0_24px_60px_rgba(2,6,23,0.8)] p-3 flex flex-col gap-2.5 text-slate-100">
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800">
          <div className="flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-cyan-400" />
            <span className="font-display text-xs font-bold tracking-wider uppercase">
              Venue Floor, Sky &amp; Show FX
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Venue Settings"
            className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Floor Modes */}
        <div className="flex flex-wrap items-center gap-1 bg-slate-900 border border-slate-800 rounded-xl p-1">
          <button
            type="button"
            onClick={() => {
              if (builderFloorMode !== 'cad_grid') onToggleBuilderFloorMode();
            }}
            className={`flex-1 py-1 px-2 rounded-lg text-[10.5px] font-display font-bold cursor-pointer ${
              builderFloorMode === 'cad_grid'
                ? 'bg-cyan-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            CAD Grid
          </button>
          <button
            type="button"
            onClick={() => {
              if (builderFloorMode !== 'venue_floor') onToggleBuilderFloorMode();
            }}
            className={`flex-1 py-1 px-2 rounded-lg text-[10.5px] font-display font-bold cursor-pointer ${
              builderFloorMode === 'venue_floor'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Venue Floor
          </button>
          <button
            type="button"
            onClick={onToggleCadOutlines}
            className={`py-1 px-2 rounded-lg text-[10.5px] font-display font-bold cursor-pointer ${
              cadOutlinesEnabled ? 'bg-slate-700 text-white' : 'text-slate-400'
            }`}
          >
            {cadOutlinesEnabled ? 'Edges ON' : 'Edges OFF'}
          </button>
          <button
            type="button"
            onClick={onApplyStageLabLook}
            className="py-1 px-2 rounded-lg bg-orange-600/85 hover:bg-orange-500 text-white text-[10.5px] font-display font-bold cursor-pointer"
          >
            Stage Lab
          </button>
        </div>

        {/* Floor Presets */}
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
          {ARENA_FLOOR_PRESETS.map((preset) => {
            const active = preset.id === floorPreset;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChangeFloorPreset(preset.id)}
                className={`p-1.5 rounded-lg border text-left cursor-pointer flex flex-col gap-1 ${
                  active
                    ? 'bg-cyan-950/80 border-cyan-400 text-cyan-100'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <span
                  className="w-full h-4 rounded border border-slate-700 block"
                  style={{ background: preset.swatch }}
                />
                <span className="text-[9.5px] font-display font-bold truncate">
                  {preset.shortLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* Sky Atmosphere */}
        <div className="flex flex-col gap-1 pt-1.5 border-t border-slate-800">
          <span className="text-[9.5px] font-display font-bold uppercase tracking-wider text-slate-400">
            Sky Atmosphere
          </span>
          <div className="flex flex-wrap gap-1">
            {ARENA_SKY_MOODS.map((mood) => {
              const active = mood.id === skyMood;
              return (
                <button
                  key={mood.id}
                  type="button"
                  onClick={() => onChangeSkyMood(mood.id)}
                  className={`px-2 py-1 rounded-lg border cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? 'bg-violet-950/80 border-violet-400 text-violet-100 font-bold'
                      : 'bg-slate-900 border-slate-800 text-slate-300'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-sm border border-slate-600 shrink-0"
                    style={{ background: mood.swatch }}
                  />
                  <span className="text-[10px]">{mood.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Surroundings */}
        <div className="flex flex-col gap-1 pt-1.5 border-t border-slate-800">
          <span className="text-[9.5px] font-display font-bold uppercase tracking-wider text-slate-400">
            Venue Surroundings
          </span>
          <div className="flex flex-wrap gap-1">
            {VENUE_SURROUNDINGS.map((v) => {
              const active = v.id === venueSurrounding;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onPatchAtmosphere({ venueSurrounding: v.id })}
                  className={`px-2 py-1 rounded-lg border text-[10px] font-display font-bold cursor-pointer ${
                    active
                      ? 'bg-sky-700 border-sky-400 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-300'
                  }`}
                >
                  {v.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sunset Cycle */}
        <div className="flex flex-col gap-1 pt-1.5 border-t border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[9.5px] font-display font-bold uppercase tracking-wider text-slate-400">
              Day / Sunset / Night Cycle
            </span>
            <button
              type="button"
              onClick={() => onPatchAtmosphere({ autoSunsetCycle: !autoSunsetCycle })}
              className={`px-2 py-0.5 rounded border text-[9.5px] font-display font-bold cursor-pointer ${
                autoSunsetCycle
                  ? 'bg-amber-500 border-amber-300 text-slate-950'
                  : 'bg-slate-900 border-slate-700 text-slate-300'
              }`}
            >
              Auto Sunset
            </button>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={timeOfDay}
            onChange={(e) =>
              onPatchAtmosphere({
                timeOfDay: Number(e.target.value),
                autoSunsetCycle: false,
              })
            }
            aria-label="Remote Time of Day Sunset Cycle"
            className="w-full h-1.5 accent-amber-500 cursor-pointer"
          />
        </div>

        {/* Wristbands & Gobos */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1.5 border-t border-slate-800">
          <div className="flex flex-col gap-1">
            <span className="text-[9.5px] font-display font-bold uppercase tracking-wider text-slate-400">
              LED Wristbands
            </span>
            <div className="flex flex-wrap gap-1">
              {WRISTBAND_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onPatchAtmosphere({ wristbandMode: m.id })}
                  className={`px-2 py-1 rounded border text-[9.5px] font-bold cursor-pointer ${
                    m.id === wristbandMode
                      ? 'bg-pink-600 border-pink-400 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-300'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[9.5px] font-display font-bold uppercase tracking-wider text-slate-400">
              Floor Gobo
            </span>
            <div className="flex flex-wrap gap-1">
              {GOBO_PATTERNS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onPatchAtmosphere({ goboPattern: g.id })}
                  className={`px-2 py-1 rounded border text-[9.5px] font-bold cursor-pointer ${
                    g.id === goboPattern
                      ? 'bg-emerald-600 border-emerald-400 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-300'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Show FX & Broadcast */}
        <div className="flex flex-wrap gap-1.5 pt-1.5 border-t border-slate-800">
          <button
            type="button"
            onClick={() => onPatchAtmosphere({ waterfallPyroActive: !waterfallPyroActive })}
            className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold cursor-pointer ${
              waterfallPyroActive
                ? 'bg-amber-500 border-amber-300 text-slate-950'
                : 'bg-slate-900 border-slate-800 text-slate-300'
            }`}
          >
            Waterfall Pyro
          </button>
          <button
            type="button"
            onClick={onTriggerStreamers}
            className="px-2.5 py-1 rounded-lg border bg-fuchsia-950/70 border-fuchsia-500/40 text-fuchsia-200 text-[10px] font-bold cursor-pointer"
          >
            Launch Streamers
          </button>
          <button
            type="button"
            onClick={() => onPatchAtmosphere({ arenaBalloonsActive: !arenaBalloonsActive })}
            className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold cursor-pointer ${
              arenaBalloonsActive
                ? 'bg-sky-600 border-sky-400 text-white'
                : 'bg-slate-900 border-slate-800 text-slate-300'
            }`}
          >
            Arena Balloons
          </button>
          <button
            type="button"
            onClick={() => onPatchAtmosphere({ kineticWaveActive: !kineticWaveActive })}
            className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold cursor-pointer ${
              kineticWaveActive
                ? 'bg-cyan-600 border-cyan-400 text-white'
                : 'bg-slate-900 border-slate-800 text-slate-300'
            }`}
          >
            Kinetic Wave
          </button>
          <button
            type="button"
            onClick={() => onPatchAtmosphere({ projectionMapping: !projectionMapping })}
            className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold cursor-pointer ${
              projectionMapping
                ? 'bg-violet-600 border-violet-400 text-white'
                : 'bg-slate-900 border-slate-800 text-slate-300'
            }`}
          >
            3D Mapping
          </button>
          <button
            type="button"
            onClick={() =>
              onPatchAtmosphere({
                multiCamAuto: !multiCamAuto,
                fpvDroneCam: false,
              })
            }
            className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold cursor-pointer ${
              multiCamAuto
                ? 'bg-emerald-600 border-emerald-400 text-white'
                : 'bg-slate-900 border-slate-800 text-slate-300'
            }`}
          >
            Multi-Cam Auto
          </button>
          <button
            type="button"
            onClick={() =>
              onPatchAtmosphere({
                fpvDroneCam: !fpvDroneCam,
                multiCamAuto: false,
              })
            }
            className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold cursor-pointer ${
              fpvDroneCam
                ? 'bg-rose-600 border-rose-400 text-white'
                : 'bg-slate-900 border-slate-800 text-slate-300'
            }`}
          >
            FPV Drone
          </button>
          <button
            type="button"
            onClick={() => onPatchAtmosphere({ spatialAudioEnabled: !spatialAudioEnabled })}
            className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold cursor-pointer ${
              spatialAudioEnabled
                ? 'bg-teal-600 border-teal-400 text-white'
                : 'bg-slate-900 border-slate-800 text-slate-300'
            }`}
          >
            3D Audio
          </button>
          {onShareStageLink && (
            <button
              type="button"
              onClick={onShareStageLink}
              className="px-2.5 py-1 rounded-lg border bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-100 text-[10px] font-bold cursor-pointer"
            >
              {shareCopied ? 'Link Copied!' : 'Share Stage'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
