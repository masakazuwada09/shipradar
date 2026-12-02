import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface PirateShipRadarProps {
  isDark: boolean;
}

const VOLT_HEX = '#d1fe17';
const LIGHT_VOLT_HEX = '#4d6400';
const AMBER_HEX = '#f59e0b';
const LIGHT_AMBER_HEX = '#d97706';

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl =
      probe.getContext('webgl2') ||
      probe.getContext('webgl') ||
      probe.getContext('experimental-webgl');
    if (!gl) return false;
    const webgl = gl as WebGLRenderingContext;
    const dbg = webgl.getExtension('WEBGL_debug_renderer_info');
    if (!dbg) return false;
    const rendererStr = String(webgl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|WARP|Software/i.test(rendererStr);
  } catch {
    return false;
  }
}

function createRadarDialTexture(
  maxAnisotropy: number,
  dark: boolean
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const maxR = size * 0.46;

    ctx.fillStyle = dark ? '#07080a' : '#e6e9ef';
    ctx.fillRect(0, 0, size, size);

    // Subtle radial ocean sheen
    const bgGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, maxR);
    if (dark) {
      bgGrad.addColorStop(0, 'rgba(209, 254, 23, 0.11)');
      bgGrad.addColorStop(0.55, 'rgba(209, 254, 23, 0.035)');
      bgGrad.addColorStop(1, 'rgba(7, 8, 10, 0.96)');
    } else {
      bgGrad.addColorStop(0, 'rgba(77, 100, 0, 0.14)');
      bgGrad.addColorStop(0.55, 'rgba(77, 100, 0, 0.05)');
      bgGrad.addColorStop(1, 'rgba(222, 227, 235, 0.98)');
    }
    ctx.fillStyle = bgGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
    ctx.fill();

    // Subtle polar grid lines (12 sectors)
    ctx.strokeStyle = dark
      ? 'rgba(209, 254, 23, 0.14)'
      : 'rgba(54, 70, 0, 0.18)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44);
      ctx.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR);
      ctx.stroke();
    }

    // Concentric radar range rings
    const ringFractions = [0.22, 0.44, 0.66, 0.88, 1.0];
    ringFractions.forEach((frac, idx) => {
      if (dark) {
        ctx.strokeStyle =
          idx === ringFractions.length - 1
            ? 'rgba(209, 254, 23, 0.65)'
            : 'rgba(209, 254, 23, 0.25)';
      } else {
        ctx.strokeStyle =
          idx === ringFractions.length - 1
            ? 'rgba(54, 70, 0, 0.72)'
            : 'rgba(54, 70, 0, 0.30)';
      }
      ctx.lineWidth = idx === ringFractions.length - 1 ? 3 : 1.75;
      if (idx === 1 || idx === 3) {
        ctx.setLineDash([8, 8]);
      } else {
        ctx.setLineDash([]);
      }
      ctx.beginPath();
      ctx.arc(cx, cy, maxR * frac, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // Degree tick marks around outer perimeter
    for (let deg = 0; deg < 360; deg += 5) {
      const rad = (deg * Math.PI) / 180;
      const isMajor = deg % 30 === 0;
      const isMid = deg % 15 === 0;
      const inner = maxR * (isMajor ? 0.92 : isMid ? 0.95 : 0.975);
      if (dark) {
        ctx.strokeStyle = isMajor
          ? 'rgba(209, 254, 23, 0.85)'
          : 'rgba(209, 254, 23, 0.32)';
      } else {
        ctx.strokeStyle = isMajor
          ? 'rgba(54, 70, 0, 0.85)'
          : 'rgba(54, 70, 0, 0.35)';
      }
      ctx.lineWidth = isMajor ? 2.5 : 1.25;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(rad) * inner, cy + Math.sin(rad) * inner);
      ctx.lineTo(cx + Math.cos(rad) * maxR, cy + Math.sin(rad) * maxR);
      ctx.stroke();
    }

    // Cardinal bearings
    ctx.fillStyle = dark
      ? 'rgba(209, 254, 23, 0.9)'
      : 'rgba(40, 52, 0, 0.88)';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const labels: Array<[string, number]> = [
      ['000° N', -Math.PI / 2],
      ['090° E', 0],
      ['180° S', Math.PI / 2],
      ['270° W', Math.PI],
    ];
    labels.forEach(([text, angle]) => {
      const r = maxR * 0.82;
      ctx.fillText(text, cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createSweepBeamTexture(
  maxAnisotropy: number,
  dark: boolean
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const r = size * 0.48;
    ctx.clearRect(0, 0, size, size);

    // Draw trailing conic arc spanning ~70 degrees behind +X axis
    const trailSteps = 44;
    const arcSpan = Math.PI * 0.42;
    for (let i = 0; i < trailSteps; i++) {
      const t0 = i / trailSteps;
      const t1 = (i + 1) / trailSteps;
      const a0 = -arcSpan * (1 - t0);
      const a1 = -arcSpan * (1 - t1);
      const alpha = Math.pow(t1, 2.2) * (dark ? 0.48 : 0.36);
      ctx.fillStyle = dark
        ? `rgba(209, 254, 23, ${alpha.toFixed(3)})`
        : `rgba(77, 100, 0, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, a0, a1);
      ctx.closePath();
      ctx.fill();
    }

    // Crisp leading sweep beam edge at angle = 0
    const edgeGrad = ctx.createLinearGradient(cx, cy, cx + r, cy);
    if (dark) {
      edgeGrad.addColorStop(0, 'rgba(209, 254, 23, 0.3)');
      edgeGrad.addColorStop(0.7, 'rgba(209, 254, 23, 0.95)');
      edgeGrad.addColorStop(1, 'rgba(255, 255, 255, 1)');
    } else {
      edgeGrad.addColorStop(0, 'rgba(77, 100, 0, 0.35)');
      edgeGrad.addColorStop(0.75, 'rgba(54, 70, 0, 0.92)');
      edgeGrad.addColorStop(1, 'rgba(24, 24, 27, 0.95)');
    }
    ctx.strokeStyle = edgeGrad;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + r, cy);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createDeckPlankTexture(
  maxAnisotropy: number,
  dark: boolean
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = dark ? '#4d3626' : '#ad8760';
    ctx.fillRect(0, 0, size, size);
    const plankCount = 14;
    const plankW = size / plankCount;
    for (let i = 0; i < plankCount; i++) {
      ctx.fillStyle = dark
        ? i % 2 === 0
          ? '#573d2b'
          : '#432e20'
        : i % 2 === 0
          ? '#b89168'
          : '#a27c54';
      ctx.fillRect(i * plankW + 1, 0, plankW - 2, size);
      ctx.fillStyle = dark ? '#24170f' : '#6b4d31';
      ctx.fillRect(i * plankW, 0, 2, size);
    }
    // Subtle cross seams
    ctx.fillStyle = dark
      ? 'rgba(22, 14, 9, 0.45)'
      : 'rgba(84, 58, 35, 0.35)';
    for (let y = 32; y < size; y += 64) {
      ctx.fillRect(0, y, size, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createCurvedSailGeometry(
  width: number,
  height: number,
  bellyDepth: number
): THREE.BufferGeometry {
  const segX = 12;
  const segY = 10;
  const geo = new THREE.PlaneGeometry(width, height, segX, segY);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / (width * 0.5); // -1 .. 1
    const ny = y / (height * 0.5); // -1 .. 1
    // Billow forward (+Z) like a wind-filled square-rigged sail
    const curveX = Math.cos(nx * Math.PI * 0.5);
    const curveY = Math.cos(ny * Math.PI * 0.5);
    const z = bellyDepth * curveX * curveY;
    // Slight inward taper at top/bottom yards
    const taper = 1 - Math.abs(ny) * 0.08;
    pos.setXYZ(i, x * taper, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildPirateShip(
  deckDarkTexture: THREE.CanvasTexture,
  deckLightTexture: THREE.CanvasTexture
): {
  shipGroup: THREE.Group;
  flagMesh: THREE.Mesh;
  lanternGlow: THREE.Mesh;
  setShipTheme: (dark: boolean) => void;
} {
  const shipGroup = new THREE.Group();

  // Solid ship style: flat-shaded PBR MeshStandardMaterial palette with varied roughness/metalness
  const hullMat = new THREE.MeshStandardMaterial({
    color: '#465064',
    roughness: 0.56,
    metalness: 0.22,
    flatShading: true,
  });
  const trimMetalMat = new THREE.MeshStandardMaterial({
    color: '#6b768c',
    roughness: 0.34,
    metalness: 0.78,
    flatShading: true,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    map: deckDarkTexture,
    roughness: 0.78,
    metalness: 0.08,
    flatShading: true,
  });
  const mastMat = new THREE.MeshStandardMaterial({
    color: '#694a34',
    roughness: 0.72,
    metalness: 0.1,
    flatShading: true,
  });
  const sailMat = new THREE.MeshStandardMaterial({
    color: '#b9c3d4',
    roughness: 0.88,
    metalness: 0.02,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  const limeAccentMat = new THREE.MeshStandardMaterial({
    color: VOLT_HEX,
    emissive: VOLT_HEX,
    emissiveIntensity: 1.25,
    roughness: 0.25,
    metalness: 0.2,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: AMBER_HEX,
    emissive: AMBER_HEX,
    emissiveIntensity: 1.8,
    roughness: 0.2,
    metalness: 0.1,
    flatShading: true,
  });

  // Subtle #d1fe17 edge & rigging line materials for solid ship style
  const hullEdgeLineMat = new THREE.LineBasicMaterial({
    color: VOLT_HEX,
    transparent: true,
    opacity: 0.34,
  });
  const sailEdgeLineMat = new THREE.LineBasicMaterial({
    color: VOLT_HEX,
    transparent: true,
    opacity: 0.22,
  });
  const riggingLineMat = new THREE.LineBasicMaterial({
    color: VOLT_HEX,
    transparent: true,
    opacity: 0.32,
  });

  // 1. Sculpted Faceted Hull Profile (extruded vertically along Y, then oriented along +Z bow)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, 1.55); // Sharp bow tip (+Z)
  hullShape.bezierCurveTo(0.42, 0.95, 0.56, 0.15, 0.52, -0.55);
  hullShape.bezierCurveTo(0.48, -1.05, 0.36, -1.38, 0.28, -1.45); // Stern starboard
  hullShape.lineTo(-0.28, -1.45); // Transom stern
  hullShape.bezierCurveTo(-0.36, -1.38, -0.48, -1.05, -0.52, -0.55);
  hullShape.bezierCurveTo(-0.56, 0.15, -0.42, 0.95, 0, 1.55);

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.52,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.08,
    bevelSegments: 2,
    curveSegments: 10,
  });
  hullGeo.rotateX(Math.PI / 2);
  // Taper lower keel inward for faceted galleon hull flare
  const hPos = hullGeo.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    const x = hPos.getX(i);
    const y = hPos.getY(i);
    const z = hPos.getZ(i);
    const depthFactor = THREE.MathUtils.clamp(-y / 0.65, 0, 1);
    const flare = 1 - depthFactor * 0.46;
    const sheer = Math.pow(Math.abs(z) / 1.55, 2) * 0.14;
    hPos.setXYZ(i, x * flare, y + sheer, z);
  }
  hullGeo.computeVertexNormals();
  const hullMesh = new THREE.Mesh(hullGeo, hullMat);
  hullMesh.position.y = 0.52;
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  shipGroup.add(hullMesh);

  const hullEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(hullGeo, 24),
    hullEdgeLineMat
  );
  hullEdges.position.copy(hullMesh.position);
  shipGroup.add(hullEdges);

  // Keel Spine
  const keelGeo = new THREE.BoxGeometry(0.08, 0.14, 2.55);
  const keelMesh = new THREE.Mesh(keelGeo, trimMetalMat);
  keelMesh.position.set(0, 0.05, -0.02);
  shipGroup.add(keelMesh);

  // 2. Main Deck Surface (inset slightly above hull top with plank texture)
  const deckGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.04,
    bevelEnabled: false,
    curveSegments: 10,
  });
  deckGeo.rotateX(Math.PI / 2);
  deckGeo.scale(0.9, 1, 0.92);
  const deckMesh = new THREE.Mesh(deckGeo, deckMat);
  deckMesh.position.y = 0.58;
  deckMesh.receiveShadow = true;
  shipGroup.add(deckMesh);

  // 3. Volt Tactical Waterline Stripe / Gunwale Accent
  const gunwaleGeo = new THREE.TorusGeometry(0.98, 0.018, 6, 36);
  gunwaleGeo.rotateX(Math.PI / 2);
  gunwaleGeo.scale(0.54, 1, 1.48);
  const gunwaleRing = new THREE.Mesh(gunwaleGeo, limeAccentMat);
  gunwaleRing.position.set(0, 0.56, 0.04);
  shipGroup.add(gunwaleRing);

  // 4. Broadside Cannons (InstancedMesh: 4 port + 4 starboard)
  const cannonGeo = new THREE.CylinderGeometry(0.026, 0.036, 0.22, 8);
  cannonGeo.rotateZ(Math.PI / 2);
  const cannonCount = 8;
  const cannonInstanced = new THREE.InstancedMesh(
    cannonGeo,
    trimMetalMat,
    cannonCount
  );
  const cannonDummy = new THREE.Object3D();
  const zOffsets = [-0.46, -0.1, 0.26, 0.62];
  let idx = 0;
  for (let i = 0; i < zOffsets.length; i++) {
    const cz = zOffsets[i];
    const xHull = 0.49 - Math.abs(cz) * 0.07;
    // Starboard (+X)
    cannonDummy.position.set(xHull, 0.44, cz);
    cannonDummy.rotation.set(0, 0, -0.06);
    cannonDummy.updateMatrix();
    cannonInstanced.setMatrixAt(idx++, cannonDummy.matrix);
    // Port (-X)
    cannonDummy.position.set(-xHull, 0.44, cz);
    cannonDummy.rotation.set(0, 0, 0.06);
    cannonDummy.updateMatrix();
    cannonInstanced.setMatrixAt(idx++, cannonDummy.matrix);
  }
  cannonInstanced.instanceMatrix.needsUpdate = true;
  cannonInstanced.computeBoundingSphere();
  shipGroup.add(cannonInstanced);

  // 5. Raised Aft Quarterdeck & Captain's Cabin
  const cabinGeo = new THREE.BoxGeometry(0.64, 0.34, 0.66);
  const cabinMesh = new THREE.Mesh(cabinGeo, hullMat);
  cabinMesh.position.set(0, 0.72, -0.98);
  cabinMesh.castShadow = true;
  shipGroup.add(cabinMesh);

  const cabinEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(cabinGeo, 20),
    hullEdgeLineMat
  );
  cabinEdges.position.copy(cabinMesh.position);
  shipGroup.add(cabinEdges);

  const poopDeckGeo = new THREE.BoxGeometry(0.7, 0.05, 0.72);
  const poopDeckMesh = new THREE.Mesh(poopDeckGeo, deckMat);
  poopDeckMesh.position.set(0, 0.91, -0.98);
  poopDeckMesh.castShadow = true;
  shipGroup.add(poopDeckMesh);

  // Stern Rail & Glowing Amber Lantern
  const railGeo = new THREE.BoxGeometry(0.68, 0.08, 0.03);
  const railMesh = new THREE.Mesh(railGeo, trimMetalMat);
  railMesh.position.set(0, 0.98, -1.32);
  shipGroup.add(railMesh);

  const lanternPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.022, 0.18, 6),
    trimMetalMat
  );
  lanternPost.position.set(0, 1.03, -1.34);
  shipGroup.add(lanternPost);

  const lanternGlow = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.055, 0),
    lanternMat
  );
  lanternGlow.position.set(0, 1.13, -1.35);
  shipGroup.add(lanternGlow);

  // 6. Angled Bowsprit Spar & Jib Sail
  const bowsprit = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.042, 1.05, 8),
    mastMat
  );
  bowsprit.rotation.x = Math.PI * 0.36;
  bowsprit.position.set(0, 0.84, 1.72);
  bowsprit.castShadow = true;
  shipGroup.add(bowsprit);

  const jibShape = new THREE.Shape();
  jibShape.moveTo(0, 0);
  jibShape.lineTo(0, 0.85);
  jibShape.lineTo(0.75, 0.12);
  jibShape.closePath();
  const jibGeo = new THREE.ShapeGeometry(jibShape);
  jibGeo.rotateY(-Math.PI / 2);
  const jibSail = new THREE.Mesh(jibGeo, sailMat);
  jibSail.position.set(0, 0.9, 1.38);
  jibSail.castShadow = true;
  shipGroup.add(jibSail);

  const jibEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(jibGeo, 15),
    sailEdgeLineMat
  );
  jibEdges.position.copy(jibSail.position);
  shipGroup.add(jibEdges);

  // Helper to build a full mast + yardarms + faceted curved sails with #d1fe17 perimeter lines
  const addMastAssembly = (
    zPos: number,
    height: number,
    baseY: number,
    sails: Array<{ yOffset: number; width: number; sailHeight: number; belly: number }>,
    hasCrowsNest: boolean
  ) => {
    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.048, height, 8),
      mastMat
    );
    mast.position.set(0, baseY + height * 0.5, zPos);
    mast.castShadow = true;
    shipGroup.add(mast);

    sails.forEach(({ yOffset, width, sailHeight, belly }) => {
      const yard = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.018, width * 1.14, 6),
        mastMat
      );
      yard.rotation.z = Math.PI / 2;
      yard.position.set(0, baseY + yOffset + sailHeight * 0.5, zPos + 0.04);
      yard.castShadow = true;
      shipGroup.add(yard);

      const sailGeo = createCurvedSailGeometry(width, sailHeight, belly);
      const sail = new THREE.Mesh(sailGeo, sailMat);
      sail.position.set(0, baseY + yOffset, zPos + 0.06);
      sail.castShadow = true;
      shipGroup.add(sail);

      const sailEdges = new THREE.LineSegments(
        new THREE.EdgesGeometry(sailGeo, 28),
        sailEdgeLineMat
      );
      sailEdges.position.copy(sail.position);
      shipGroup.add(sailEdges);
    });

    if (hasCrowsNest) {
      const nest = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.075, 0.09, 8),
        trimMetalMat
      );
      nest.position.set(0, baseY + height * 0.64, zPos);
      shipGroup.add(nest);

      // Volt radar beacon inside crow's nest
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.036, 8, 8),
        limeAccentMat
      );
      beacon.position.set(0, baseY + height + 0.04, zPos);
      shipGroup.add(beacon);
    }
  };

  // 7. Foremast
  addMastAssembly(0.68, 1.65, 0.56, [
    { yOffset: 0.65, width: 0.88, sailHeight: 0.62, belly: 0.13 },
    { yOffset: 1.24, width: 0.62, sailHeight: 0.44, belly: 0.09 },
  ], false);

  // 8. Mainmast (tallest, with Crow's Nest & Volt Masthead Pennant)
  addMastAssembly(-0.08, 2.08, 0.56, [
    { yOffset: 0.72, width: 1.12, sailHeight: 0.72, belly: 0.17 },
    { yOffset: 1.42, width: 0.82, sailHeight: 0.54, belly: 0.12 },
    { yOffset: 1.84, width: 0.48, sailHeight: 0.34, belly: 0.07 },
  ], true);

  // 9. Mizzenmast (on quarterdeck)
  addMastAssembly(-0.88, 1.28, 0.9, [
    { yOffset: 0.64, width: 0.66, sailHeight: 0.52, belly: 0.1 },
  ], false);

  // 10. Animated Masthead Gray Pennant Flag (matching ship hull gray)
  const flagMat = new THREE.MeshStandardMaterial({
    color: '#465064',
    roughness: 0.56,
    metalness: 0.22,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  const flagGeo = new THREE.PlaneGeometry(0.42, 0.14, 10, 2);
  flagGeo.translate(0.21, 0, 0);
  flagGeo.rotateY(Math.PI / 2); // Extend aft (-Z) from masthead
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(0, 2.58, -0.08);
  shipGroup.add(flagMesh);

  // 11. Standing Rigging Stays (subtle #d1fe17 lines)
  const riggingPts = [
    // Bowsprit to foremast top
    0, 1.15, 2.08, 0, 2.18, 0.68,
    // Foremast top to mainmast top
    0, 2.18, 0.68, 0, 2.6, -0.08,
    // Mainmast top to mizzenmast top
    0, 2.6, -0.08, 0, 2.15, -0.88,
    // Mainmast shrouds port & starboard
    0, 2.0, -0.08, 0.46, 0.6, -0.15,
    0, 2.0, -0.08, -0.46, 0.6, -0.15,
    // Foremast shrouds port & starboard
    0, 1.78, 0.68, 0.44, 0.6, 0.62,
    0, 1.78, 0.68, -0.44, 0.6, 0.62,
  ];
  const riggingGeo = new THREE.BufferGeometry();
  riggingGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(riggingPts, 3)
  );
  const riggingLines = new THREE.LineSegments(riggingGeo, riggingLineMat);
  shipGroup.add(riggingLines);

  const setShipTheme = (dark: boolean) => {
    hullMat.color.set(dark ? '#465064' : '#cfd7e3');
    hullMat.metalness = dark ? 0.22 : 0.14;
    hullMat.roughness = dark ? 0.56 : 0.52;
    trimMetalMat.color.set(dark ? '#6b768c' : '#748196');
    mastMat.color.set(dark ? '#694a34' : '#9e754f');
    deckMat.map = dark ? deckDarkTexture : deckLightTexture;
    deckMat.needsUpdate = true;
    sailMat.color.set(dark ? '#b9c3d4' : '#ffffff');
    flagMat.color.set(dark ? '#465064' : '#cfd7e3');
    flagMat.metalness = dark ? 0.22 : 0.14;
    flagMat.roughness = dark ? 0.56 : 0.52;
    limeAccentMat.color.set(dark ? VOLT_HEX : '#6b8c00');
    limeAccentMat.emissive.set(dark ? VOLT_HEX : '#4d6400');
    limeAccentMat.emissiveIntensity = dark ? 1.25 : 0.45;
    hullEdgeLineMat.color.set(dark ? VOLT_HEX : LIGHT_VOLT_HEX);
    hullEdgeLineMat.opacity = dark ? 0.42 : 0.5;
    sailEdgeLineMat.color.set(dark ? VOLT_HEX : LIGHT_VOLT_HEX);
    sailEdgeLineMat.opacity = dark ? 0.26 : 0.38;
    riggingLineMat.color.set(dark ? VOLT_HEX : LIGHT_VOLT_HEX);
    riggingLineMat.opacity = dark ? 0.36 : 0.46;
  };

  return { shipGroup, flagMesh, lanternGlow, setShipTheme };
}

export function PirateShipRadar({ isDark }: PirateShipRadarProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const applyThemeRef = useRef<((dark: boolean) => void) | null>(null);
  const initialDarkRef = useRef<boolean>(isDark);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    initialDarkRef.current = isDark;
    applyThemeRef.current?.(isDark);
  }, [isDark]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: true,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 320);

    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setClearColor(0x000000, 0);
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = null;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(8.2, 5.7, 9.0);

    const updateCameraFraming = (w: number, h: number) => {
      camera.aspect = w / h;
      if (w >= 960) {
        camera.setViewOffset(w, h, -w * 0.21, h * 0.08, w, h);
      } else {
        camera.clearViewOffset();
      }
      camera.updateProjectionMatrix();
    };
    updateCameraFraming(width, height);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableRotate = true;
    controls.minPolarAngle = Math.PI * 0.16;
    controls.maxPolarAngle = Math.PI * 0.44;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.45;
    controls.target.set(0, 0.35, 0);
    controls.update();
    renderer.domElement.style.touchAction = 'pan-y';

    // Lighting rig: hemisphere + warm front key + soft cool fill + volt rim
    const hemiLight = new THREE.HemisphereLight('#e4e4e7', '#2e3646', 1.1);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff4d6', 2.4);
    keyLight.position.set(5, 8, 4.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 22;
      const d = 4.5;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#cbd5e1', 0.85);
    fillLight.position.set(-6, 4.5, 6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(VOLT_HEX, 1.35);
    rimLight.position.set(-5.5, 3.2, -4.5);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const radarDialDarkTex = createRadarDialTexture(maxAniso, true);
    const radarDialLightTex = createRadarDialTexture(maxAniso, false);
    const sweepBeamDarkTex = createSweepBeamTexture(maxAniso, true);
    const sweepBeamLightTex = createSweepBeamTexture(maxAniso, false);
    const deckDarkTex = createDeckPlankTexture(maxAniso, true);
    const deckLightTex = createDeckPlankTexture(maxAniso, false);

    // 1. Tactical Radar Console Platter & Gimbaled Bezel
    const radarGroup = new THREE.Group();
    scene.add(radarGroup);

    const chassisMat = new THREE.MeshStandardMaterial({
      color: '#111116',
      roughness: 0.42,
      metalness: 0.78,
    });
    const outerChassis = new THREE.Mesh(
      new THREE.CylinderGeometry(3.45, 3.65, 0.34, 64),
      chassisMat
    );
    outerChassis.position.y = -0.22;
    outerChassis.receiveShadow = true;
    radarGroup.add(outerChassis);

    const bezelMat = new THREE.MeshStandardMaterial({
      color: '#27272a',
      roughness: 0.28,
      metalness: 0.88,
    });
    const bezelRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.32, 0.085, 16, 72),
      bezelMat
    );
    bezelRing.rotation.x = Math.PI / 2;
    bezelRing.position.y = 0.02;
    radarGroup.add(bezelRing);

    const trimRingMat = new THREE.MeshStandardMaterial({
      color: VOLT_HEX,
      emissive: VOLT_HEX,
      emissiveIntensity: 0.9,
      roughness: 0.3,
      metalness: 0.3,
    });
    const voltTrimRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.22, 0.018, 8, 72),
      trimRingMat
    );
    voltTrimRing.rotation.x = Math.PI / 2;
    voltTrimRing.position.y = 0.04;
    radarGroup.add(voltTrimRing);

    // Radar Dial Sea Surface (Y = 0.0 with polygonOffset to prevent Z-fighting)
    const radarSeaMat = new THREE.MeshStandardMaterial({
      map: radarDialDarkTex,
      roughness: 0.22,
      metalness: 0.3,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const radarSea = new THREE.Mesh(
      new THREE.CircleGeometry(3.24, 64),
      radarSeaMat
    );
    radarSea.rotation.x = -Math.PI / 2;
    radarSea.position.y = 0.0;
    radarSea.receiveShadow = true;
    radarGroup.add(radarSea);

    // Sweeping Radar Beam Disc (Y = 0.045, clear vertical separation)
    const sweepMat = new THREE.MeshBasicMaterial({
      map: sweepBeamDarkTex,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sweepMesh = new THREE.Mesh(
      new THREE.CircleGeometry(3.16, 48),
      sweepMat
    );
    sweepMesh.rotation.x = -Math.PI / 2;
    sweepMesh.position.y = 0.045;
    radarGroup.add(sweepMesh);

    // 2. Radar Target Blips (launches detected on outer rings)
    interface TargetBlip {
      angle: number;
      beacon: THREE.Mesh;
      ring: THREE.Mesh;
      pulse: number;
      isAmber: boolean;
    }
    const blipSpecs = [
      { angle: 0.65, radius: 1.95, isAmber: false },
      { angle: 2.1, radius: 2.55, isAmber: true },
      { angle: 3.55, radius: 1.65, isAmber: false },
      { angle: 4.85, radius: 2.75, isAmber: false },
      { angle: 5.7, radius: 2.15, isAmber: true },
    ];
    const targetBlips: TargetBlip[] = blipSpecs.map((spec) => {
      const bx = Math.cos(spec.angle) * spec.radius;
      const bz = -Math.sin(spec.angle) * spec.radius;
      const baseColor = new THREE.Color(spec.isAmber ? AMBER_HEX : VOLT_HEX);

      const beacon = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.085, 0),
        new THREE.MeshStandardMaterial({
          color: baseColor,
          emissive: baseColor,
          emissiveIntensity: 1.4,
          roughness: 0.25,
          metalness: 0.2,
        })
      );
      beacon.position.set(bx, 0.14, bz);
      radarGroup.add(beacon);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.11, 0.15, 24),
        new THREE.MeshBasicMaterial({
          color: baseColor,
          transparent: true,
          opacity: 0.75,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(bx, 0.055, bz);
      radarGroup.add(ring);

      return { angle: spec.angle, beacon, ring, pulse: 0.4, isAmber: spec.isAmber };
    });

    // 3. Central Procedural Pirate Ship
    const { shipGroup, flagMesh, lanternGlow, setShipTheme } =
      buildPirateShip(deckDarkTex, deckLightTex);
    shipGroup.position.set(0, 0.02, 0);
    shipGroup.rotation.y = Math.PI * 0.22;
    shipGroup.scale.setScalar(1.22);
    scene.add(shipGroup);

    const applySceneTheme = (dark: boolean) => {
      setShipTheme(dark);
      hemiLight.intensity = dark ? 1.1 : 1.35;
      hemiLight.groundColor.set(dark ? '#2e3646' : '#cbd5e1');
      fillLight.intensity = dark ? 0.85 : 0.7;
      rimLight.color.set(dark ? VOLT_HEX : '#6b8c00');
      rimLight.intensity = dark ? 1.35 : 0.95;

      chassisMat.color.set(dark ? '#181b22' : '#d4d4d8');
      bezelMat.color.set(dark ? '#313644' : '#64748b');
      trimRingMat.color.set(dark ? VOLT_HEX : LIGHT_VOLT_HEX);
      trimRingMat.emissive.set(dark ? VOLT_HEX : '#6b8c00');
      trimRingMat.emissiveIntensity = dark ? 0.9 : 0.4;

      radarSeaMat.map = dark ? radarDialDarkTex : radarDialLightTex;
      radarSeaMat.needsUpdate = true;

      sweepMat.map = dark ? sweepBeamDarkTex : sweepBeamLightTex;
      sweepMat.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
      sweepMat.opacity = dark ? 0.88 : 0.82;
      sweepMat.needsUpdate = true;

      for (let i = 0; i < targetBlips.length; i++) {
        const b = targetBlips[i];
        const hex = b.isAmber
          ? dark
            ? AMBER_HEX
            : LIGHT_AMBER_HEX
          : dark
            ? VOLT_HEX
            : LIGHT_VOLT_HEX;
        const bMat = b.beacon.material as THREE.MeshStandardMaterial;
        bMat.color.set(hex);
        bMat.emissive.set(hex);
        const rMat = b.ring.material as THREE.MeshBasicMaterial;
        rMat.color.set(hex);
      }
    };

    applyThemeRef.current = applySceneTheme;
    applySceneTheme(initialDarkRef.current);

    // Pre-allocate animation helpers outside tick
    const flagPosAttr = flagMesh.geometry.attributes.position;
    const flagOrigX = new Float32Array(flagPosAttr.count);
    const flagOrigZ = new Float32Array(flagPosAttr.count);
    for (let i = 0; i < flagPosAttr.count; i++) {
      flagOrigX[i] = flagPosAttr.getX(i);
      flagOrigZ[i] = flagPosAttr.getZ(i);
    }

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(Math.floor(entry.contentRect.width), 240);
      const h = Math.max(Math.floor(entry.contentRect.height), 240);
      updateCameraFraming(w, h);
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    const gl = renderer.getContext() as WebGL2RenderingContext;
    let rafId = 0;
    let timeoutId = 0;
    let disposed = false;

    const scheduleNextFrame = (fn: () => void) => {
      if (disposed) return;
      if (isSoftwareGl && typeof gl.fenceSync === 'function') {
        const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (!fence) {
          timeoutId = window.setTimeout(fn, 60);
          return;
        }
        gl.flush();
        const startWait = performance.now();
        const pollFence = () => {
          if (disposed) {
            gl.deleteSync(fence);
            return;
          }
          const status = gl.clientWaitSync(fence, 0, 0);
          if (
            status === gl.ALREADY_SIGNALED ||
            status === gl.CONDITION_SATISFIED ||
            performance.now() - startWait >= 80
          ) {
            gl.deleteSync(fence);
            fn();
          } else {
            timeoutId = window.setTimeout(pollFence, 12);
          }
        };
        timeoutId = window.setTimeout(pollFence, 16);
      } else if (isSoftwareGl) {
        timeoutId = window.setTimeout(fn, 60);
      } else {
        rafId = window.requestAnimationFrame(fn);
      }
    };

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.elapsedTime;

      // Rotate radar sweep arm clockwise around Y
      const sweepSpeed = 1.15;
      sweepMesh.rotation.z = -elapsed * sweepSpeed;
      const currentSweepAngle =
        ((sweepMesh.rotation.z % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

      // Gentle ocean swell pitch/roll on the Pirate Ship
      shipGroup.position.y = 0.02 + Math.sin(elapsed * 1.65) * 0.055;
      shipGroup.rotation.z = Math.sin(elapsed * 1.2) * 0.045;
      shipGroup.rotation.x = Math.cos(elapsed * 1.45) * 0.032;

      // Flutter masthead volt pennant
      for (let i = 0; i < flagPosAttr.count; i++) {
        const z = flagOrigZ[i];
        const dist = Math.abs(z);
        const wave = Math.sin(elapsed * 6.5 - dist * 14) * dist * 0.14;
        flagPosAttr.setX(i, flagOrigX[i] + wave);
      }
      flagPosAttr.needsUpdate = true;

      // Subtle warm glow pulse on stern lantern
      const lanternMat = lanternGlow.material as THREE.MeshStandardMaterial;
      lanternMat.emissiveIntensity = 1.55 + Math.sin(elapsed * 3.4) * 0.35;

      // Pulse radar target blips when swept by beam
      for (let i = 0; i < targetBlips.length; i++) {
        const b = targetBlips[i];
        let diff = Math.abs(currentSweepAngle - b.angle);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff < 0.16) {
          b.pulse = 1.0;
        } else {
          b.pulse = Math.max(0.2, b.pulse - delta * 0.55);
        }

        const scale = 1 + (1 - b.pulse) * 2.1;
        b.ring.scale.set(scale, scale, 1);
        (b.ring.material as THREE.MeshBasicMaterial).opacity = b.pulse * 0.8;
        b.beacon.position.y = 0.14 + Math.sin(elapsed * 2.4 + i) * 0.035;
        (b.beacon.material as THREE.MeshStandardMaterial).emissiveIntensity =
          0.7 + b.pulse * 1.6;
      }

      controls.update();
      renderer.render(scene, camera);
      scheduleNextFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      resizeObserver.disconnect();
      controls.dispose();

      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) {
          mesh.geometry.dispose();
        }
        if (mesh.material) {
          const mats = Array.isArray(mesh.material)
            ? mesh.material
            : [mesh.material];
          mats.forEach((mat) => {
            const std = mat as THREE.MeshStandardMaterial;
            std.map?.dispose();
            std.roughnessMap?.dispose();
            std.metalnessMap?.dispose();
            std.normalMap?.dispose();
            mat.dispose();
          });
        }
      });

      radarDialDarkTex.dispose();
      radarDialLightTex.dispose();
      sweepBeamDarkTex.dispose();
      sweepBeamLightTex.dispose();
      deckDarkTex.dispose();
      deckLightTex.dispose();
      envTarget.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      applyThemeRef.current = null;

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglUnavailable) {
    return null;
  }

  return (
    <div
      ref={mountRef}
      aria-label="Interactive 3D Pirate Ship Radar visualization"
      className="h-full w-full cursor-grab active:cursor-grabbing"
    />
  );
}
