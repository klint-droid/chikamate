import React, { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  CHIKA_EMOTES,
  OBSTACLES_BY_THEME,
  PLAZA_PORTALS,
  PLAZA_SPOTS,
  PlazaSpotDefinition,
  PortalDefinition,
  SEATS_BY_THEME,
  SeatDefinition,
  THEME_META,
} from '../../types';
import { triggerPlazaSpot } from '../../utils/plazaActions';
import {
  sendEmote,
  sendMove,
  sendSit,
  sendUnsit,
} from '../../network/colyseusClient';
import { livePositions, useGameStore } from '../../store/useGameStore';

function isTypingInInput(): boolean {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select';
}

function shortestAngleDiff(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export const LocalPlayerController: React.FC = () => {
  const { camera, gl } = useThree();

  const keysRef = useRef<Record<string, boolean>>({});
  const camYawRef = useRef<number>(0);
  const camPitchRef = useRef<number>(0.42);
  const camDistRef = useRef<number>(8.5);
  const isDraggingRef = useRef<boolean>(false);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const posRef = useRef<{ x: number; y: number; z: number; rotY: number; vy: number }>({
    x: 0,
    y: 0,
    z: 5,
    rotY: 0,
    vy: 0,
  });

  const lastNetSendRef = useRef<number>(0);
  const lastSentSnapshotRef = useRef<string>('');
  const lastProximityCheckRef = useRef<number>(0);
  const initializedSessionRef = useRef<string>('');
  const targetCamVecRef = useRef<THREE.Vector3>(new THREE.Vector3());

  const sessionId = useGameStore((s) => s.sessionId);
  const roomId = useGameStore((s) => s.roomId);
  const theme = useGameStore((s) => s.theme);
  const localPlayer = useGameStore((s) => (s.sessionId ? s.players[s.sessionId] : undefined));

  // Sync local starting coordinates whenever entering a new room
  useEffect(() => {
    if (!localPlayer || !sessionId) return;
    const roomKey = `${roomId}:${sessionId}`;
    if (initializedSessionRef.current !== roomKey) {
      initializedSessionRef.current = roomKey;
      posRef.current = {
        x: localPlayer.x,
        y: localPlayer.y,
        z: localPlayer.z,
        rotY: localPlayer.rotY,
        vy: 0,
      };
      livePositions[sessionId] = {
        x: localPlayer.x,
        y: localPlayer.y,
        z: localPlayer.z,
        rotY: localPlayer.rotY,
      };
      camYawRef.current = 0;
    }
  }, [localPlayer, sessionId, roomId]);

  // Snap position when local player takes a seat
  useEffect(() => {
    if (!localPlayer || !sessionId) return;
    if (localPlayer.anim === 'sit' && localPlayer.seatId) {
      posRef.current.x = localPlayer.x;
      posRef.current.y = localPlayer.y;
      posRef.current.z = localPlayer.z;
      posRef.current.rotY = localPlayer.rotY;
      posRef.current.vy = 0;
      livePositions[sessionId] = {
        x: localPlayer.x,
        y: localPlayer.y,
        z: localPlayer.z,
        rotY: localPlayer.rotY,
      };
    }
  }, [localPlayer?.seatId, localPlayer?.anim, sessionId]);

  // Keyboard & Pointer Orbit Controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingInInput()) return;

      keysRef.current[e.code] = true;

      // Emote hotkeys 1-6
      const emoteMatch = CHIKA_EMOTES.find((em) => `Digit${em.key}` === e.code);
      if (emoteMatch) {
        sendEmote(emoteMatch.id);
        return;
      }

      // [C] Toggle Profile & 3D Closet Modal
      if (e.code === 'KeyC') {
        const state = useGameStore.getState();
        state.setProfileModalOpen(!state.profileModalOpen);
        return;
      }

      // [E] Interact: Sit / Stand / Open Storefront Portal / Side Avenue Shop & Photobooth
      if (e.code === 'KeyE') {
        const state = useGameStore.getState();
        const me = state.players[state.sessionId];
        if (me?.seatId) {
          sendUnsit();
          posRef.current.y = 0;
          return;
        }
        if (state.nearbySeat) {
          sendSit(state.nearbySeat);
          return;
        }
        if (state.nearbyPortal) {
          state.openRoomModal('browse', state.nearbyPortal.theme);
          return;
        }
        if (state.nearbySpot) {
          triggerPlazaSpot(state.nearbySpot);
          return;
        }
      }

      // [Space] Jump or Stand Up
      if (e.code === 'Space') {
        const state = useGameStore.getState();
        const me = state.players[state.sessionId];
        if (me?.seatId) {
          sendUnsit();
          posRef.current.y = 0;
        } else if (posRef.current.y <= 0.01) {
          posRef.current.vy = 5.4;
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    const dom = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      isDraggingRef.current = true;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };

      camYawRef.current -= dx * 0.0065;
      camPitchRef.current = THREE.MathUtils.clamp(
        camPitchRef.current + dy * 0.005,
        0.14,
        1.15
      );
    };

    const onPointerUp = () => {
      isDraggingRef.current = false;
    };

    const onWheel = (e: WheelEvent) => {
      camDistRef.current = THREE.MathUtils.clamp(
        camDistRef.current + e.deltaY * 0.007,
        4.2,
        17.5
      );
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('wheel', onWheel, { passive: true });
    dom.addEventListener('contextmenu', onContextMenu);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('contextmenu', onContextMenu);
    };
  }, [gl]);

  useFrame((state, rawDelta) => {
    if (!sessionId) return;
    const delta = Math.min(rawDelta, 0.05);
    const store = useGameStore.getState();
    const me = store.players[sessionId];
    if (!me) return;

    // Collect WASD / Arrow / Touch Joystick inputs
    const keys = keysRef.current;
    let inputX = 0;
    let inputZ = 0;

    if (!store.roomModalOpen && !store.profileModalOpen && !store.photoboothOpen) {
      if (keys['KeyW'] || keys['ArrowUp']) inputZ -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) inputZ += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) inputX -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) inputX += 1;

      if (Math.abs(store.joystick.x) > 0.08 || Math.abs(store.joystick.y) > 0.08) {
        inputX += store.joystick.x;
        inputZ += store.joystick.y;
      }
    }

    const inputLen = Math.hypot(inputX, inputZ);
    const isMoving = inputLen > 0.05;

    // If sitting and player pushes WASD/joystick, automatically stand up!
    if (me.seatId && isMoving) {
      sendUnsit();
      posRef.current.y = 0;
    }

    let currentAnim: 'idle' | 'walk' | 'sit' = me.seatId && !isMoving ? 'sit' : 'idle';

    if (!me.seatId || isMoving) {
      if (isMoving) {
        const nx = inputX / Math.max(1, inputLen);
        const nz = inputZ / Math.max(1, inputLen);

        // Rotate movement vector by camera yaw
        const yaw = camYawRef.current;
        const cos = Math.cos(yaw);
        const sin = Math.sin(yaw);

        const moveX = nx * cos + nz * sin;
        const moveZ = -nx * sin + nz * cos;

        const speed = 5.4;
        posRef.current.x += moveX * speed * delta;
        posRef.current.z += moveZ * speed * delta;

        const targetRot = Math.atan2(moveX, moveZ);
        posRef.current.rotY +=
          shortestAngleDiff(posRef.current.rotY, targetRot) * Math.min(1, delta * 14);

        currentAnim = 'walk';
      }

      // Gravity & Jump physics
      if (posRef.current.y > 0 || posRef.current.vy > 0) {
        posRef.current.y += posRef.current.vy * delta;
        posRef.current.vy -= 15.5 * delta;
        if (posRef.current.y <= 0) {
          posRef.current.y = 0;
          posRef.current.vy = 0;
        }
      }

      // Resolve obstacle collisions smoothly
      const obstacles = OBSTACLES_BY_THEME[theme] || [];
      const playerRadius = 0.42;
      for (const obs of obstacles) {
        const dx = posRef.current.x - obs.x;
        const dz = posRef.current.z - obs.z;
        const dist = Math.hypot(dx, dz);
        const minDist = obs.radius + playerRadius;
        if (dist < minDist && dist > 0.0001) {
          const push = (minDist - dist) / dist;
          posRef.current.x += dx * push;
          posRef.current.z += dz * push;
        }
      }

      // Clamp to world bounds
      const bound = THEME_META[theme]?.bound || 20;
      posRef.current.x = THREE.MathUtils.clamp(posRef.current.x, -bound, bound);
      posRef.current.z = THREE.MathUtils.clamp(posRef.current.z, -bound, bound);
    }

    // Update 60fps position registry immediately for Avatar & Spatial Audio
    livePositions[sessionId] = {
      x: posRef.current.x,
      y: posRef.current.y,
      z: posRef.current.z,
      rotY: posRef.current.rotY,
      anim: currentAnim,
    };

    // Smooth 3rd-person orbit camera follow
    const camDist = camDistRef.current;
    const pitch = camPitchRef.current;
    const yaw = camYawRef.current;

    const horizDist = Math.cos(pitch) * camDist;
    const targetCamX = posRef.current.x + Math.sin(yaw) * horizDist;
    const targetCamY = posRef.current.y + 1.45 + Math.sin(pitch) * camDist;
    const targetCamZ = posRef.current.z + Math.cos(yaw) * horizDist;

    targetCamVecRef.current.set(targetCamX, targetCamY, targetCamZ);
    camera.position.lerp(targetCamVecRef.current, Math.min(1, delta * 12));
    camera.lookAt(posRef.current.x, posRef.current.y + 1.25, posRef.current.z);
    camera.updateMatrixWorld();

    // Check nearby seats & portals at ~10Hz
    const now = state.clock.getElapsedTime();
    if (now - lastProximityCheckRef.current > 0.1) {
      lastProximityCheckRef.current = now;

      // Check unoccupied seats
      const occupiedIds = new Set(
        Object.values(store.players)
          .map((p) => p.seatId)
          .filter(Boolean)
      );
      const seats = SEATS_BY_THEME[theme] || [];
      let closestSeat: SeatDefinition | null = null;
      let bestSeatDist = 2.15;

      if (!me.seatId) {
        for (const s of seats) {
          if (occupiedIds.has(s.id)) continue;
          const d = Math.hypot(posRef.current.x - s.x, posRef.current.z - s.z);
          if (d < bestSeatDist) {
            bestSeatDist = d;
            closestSeat = s;
          }
        }
      }

      if (store.nearbySeat?.id !== closestSeat?.id) {
        store.setNearbySeat(closestSeat);
      }

      // Check Plaza portals
      let closestPortal: PortalDefinition | null = null;
      if (theme === 'plaza') {
        let bestPortalDist = 3.5;
        for (const p of PLAZA_PORTALS) {
          const d = Math.hypot(posRef.current.x - p.x, posRef.current.z - p.z);
          if (d < bestPortalDist) {
            bestPortalDist = d;
            closestPortal = p;
          }
        }
      }

      if (store.nearbyPortal?.id !== closestPortal?.id) {
        store.setNearbyPortal(closestPortal);
      }

      // Check Plaza interactive spots (Café, Boutique, Study Pavilion, Photobooth, Snack Cart, Busking, Notice Board)
      let closestSpot: PlazaSpotDefinition | null = null;
      if (theme === 'plaza') {
        let bestSpotDist = 3.2;
        for (const sp of PLAZA_SPOTS) {
          const d = Math.hypot(posRef.current.x - sp.x, posRef.current.z - sp.z);
          if (d < bestSpotDist) {
            bestSpotDist = d;
            closestSpot = sp;
          }
        }
      }

      if (store.nearbySpot?.id !== closestSpot?.id) {
        store.setNearbySpot(closestSpot);
      }
    }

    // Send throttled position updates to Colyseus (~18Hz when changed)
    const nowMs = performance.now();
    if (nowMs - lastNetSendRef.current > 55 && currentAnim !== 'sit') {
      const rx = Number(posRef.current.x.toFixed(2));
      const ry = Number(posRef.current.y.toFixed(2));
      const rz = Number(posRef.current.z.toFixed(2));
      const rRot = Number(posRef.current.rotY.toFixed(2));
      const snap = `${rx},${ry},${rz},${rRot},${currentAnim}`;

      if (snap !== lastSentSnapshotRef.current) {
        lastSentSnapshotRef.current = snap;
        lastNetSendRef.current = nowMs;
        sendMove(rx, ry, rz, rRot, currentAnim);
      }
    }
  });

  return null;
};
