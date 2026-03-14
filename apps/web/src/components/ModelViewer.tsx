import { Canvas } from "@react-three/fiber";
import { OrbitControls, Stage, Grid, GizmoHelper, GizmoViewport } from "@react-three/drei";
import { Suspense, useState, useRef, useEffect } from "react";
import * as THREE from "three";
import { STLLoader } from "three/addons/loaders/STLLoader.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Maximize2, RotateCcw, Box } from "lucide-react";
import { cn } from "../lib/utils";

type ModelViewerProps = {
  url?: string;
  fileName?: string;
  className?: string;
};

function LoadedModel({ url, fileName }: { url: string; fileName: string }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null);
  const [gltfScene, setGltfScene] = useState<THREE.Group | null>(null);

  useEffect(() => {
    const ext = fileName.split(".").pop()?.toLowerCase();

    if (ext === "stl") {
      const loader = new STLLoader();
      loader.load(url, (geo) => {
        geo.computeVertexNormals();
        geo.center();
        setGeometry(geo);
      });
    } else if (ext === "glb" || ext === "gltf") {
      const loader = new GLTFLoader();
      loader.load(url, (gltf) => {
        const box = new THREE.Box3().setFromObject(gltf.scene);
        const center = box.getCenter(new THREE.Vector3());
        gltf.scene.position.sub(center);
        setGltfScene(gltf.scene);
      });
    }
  }, [url, fileName]);

  if (gltfScene) {
    return (
      <group ref={groupRef}>
        <primitive object={gltfScene} />
      </group>
    );
  }

  if (geometry) {
    return (
      <mesh ref={meshRef} geometry={geometry}>
        <meshStandardMaterial
          color="#6b8cff"
          metalness={0.3}
          roughness={0.4}
          envMapIntensity={0.8}
        />
      </mesh>
    );
  }

  return null;
}

function DemoModel() {
  return (
    <group>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[2, 0.4, 1.5]} />
        <meshStandardMaterial color="#6b8cff" metalness={0.3} roughness={0.4} />
      </mesh>
      <mesh position={[-0.7, 0.7, 0]}>
        <boxGeometry args={[0.4, 1, 1.5]} />
        <meshStandardMaterial color="#6b8cff" metalness={0.3} roughness={0.4} />
      </mesh>
      {[0, 0.5].map((x) =>
        [-0.5, 0.5].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, -0.05, z]}>
            <cylinderGeometry args={[0.1, 0.1, 0.4, 16]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.3} />
          </mesh>
        )),
      )}
    </group>
  );
}

export function ModelViewer({ url, fileName, className }: ModelViewerProps) {
  const [wireframe, setWireframe] = useState(false);

  const hasModel = url && fileName;

  return (
    <div className={cn("relative rounded-xl border border-surface-200 bg-white overflow-hidden", className)}>
      <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5">
        <span className="rounded-md bg-surface-900/70 px-2 py-1 text-xs font-medium text-white backdrop-blur-sm">
          {hasModel ? fileName : "Demo Model"}
        </span>
      </div>
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1">
        <button
          onClick={() => setWireframe(!wireframe)}
          className={cn(
            "rounded-md p-1.5 backdrop-blur-sm transition-colors",
            wireframe ? "bg-primary-500/80 text-white" : "bg-surface-900/50 text-white hover:bg-surface-900/70",
          )}
          title="Toggle wireframe"
        >
          <Box className="h-3.5 w-3.5" />
        </button>
      </div>
      <Canvas
        camera={{ position: [4, 3, 4], fov: 45 }}
        className="!h-full"
        style={{ height: "100%", minHeight: 350 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <color attach="background" args={["#f8fafc"]} />
        <Suspense fallback={null}>
          <Stage
            intensity={0.5}
            environment="city"
            adjustCamera={1.2}
          >
            {hasModel ? (
              <LoadedModel url={url} fileName={fileName} />
            ) : (
              <DemoModel />
            )}
          </Stage>
          <Grid
            args={[20, 20]}
            cellSize={0.5}
            cellThickness={0.5}
            cellColor="#e2e8f0"
            sectionSize={2}
            sectionThickness={1}
            sectionColor="#cbd5e1"
            fadeDistance={15}
            position={[0, -1.5, 0]}
          />
        </Suspense>
        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.1}
          minDistance={2}
          maxDistance={20}
        />
        <GizmoHelper alignment="bottom-right" margin={[60, 60]}>
          <GizmoViewport labelColor="white" axisHeadScale={0.8} />
        </GizmoHelper>
      </Canvas>
    </div>
  );
}
