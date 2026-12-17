import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  Clock,
  Copy,
  Crosshair,
  Eraser,
  Eye,
  Film,
  FlipVertical,
  FolderOpen,
  Globe,
  Grid3x3,
  Home,
  Layers,
  Lightbulb,
  Magnet,
  Map as MapIcon,
  MousePointer,
  MousePointer2,
  Move,
  Power,
  Redo2,
  RotateCw,
  Save,
  Search,
  Sliders,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
  X,
  Zap,
  ZoomIn,
} from 'lucide-react';
import {
  CATALOG_ITEMS,
  isAnyLedWallType,
  isCrowdBlockType,
  isTrussType,
  type AppMode,
  type ArenaFloorId,
  type ArenaSkyMoodId,
  type BlockType,
  type BuilderCategory,
  type CameraPresetId,
  type ConsoleState,
  type LedMediaState,
  type LedWallConfig,
  type StageBlockConfig,
  type StageHeightScale,
  type StageShape,
  type StageWidthScale,
  type TrussConfig,
  type TrussSpanLength,
  type VoxelBlock,
} from '../types/stage';
import {
  filterCatalogItems,
  loadRecentGearTypes,
  pushRecentGearType,
  saveRecentGearTypes,
  type CatalogQuickFilter,
} from '../stage/catalogBrowser';
import { useCatalogThumbnail } from '../stage/catalogThumbnails';
import { getRemoteCategoryColors } from '../utils/remoteBuilderGrid';
import {
  applyTrackpadCursorDelta,
  computeTwoFingerCameraDelta,
  type NormalizedCursor,
  type RemoteCameraDelta,
} from '../utils/remoteTrackpadMath';
import type { RepeatDirection } from '../stage/builderArrayTools';
import { isRfxConfigurableType } from '../stage/fxSetupHelpers';
import type { RemoteCursorHoverInfo } from '../stage/StageCanvas';
import type { BuilderLayerId, LayerFlags } from '../utils/builderProTools';
import type { CustomGlbAsset } from '../stage/customAssets';
import { LED_MEDIA_FILE_ACCEPT } from '../utils/ledMediaHelpers';
import { BuilderLayersPopover } from './BuilderLayersPopover';
import {
  RemoteArrayRepeatPopover,
  RemoteQuickFxPopover,
  RemoteSmooth3dRotPopover,
  RemoteVenueAtmosphereModal,
} from './RemoteBuilderPopovers';

interface RemoteTrackpadDeckProps {
  blocks: VoxelBlock[];
  selectedBlockType: BlockType;
  stageConfig: StageBlockConfig;
  ledConfig: LedWallConfig;
  ledMediaState: LedMediaState;
  trussConfig: TrussConfig;
  buildRotX: number;
  buildRotY: number;
  buildRotZ: number;
  workLightEnabled: boolean;
  smartSnapEnabled: boolean;
  mirrorBuild: boolean;
  eraserMode: boolean;
  selectMode: boolean;
  selectedBlockIds: string[];
  activeAnchorBlock: VoxelBlock | null;
  rfxWindowOpen: boolean;
  remoteHoverInfo?: RemoteCursorHoverInfo | null;
  canUndo: boolean;
  canRedo: boolean;
  dualRoomCode: string;
  consoleState: ConsoleState;
  masterPower: boolean;
  activeCamPreset: CameraPresetId;
  cinemaOrbit: boolean;
  builderFloorMode: 'cad_grid' | 'venue_floor';
  cadOutlinesEnabled: boolean;
  crowdCount: number;
  gizmoEnabled: boolean;
  layerVisibility: LayerFlags;
  layerLocks: LayerFlags;
  layerCounts: Record<BuilderLayerId, number>;
  customGlbAssets: CustomGlbAsset[];
  activeGlbId: string | null;
  customLogoName: string | null;
  shareCopied?: boolean;
  onSelectBlockType: (type: BlockType) => void;
  onChangeStageConfig: (next: StageBlockConfig) => void;
  onChangeLedConfig: (patch: Partial<LedWallConfig>) => void;
  onChangeTrussConfig: (next: TrussConfig) => void;
  onUploadLedMedia: (file: File) => void;
  onClearLedMedia: () => void;
  onFillArenaCrowd: () => void;
  onClearCrowd: () => void;
  onSetBuildRotation: (rx: number, ry: number, rz: number) => void;
  onRotateGroup90: () => void;
  onRotateSelectedAxis: (axis: 'x' | 'y' | 'z', deltaRad: number) => void;
  onSelectAnchorBlock: (id: string | null) => void;
  onToggleRfx: (blockId?: string) => void;
  onApplyArrayRepeat: (sourceId: string, direction: RepeatDirection, count: number) => void;
  onChangeConsole: (patch: Partial<ConsoleState>) => void;
  onTogglePower: () => void;
  onToggleWorkLight: () => void;
  onToggleSmartSnap: () => void;
  onToggleMirrorBuild: () => void;
  onToggleEraser: () => void;
  onToggleSelectMode: () => void;
  onRotate45: () => void;
  onCyclePitchFlip: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onDuplicateGroup: () => void;
  onDeleteSelected: () => void;
  onClearAll: () => void;
  onNudgeGroup: (dx: number, dy: number, dz: number) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onSelectCameraPreset: (id: CameraPresetId) => void;
  onToggleCinemaOrbit: () => void;
  onToggleBuilderFloorMode: () => void;
  onToggleCadOutlines: () => void;
  onApplyStageLabLook: () => void;
  onChangeFloorPreset: (next: ArenaFloorId) => void;
  onChangeSkyMood: (next: ArenaSkyMoodId) => void;
  onToggleGizmo: () => void;
  onToggleLayerVisible: (id: BuilderLayerId) => void;
  onToggleLayerLock: (id: BuilderLayerId) => void;
  onShowAllLayers: () => void;
  onImportGlb: (file: File) => void;
  onSelectGlbForPlace: (id: string) => void;
  onImportLogo: (file: File) => void;
  onClearLogo: () => void;
  onShareStageLink?: () => void;
  onOpenTimeline?: () => void;
  onOpenStageSets: () => void;
  onSaveStage: () => void;
  onLoadStage: () => void;
  onOpenDualScreen: () => void;
  onOpenHome: () => void;
  onChangeMode: (mode: AppMode) => void;
  onSwitchToBlueprint: () => void;
  onSwitchTo3dPeek: () => void;
  onRemoteCursorMove: (
    nx: number,
    ny: number,
    visible: boolean,
    brushSelect?: boolean
  ) => void;
  onRemoteCursorClick: (nx: number, ny: number, button: 'left' | 'right') => void;
  onRemoteCameraOrbit: (delta: RemoteCameraDelta) => void;
}

const CATEGORIES: Array<'All' | BuilderCategory> = [
  'All',
  'Stage & LED',
  'Rigging',
  'Pro Audio',
  'Pro Lasers',
  'Lighting & FX',
  'Control Hubs',
  'Crowd & Barriers',
];

const CAM_BUTTONS: Array<{ id: CameraPresetId; label: string; keyNum: string }> = [
  { id: 'front', label: 'Front', keyNum: '1' },
  { id: 'crowd', label: 'Crowd', keyNum: '2' },
  { id: 'dj', label: 'DJ', keyNum: '3' },
  { id: 'top', label: 'Top', keyNum: '4' },
];

const STAGE_SHAPES: Array<{ id: StageShape; label: string }> = [
  { id: 'cube', label: 'Cube' },
  { id: 'wedge', label: 'Wedge' },
  { id: 'ramp', label: 'Ramp' },
  { id: 'cylinder', label: 'Cyl' },
  { id: 'triangle', label: 'Tri' },
];

const WIDTH_SCALES: StageWidthScale[] = [1, 2, 4];
const HEIGHT_SCALES: StageHeightScale[] = [0.5, 1, 2];
const TRUSS_SPANS: TrussSpanLength[] = [1, 2, 4];

