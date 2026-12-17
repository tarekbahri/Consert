export interface NormalizedCursor {
  nx: number;
  ny: number;
}

export interface RemoteCameraDelta {
  dAzimuth: number;
  dPolar: number;
  dZoom: number;
  dPanX: number;
  dPanY: number;
}

export function clampNormalizedCoord(value: number): number {
  if (!Number.isFinite(value)) return 0.5;
  return Math.max(0.01, Math.min(0.99, value));
}

export function applyTrackpadCursorDelta(
  current: NormalizedCursor,
  dxPx: number,
  dyPx: number,
  padWidthPx: number,
  padHeightPx: number,
  sensitivity = 1.35
): NormalizedCursor {
  const safeW = Math.max(120, padWidthPx);
  const safeH = Math.max(120, padHeightPx);
  const dnx = (dxPx / safeW) * sensitivity;
  const dny = (dyPx / safeH) * sensitivity;
  return {
    nx: clampNormalizedCoord(current.nx + dnx),
    ny: clampNormalizedCoord(current.ny + dny),
  };
}

export function computeTwoFingerCameraDelta(params: {
  prevDistPx: number;
  nextDistPx: number;
  midDxPx: number;
  midDyPx: number;
  padWidthPx: number;
  padHeightPx: number;
  twoFingerMode?: 'orbit' | 'pan';
  zoomSensitivity?: number;
  orbitSensitivity?: number;
}): RemoteCameraDelta {
  const {
    prevDistPx,
    nextDistPx,
    midDxPx,
    midDyPx,
    padWidthPx,
    padHeightPx,
    twoFingerMode = 'orbit',
    zoomSensitivity = 1.25,
    orbitSensitivity = 1.45,
  } = params;

  const safeW = Math.max(120, padWidthPx);
  const safeH = Math.max(120, padHeightPx);

  let dZoom = 0;
  if (prevDistPx > 8 && nextDistPx > 8) {
    const ratio = nextDistPx / prevDistPx;
    const clampedRatio = Math.max(0.5, Math.min(2.0, ratio));
    dZoom = -Math.log(clampedRatio) * zoomSensitivity;
  }

  if (twoFingerMode === 'pan') {
    return {
      dAzimuth: 0,
      dPolar: 0,
      dZoom,
      dPanX: -(midDxPx / safeW) * 1.4,
      dPanY: (midDyPx / safeH) * 1.4,
    };
  }

  return {
    dAzimuth: (midDxPx / safeW) * Math.PI * orbitSensitivity,
    dPolar: (midDyPx / safeH) * Math.PI * (orbitSensitivity * 0.68),
    dZoom,
    dPanX: 0,
    dPanY: 0,
  };
}
