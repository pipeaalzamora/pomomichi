import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CatAvatar } from '../types';

interface Cat3DViewerProps {
  cat: CatAvatar;
  className?: string;
}

export const Cat3DViewer: React.FC<Cat3DViewerProps> = ({ cat, className = '' }) => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL guard
    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    // Scene setup
    const scene = new THREE.Scene();
    scene.background = null; // transparent

    const camera = new THREE.PerspectiveCamera(
      40,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    );
    camera.position.set(0, 1.2, 4.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // PMREM Studio Environment Map for realistic PBR reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 2.0;
    controls.maxDistance = 8.0;
    controls.maxPolarAngle = Math.PI / 2 + 0.1; // Don't go far below ground
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.2;

    // Stop auto-rotate on user interaction
    controls.addEventListener('start', () => {
      controls.autoRotate = false;
    });

    // Lighting rig
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffedd5, 1.5); // warm key
    keyLight.position.set(4, 7, 4);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xbae6fd, 0.8); // cool fill
    fillLight.position.set(-4, 3, -3);
    scene.add(fillLight);

    // Ground shadow receiver plane
    const shadowGeo = new THREE.PlaneGeometry(8, 8);
    const shadowMat = new THREE.ShadowMaterial({ opacity: 0.2 });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.35;
    shadowPlane.receiveShadow = !isSoftwareGl;
    scene.add(shadowPlane);

    // --- PROCEDURAL 3D CAT MODEL (Composite 8-Part Group) ---
    const catGroup = new THREE.Group();
    scene.add(catGroup);

    // Colors from cat props or analyzed data
    const primaryHex = (cat as any).primaryColor || cat.colorTheme?.primary || '#F97316';
    const secondaryHex = (cat as any).secondaryColor || '#FFFFFF';
    const eyeHex = (cat as any).eyeColor || '#10B981';

    const mainMat = new THREE.MeshStandardMaterial({
      color: primaryHex,
      roughness: 0.45,
      metalness: 0.05,
    });

    const accentMat = new THREE.MeshStandardMaterial({
      color: secondaryHex,
      roughness: 0.55,
    });

    const eyeMat = new THREE.MeshPhysicalMaterial({
      color: eyeHex,
      roughness: 0.1,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    });

    const pupilMat = new THREE.MeshStandardMaterial({
      color: '#0F172A',
      roughness: 0.05,
    });

    const pinkMat = new THREE.MeshStandardMaterial({
      color: '#FDA4AF',
      roughness: 0.6,
    });

    const noseMat = new THREE.MeshStandardMaterial({
      color: '#FB7185',
      roughness: 0.4,
    });

    // 1. Body (Capsule smooth torso)
    const bodyGeo = new THREE.CapsuleGeometry(0.55, 0.8, 16, 16);
    const body = new THREE.Mesh(bodyGeo, mainMat);
    body.position.set(0, -0.45, 0);
    body.rotation.z = Math.PI / 16;
    body.castShadow = true;
    body.receiveShadow = true;
    catGroup.add(body);

    // 2. Chest / Collar Ruff (Fluffy white ruff)
    const ruffGeo = new THREE.SphereGeometry(0.48, 24, 24);
    const ruff = new THREE.Mesh(ruffGeo, accentMat);
    ruff.position.set(0, -0.15, 0.25);
    ruff.scale.set(1.1, 0.9, 0.8);
    ruff.castShadow = true;
    catGroup.add(ruff);

    // 3. Head (Sphere smooth cranium)
    const headGeo = new THREE.SphereGeometry(0.72, 32, 32);
    const head = new THREE.Mesh(headGeo, mainMat);
    head.position.set(0, 0.5, 0.05);
    head.castShadow = true;
    catGroup.add(head);

    // 4. Muzzle & Cheeks
    const muzzleGeo = new THREE.SphereGeometry(0.32, 24, 24);
    const muzzle = new THREE.Mesh(muzzleGeo, accentMat);
    muzzle.position.set(0, 0.32, 0.58);
    muzzle.scale.set(1.2, 0.75, 0.9);
    muzzle.castShadow = true;
    catGroup.add(muzzle);

    // 5. Ears (Left & Right sculpted ears)
    const earGeo = new THREE.ConeGeometry(0.28, 0.55, 20);
    
    const leftEar = new THREE.Mesh(earGeo, mainMat);
    leftEar.position.set(-0.42, 1.22, 0.05);
    leftEar.rotation.z = -Math.PI / 8;
    leftEar.rotation.x = Math.PI / 16;
    leftEar.castShadow = true;
    catGroup.add(leftEar);

    const rightEar = new THREE.Mesh(earGeo, mainMat);
    rightEar.position.set(0.42, 1.22, 0.05);
    rightEar.rotation.z = Math.PI / 8;
    rightEar.rotation.x = Math.PI / 16;
    rightEar.castShadow = true;
    catGroup.add(rightEar);

    // Inner Ears
    const innerEarGeo = new THREE.ConeGeometry(0.16, 0.35, 16);
    const leftInner = new THREE.Mesh(innerEarGeo, pinkMat);
    leftInner.position.set(-0.42, 1.2, 0.12);
    leftInner.rotation.z = -Math.PI / 8;
    catGroup.add(leftInner);

    const rightInner = new THREE.Mesh(innerEarGeo, pinkMat);
    rightInner.position.set(0.42, 1.2, 0.12);
    rightInner.rotation.z = Math.PI / 8;
    catGroup.add(rightInner);

    // 6. Eyes (Spheres with glassy pupils)
    const eyeGeo = new THREE.SphereGeometry(0.13, 24, 24);
    
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.27, 0.62, 0.58);
    catGroup.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(0.27, 0.62, 0.58);
    catGroup.add(rightEye);

    // Pupils (vertical cat slits)
    const pupilGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.14, 12);
    const leftPupil = new THREE.Mesh(pupilGeo, pupilMat);
    leftPupil.position.set(-0.27, 0.62, 0.68);
    leftPupil.rotation.x = Math.PI / 2;
    catGroup.add(leftPupil);

    const rightPupil = new THREE.Mesh(pupilGeo, pupilMat);
    rightPupil.position.set(0.27, 0.62, 0.68);
    rightPupil.rotation.x = Math.PI / 2;
    catGroup.add(rightPupil);

    // Nose & Mouth
    const noseGeo = new THREE.ConeGeometry(0.06, 0.08, 12);
    const nose = new THREE.Mesh(noseGeo, noseMat);
    nose.position.set(0, 0.44, 0.78);
    nose.rotation.x = Math.PI / 2;
    catGroup.add(nose);

    // 7. Paws (Front paws sitting gracefully)
    const pawGeo = new THREE.SphereGeometry(0.2, 16, 16);
    
    const leftPaw = new THREE.Mesh(pawGeo, accentMat);
    leftPaw.position.set(-0.25, -1.05, 0.35);
    leftPaw.scale.set(1, 0.8, 1.3);
    leftPaw.castShadow = true;
    catGroup.add(leftPaw);

    const rightPaw = new THREE.Mesh(pawGeo, accentMat);
    rightPaw.position.set(0.25, -1.05, 0.35);
    rightPaw.scale.set(1, 0.8, 1.3);
    rightPaw.castShadow = true;
    catGroup.add(rightPaw);

    // 8. Tail (Curved elegant tail)
    const tailCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, -0.7, -0.4),
      new THREE.Vector3(0.6, -0.4, -0.8),
      new THREE.Vector3(0.8, 0.2, -0.6)
    );
    const tailGeo = new THREE.TubeGeometry(tailCurve, 24, 0.1, 12, false);
    const tail = new THREE.Mesh(tailGeo, mainMat);
    tail.castShadow = true;
    catGroup.add(tail);

    // Animation Loop
    let animationFrameId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      controls.update();

      // Gentle breathing motion on body and head
      const breath = Math.sin(elapsedTime * 2.5) * 0.025;
      body.scale.set(1 + breath, 1 + breath * 0.5, 1 + breath);
      head.position.y = 0.5 + breath * 0.5;

      renderer.render(scene, camera);
    };

    animate();

    // Resize handler
    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [cat]);

  return (
    <div
      ref={mountRef}
      className={`relative w-full h-80 sm:h-96 rounded-3xl overflow-hidden bg-gradient-to-b from-pink-50/70 via-orange-50/40 to-white dark:from-slate-900 dark:to-slate-950 border border-slate-200/80 dark:border-slate-800 shadow-inner ${className}`}
      title="Modelo 3D interactivo - Arrastra para girar, usa la rueda para hacer zoom"
    >
      <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm text-[11px] font-bold text-pink-600 dark:text-pink-400 pointer-events-none shadow-xs flex items-center gap-1.5">
        <span>✨</span>
        <span>Escultura 3D PBR en Tiempo Real</span>
      </div>

      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-slate-900/80 text-white backdrop-blur-sm text-[11px] font-semibold pointer-events-none shadow-md">
        💡 Arrastra para rotar · Rueda para zoom
      </div>
    </div>
  );
};