export const RemoteTrackpadDeck: React.FC<RemoteTrackpadDeckProps> = ({
  blocks,
  selectedBlockType,
  stageConfig,
  ledConfig,
  ledMediaState,
  trussConfig,
  buildRotX,
  buildRotY,
  buildRotZ,
  workLightEnabled,
  smartSnapEnabled,
  mirrorBuild,
  eraserMode,
  selectMode,
  selectedBlockIds,
  activeAnchorBlock,
  rfxWindowOpen,
  remoteHoverInfo = null,
  canUndo,
  canRedo,
  dualRoomCode,
  consoleState,
  masterPower,
  activeCamPreset,
  cinemaOrbit,
  builderFloorMode,
  cadOutlinesEnabled,
  crowdCount,
  gizmoEnabled,
  layerVisibility,
  layerLocks,
  layerCounts,
  customGlbAssets,
  activeGlbId,
  customLogoName,
  shareCopied = false,
  onSelectBlockType,
  onChangeStageConfig,
  onChangeLedConfig,
  onChangeTrussConfig,
  onUploadLedMedia,
  onClearLedMedia,
  onFillArenaCrowd,
  onClearCrowd,
  onSetBuildRotation,
  onRotateGroup90,
  onRotateSelectedAxis,
  onSelectAnchorBlock,
  onToggleRfx,
  onApplyArrayRepeat,
  onChangeConsole,
  onTogglePower,
  onToggleWorkLight,
  onToggleSmartSnap,
  onToggleMirrorBuild,
  onToggleEraser,
  onToggleSelectMode,
  onRotate45,
  onCyclePitchFlip,
  onUndo,
  onRedo,
  onDuplicateGroup,
  onDeleteSelected,
  onClearAll,
  onNudgeGroup,
  onSelectAll,
  onDeselectAll,
  onSelectCameraPreset,
  onToggleCinemaOrbit,
  onToggleBuilderFloorMode,
  onToggleCadOutlines,
  onApplyStageLabLook,
  onChangeFloorPreset,
  onChangeSkyMood,
  onToggleGizmo,
  onToggleLayerVisible,
  onToggleLayerLock,
  onShowAllLayers,
  onImportGlb,
  onSelectGlbForPlace,
  onImportLogo,
  onClearLogo,
  onShareStageLink,
  onOpenTimeline,
  onOpenStageSets,
  onSaveStage,
  onLoadStage,
  onOpenDualScreen,
  onOpenHome,
  onChangeMode,
  onSwitchToBlueprint,
  onSwitchTo3dPeek,
  onRemoteCursorMove,
  onRemoteCursorClick,
  onRemoteCameraOrbit,
}) => {
  const [activeCategory, setActiveCategory] = useState<'All' | BuilderCategory>('All');
  const [quickFilter, setQuickFilter] = useState<CatalogQuickFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [recentTypes, setRecentTypes] = useState<BlockType[]>(() => loadRecentGearTypes());

  const [cursor, setCursor] = useState<NormalizedCursor>({ nx: 0.5, ny: 0.5 });
  const cursorRef = useRef<NormalizedCursor>({ nx: 0.5, ny: 0.5 });
  const [sensitivity, setSensitivity] = useState<1 | 1.4 | 1.9>(1.4);
  const [twoFingerMode, setTwoFingerMode] = useState<'orbit' | 'pan'>('orbit');
  const [gestureLabel, setGestureLabel] = useState<'idle' | 'cursor' | 'zoom_orbit'>('idle');
  const [clickPulse, setClickPulse] = useState<'left' | 'right' | null>(null);
  const [selectHoldActive, setSelectHoldActive] = useState<boolean>(false);
  const [arrayOpen, setArrayOpen] = useState<boolean>(false);
  const [rotModalOpen, setRotModalOpen] = useState<boolean>(false);
  const [quickFxOpen, setQuickFxOpen] = useState<boolean>(false);
  const [venueModalOpen, setVenueModalOpen] = useState<boolean>(false);
  const [layersOpen, setLayersOpen] = useState<boolean>(false);
  const [confirmClear, setConfirmClear] = useState<boolean>(false);

  const mediaInputRef = useRef<HTMLInputElement | null>(null);
  const trackpadRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const lastCursorEmitMsRef = useRef(0);
  const lastCameraEmitMsRef = useRef(0);
  const selectHoldActiveRef = useRef<boolean>(false);
  const leftHoldBrushRef = useRef<boolean>(false);
  const wasSelectBeforeHoldRef = useRef<boolean>(false);
  const selectHoldDidBrushRef = useRef<boolean>(false);
  const selectModeRef = useRef<boolean>(selectMode);
  selectModeRef.current = selectMode;
  const pendingCamDeltaRef = useRef<RemoteCameraDelta>({
    dAzimuth: 0,
    dPolar: 0,
    dZoom: 0,
    dPanX: 0,
    dPanY: 0,
  });

  // Track touch gestures (1-finger trackpad vs 2-finger pinch-zoom & orbit)
  const touchStateRef = useRef<{
    mode: 'none' | 'one' | 'two';
    startX: number;
    startY: number;
    startTime: number;
    lastX: number;
    lastY: number;
    moved: boolean;
    prevDist: number;
    prevMidX: number;
    prevMidY: number;
  }>({
    mode: 'none',
    startX: 0,
    startY: 0,
    startTime: 0,
    lastX: 0,
    lastY: 0,
    moved: false,
    prevDist: 0,
    prevMidX: 0,
    prevMidY: 0,
  });

  // Mouse/pen pointer support (for desktop testing or stylus on Huawei)
  const pointerDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    startTime: number;
    moved: boolean;
  } | null>(null);

  const filteredItems = useMemo(
    () =>
      filterCatalogItems({
        activeCategory,
        activeSubGroup: 'All',
        searchQuery,
        quickFilter,
        recentTypes,
      }),
    [activeCategory, searchQuery, quickFilter, recentTypes]
  );

  const activeItem = useMemo(
    () => CATALOG_ITEMS.find((i) => i.type === selectedBlockType) ?? CATALOG_ITEMS[0],
    [selectedBlockType]
  );

  const degY = Math.round(((buildRotY * 180) / Math.PI) % 360);

  // Sync initial cursor visibility onto iPhone when deck mounts
  useEffect(() => {
    onRemoteCursorMove(cursorRef.current.nx, cursorRef.current.ny, true);
    return () => {
      onRemoteCursorMove(cursorRef.current.nx, cursorRef.current.ny, false);
    };
  }, [onRemoteCursorMove]);

  const isBrushSelecting = useCallback(
    () =>
      selectHoldActiveRef.current ||
      (leftHoldBrushRef.current && selectModeRef.current),
    []
  );

  const emitCursorThrottled = useCallback(
    (next: NormalizedCursor, force = false) => {
      cursorRef.current = next;
      setCursor(next);
      const brush = isBrushSelecting();
      if (brush) {
        selectHoldDidBrushRef.current = true;
      }
      const now = performance.now();
      if (force || now - lastCursorEmitMsRef.current >= 24) {
        lastCursorEmitMsRef.current = now;
        onRemoteCursorMove(next.nx, next.ny, true, brush);
      }
    },
    [isBrushSelecting, onRemoteCursorMove]
  );

  const flushCameraDelta = useCallback(
    (force = false) => {
      const now = performance.now();
      if (!force && now - lastCameraEmitMsRef.current < 24) return;
      const p = pendingCamDeltaRef.current;
      if (
        Math.abs(p.dAzimuth) < 1e-5 &&
        Math.abs(p.dPolar) < 1e-5 &&
        Math.abs(p.dZoom) < 1e-5 &&
        Math.abs(p.dPanX) < 1e-5 &&
        Math.abs(p.dPanY) < 1e-5
      ) {
        return;
      }
      lastCameraEmitMsRef.current = now;
      onRemoteCameraOrbit({ ...p });
      pendingCamDeltaRef.current = {
        dAzimuth: 0,
        dPolar: 0,
        dZoom: 0,
        dPanX: 0,
        dPanY: 0,
      };
    },
    [onRemoteCameraOrbit]
  );

  const triggerClick = useCallback(
    (button: 'left' | 'right') => {
      setClickPulse(button);
      window.setTimeout(() => setClickPulse(null), 220);
      onRemoteCursorClick(cursorRef.current.nx, cursorRef.current.ny, button);
    },
    [onRemoteCursorClick]
  );

  const handlePickItem = useCallback(
    (type: BlockType) => {
      onSelectBlockType(type);
      setRecentTypes((prev) => {
        const next = pushRecentGearType(prev, type);
        saveRecentGearTypes(next);
        return next;
      });
    },
    [onSelectBlockType]
  );

  const enterPlaceMode = useCallback(() => {
    if (eraserMode) onToggleEraser();
    if (selectMode) onToggleSelectMode();
  }, [eraserMode, selectMode, onToggleEraser, onToggleSelectMode]);

  // Real physical / Bluetooth keyboard support on Huawei
  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      const target = ev.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        if (ev.key === 'Escape') {
          target.blur();
        }
        return;
      }
      const key = ev.key.toLowerCase();
      if ((ev.ctrlKey || ev.metaKey) && key === 'z') {
        ev.preventDefault();
        if (ev.shiftKey) onRedo();
        else onUndo();
        return;
      }
      if ((ev.ctrlKey || ev.metaKey) && key === 'y') {
        ev.preventDefault();
        onRedo();
        return;
      }
      if ((ev.ctrlKey || ev.metaKey) && key === 'd') {
        ev.preventDefault();
        onDuplicateGroup();
        return;
      }
      if (key === '/') {
        ev.preventDefault();
        searchInputRef.current?.focus();
      } else if (key === 'escape') {
        enterPlaceMode();
        if (selectedBlockIds.length > 0) onDeselectAll();
      } else if (key === 'r') {
        onRotate45();
      } else if (key === 'f') {
        onCyclePitchFlip();
      } else if (key === 'v') {
        if (!ev.repeat && !selectHoldActiveRef.current) {
          wasSelectBeforeHoldRef.current = selectModeRef.current;
          selectHoldDidBrushRef.current = false;
          selectHoldActiveRef.current = true;
          setSelectHoldActive(true);
          if (!selectModeRef.current) {
            onToggleSelectMode();
          }
          onRemoteCursorMove(cursorRef.current.nx, cursorRef.current.ny, true, true);
        }
      } else if (key === 'x') {
        onToggleEraser();
      } else if (key === 'm') {
        onToggleMirrorBuild();
      } else if (key === 'g') {
        onToggleSmartSnap();
      } else if (key === 'l') {
        onToggleWorkLight();
      } else if (key === ' ') {
        ev.preventDefault();
        onTogglePower();
      } else if (key === 'enter') {
        ev.preventDefault();
        triggerClick('left');
      } else if (key === 'delete' || key === 'backspace') {
        ev.preventDefault();
        if (selectedBlockIds.length > 0) onDeleteSelected();
        else triggerClick('right');
      } else if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        onNudgeGroup(-0.5, 0, 0);
      } else if (ev.key === 'ArrowRight') {
        ev.preventDefault();
        onNudgeGroup(0.5, 0, 0);
      } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        if (ev.shiftKey) onNudgeGroup(0, 0.5, 0);
        else onNudgeGroup(0, 0, -0.5);
      } else if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        if (ev.shiftKey) onNudgeGroup(0, -0.5, 0);
        else onNudgeGroup(0, 0, 0.5);
      } else if (key === '1') {
        onSelectCameraPreset('front');
      } else if (key === '2') {
        onSelectCameraPreset('crowd');
      } else if (key === '3') {
        onSelectCameraPreset('dj');
      } else if (key === '4') {
        onSelectCameraPreset('top');
      }
    };
    const onKeyUp = (ev: KeyboardEvent) => {
      if (ev.key.toLowerCase() === 'v' && selectHoldActiveRef.current) {
        const didBrush = selectHoldDidBrushRef.current;
        const wasActive = wasSelectBeforeHoldRef.current;
        selectHoldActiveRef.current = false;
        setSelectHoldActive(false);
        if (wasActive && !didBrush && selectModeRef.current) {
          onToggleSelectMode();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    enterPlaceMode,
    onCyclePitchFlip,
    onDeleteSelected,
    onDeselectAll,
    onDuplicateGroup,
    onNudgeGroup,
    onRedo,
    onRemoteCursorMove,
    onRotate45,
    onSelectCameraPreset,
    onToggleEraser,
    onToggleMirrorBuild,
    onTogglePower,
    onToggleSelectMode,
    onToggleSmartSnap,
    onToggleWorkLight,
    onUndo,
    selectedBlockIds.length,
    triggerClick,
  ]);

  // Multi-touch handlers on Trackpad (targetTouches isolates pad touches from held Select/mouse buttons)
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const t = e.targetTouches;
    const st = touchStateRef.current;
    if (t.length === 1) {
      st.mode = 'one';
      st.startX = t[0].clientX;
      st.startY = t[0].clientY;
      st.lastX = t[0].clientX;
      st.lastY = t[0].clientY;
      st.startTime = performance.now();
      st.moved = false;
      setGestureLabel('cursor');
      if (isBrushSelecting()) {
        selectHoldDidBrushRef.current = true;
        onRemoteCursorMove(cursorRef.current.nx, cursorRef.current.ny, true, true);
      }
    } else if (t.length >= 2) {
      const dx = t[1].clientX - t[0].clientX;
      const dy = t[1].clientY - t[0].clientY;
      st.mode = 'two';
      st.moved = true;
      st.prevDist = Math.hypot(dx, dy);
      st.prevMidX = (t[0].clientX + t[1].clientX) / 2;
      st.prevMidY = (t[0].clientY + t[1].clientY) / 2;
      setGestureLabel('zoom_orbit');
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const pad = trackpadRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const t = e.targetTouches;
    const st = touchStateRef.current;

    if (t.length >= 2) {
      const dx = t[1].clientX - t[0].clientX;
      const dy = t[1].clientY - t[0].clientY;
      const nextDist = Math.hypot(dx, dy);
      const midX = (t[0].clientX + t[1].clientX) / 2;
      const midY = (t[0].clientY + t[1].clientY) / 2;

      if (st.mode !== 'two') {
        st.mode = 'two';
        st.prevDist = nextDist;
        st.prevMidX = midX;
        st.prevMidY = midY;
        st.moved = true;
        setGestureLabel('zoom_orbit');
        return;
      }

      const camDelta = computeTwoFingerCameraDelta({
        prevDistPx: st.prevDist,
        nextDistPx: nextDist,
        midDxPx: midX - st.prevMidX,
        midDyPx: midY - st.prevMidY,
        padWidthPx: rect.width,
        padHeightPx: rect.height,
        twoFingerMode,
      });

      st.prevDist = nextDist;
      st.prevMidX = midX;
      st.prevMidY = midY;

      pendingCamDeltaRef.current.dAzimuth += camDelta.dAzimuth;
      pendingCamDeltaRef.current.dPolar += camDelta.dPolar;
      pendingCamDeltaRef.current.dZoom += camDelta.dZoom;
      pendingCamDeltaRef.current.dPanX += camDelta.dPanX;
      pendingCamDeltaRef.current.dPanY += camDelta.dPanY;
      flushCameraDelta(false);
      return;
    }

    if (t.length === 1 && st.mode === 'one') {
      const cx = t[0].clientX;
      const cy = t[0].clientY;
      if (Math.hypot(cx - st.startX, cy - st.startY) > 6) {
        st.moved = true;
      }
      const dx = cx - st.lastX;
      const dy = cy - st.lastY;
      st.lastX = cx;
      st.lastY = cy;
      const next = applyTrackpadCursorDelta(
        cursorRef.current,
        dx,
        dy,
        rect.width,
        rect.height,
        sensitivity
      );
      emitCursorThrottled(next);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const st = touchStateRef.current;
    if (st.mode === 'two') {
      flushCameraDelta(true);
    } else if (st.mode === 'one' && !st.moved && performance.now() - st.startTime < 260) {
      if (isBrushSelecting()) {
        emitCursorThrottled(cursorRef.current, true);
      } else {
        triggerClick('left');
      }
    } else if (st.mode === 'one' && st.moved) {
      emitCursorThrottled(cursorRef.current, true);
    }

    if (e.targetTouches.length === 0) {
      st.mode = 'none';
      setGestureLabel('idle');
    } else if (e.targetTouches.length === 1) {
      // Transition cleanly back if user lifts one of two fingers
      st.mode = 'none';
      setGestureLabel('idle');
    }
  };

  // Mouse / pen fallback for non-touch pointers (browser QA or stylus)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerDragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      startTime: performance.now(),
      moved: false,
    };
    setGestureLabel('cursor');
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const op = pointerDragRef.current;
    if (!op || op.pointerId !== e.pointerId) return;
    const pad = trackpadRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    if (Math.hypot(e.clientX - op.startX, e.clientY - op.startY) > 5) {
      op.moved = true;
    }
    const dx = e.clientX - op.lastX;
    const dy = e.clientY - op.lastY;
    op.lastX = e.clientX;
    op.lastY = e.clientY;
    const next = applyTrackpadCursorDelta(
      cursorRef.current,
      dx,
      dy,
      rect.width,
      rect.height,
      sensitivity
    );
    emitCursorThrottled(next);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const op = pointerDragRef.current;
    pointerDragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setGestureLabel('idle');
    if (!op) return;
    if (!op.moved && performance.now() - op.startTime < 260) {
      triggerClick(e.button === 2 ? 'right' : 'left');
    } else {
      emitCursorThrottled(cursorRef.current, true);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    onRemoteCameraOrbit({
      dAzimuth: 0,
      dPolar: 0,
      dZoom: Math.max(-0.35, Math.min(0.35, e.deltaY * 0.0022)),
      dPanX: 0,
      dPanY: 0,
    });
  };

  const activeToolLabel = eraserMode
    ? 'Eraser'
    : selectMode
    ? `Select (${selectedBlockIds.length})`
    : activeItem.shortLabel;

  const hoveredBlock = useMemo(() => {
    if (!remoteHoverInfo?.hitBlockId) return null;
    return blocks.find((b) => b.id === remoteHoverInfo.hitBlockId) ?? null;
  }, [blocks, remoteHoverInfo?.hitBlockId]);

  const singleSelectedBlock = useMemo(() => {
    if (selectedBlockIds.length !== 1) return null;
    return blocks.find((b) => b.id === selectedBlockIds[0]) ?? null;
  }, [blocks, selectedBlockIds]);

  // Action target prioritizes activeAnchorBlock > single selected > hovered piece under cursor > last block
  const actionTargetBlock = useMemo(
    () => activeAnchorBlock ?? singleSelectedBlock ?? hoveredBlock ?? blocks[blocks.length - 1] ?? null,
    [activeAnchorBlock, singleSelectedBlock, hoveredBlock, blocks]
  );

  const actionTargetLabel = useMemo(() => {
    if (!actionTargetBlock) return null;
    return (
      CATALOG_ITEMS.find((i) => i.type === actionTargetBlock.type)?.shortLabel ??
      actionTargetBlock.type
    );
  }, [actionTargetBlock]);

  const targetSupportsRfx = actionTargetBlock
    ? isRfxConfigurableType(actionTargetBlock.type)
    : false;

  const degX = Math.round(((buildRotX * 180) / Math.PI) % 360);
  const degZ = Math.round(((buildRotZ * 180) / Math.PI) % 360);
  const hasCustom3dRot = Math.abs(degX) > 0 || Math.abs(degZ) > 0;

  useEffect(() => {
    if (!confirmClear) return;
    const id = window.setTimeout(() => setConfirmClear(false), 3200);
    return () => window.clearTimeout(id);
  }, [confirmClear]);

  return (
    <div
      data-testid="remote-trackpad-deck"
      className="w-full h-full flex flex-col bg-[#070b14] text-slate-100 select-none overflow-hidden"
    >
      <input
        ref={mediaInputRef}
        type="file"
        accept={LED_MEDIA_FILE_ACCEPT}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onUploadLedMedia(f);
          e.target.value = '';
        }}
        className="hidden"
        aria-label="Upload Video or Image for LED Screen"
      />
      {/* Top Compact Studio Bar */}
      <div className="shrink-0 h-10 px-2.5 border-b border-slate-800/90 bg-[#0b111f] flex items-center justify-between gap-2 overflow-x-auto console-scroll">
        <div className="flex items-center gap-1.5 min-w-0 shrink-0">
          <button
            type="button"
            onClick={onOpenHome}
            className="h-7 px-2 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center gap-1 text-[10.5px] font-display font-bold cursor-pointer whitespace-nowrap shrink-0"
            title="Home Dashboard"
          >
            <Home className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Home</span>
          </button>
          <button
            type="button"
            onClick={onOpenDualScreen}
            className="h-7 flex items-center gap-1.5 px-2 rounded-md bg-emerald-950/70 border border-emerald-500/40 text-[11px] font-display font-bold text-emerald-300 cursor-pointer whitespace-nowrap shrink-0"
            title="Dual-Screen Connection Settings"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>iPhone {dualRoomCode || '----'}</span>
          </button>
          <span className="text-[11px] font-mono-tabular text-slate-300 whitespace-nowrap shrink-0">
            {blocks.length} pcs · {activeToolLabel} · {degY}°
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {/* Camera quick presets */}
          <div className="flex items-center gap-0.5 bg-slate-950 border border-slate-800 rounded-md p-0.5">
            <Camera className="w-3 h-3 text-slate-400 mx-1" />
            {CAM_BUTTONS.map((cam) => (
              <button
                key={cam.id}
                type="button"
                onClick={() => onSelectCameraPreset(cam.id)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                  activeCamPreset === cam.id && !cinemaOrbit
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {cam.label}
              </button>
            ))}
            <button
              type="button"
              onClick={onToggleCinemaOrbit}
              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                cinemaOrbit ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              Orbit
            </button>
          </div>

          <button
            type="button"
            onClick={onTogglePower}
            className={`h-7 px-2 rounded-md border text-[10.5px] font-display font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
              masterPower
                ? 'bg-emerald-600 border-emerald-400 text-white'
                : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
            }`}
          >
            {masterPower ? <Zap className="w-3 h-3 fill-current" /> : <Power className="w-3 h-3" />}
            <span>{masterPower ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            data-testid="remote-3d-rot-btn"
            onClick={() => setRotModalOpen(true)}
            title="Smooth 3D Orientation (Pitch X, Yaw Y, Roll Z)"
            className={`h-7 px-2 rounded-md border text-[10.5px] font-mono-tabular font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
              rotModalOpen || hasCustom3dRot
                ? 'bg-fuchsia-600 border-fuchsia-400 text-white'
                : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
            }`}
          >
            <RotateCw className="w-3 h-3" />
            <span>3D {degX}/{degY}/{degZ}°</span>
          </button>

          <BuilderLayersPopover
            compact
            open={layersOpen}
            onToggleOpen={() => setLayersOpen((v) => !v)}
            mirrorBuild={mirrorBuild}
            onToggleMirrorBuild={onToggleMirrorBuild}
            gizmoEnabled={gizmoEnabled}
            onToggleGizmo={onToggleGizmo}
            layerVisibility={layerVisibility}
            layerLocks={layerLocks}
            layerCounts={layerCounts}
            onToggleLayerVisible={onToggleLayerVisible}
            onToggleLayerLock={onToggleLayerLock}
            onShowAllLayers={onShowAllLayers}
            customGlbAssets={customGlbAssets}
            activeGlbId={activeGlbId}
            onImportGlb={onImportGlb}
            onSelectGlbForPlace={onSelectGlbForPlace}
            customLogoName={customLogoName}
            onImportLogo={onImportLogo}
            onClearLogo={onClearLogo}
          />

          <button
            type="button"
            data-testid="remote-venue-btn"
            onClick={() => setVenueModalOpen(true)}
            title="Venue Floor, Sky & Atmosphere FX"
            className={`h-7 px-2 rounded-md border text-[10.5px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
              venueModalOpen || builderFloorMode === 'venue_floor'
                ? 'bg-sky-600 border-sky-400 text-white'
                : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
            }`}
          >
            <Globe className="w-3 h-3" />
            <span>Venue</span>
          </button>

          {onOpenTimeline && (
            <button
              type="button"
              onClick={onOpenTimeline}
              title="Timecode Show Sequencer"
              className="h-7 px-2 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10.5px] font-semibold text-cyan-200 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Clock className="w-3 h-3 text-cyan-400" />
              <span className="hidden sm:inline">Timecode</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (!confirmClear) {
                setConfirmClear(true);
                return;
              }
              setConfirmClear(false);
              onClearAll();
            }}
            disabled={blocks.length === 0}
            title="Clear Stage (Tap twice to confirm)"
            className={`h-7 px-2 rounded-md border text-[10.5px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-35 ${
              confirmClear
                ? 'bg-rose-600 border-rose-400 text-white animate-pulse'
                : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-rose-300'
            }`}
          >
            <Trash2 className="w-3 h-3" />
            <span>{confirmClear ? 'Clear?' : 'Clear'}</span>
          </button>

          <button
            type="button"
            onClick={onSwitchToBlueprint}
            className="h-7 px-2 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10.5px] font-semibold text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            title="Switch to 2D Top-Down Blueprint Pad"
          >
            <MapIcon className="w-3 h-3 text-sky-400" />
            <span>2D Map</span>
          </button>

          <button
            type="button"
            onClick={onSwitchTo3dPeek}
            className="h-7 px-2 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10.5px] font-semibold text-sky-300 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            title="Local 3D Peek"
          >
            <Eye className="w-3 h-3" />
            <span>3D</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeMode('console')}
            className="h-7 px-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10.5px] font-display font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            Live
          </button>
        </div>
      </div>

      {/* Landscape Split Workstation: Left = All Components & Env | Right = PC Trackpad + Keyboard */}
      <div className="flex-1 min-h-0 flex flex-col min-[560px]:flex-row overflow-hidden">
        {/* LEFT PANE: ALL DESIGN & BUILDING COMPONENTS */}
        <section
          aria-label="Design and Building Components"
          className="h-[46%] min-[560px]:h-full min-[560px]:w-[46%] border-b min-[560px]:border-b-0 min-[560px]:border-r border-slate-800/90 bg-[#0a0f1c] flex flex-col min-h-0"
        >
          {/* Search + Quick Sets/Save/Load */}
          <div className="shrink-0 p-1.5 border-b border-slate-800/80 flex items-center gap-1.5">
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search gear (EN / AR)..."
                aria-label="Search building components"
                className="w-full h-7 pl-7 pr-6 rounded-md bg-slate-900 border border-slate-700/90 text-[11px] text-slate-100 placeholder:text-slate-500 outline-none focus:border-cyan-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenStageSets}
              className="h-7 px-2 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10.5px] font-semibold text-cyan-300 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3 h-3" />
              <span>Sets</span>
            </button>
            <button
              type="button"
              onClick={onSaveStage}
              aria-label="Save Stage"
              className="h-7 w-7 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onLoadStage}
              aria-label="Load Stage"
              className="h-7 w-7 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
            >
              <FolderOpen className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Quick Filters & Categories */}
          <div className="shrink-0 px-1.5 py-1 border-b border-slate-800/70 flex items-center gap-1 overflow-x-auto console-scroll">
            {(['all', 'essentials', 'recent'] as CatalogQuickFilter[]).map((qf) => (
              <button
                key={qf}
                type="button"
                onClick={() => setQuickFilter(qf)}
                className={`px-2 py-0.5 rounded text-[10px] font-semibold capitalize cursor-pointer whitespace-nowrap shrink-0 ${
                  quickFilter === qf
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                {qf}
              </button>
            ))}
            <span className="text-slate-700 px-0.5" aria-hidden="true">
              |
            </span>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setActiveCategory(cat);
                  setQuickFilter('all');
                }}
                className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                  activeCategory === cat && quickFilter === 'all'
                    ? 'bg-cyan-600 text-white'
                    : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Component Grid with 3D Thumbnails */}
          <div className="flex-1 min-h-0 overflow-y-auto console-scroll p-1.5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 content-start">
            {filteredItems.map((item) => {
              const isSelected = selectedBlockType === item.type && !eraserMode && !selectMode;
              const colors = getRemoteCategoryColors(item.type);
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => handlePickItem(item.type)}
                  className={`min-h-[78px] p-1.5 rounded-lg border text-left flex flex-col justify-between gap-1 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-cyan-950/85 border-cyan-400 shadow-[0_0_0_1px_rgba(34,211,238,0.5)]'
                      : 'bg-slate-900/90 hover:bg-slate-800/95 border-slate-800'
                  }`}
                >
                  <RemoteCatalogThumb
                    type={item.type}
                    label={item.shortLabel}
                    stageConfig={item.type === 'stage_block' ? stageConfig : undefined}
                    ledConfig={item.type === 'led_wall' ? ledConfig : undefined}
                    trussConfig={isTrussType(item.type) ? trussConfig : undefined}
                    accentColor={colors.stroke}
                    badge={item.badge || item.category.split(' ')[0]}
                  />
                  <div className="text-[10.5px] font-display font-bold text-slate-100 truncate w-full px-0.5">
                    {item.shortLabel}
                  </div>
                </button>
              );
            })}
            {filteredItems.length === 0 && (
              <div className="col-span-full py-6 text-center text-xs text-slate-400">
                No matching components
              </div>
            )}
          </div>

          {/* Contextual Piece Options + Environment Strip */}
          <div className="shrink-0 px-1.5 py-1 border-t border-slate-800/80 bg-[#080d18] flex items-center justify-between gap-1.5 overflow-x-auto console-scroll">
            {selectedBlockType === 'stage_block' && (
              <div className="flex items-center gap-1 shrink-0">
                {STAGE_SHAPES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onChangeStageConfig({ ...stageConfig, shape: s.id })}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                      stageConfig.shape === s.id
                        ? 'bg-cyan-600 text-white'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
                {WIDTH_SCALES.map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => onChangeStageConfig({ ...stageConfig, scaleW: w })}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono-tabular cursor-pointer ${
                      stageConfig.scaleW === w
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {w}x
                  </button>
                ))}
                {HEIGHT_SCALES.map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => onChangeStageConfig({ ...stageConfig, scaleH: h })}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono-tabular cursor-pointer ${
                      stageConfig.scaleH === h
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    H{h}
                  </button>
                ))}
              </div>
            )}

            {isAnyLedWallType(selectedBlockType) && (
              <div className="flex items-center gap-1 shrink-0 text-[10px] font-mono-tabular">
                <span className="text-slate-400">LED</span>
                {selectedBlockType === 'led_wall' && (
                  <>
                    {[1, 2, 4, 6].map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => onChangeLedConfig({ width: w as LedWallConfig['width'] })}
                        className={`px-1.5 py-0.5 rounded cursor-pointer ${
                          ledConfig.width === w ? 'bg-cyan-600 text-white' : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        W{w}
                      </button>
                    ))}
                    {[1, 2, 3, 4].map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => onChangeLedConfig({ height: h as LedWallConfig['height'] })}
                        className={`px-1.5 py-0.5 rounded cursor-pointer ${
                          ledConfig.height === h
                            ? 'bg-sky-600 text-white'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        H{h}
                      </button>
                    ))}
                  </>
                )}
                <button
                  type="button"
                  onClick={() => mediaInputRef.current?.click()}
                  disabled={Boolean(ledMediaState.loading)}
                  className="px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-display font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Upload className="w-2.5 h-2.5" />
                  <span>{ledMediaState.loading ? 'Load…' : 'Media'}</span>
                </button>
                {ledMediaState.kind !== 'none' && (
                  <>
                    <button
                      type="button"
                      onClick={() => onChangeLedConfig({ useMedia: !ledConfig.useMedia })}
                      className={`px-1.5 py-0.5 rounded font-display font-bold inline-flex items-center gap-1 cursor-pointer ${
                        ledConfig.useMedia
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      <Film className="w-2.5 h-2.5" />
                      <span>{ledConfig.useMedia ? 'Video' : 'Shader'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onClearLedMedia}
                      className="px-1.5 py-0.5 rounded bg-rose-900/70 hover:bg-rose-800 text-rose-200 cursor-pointer"
                    >
                      Clear
                    </button>
                  </>
                )}
              </div>
            )}

            {selectedBlockType === 'truss_horizontal' && (
              <div className="flex items-center gap-1 shrink-0 text-[10px] font-mono-tabular">
                <span className="text-slate-400">Span</span>
                {TRUSS_SPANS.map((len) => (
                  <button
                    key={len}
                    type="button"
                    onClick={() => onChangeTrussConfig({ ...trussConfig, spanLength: len })}
                    className={`px-1.5 py-0.5 rounded cursor-pointer ${
                      trussConfig.spanLength === len
                        ? 'bg-cyan-600 text-white'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {len}m
                  </button>
                ))}
              </div>
            )}

            {(selectedBlockType === 'truss_gable' || selectedBlockType === 'truss_pyramid_roof') && (
              <button
                type="button"
                onClick={() =>
                  onChangeTrussConfig({ ...trussConfig, whiteCanopy: !trussConfig.whiteCanopy })
                }
                className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                  trussConfig.whiteCanopy
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                Canopy {trussConfig.whiteCanopy ? 'ON' : 'OFF'}
              </button>
            )}

            {(isCrowdBlockType(selectedBlockType) ||
              selectedBlockType === 'mojo_barrier' ||
              selectedBlockType === 'foh_booth') && (
              <div className="flex items-center gap-1 shrink-0 text-[10px]">
                <button
                  type="button"
                  onClick={onFillArenaCrowd}
                  className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-display font-bold cursor-pointer whitespace-nowrap"
                >
                  Fill Crowd
                </button>
                <button
                  type="button"
                  onClick={onClearCrowd}
                  disabled={crowdCount === 0}
                  className="px-2 py-0.5 rounded bg-rose-900/70 hover:bg-rose-800 disabled:opacity-40 text-rose-200 font-semibold cursor-pointer whitespace-nowrap"
                >
                  Clear Crowd
                </button>
              </div>
            )}

            <div className="flex items-center gap-1 ml-auto shrink-0">
              <button
                type="button"
                onClick={onToggleBuilderFloorMode}
                className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer whitespace-nowrap inline-flex items-center gap-1 ${
                  builderFloorMode === 'venue_floor'
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                <Grid3x3 className="w-3 h-3" />
                <span>{builderFloorMode === 'venue_floor' ? 'Venue Floor' : 'CAD Grid'}</span>
              </button>
              <button
                type="button"
                onClick={onToggleCadOutlines}
                className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer whitespace-nowrap ${
                  cadOutlinesEnabled ? 'bg-cyan-700 text-white' : 'bg-slate-800 text-slate-400'
                }`}
              >
                Outlines
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT PANE: ACTIVE PIECE (+*| / RFX / INSTANT FX) + PRECISION PC TRACKPAD + KEYBOARD */}
        <section
          aria-label="PC Trackpad and Builder Keyboard"
          className="h-[54%] min-[560px]:h-full min-[560px]:w-[54%] flex flex-col min-h-0 p-1.5 gap-1.5 bg-[#070b14]"
        >
          {/* Active Piece +*| Array Stack, RFX Instant FX & Quick Live FX Bar */}
          <div
            data-testid="remote-active-piece-bar"
            className="shrink-0 px-2 py-1 rounded-xl bg-[#0b1222] border border-slate-800 flex items-center justify-between gap-1.5 overflow-x-auto console-scroll"
          >
            <div className="flex items-center gap-1.5 min-w-0 shrink-0">
              {actionTargetBlock ? (
                <>
                  <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] font-display font-bold text-cyan-200 max-w-[110px] truncate">
                    {actionTargetLabel}
                  </span>
                  {hoveredBlock && hoveredBlock.id !== activeAnchorBlock?.id && (
                    <button
                      type="button"
                      onClick={() => onSelectAnchorBlock(hoveredBlock.id)}
                      className="h-6 px-1.5 rounded bg-cyan-950 hover:bg-cyan-900 border border-cyan-500/40 text-[9.5px] font-semibold text-cyan-200 cursor-pointer whitespace-nowrap"
                      title="Lock hovered piece as active target"
                    >
                      Pick Hit
                    </button>
                  )}
                </>
              ) : (
                <span className="text-[10px] text-slate-400 font-medium whitespace-nowrap">
                  Place or tap piece for +*| / RFX
                </span>
              )}
              {remoteHoverInfo?.coords && (
                <span className="hidden sm:inline-flex items-center gap-1 text-[9.5px] font-mono-tabular text-slate-400 whitespace-nowrap">
                  {remoteHoverInfo.snapLocked && (
                    <span className="px-1 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                      SNAP
                    </span>
                  )}
                  <span>
                    {remoteHoverInfo.coords[0].toFixed(1)},{remoteHoverInfo.coords[1].toFixed(1)},
                    {remoteHoverInfo.coords[2].toFixed(1)}
                  </span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {actionTargetBlock && (
                <button
                  type="button"
                  data-testid="remote-array-btn"
                  onClick={() => {
                    onSelectAnchorBlock(actionTargetBlock.id);
                    setArrayOpen(true);
                  }}
                  title="One-Click Stack & Repeat Array (+*|)"
                  className="h-6 px-2 rounded-lg bg-sky-600 hover:bg-sky-500 border border-sky-400 text-[10.5px] font-mono-tabular font-bold text-white flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Layers className="w-3 h-3 shrink-0" />
                  <span>+*|</span>
                </button>
              )}

              {actionTargetBlock && targetSupportsRfx && (
                <button
                  type="button"
                  data-testid="remote-rfx-btn"
                  onClick={() => {
                    onSelectAnchorBlock(actionTargetBlock.id);
                    onToggleRfx(actionTargetBlock.id);
                  }}
                  aria-pressed={rfxWindowOpen}
                  title="Open Instant Per-Piece FX Controls (RFX)"
                  className={`h-6 px-2 rounded-lg border text-[10.5px] font-display font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    rfxWindowOpen
                      ? 'bg-violet-600 border-violet-300 text-white shadow-sm'
                      : 'bg-violet-950/80 hover:bg-violet-900 border-violet-400/50 text-violet-200'
                  }`}
                >
                  <Sliders className="w-3 h-3 shrink-0" />
                  <span>RFX</span>
                </button>
              )}

              <button
                type="button"
                data-testid="remote-quick-fx-btn"
                onClick={() => setQuickFxOpen(true)}
                title="Instant Live Stage FX (Fireworks, Strobe, Flames, Cryo, Blinder)"
                className={`h-6 px-2 rounded-lg border text-[10.5px] font-display font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  quickFxOpen
                    ? 'bg-amber-500 border-amber-300 text-slate-950'
                    : 'bg-amber-500/20 hover:bg-amber-500/35 border-amber-400/50 text-amber-200'
                }`}
              >
                <Zap className="w-3 h-3 shrink-0" />
                <span>FX</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onChangeConsole({
                    masterPower: true,
                    fireworksSeq: (consoleState.fireworksSeq ?? 0) + 1,
                  })
                }
                title="Fireworks Salvo"
                className="h-6 px-1.5 rounded-lg bg-fuchsia-600/80 hover:bg-fuchsia-500 border border-fuchsia-400/50 text-[10px] font-display font-bold text-white flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3 h-3" />
                <span className="hidden sm:inline">Pyro</span>
              </button>
            </div>
          </div>
          {/* Precision Multi-Touch Trackpad */}
          <div className="flex-1 min-h-[110px] flex flex-col gap-1">
            <div
              ref={trackpadRef}
              data-testid="remote-pc-trackpad"
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onTouchCancel={handleTouchEnd}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onWheel={handleWheel}
              onContextMenu={(e) => e.preventDefault()}
              className="relative flex-1 min-h-0 rounded-xl bg-gradient-to-br from-[#0e1628] to-[#0a101e] border border-slate-700/90 shadow-inner overflow-hidden touch-none cursor-crosshair"
            >
              {/* Subtle precision grid lines */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(56,189,248,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.22) 1px, transparent 1px)',
                  backgroundSize: '28px 28px',
                }}
              />

              {/* Mirror of cursor position on pad */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 transition-[left,top] duration-75"
                style={{
                  left: `${cursor.nx * 100}%`,
                  top: `${cursor.ny * 100}%`,
                }}
              >
                <div
                  className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                    clickPulse
                      ? 'scale-125 border-white bg-cyan-400/35'
                      : 'border-cyan-400/75 bg-cyan-400/10'
                  } transition-transform duration-100`}
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-cyan-300" />
                </div>
              </div>

              {/* Top-left Trackpad guidance */}
              <div className="pointer-events-none absolute top-2 left-2.5 right-2.5 flex items-center justify-between gap-2 text-[10px]">
                <span className="font-display font-semibold text-slate-300 flex items-center gap-1.5">
                  <MousePointer2
                    className={`w-3 h-3 ${selectHoldActive ? 'text-sky-300' : 'text-cyan-400'}`}
                  />
                  <span className={selectHoldActive ? 'text-sky-200 font-bold' : undefined}>
                    {selectHoldActive
                      ? 'Hold Select: Swipe Trackpad to Pick'
                      : gestureLabel === 'zoom_orbit'
                      ? '2-Finger Zoom & Orbit'
                      : gestureLabel === 'cursor'
                      ? 'Moving iPhone Cursor'
                      : '1F Move & Tap · 2F Pinch Zoom & Orbit'}
                  </span>
                </span>
                <span className="font-mono-tabular text-cyan-300/90">
                  {Math.round(cursor.nx * 100)}% , {Math.round(cursor.ny * 100)}%
                </span>
              </div>
            </div>

            {/* Physical Mouse Buttons + Trackpad Options Row */}
            <div className="shrink-0 flex items-center gap-1">
              <button
                type="button"
                onPointerDown={() => {
                  leftHoldBrushRef.current = true;
                  if (selectModeRef.current) {
                    setSelectHoldActive(true);
                    onRemoteCursorMove(cursorRef.current.nx, cursorRef.current.ny, true, true);
                  }
                }}
                onPointerUp={() => {
                  const brushed = selectHoldDidBrushRef.current && selectModeRef.current;
                  leftHoldBrushRef.current = false;
                  if (!selectHoldActiveRef.current) {
                    setSelectHoldActive(false);
                  }
                  if (!brushed) {
                    triggerClick('left');
                  }
                  selectHoldDidBrushRef.current = false;
                }}
                onPointerCancel={() => {
                  leftHoldBrushRef.current = false;
                  if (!selectHoldActiveRef.current) setSelectHoldActive(false);
                  selectHoldDidBrushRef.current = false;
                }}
                className={`flex-1 h-8 rounded-lg border text-[11px] font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors touch-none ${
                  clickPulse === 'left'
                    ? 'bg-cyan-400 border-cyan-200 text-slate-950'
                    : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-100'
                }`}
              >
                <Crosshair className="w-3.5 h-3.5 text-cyan-400" />
                <span>Left Click ({eraserMode ? 'Erase' : selectMode ? 'Select' : 'Place'})</span>
              </button>

              <button
                type="button"
                onClick={() => triggerClick('right')}
                className={`h-8 px-3 rounded-lg border text-[11px] font-display font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  clickPulse === 'right'
                    ? 'bg-rose-500 border-rose-300 text-white'
                    : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-rose-300'
                }`}
                title="Delete hovered block"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Right Click</span>
              </button>

              <button
                type="button"
                onClick={() => setTwoFingerMode((m) => (m === 'orbit' ? 'pan' : 'orbit'))}
                className={`h-8 px-2 rounded-lg border text-[10px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                  twoFingerMode === 'pan'
                    ? 'bg-sky-600 border-sky-400 text-white'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
                title="2-finger drag action (Pinch always zooms)"
              >
                <ZoomIn className="w-3 h-3 text-cyan-400" />
                <span>2F: {twoFingerMode === 'orbit' ? 'Orbit' : 'Pan'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setSensitivity((s) => (s === 1 ? 1.4 : s === 1.4 ? 1.9 : 1))
                }
                className="h-8 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-mono-tabular text-slate-300 cursor-pointer whitespace-nowrap shrink-0"
                title="Trackpad Cursor Speed"
              >
                {sensitivity}x
              </button>

              <button
                type="button"
                onClick={() => emitCursorThrottled({ nx: 0.5, ny: 0.5 }, true)}
                className="h-8 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-semibold text-slate-300 cursor-pointer whitespace-nowrap shrink-0"
                title="Center cursor on iPhone"
              >
                Center
              </button>
            </div>
          </div>

          {/* Tactile PC Builder Keyboard / Shortcut Deck */}
          <div
            aria-label="PC Builder Shortcut Keyboard"
            className="shrink-0 rounded-xl bg-[#0b111f] border border-slate-800 p-1.5 flex flex-col gap-1"
          >
            {/* Row 1: Modes & Transform Keycaps */}
            <div className="grid grid-cols-8 gap-1">
              <KeyCap
                kbd="ESC"
                label="Place"
                active={!eraserMode && !selectMode}
                onClick={enterPlaceMode}
              />
              <KeyCap
                kbd="V"
                label={selectHoldActive ? 'Hold' : 'Select'}
                active={selectMode || selectHoldActive}
                accent="sky"
                icon={<MousePointer className="w-3 h-3" />}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  wasSelectBeforeHoldRef.current = selectModeRef.current;
                  selectHoldDidBrushRef.current = false;
                  selectHoldActiveRef.current = true;
                  setSelectHoldActive(true);
                  if (!selectModeRef.current) {
                    onToggleSelectMode();
                  }
                  onRemoteCursorMove(cursorRef.current.nx, cursorRef.current.ny, true, true);
                }}
                onPointerUp={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                  const didBrush = selectHoldDidBrushRef.current;
                  const wasActive = wasSelectBeforeHoldRef.current;
                  selectHoldActiveRef.current = false;
                  setSelectHoldActive(false);
                  if (wasActive && !didBrush && selectModeRef.current) {
                    onToggleSelectMode();
                  }
                }}
                onPointerCancel={() => {
                  selectHoldActiveRef.current = false;
                  setSelectHoldActive(false);
                }}
              />
              <KeyCap
                kbd="X"
                label="Erase"
                active={eraserMode}
                accent="rose"
                icon={<Eraser className="w-3 h-3" />}
                onClick={onToggleEraser}
              />
              <KeyCap
                kbd="R"
                label="Rot 45°"
                icon={<RotateCw className="w-3 h-3" />}
                onClick={onRotate45}
              />
              <KeyCap
                kbd="F"
                label="Flip"
                icon={<FlipVertical className="w-3 h-3" />}
                onClick={onCyclePitchFlip}
              />
              <KeyCap
                kbd="M"
                label="Mirror"
                active={mirrorBuild}
                accent="cyan"
                onClick={onToggleMirrorBuild}
              />
              <KeyCap
                kbd="G"
                label="Snap"
                active={smartSnapEnabled}
                accent="emerald"
                icon={<Magnet className="w-3 h-3" />}
                onClick={onToggleSmartSnap}
              />
              <KeyCap
                kbd="L"
                label="Light"
                active={workLightEnabled}
                accent="amber"
                icon={<Lightbulb className="w-3 h-3" />}
                onClick={onToggleWorkLight}
              />
            </div>

            {/* Row 2: Edit Actions + Nudge Arrows */}
            <div className="grid grid-cols-10 gap-1">
              <KeyCap
                kbd="Z"
                label="Undo"
                disabled={!canUndo}
                icon={<Undo2 className="w-3 h-3" />}
                onClick={onUndo}
              />
              <KeyCap
                kbd="Y"
                label="Redo"
                disabled={!canRedo}
                icon={<Redo2 className="w-3 h-3" />}
                onClick={onRedo}
              />
              <KeyCap
                kbd="D"
                label="Dup"
                disabled={selectedBlockIds.length === 0}
                icon={<Copy className="w-3 h-3" />}
                onClick={onDuplicateGroup}
              />
              <KeyCap
                kbd="DEL"
                label="Del"
                accent="rose"
                disabled={selectedBlockIds.length === 0}
                icon={<Trash2 className="w-3 h-3" />}
                onClick={onDeleteSelected}
              />
              <KeyCap
                kbd="A"
                label={selectedBlockIds.length > 0 ? 'None' : 'All'}
                icon={<Layers className="w-3 h-3" />}
                onClick={selectedBlockIds.length > 0 ? onDeselectAll : onSelectAll}
              />
              <KeyCap
                kbd="←"
                label="X-"
                disabled={selectedBlockIds.length === 0}
                icon={<ArrowLeft className="w-3 h-3" />}
                onClick={() => onNudgeGroup(-0.5, 0, 0)}
              />
              <KeyCap
                kbd="↑"
                label="Z-"
                disabled={selectedBlockIds.length === 0}
                icon={<ArrowUp className="w-3 h-3" />}
                onClick={() => onNudgeGroup(0, 0, -0.5)}
              />
              <KeyCap
                kbd="↓"
                label="Z+"
                disabled={selectedBlockIds.length === 0}
                icon={<ArrowDown className="w-3 h-3" />}
                onClick={() => onNudgeGroup(0, 0, 0.5)}
              />
              <KeyCap
                kbd="→"
                label="X+"
                disabled={selectedBlockIds.length === 0}
                icon={<ArrowRight className="w-3 h-3" />}
                onClick={() => onNudgeGroup(0.5, 0, 0)}
              />
              <KeyCap
                kbd="Y±"
                label="Lift"
                disabled={selectedBlockIds.length === 0}
                icon={<Move className="w-3 h-3" />}
                onClick={() => onNudgeGroup(0, 0.5, 0)}
              />
            </div>
            {selectedBlockIds.length > 0 && (
              <div className="flex items-center gap-1 pt-0.5">
                <button
                  type="button"
                  onClick={onRotateGroup90}
                  className="h-6 px-2 rounded bg-sky-900/70 hover:bg-sky-800 border border-sky-500/40 text-[9.5px] font-display font-bold text-sky-200 flex items-center gap-1 cursor-pointer"
                >
                  <RotateCw className="w-2.5 h-2.5" />
                  <span>Rot Group 90°</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNudgeGroup(0, -0.5, 0)}
                  className="h-6 px-2 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[9.5px] font-mono-tabular font-bold text-slate-200 cursor-pointer"
                >
                  Y -0.5m
                </button>
                <button
                  type="button"
                  onClick={() => setRotModalOpen(true)}
                  className="h-6 px-2 rounded bg-fuchsia-950/70 hover:bg-fuchsia-900 border border-fuchsia-500/40 text-[9.5px] font-display font-bold text-fuchsia-200 cursor-pointer"
                >
                  3D Axis ±15°
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Remote Modals / Popovers for +*|, Smooth 3D Angles, Instant FX, and Venue Atmosphere */}
      <RemoteArrayRepeatPopover
        open={arrayOpen}
        targetBlock={actionTargetBlock}
        onClose={() => setArrayOpen(false)}
        onApplyArrayRepeat={onApplyArrayRepeat}
      />

      <RemoteSmooth3dRotPopover
        open={rotModalOpen}
        buildRotX={buildRotX}
        buildRotY={buildRotY}
        buildRotZ={buildRotZ}
        selectedCount={selectedBlockIds.length}
        onClose={() => setRotModalOpen(false)}
        onSetBuildRotation={onSetBuildRotation}
        onRotateGroup90={onRotateGroup90}
        onRotateSelectedAxis={onRotateSelectedAxis}
      />

      <RemoteQuickFxPopover
        open={quickFxOpen}
        consoleState={consoleState}
        workLightEnabled={workLightEnabled}
        onClose={() => setQuickFxOpen(false)}
        onTogglePower={onTogglePower}
        onToggleWorkLight={onToggleWorkLight}
        onChangeConsole={onChangeConsole}
      />

      <RemoteVenueAtmosphereModal
        open={venueModalOpen}
        builderFloorMode={builderFloorMode}
        cadOutlinesEnabled={cadOutlinesEnabled}
        floorPreset={consoleState.floorPreset ?? 'arena_marley'}
        skyMood={consoleState.skyMood ?? 'night'}
        venueSurrounding={consoleState.venueSurrounding ?? 'none'}
        timeOfDay={consoleState.timeOfDay ?? 1}
        autoSunsetCycle={Boolean(consoleState.autoSunsetCycle)}
        wristbandMode={consoleState.wristbandMode ?? 'off'}
        goboPattern={consoleState.goboPattern ?? 'none'}
        waterfallPyroActive={Boolean(consoleState.waterfallPyroActive)}
        arenaBalloonsActive={Boolean(consoleState.arenaBalloonsActive)}
        kineticWaveActive={Boolean(consoleState.kineticWaveActive)}
        projectionMapping={Boolean(consoleState.projectionMapping)}
        multiCamAuto={Boolean(consoleState.multiCamAuto)}
        fpvDroneCam={Boolean(consoleState.fpvDroneCam)}
        spatialAudioEnabled={Boolean(consoleState.spatialAudioEnabled)}
        shareCopied={shareCopied}
        onClose={() => setVenueModalOpen(false)}
        onToggleBuilderFloorMode={onToggleBuilderFloorMode}
        onToggleCadOutlines={onToggleCadOutlines}
        onApplyStageLabLook={onApplyStageLabLook}
        onChangeFloorPreset={onChangeFloorPreset}
        onChangeSkyMood={onChangeSkyMood}
        onPatchAtmosphere={onChangeConsole}
        onTriggerStreamers={() =>
          onChangeConsole({
            streamersSeq: (consoleState.streamersSeq ?? 0) + 1,
          })
        }
        onShareStageLink={onShareStageLink}
      />
    </div>
  );
};

