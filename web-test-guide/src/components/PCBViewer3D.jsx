import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Eye,
  Layers,
  RotateCcw,
  Focus,
  ArrowDown,
  ArrowUp,
  Box,
  Cpu,
  Tag,
  Sparkles,
} from 'lucide-react';
import { PIN_COORDS, COMP_CENTERS, getProbePos } from '../data/pinCoordinates';

const ROLE_STYLES = {
  red: { color: 0xef4444, hex: '#ef4444', badge: 'RED (+)', tipType: 'dmm' },
  black: { color: 0x334155, hex: '#94a3b8', badge: 'BLK (COM)', tipType: 'dmm' },
  ch1: { color: 0xfacc15, hex: '#facc15', badge: 'CH1', tipType: 'scope' },
  ch2: { color: 0x38bdf8, hex: '#38bdf8', badge: 'CH2', tipType: 'scope' },
  gnd: { color: 0x475569, hex: '#cbd5e1', badge: 'SCOPE GND', tipType: 'clip' },
};

function buildProbeMesh(role) {
  const style = ROLE_STYLES[role] || ROLE_STYLES.red;
  const group = new THREE.Group();

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.92,
    roughness: 0.2,
  });
  const bodyMat = new THREE.MeshStandardMaterial({
    color: style.color,
    metalness: 0.12,
    roughness: 0.38,
  });
  const darkGripMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.1,
    roughness: 0.55,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: style.color,
    emissive: style.color,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });

  // Probe points along -Y with its sharp needle tip at local (0, 0, 0)
  // Needle tip (0 -> 4.2 mm up)
  const tipGeo = new THREE.ConeGeometry(0.42, 2.2, 16);
  tipGeo.rotateX(Math.PI);
  tipGeo.translate(0, 1.1, 0);
  const tip = new THREE.Mesh(tipGeo, metalMat);
  group.add(tip);

  const shaftGeo = new THREE.CylinderGeometry(0.42, 0.42, 4.0, 16);
  shaftGeo.translate(0, 4.2, 0);
  group.add(new THREE.Mesh(shaftGeo, metalMat));

  if (style.tipType === 'clip') {
    // Scope ground crocodile / spring clip style
    const jawGeo = new THREE.BoxGeometry(1.8, 3.6, 1.1);
    jawGeo.translate(0, 6.2, 0);
    group.add(new THREE.Mesh(jawGeo, metalMat));

    const bootGeo = new THREE.CylinderGeometry(1.3, 1.5, 6.5, 16);
    bootGeo.translate(0, 11.0, 0);
    group.add(new THREE.Mesh(bootGeo, darkGripMat));

    const ringGeo = new THREE.CylinderGeometry(1.58, 1.58, 1.2, 16);
    ringGeo.translate(0, 8.8, 0);
    group.add(new THREE.Mesh(ringGeo, accentMat));
  } else if (style.tipType === 'scope') {
    // Oscilloscope 10x probe barrel with colored ID band
    const collarGeo = new THREE.CylinderGeometry(1.05, 0.65, 2.6, 18);
    collarGeo.translate(0, 7.3, 0);
    group.add(new THREE.Mesh(collarGeo, darkGripMat));

    const ringGeo = new THREE.CylinderGeometry(1.42, 1.42, 2.0, 20);
    ringGeo.translate(0, 9.6, 0);
    group.add(new THREE.Mesh(ringGeo, accentMat));

    const handleGeo = new THREE.CylinderGeometry(1.38, 1.32, 11.5, 20);
    handleGeo.translate(0, 16.3, 0);
    group.add(new THREE.Mesh(handleGeo, darkGripMat));

    const capGeo = new THREE.CylinderGeometry(1.1, 1.38, 2.2, 18);
    capGeo.translate(0, 23.1, 0);
    group.add(new THREE.Mesh(capGeo, accentMat));
  } else {
    // DMM Red/Black test probe
    const guardGeo = new THREE.CylinderGeometry(1.75, 1.2, 1.4, 20);
    guardGeo.translate(0, 6.8, 0);
    group.add(new THREE.Mesh(guardGeo, bodyMat));

    const handleGeo = new THREE.CylinderGeometry(1.25, 1.15, 13.0, 20);
    handleGeo.translate(0, 14.0, 0);
    group.add(new THREE.Mesh(handleGeo, bodyMat));

    const bandGeo = new THREE.CylinderGeometry(1.3, 1.3, 2.2, 20);
    bandGeo.translate(0, 11.5, 0);
    group.add(new THREE.Mesh(bandGeo, darkGripMat));
  }

  return group;
}

