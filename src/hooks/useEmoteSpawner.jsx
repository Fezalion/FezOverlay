import { useCallback } from "react";
// Matter import removed, using Rapier logic
import {
  createEmoteElement,
  removeAllEmoteElements,
} from "../utils/emoteEffects";

// Default mode: spawn in an edge cell of a 3×3 grid and fly toward the centre.
function edgeLaunch(width, height) {
  const cellW = width / 3;
  const cellH = height / 3;

  const edgeCells = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      if (!(col === 1 && row === 1)) {
        edgeCells.push({ col, row });
      }
    }
  }

  const spawnCell = edgeCells[Math.floor(Math.random() * edgeCells.length)];
  const x = spawnCell.col * cellW + Math.random() * cellW;
  const y = spawnCell.row * cellH + Math.random() * cellH;

  const targetX = cellW + Math.random() * cellW;
  const targetY = cellH + Math.random() * cellH;

  let dx = targetX - x;
  let dy = targetY - y;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  dx /= len;
  dy /= len;

  const isCorner = spawnCell.col !== 1 && spawnCell.row !== 1;
  const maxAngleOffset = isCorner ? Math.PI / 3 : Math.PI / 6;

  const angleOffset = (Math.random() - 0.5) * (2 * maxAngleOffset);
  const cos = Math.cos(angleOffset);
  const sin = Math.sin(angleOffset);
  const rotatedDx = dx * cos - dy * sin;
  const rotatedDy = dx * sin + dy * cos;

  // Speed in Rapier scales slightly differently than Matter,
  // but we maintain the logic
  const baseSpeed = 400;
  const speedVariance = 50;
  const speed =
    baseSpeed + (Math.random() * speedVariance - speedVariance / 2);

  const velX = rotatedDx * speed;
  const velY = rotatedDy * speed;

  return { x, y, velX, velY };
}

// Fountain mode: spawn just below the screen and shoot upward so the emote
// peaks at a random height (minPct–maxPct of the screen, from the bottom).
// Rapier integrates semi-implicitly (v += g·dt, then y += v·dt), so the apex
// for launch speed v is v²/2g − v·dt/2; solving for v gives the formula below.
function fountainLaunch(width, height, sizeX, sizeY, gravity, dt, minPct, maxPct) {
  const r = Math.max(sizeX, sizeY) / 2;
  const x = sizeX / 2 + Math.random() * Math.max(width - sizeX, 0);
  const y = height + r;

  const peakPct = minPct + Math.random() * Math.max(maxPct - minPct, 0);
  const apexY = height * (1 - peakPct / 100);
  const rise = y - apexY;

  const half = (gravity * dt) / 2;
  const speed = half + Math.sqrt(half * half + 2 * gravity * rise);

  // slight random drift, biased toward the centre so fewer emotes hit side walls
  const towardCentre = (width / 2 - x) / (width / 2);
  const velX = (towardCentre * 0.5 + (Math.random() - 0.5)) * 0.12 * speed;

  return { x, y, velX, velY: -speed };
}

