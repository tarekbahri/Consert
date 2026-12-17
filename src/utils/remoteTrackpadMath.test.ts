import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyTrackpadCursorDelta,
  clampNormalizedCoord,
  computeTwoFingerCameraDelta,
} from './remoteTrackpadMath';
import {
  computeRepeatedBlockPlacements,
  getDefaultRepeatDirection,
} from '../stage/builderArrayTools';
import { isRfxConfigurableType } from '../stage/fxSetupHelpers';
import type { DualSyncMessage } from '../sync/DualScreenPeer';
import type { VoxelBlock } from '../types/stage';

test('clamps normalized coordinates safely inside viewport bounds', () => {
  assert.equal(clampNormalizedCoord(-0.5), 0.01);
  assert.equal(clampNormalizedCoord(1.8), 0.99);
  assert.equal(clampNormalizedCoord(0.45), 0.45);
  assert.equal(clampNormalizedCoord(Number.NaN), 0.5);
});

test('moves trackpad cursor proportionally to drag delta and sensitivity', () => {
  const next = applyTrackpadCursorDelta({ nx: 0.5, ny: 0.5 }, 40, -20, 400, 200, 1.0);
  assert.ok(Math.abs(next.nx - 0.6) < 1e-4);
  assert.ok(Math.abs(next.ny - 0.4) < 1e-4);
});

test('produces negative dZoom (zoom in) when two fingers spread apart', () => {
  const delta = computeTwoFingerCameraDelta({
    prevDistPx: 100,
    nextDistPx: 150,
    midDxPx: 0,
    midDyPx: 0,
    padWidthPx: 400,
    padHeightPx: 300,
  });
  assert.ok(delta.dZoom < 0);
  assert.equal(delta.dAzimuth, 0);
});

test('produces positive dZoom (zoom out) when two fingers pinch together', () => {
  const delta = computeTwoFingerCameraDelta({
    prevDistPx: 150,
    nextDistPx: 100,
    midDxPx: 0,
    midDyPx: 0,
    padWidthPx: 400,
    padHeightPx: 300,
  });
  assert.ok(delta.dZoom > 0);
});

test('supports two-finger orbit and pan modes cleanly', () => {
  const orbit = computeTwoFingerCameraDelta({
    prevDistPx: 120,
    nextDistPx: 120,
    midDxPx: 40,
    midDyPx: -20,
    padWidthPx: 400,
    padHeightPx: 200,
    twoFingerMode: 'orbit',
  });
  assert.ok(orbit.dAzimuth > 0);
  assert.ok(orbit.dPolar < 0);
  assert.equal(orbit.dPanX, 0);

  const pan = computeTwoFingerCameraDelta({
    prevDistPx: 120,
    nextDistPx: 120,
    midDxPx: 40,
    midDyPx: -20,
    padWidthPx: 400,
    padHeightPx: 200,
    twoFingerMode: 'pan',
  });
  assert.ok(pan.dPanX < 0);
  assert.ok(pan.dPanY < 0);
  assert.equal(pan.dAzimuth, 0);
});

test('remote array repeat stacks trusses upward and preserves canopy config on gable trusses', () => {
  assert.equal(getDefaultRepeatDirection('truss_vertical'), 'up');
  assert.equal(getDefaultRepeatDirection('truss_gable'), 'right');

  const sourceGable: VoxelBlock = {
    id: 'gable-1',
    type: 'truss_gable',
    gx: -4,
    gy: 6,
    gz: -2,
    rotY: 0,
    trussLen: 4,
    whiteCanopy: true,
  };
  let seq = 0;
  const repeated = computeRepeatedBlockPlacements({
    source: sourceGable,
    direction: 'right',
    count: 2,
    dims: { w: 4, h: 1.5, d: 1 },
    existingBlocks: [sourceGable],
    createId: () => `gable-rep-${++seq}`,
  });

  assert.equal(repeated.length, 2);
  assert.equal(repeated[0].gx, 0);
  assert.equal(repeated[1].gx, 4);
  assert.equal(repeated[0].whiteCanopy, true);
  assert.equal(repeated[0].trussLen, 4);
});

test('remote RFX eligibility and dual sync messages carry anchor and RFX window state', () => {
  assert.equal(isRfxConfigurableType('truss_vertical'), false);
  assert.equal(isRfxConfigurableType('kvant_spectrum'), true);
  assert.equal(isRfxConfigurableType('beam_mover'), true);
  assert.equal(isRfxConfigurableType('led_wall'), true);

  const selectionMsg: DualSyncMessage = {
    type: 'BUILDER_SELECTION_SYNC',
    selectedBlockIds: ['beam-1'],
    selectedFxBlockId: 'beam-1',
    activeAnchorBlockId: 'beam-1',
  };
  assert.equal(selectionMsg.activeAnchorBlockId, 'beam-1');

  const hoverMsg: DualSyncMessage = {
    type: 'REMOTE_CURSOR_HOVER_INFO',
    hitBlockId: 'truss-1',
    coords: [2, 3, -4],
    snapLocked: true,
  };
  assert.deepEqual(hoverMsg.coords, [2, 3, -4]);
  assert.equal(hoverMsg.snapLocked, true);
});