function buildTargetRing(hexColor, side) {
  const group = new THREE.Group();
  const innerGeo = new THREE.RingGeometry(0.65, 1.15, 32);
  const outerGeo = new THREE.RingGeometry(1.35, 1.85, 32);

  const innerMat = new THREE.MeshBasicMaterial({
    color: hexColor,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.95,
    depthTest: false,
  });
  const outerMat = new THREE.MeshBasicMaterial({
    color: hexColor,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.55,
    depthTest: false,
  });

  const inner = new THREE.Mesh(innerGeo, innerMat);
  const outer = new THREE.Mesh(outerGeo, outerMat);
  inner.renderOrder = 20;
  outer.renderOrder = 20;

  if (side === 'left') {
    inner.rotation.y = Math.PI / 2;
    outer.rotation.y = Math.PI / 2;
  } else {
    inner.rotation.x = -Math.PI / 2;
    outer.rotation.x = -Math.PI / 2;
  }
  group.add(inner);
  group.add(outer);
  group.userData = { outer, outerMat };
  return group;
}

export default function PCBViewer3D({
  step,
  focusedPinId,
  inspectComponent,
  onSelectComponent,
}) {
  const mountRef = useRef(null);
  const stateRef = useRef({
    scene: null,
    camera: null,
    renderer: null,
    controls: null,
    pcbRoot: null,
    compMeshes: new Map(),
    origMaterials: new Map(),
    probeGroup: null,
    probeEntries: [],
    animCam: null,
    animateProbes: true,
  });

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [bareMode, setBareMode] = useState(Boolean(step?.barePcb));
  const [ghostParts, setGhostParts] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [animateProbes, setAnimateProbes] = useState(true);
  const [activeView, setActiveView] = useState('auto');
  const [labelPositions, setLabelPositions] = useState([]);

  // Sync default bare mode when moving in/out of Stage 0
  useEffect(() => {
    setBareMode(Boolean(step?.barePcb));
  }, [step?.id, step?.barePcb]);

  useEffect(() => {
    stateRef.current.animateProbes = animateProbes;
  }, [animateProbes]);

  // Smooth camera transition helper
  const flyTo = (posArr, targetArr, viewName = 'custom') => {
    const st = stateRef.current;
    if (!st.camera || !st.controls) return;
    setActiveView(viewName);
    st.animCam = {
      startPos: st.camera.position.clone(),
      endPos: new THREE.Vector3(...posArr),
      startTarget: st.controls.target.clone(),
      endTarget: new THREE.Vector3(...targetArr),
      t: 0,
      duration: 0.65,
    };
  };

  const focusOnProbes = (currentStep, isBare) => {
    if (!currentStep || !currentStep.probes?.length) {
      flyTo([8, 62, 54], [-3, 1, 0], 'iso');
      return;
    }
    const pts = currentStep.probes.map((p) => {
      const coords = getProbePos(p.pinId, isBare);
      return new THREE.Vector3(...coords);
    });
    const center = new THREE.Vector3();
    pts.forEach((v) => center.add(v));
    center.divideScalar(pts.length);

    let maxDist = 0;
    pts.forEach((v) => {
      const d = v.distanceTo(center);
      if (d > maxDist) maxDist = d;
    });
    const span = Math.max(25, maxDist * 2.6 + 22);

    const anyBottom =
      currentStep.cameraView === 'bottom-focus' ||
      currentStep.probes.some((p) => PIN_COORDS[p.pinId]?.side === 'bottom');

    if (currentStep.cameraView === 'top-overview') {
      flyTo([0, 76, 26], [-2, 1, 0], 'auto');
    } else if (anyBottom) {
      flyTo(
        [center.x + span * 0.25, -span * 1.18, center.z + span * 0.58],
        [center.x, -1.5, center.z],
        'auto'
      );
    } else {
      flyTo(
        [center.x + span * 0.22, span * 1.16, center.z + span * 0.72],
        [center.x, 3.5, center.z],
        'auto'
      );
    }
  };

  // Initialize Three.js scene & load Blender GLB once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a1019);

    const camera = new THREE.PerspectiveCamera(
      38,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.5,
      800
    );
    camera.position.set(10, 66, 56);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    // Offline studio environment for realistic metallic PCB / copper / steel sheen
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.55);
    scene.add(hemi);

    const dirTop = new THREE.DirectionalLight(0xfffaf0, 0.92);
    dirTop.position.set(42, 72, 48);
    scene.add(dirTop);

    const dirRim = new THREE.DirectionalLight(0x93c5fd, 0.42);
    dirRim.position.set(-48, 36, -32);
    scene.add(dirRim);

    const dirBot = new THREE.DirectionalLight(0xcbd5e1, 0.8);
    dirBot.position.set(-30, -65, 30);
    scene.add(dirBot);

    // Subtle bench reference grid underneath
    const grid = new THREE.GridHelper(160, 32, 0x1e3a5f, 0x132033);
    grid.position.y = -12;
    scene.add(grid);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 12;
    controls.maxDistance = 180;
    controls.target.set(-3, 1, 0);
    controls.update();

    // Cancel auto-camera lerp if user starts manually orbiting
    const cancelAnim = () => {
      stateRef.current.animCam = null;
    };
    controls.addEventListener('start', cancelAnim);

    const probeGroup = new THREE.Group();
    scene.add(probeGroup);

    stateRef.current.scene = scene;
    stateRef.current.camera = camera;
    stateRef.current.renderer = renderer;
    stateRef.current.controls = controls;
    stateRef.current.probeGroup = probeGroup;

    // Load Blender-exported GLB model
    const loader = new GLTFLoader();
    loader.load(
      './models/pcb-v2.1.glb',
      (gltf) => {
        const root = gltf.scene;
        const compMap = new Map();
        const origMats = new Map();

        root.traverse((obj) => {
          if (obj.isMesh) {
            // Find component name from node or mesh name
            const rawName = obj.name || obj.parent?.name || '';
            const compName = rawName.replace(/_Mesh.*$/i, '').replace(/\.\d+$/, '');
            if (!compMap.has(compName)) compMap.set(compName, []);
            compMap.get(compName).push(obj);

            // Clone materials individually so per-component highlights/ghosting never bleed
            if (Array.isArray(obj.material)) {
              obj.material = obj.material.map((m) => m.clone());
            } else if (obj.material) {
              obj.material = obj.material.clone();
            }
            origMats.set(obj.uuid, {
              compName,
              materials: Array.isArray(obj.material) ? obj.material : [obj.material],
            });
          }
        });

        scene.add(root);
        stateRef.current.pcbRoot = root;
        stateRef.current.compMeshes = compMap;
        stateRef.current.origMaterials = origMats;
        setLoading(false);
      },
      undefined,
      (err) => {
        console.error('GLB Load Error:', err);
        setLoadError('Failed to load 3D PCB model (models/pcb-v2.1.glb).');
        setLoading(false);
      }
    );

    // Resize observer
    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    // Animation loop
    let rafId = 0;
    const clock = new THREE.Clock();
    let frameCounter = 0;
    const projVec = new THREE.Vector3();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const st = stateRef.current;

      // Smooth camera interpolation
      if (st.animCam) {
        st.animCam.t += dt / st.animCam.duration;
        const p = Math.min(1, st.animCam.t);
        const ease = 1 - Math.pow(1 - p, 3);
        camera.position.lerpVectors(st.animCam.startPos, st.animCam.endPos, ease);
        controls.target.lerpVectors(st.animCam.startTarget, st.animCam.endTarget, ease);
        if (p >= 1) st.animCam = null;
      }

      controls.update();

      // Animate probes & target rings
      for (const entry of st.probeEntries) {
        const bob = st.animateProbes ? Math.abs(Math.sin(elapsed * 3.0 + entry.phase)) * 1.45 : 0;
        entry.probe.position
          .copy(entry.anchor)
          .addScaledVector(entry.approachDir, bob);

        const pulse = 1 + 0.25 * Math.sin(elapsed * 5.0 + entry.phase);
        if (entry.ring?.userData?.outer) {
          entry.ring.userData.outer.scale.set(pulse, pulse, 1);
          entry.ring.userData.outerMat.opacity = 0.7 - 0.35 * Math.sin(elapsed * 5.0 + entry.phase);
        }
      }

      // Pulse highlighted/inspected components
      const pulseGlow = 0.28 + 0.22 * Math.sin(elapsed * 4.5);
      if (st.activeGlowMeshes) {
        for (const item of st.activeGlowMeshes) {
          for (const mat of item.mats) {
            if (mat && mat.emissive) {
              mat.emissiveIntensity = item.strong ? pulseGlow * 1.65 : pulseGlow;
            }
          }
        }
      }

      renderer.render(scene, camera);

      // Update projected HTML callout labels at ~30 fps
      frameCounter++;
      if (frameCounter % 2 === 0 && st.probeEntries.length > 0) {
        const w = container.clientWidth;
        const h = container.clientHeight;
        const nextLabels = st.probeEntries.map((entry) => {
          projVec.copy(entry.labelWorld);
          projVec.project(camera);
          const visible = projVec.z >= -1 && projVec.z <= 1;
          const rawX = (projVec.x * 0.5 + 0.5) * w;
          const rawY = (-projVec.y * 0.5 + 0.5) * h;
          return {
            key: entry.key,
            x: Math.max(82, Math.min(w - 82, rawX)),
            y: Math.max(38, Math.min(h - 86, rawY)),
            visible,
            badge: entry.badge,
            pinLabel: entry.pinLabel,
            hex: entry.hex,
          };
        });
        setLabelPositions(nextLabels);
      }
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.removeEventListener('start', cancelAnim);
      controls.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update Bare PCB & Ghost/X-Ray visibility and Component Highlights
  useEffect(() => {
    const st = stateRef.current;
    if (!st.pcbRoot) return;

    const stepComps = new Set(step?.highlightComponents || []);
    const glowList = [];

    for (const [, info] of st.origMaterials.entries()) {
      const comp = info.compName;
      const isBoard = comp === 'Board';
      const meshes = st.compMeshes.get(comp) || [];

      for (const mesh of meshes) {
        if (!isBoard) {
          mesh.visible = !bareMode;
        } else {
          mesh.visible = true;
        }
      }

      const isInspected = inspectComponent && comp === inspectComponent;
      const isStepHighlight = !isBoard && stepComps.has(comp);

      for (const mat of info.materials) {
        if (!mat) continue;
        // Ghost transparency for non-board tall parts
        if (!isBoard && ghostParts && !isInspected) {
          mat.transparent = true;
          mat.opacity = 0.28;
          mat.depthWrite = false;
        } else {
          mat.transparent = false;
          mat.opacity = 1.0;
          mat.depthWrite = true;
        }

        if (mat.emissive) {
          if (isInspected) {
            mat.emissive.setHex(0xf97316);
            mat.emissiveIntensity = 0.65;
            glowList.push({ mats: [mat], strong: true });
          } else if (isStepHighlight && !bareMode) {
            mat.emissive.setHex(0x38bdf8);
            mat.emissiveIntensity = 0.25;
            glowList.push({ mats: [mat], strong: false });
          } else {
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
          }
        }
        mat.needsUpdate = true;
      }
    }

    st.activeGlowMeshes = glowList;
  }, [loading, bareMode, ghostParts, step?.id, inspectComponent]);

  // Rebuild 3D probes & target rings whenever step or bareMode changes
  useEffect(() => {
    const st = stateRef.current;
    if (!st.probeGroup || !step) return;

    // Clear previous probes
    while (st.probeGroup.children.length > 0) {
      st.probeGroup.remove(st.probeGroup.children[0]);
    }
    st.probeEntries = [];

    const probes = step.probes || [];
    const total = probes.length;

    // Compute shared centroid of probes so close pads fan radially outward without colliding!
    const anchors = probes.map((p) => new THREE.Vector3(...getProbePos(p.pinId, bareMode)));
    const centroid = new THREE.Vector3();
    anchors.forEach((a) => centroid.add(a));
    if (total > 0) centroid.divideScalar(total);

    probes.forEach((p, idx) => {
      const pinInfo = PIN_COORDS[p.pinId];
      const anchor = anchors[idx];
      const side = pinInfo?.side || 'top';
      const style = ROLE_STYLES[p.role] || ROLE_STYLES.red;

      // Radial outward vector in XZ plane from centroid (fallback to evenly spaced angles)
      const radial = new THREE.Vector3(anchor.x - centroid.x, 0, anchor.z - centroid.z);
      if (radial.lengthSq() < 0.05) {
        const ang = (idx / Math.max(1, total)) * Math.PI * 2 + 0.6;
        radial.set(Math.cos(ang), 0, Math.sin(ang));
      } else {
        radial.normalize();
      }

      let dir;
      if (side === 'bottom') {
        dir = new THREE.Vector3(radial.x * 0.58, -1.0, radial.z * 0.58 + 0.18).normalize();
      } else if (side === 'left') {
        dir = new THREE.Vector3(-1.0, 0.45, radial.z * 0.55).normalize();
      } else {
        // Fan cleanly outward at ~32° tilt so 2 or 3 probes on adjacent 2.5mm pads never touch!
        dir = new THREE.Vector3(radial.x * 0.65, 1.0, radial.z * 0.65).normalize();
      }

      const probeMesh = buildProbeMesh(p.role);
      const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      probeMesh.quaternion.copy(quat);
      probeMesh.position.copy(anchor);
      st.probeGroup.add(probeMesh);

      // Pulsing target ring right at contact surface
      const ring = buildTargetRing(style.color, side);
      const ringPos = anchor.clone();
      if (side === 'bottom') ringPos.y -= 0.08;
      else if (side === 'left') ringPos.x -= 0.08;
      else ringPos.y += 0.08;
      ring.position.copy(ringPos);
      st.probeGroup.add(ring);

      const labelWorld = anchor.clone().addScaledVector(dir, 12.0);
      st.probeEntries.push({
        key: `${step.id}-${idx}-${p.pinId}`,
        probe: probeMesh,
        ring,
        anchor,
        approachDir: dir,
        labelWorld,
        phase: idx * 1.4,
        badge: style.badge,
        pinLabel: pinInfo?.label || p.pinId,
        hex: style.hex,
      });
    });

    if (!loading) {
      focusOnProbes(step, bareMode);
    }
  }, [step?.id, bareMode, loading]);

  // Focus on specific pin when user clicks a probe badge in the right panel
  useEffect(() => {
    if (!focusedPinId || loading) return;
    const info = PIN_COORDS[focusedPinId];
    if (!info) return;
    const [x, y, z] = getProbePos(focusedPinId, bareMode);
    if (info.side === 'bottom') {
      flyTo([x + 6, -26, z + 14], [x, y, z], 'pin');
    } else if (info.side === 'left') {
      flyTo([x - 24, y + 14, z + 18], [x, y, z], 'pin');
    } else {
      flyTo([x + 6, y + 25, z + 18], [x, y, z], 'pin');
    }
  }, [focusedPinId]);

  // Focus on suspect component when clicked inside Fault Diagnosis!
  useEffect(() => {
    if (!inspectComponent || loading) return;
    const c = COMP_CENTERS[inspectComponent];
    if (!c) return;
    const [x, y, z] = c.center;
    flyTo([x + 6, y + 26, z + 20], [x, y, z], 'inspect');
  }, [inspectComponent]);

  const cameraPresets = [
    { id: 'auto', label: 'Auto-Focus', icon: Focus, onClick: () => focusOnProbes(step, bareMode) },
    { id: 'iso', label: 'Iso 3D', icon: Box, onClick: () => flyTo([12, 62, 54], [-3, 1, 0], 'iso') },
    { id: 'top', label: 'Top', icon: ArrowDown, onClick: () => flyTo([-2, 82, 0.1], [-2, 1, 0], 'top') },
    { id: 'bottom', label: 'Bottom', icon: ArrowUp, onClick: () => flyTo([-2, -82, 0.1], [-2, 0, 0], 'bottom') },
    { id: 'left', label: 'pH BNC', icon: RotateCcw, onClick: () => flyTo([-52, 24, 34], [-18, 4, 0], 'left') },
    { id: 'right', label: 'Power / USB', icon: Cpu, onClick: () => flyTo([38, 32, 34], [18, 2, 4], 'right') },
  ];

  return (
    <div className="viewer-shell">
      {/* Top 3D Perspective Bar */}
      <div className="viewer-toolbar">
        <div className="toolbar-group">
          {cameraPresets.map((preset) => {
            const Icon = preset.icon;
            return (
              <button
                key={preset.id}
                type="button"
                className={`v-btn ${activeView === preset.id ? 'active' : ''}`}
                onClick={preset.onClick}
                title={`Switch 3D camera to ${preset.label}`}
              >
                <Icon size={13} />
                <span>{preset.label}</span>
              </button>
            );
          })}
        </div>

        <div className="toolbar-group">
          <button
            type="button"
            className={`v-btn ${bareMode ? 'active-warn' : ''}`}
            onClick={() => setBareMode((v) => !v)}
            title="Toggle between Bare Unpopulated PCB (Stage 0) and Fully Soldered PCB"
          >
            <Layers size={13} />
            <span>{bareMode ? 'Bare PCB' : 'Populated'}</span>
          </button>
          <button
            type="button"
            className={`v-btn ${ghostParts ? 'active' : ''}`}
            onClick={() => setGhostParts((v) => !v)}
            title="Make 3D components semi-transparent to see hidden pads & traces"
          >
            <Eye size={13} />
            <span>X-Ray</span>
          </button>
          <button
            type="button"
            className={`v-btn ${showLabels ? 'active' : ''}`}
            onClick={() => setShowLabels((v) => !v)}
            title="Show/Hide 3D probe callout labels"
          >
            <Tag size={13} />
            <span>Labels</span>
          </button>
          <button
            type="button"
            className={`v-btn ${animateProbes ? 'active' : ''}`}
            onClick={() => setAnimateProbes((v) => !v)}
            title="Toggle probe pointing animation"
          >
            <Sparkles size={13} />
          </button>
        </div>
      </div>

      {/* Three.js Canvas Mount */}
      <div className="viewer-canvas-wrap" ref={mountRef}>
        {loading && (
          <div className="viewer-overlay-msg">
            <div className="spinner" />
            <span>Loading Blender 3D PCB Model (Rev 2.1 Y5)...</span>
          </div>
        )}
        {loadError && (
          <div className="viewer-overlay-msg error">
            <span>{loadError}</span>
          </div>
        )}

        {/* Projected 3D Callout Pins */}
        {!loading && showLabels && (
          <div className="labels-layer">
            {labelPositions.map(
              (lbl) =>
                lbl.visible && (
                  <div
                    key={lbl.key}
                    className="probe-callout"
                    style={{
                      left: `${lbl.x}px`,
                      top: `${lbl.y}px`,
                      borderColor: lbl.hex,
                    }}
                  >
                    <span className="callout-dot" style={{ background: lbl.hex }} />
                    <strong style={{ color: lbl.hex }}>{lbl.badge}</strong>
                    <span className="callout-pin">{lbl.pinLabel}</span>
                  </div>
                )
            )}
          </div>
        )}

        {/* Inspecting Suspect Component Banner */}
        {inspectComponent && (
          <div className="inspect-banner">
            <span>
              Highlighting suspect component: <strong>{inspectComponent}</strong>
            </span>
            <button type="button" onClick={() => onSelectComponent(null)}>
              Clear Highlight
            </button>
          </div>
        )}

        {/* Bottom-left Coordinate & Orbit Legend */}
        <div className="viewer-hud">
          <div className="hud-coords">
            {(step?.probes || []).map((p) => {
              const info = PIN_COORDS[p.pinId];
              const st = ROLE_STYLES[p.role] || ROLE_STYLES.red;
              return (
                <div key={`${p.role}-${p.pinId}`} className="hud-chip">
                  <span className="hud-dot" style={{ background: st.hex }} />
                  <span className="hud-role">{st.badge}:</span>
                  <strong>{info?.label || p.pinId}</strong>
                  {info?.pcbMm && (
                    <span className="hud-mm">
                      ({info.pcbMm[0].toFixed(1)}, {info.pcbMm[1].toFixed(1)} mm · {info.side})
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          <div className="hud-hint">
            Left-drag: Rotate · Right-drag: Pan · Scroll: Zoom · Blender GLB (65×45 mm)
          </div>
        </div>
      </div>
    </div>
  );
}