interface RemoteCatalogThumbProps {
  type: BlockType;
  label: string;
  stageConfig?: StageBlockConfig;
  ledConfig?: LedWallConfig;
  trussConfig?: TrussConfig;
  accentColor: string;
  badge: string;
}

const RemoteCatalogThumb: React.FC<RemoteCatalogThumbProps> = ({
  type,
  label,
  stageConfig,
  ledConfig,
  trussConfig,
  accentColor,
  badge,
}) => {
  const thumbUrl = useCatalogThumbnail(type, stageConfig, ledConfig, trussConfig);
  return (
    <div className="relative w-full h-11 rounded-md bg-[#f1f5f9] border border-slate-300/75 overflow-hidden flex items-center justify-center">
      {thumbUrl ? (
        <img
          src={thumbUrl}
          alt={label}
          draggable={false}
          className="w-full h-full object-contain pointer-events-none select-none"
        />
      ) : (
        <div
          className="w-5 h-5 rounded-md opacity-80 border border-slate-400/50"
          style={{ backgroundColor: accentColor }}
        />
      )}
      <span className="pointer-events-none absolute top-0.5 right-0.5 px-1 rounded bg-slate-900/75 text-[8px] font-mono-tabular font-bold text-slate-200 leading-tight">
        {badge}
      </span>
    </div>
  );
};

