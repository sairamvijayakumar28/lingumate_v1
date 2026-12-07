import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils, type VRM } from '@pixiv/three-vrm';
import { AnimationController } from '../../avatar/AnimationController';
import { ExpressionController, type ExpressionManagerLike } from '../../avatar/ExpressionController';
import { GazeController } from '../../avatar/GazeController';
import { LipSyncController } from '../../avatar/LipSyncController';
import { useTeacherStore } from '../../stores/useTeacherStore';
import { useSettingsStore } from '../../stores/useSettingsStore';

export const MODEL_URL = `${import.meta.env.BASE_URL}models/aiteacher.vrm`;
type Bone = 'head' | 'neck' | 'spine' | 'chest' | 'leftUpperArm' | 'rightUpperArm' | 'leftLowerArm' | 'rightLowerArm';
const BONES: Bone[] = ['head', 'neck', 'spine', 'chest', 'leftUpperArm', 'rightUpperArm', 'leftLowerArm', 'rightLowerArm'];

export default function Teacher3D({ onFail }: { onFail?: (message: string) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [slow, setSlow] = useState(false);
  const [info, setInfo] = useState('');

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let cancelled = false, visible = true, onScreen = true;
    let vrm: VRM | null = null;
    const cleanups: (() => void)[] = [];

    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); }
    catch { onFail?.('WebGL is not available.'); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
    camera.position.set(0, 1.3, 1.6);
    renderer.setClearColor(0x000000, 0); // transparent canvas
    scene.add(new THREE.AmbientLight(0xffffff, 0.35));
    const sun = new THREE.DirectionalLight(0xffffff, Math.PI); // MToon expects physically-based light levels
    sun.position.set(1, 1.5, 2); scene.add(sun);

    const gazeTarget = new THREE.Object3D();
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const anim = new AnimationController(reduced);
    let expr: ExpressionController | null = null, lip: LipSyncController | null = null, gaze: GazeController | null = null;

    const resize = () => {
      const w = el.clientWidth || 300, h = el.clientHeight || 400;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(el); cleanups.push(() => ro.disconnect());
    const io = new IntersectionObserver((e) => { onScreen = e[0]?.isIntersecting ?? true; }); io.observe(el); cleanups.push(() => io.disconnect());
    const vis = () => { visible = !document.hidden; };
    document.addEventListener('visibilitychange', vis); cleanups.push(() => document.removeEventListener('visibilitychange', vis));

    const loader = new GLTFLoader();
    loader.register((parser) => new VRMLoaderPlugin(parser));
    const watchdog = setTimeout(() => { if (!cancelled) setSlow(true); }, 20000);
    cleanups.push(() => clearTimeout(watchdog));
    const startLoad = () => loader.load(
      MODEL_URL,
      (gltf) => {
        if (cancelled) { return; }
        const loaded = gltf.userData.vrm as VRM | undefined;
        if (!loaded) { onFail?.('The file is not a valid VRM model.'); return; }
        vrm = loaded;
        if (vrm.meta?.metaVersion === '0') VRMUtils.rotateVRM0(vrm);
        vrm.scene.traverse((o) => { o.frustumCulled = false; });
        scene.add(vrm.scene);

        // Frame head and shoulders from the head bone (more reliable than a bounding box).
        vrm.scene.updateMatrixWorld(true);
        const hv = new THREE.Vector3();
        vrm.humanoid?.getNormalizedBoneNode('head')?.getWorldPosition(hv);
        const headY = hv.y > 0.3 && hv.y < 5 ? hv.y : 1.45;
        const focusY = headY - 0.12;
        const dist = Math.min(4, Math.max(0.8, headY));
        camera.position.set(0, focusY, dist); camera.lookAt(0, focusY, 0);
        gazeTarget.position.set(0, focusY, dist);
        const summary = `head y=${headY.toFixed(2)} camera z=${dist.toFixed(2)} expressions=${Object.keys(vrm.expressionManager?.expressionMap ?? {}).length}`;
        console.info('[LinguaMate 3D] model loaded:', summary);
        setInfo(summary);

        const bones: Partial<Record<Bone, THREE.Object3D | null>> = {};
        for (const b of BONES) bones[b] = vrm.humanoid?.getNormalizedBoneNode(b) ?? null;
        anim.setBones(bones as never);
        expr = new ExpressionController(vrm.expressionManager as unknown as ExpressionManagerLike);
        expr.startBlinking();
        lip = new LipSyncController(expr);
        gaze = new GazeController(vrm.lookAt, gazeTarget);
        gaze.lookAtStudent({ x: 0, y: focusY, z: dist });
        const ts = useTeacherStore.getState();
        anim.setState(ts.state); expr.setEmotion(ts.emotion);
        setReady(true);
      },
      (ev) => { if (ev.total) setProgress(Math.min(1, ev.loaded / ev.total)); },
      (err) => { console.error('[LinguaMate 3D] load error', err); if (!cancelled) onFail?.(`Could not load the teacher model (${err instanceof Error ? err.message : 'network error'}).`); },
    );
    // Check the file is really there first: a dev server answers a missing file with an HTML page.
    void (async () => {
      try {
        const r = await fetch(MODEL_URL, { method: 'HEAD' });
        if (!r.ok || (r.headers.get('content-type') ?? '').includes('text/html')) { if (!cancelled) onFail?.(`The teacher model file was not found at ${MODEL_URL}. Check that public/models/aiteacher.vrm exists, then restart "npm run dev".`); return; }
      } catch { /* offline: the service worker cache may still have it */ }
      if (!cancelled) startLoad();
    })();

    const unsub = useTeacherStore.subscribe((s, p) => {
      if (s.state !== p.state) anim.transitionTo(s.state);
      if (s.emotion !== p.emotion) expr?.setEmotion(s.emotion);
      if (s.speakToken !== p.speakToken) {
        if (s.speakingText) lip?.start(s.speakingText, useSettingsStore.getState().speechRate); else lip?.stop();
      }
    });
    cleanups.push(unsub);

    const clock = new THREE.Clock();
    renderer.setAnimationLoop(() => {
      const delta = Math.min(clock.getDelta(), 0.05);
      if (!visible || !onScreen || !vrm) return; // pause rendering when hidden
      anim.update(delta); lip?.update(delta); expr?.update(delta); gaze?.update(delta);
      vrm.update(delta);
      renderer.render(scene, camera);
    });

    return () => {
      cancelled = true;
      renderer.setAnimationLoop(null);
      cleanups.forEach((c) => c());
      lip?.stop(); expr?.dispose(); anim.dispose();
      if (vrm) { scene.remove(vrm.scene); VRMUtils.deepDispose(vrm.scene); }
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [onFail]);

  return (
    <div className="relative h-full w-full" ref={host} aria-label="3D English teacher" role="img">
      {!ready && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm text-slate-200">
          <div className="h-2 w-40 overflow-hidden rounded-full bg-white/20">
            <div className="h-full bg-brand-500 transition-all" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
          Loading teacher… {Math.round(progress * 100)}%
          {slow && <p className="max-w-xs px-4 text-center text-xs">This is taking long. The model is about 11 MB. If it never finishes, check the browser console (F12) for errors.</p>}
        </div>
      )}
      {info && new URLSearchParams(window.location.search).has('debug') && <p className="absolute bottom-1 left-1 z-20 rounded bg-black/60 px-2 py-0.5 text-[10px] text-white">{info}</p>}
    </div>
  );
}