export function useEmoteSpawner(
  engineRef, // Ref to Rapier World — read .current at call time
  emoteMap,
  bodiesWithTimers,
  {
    emoteScale,
    emoteBaseSize = 64,
    emoteStaticMode,
    subOnlyMode,
    emoteFountainMode = false,
    fountainMinHeight = 70, // % of screen height, measured from the bottom
    fountainMaxHeight = 90,
    fountainGravity = 1500, // px/s²
  },
) {
  const spawnEmote = useCallback(
    (emoteName, isSub = false, userColor = "orange") => {
      if (subOnlyMode && isSub === false) return;
      const engine = engineRef.current; // read live value at spawn time
      if (!engine) return;

      let emote = emoteMap.get(emoteName);
      let compositeLayers = null;

      // Handle modifier syntax (base/mod, base+mod, base:mod)
      if (!emote) {
        const sepMatch = emoteName
          .split(/[/+:|]/)
          .map((s) => s.trim())
          .filter(Boolean);
        if (sepMatch.length > 1) {
          const layers = [];
          for (const part of sepMatch) {
            const e = emoteMap.get(part);
            if (e && e.url)
              layers.push({
                url: e.url,
                zeroWidth: !!e.zeroWidth,
                width: e.width,
                height: e.height,
                animated: !!e.animated,
              });
          }
          if (layers.length > 0) {
            compositeLayers = layers;
            emote = {
              url: layers[0].url || layers[0],
              width: layers[0].width || emoteMap.get(sepMatch[0])?.width || 64,
              height:
                layers[0].height || emoteMap.get(sepMatch[0])?.height || 64,
              animated: layers.some((l) => !!l.animated),
            };
          }
        }
      }

      if (!emote) {
        console.warn(`spawnEmote: emote not found in emoteMap: ${emoteName}`);
        return;
      }

      // Size Calculations
      const intrinsicW = emote.width || emote.height || emoteBaseSize;
      const intrinsicH = emote.height || emote.width || emoteBaseSize;
      const aspect = intrinsicW / intrinsicH || 1;
      const nominalHeight = emoteBaseSize * emoteScale;
      const sizeY = nominalHeight;
      const sizeX = Math.round(nominalHeight * aspect);

      // Spawn position + launch velocity
      const width = window.innerWidth;
      const height = window.innerHeight;
      const { x, y, velX, velY } = emoteFountainMode
        ? fountainLaunch(
            width,
            height,
            sizeX,
            sizeY,
            fountainGravity,
            engine.timestep || 1 / 60,
            fountainMinHeight,
            fountainMaxHeight,
          )
        : edgeLaunch(width, height);

      // --- RAPIER BODY CREATION ---
      const world = engine;

      // Use the static factory (not the constructor) so the body type is correct.
      // Set initial velocity on the descriptor so it is baked in at creation time.
      const rbDesc = window.RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(x, y)
        .setLinvel(velX, velY)
        .setLinearDamping(0)
        .setAngularDamping(0)
        .setGravityScale(1)
        .setCcdEnabled(false)
        .setCanSleep(false);

      if (emoteStaticMode) rbDesc.lockRotations();
      const body = world.createRigidBody(rbDesc);

      // Create Collider (half-extents for cuboid)
      const clDesc = window.RAPIER.ColliderDesc.cuboid(sizeX / 2, sizeY / 2)
        .setRestitution(1.0)
        .setFriction(0.1)
        .setDensity(1);

      world.createCollider(clDesc, body);

      // The world has zero gravity, so fountain emotes get their own constant
      // downward force (Rapier forces persist until resetForces()).
      // mass = density (1) × area of the cuboid.
      if (emoteFountainMode) {
        body.addForce({ x: 0, y: sizeX * sizeY * fountainGravity }, true);
      }

      // Belt-and-suspenders: also set linvel on the live body and force wake
      body.setLinvel({ x: velX, y: velY }, true);
      if (!emoteStaticMode) body.setAngvel((Math.random() - 0.5) * 5, true);
      body.wakeUp();

      // --- DOM ELEMENT ---
      const el = createEmoteElement(
        compositeLayers || emote.url,
        sizeX,
        sizeY,
        emote.animated,
      );
      document.body.appendChild(el);

      let cleanupEffects = [];

      bodiesWithTimers.current.push({
        body,
        born: Date.now(),
        el,
        sizeX,
        sizeY,
        animated: emote.animated,
        isSub,
        particleColor: userColor,
        cleanupEffects,
      });
    },
    [
      engineRef,
      emoteMap,
      emoteScale,
      emoteBaseSize,
      emoteStaticMode,
      subOnlyMode,
      bodiesWithTimers,
      emoteFountainMode,
      fountainMinHeight,
      fountainMaxHeight,
      fountainGravity,
    ],
  );

  return { spawnEmote, removeAllEmoteElements };
}