interface KeyCapProps {
  kbd: string;
  label: string;
  active?: boolean;
  disabled?: boolean;
  accent?: 'cyan' | 'sky' | 'rose' | 'emerald' | 'amber';
  icon?: React.ReactNode;
  onClick?: () => void;
  onPointerDown?: React.PointerEventHandler<HTMLButtonElement>;
  onPointerUp?: React.PointerEventHandler<HTMLButtonElement>;
  onPointerCancel?: React.PointerEventHandler<HTMLButtonElement>;
}

const ACCENT_MAP: Record<NonNullable<KeyCapProps['accent']>, string> = {
  cyan: 'bg-cyan-600/90 border-cyan-400 text-white',
  sky: 'bg-sky-600/90 border-sky-400 text-white',
  rose: 'bg-rose-600/90 border-rose-400 text-white',
  emerald: 'bg-emerald-600/90 border-emerald-400 text-white',
  amber: 'bg-amber-500 border-amber-300 text-slate-950',
};

const KeyCap: React.FC<KeyCapProps> = ({
  kbd,
  label,
  active = false,
  disabled = false,
  accent = 'cyan',
  icon,
  onClick,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
}) => {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      className={`min-h-[38px] px-1 py-0.5 rounded-md border flex flex-col items-center justify-center gap-0.5 transition-transform active:scale-95 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed touch-none select-none ${
        active
          ? ACCENT_MAP[accent]
          : 'bg-slate-900 hover:bg-slate-800 border-slate-700/90 text-slate-200 shadow-[0_2px_0_0_rgba(2,6,23,0.9)]'
      }`}
    >
      <div className="flex items-center gap-0.5">
        {icon}
        <span className="text-[9px] font-mono-tabular font-bold opacity-75">{kbd}</span>
      </div>
      <span className="text-[9.5px] font-display font-semibold leading-none whitespace-nowrap">
        {label}
      </span>
    </button>
  );
};
