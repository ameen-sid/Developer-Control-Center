import React, { useState, useRef, useEffect } from 'react';
import { Upload, Box, Loader2, RotateCw, Maximize } from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';

export const ModelViewer: React.FC = () => {
    const [modelUrl, setModelUrl] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const containerRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const controlsRef = useRef<OrbitControls | null>(null);
    const currentModelRef = useRef<THREE.Object3D | null>(null);
    const frameIdRef = useRef<number | null>(null);

    // Initialize Three.js Scene
    useEffect(() => {
        if (!containerRef.current) return;

        // Scene setup
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x0a0a0a);
        sceneRef.current = scene;

        // Camera setup
        const camera = new THREE.PerspectiveCamera(
            45,
            containerRef.current.clientWidth / containerRef.current.clientHeight,
            0.1,
            1000
        );
        camera.position.set(5, 5, 5);
        cameraRef.current = camera;

        // Renderer setup
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
        renderer.setPixelRatio(window.devicePixelRatio);
        renderer.shadowMap.enabled = true;
        containerRef.current.appendChild(renderer.domElement);
        rendererRef.current = renderer;

        // Lights
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
        scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 1.2);
        directionalLight.position.set(5, 10, 7.5);
        directionalLight.castShadow = true;
        scene.add(directionalLight);

        const pointLight = new THREE.PointLight(0xffffff, 1);
        pointLight.position.set(-5, -5, -5);
        scene.add(pointLight);

        // Controls
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        controlsRef.current = controls;

        // Grid Helper
        const gridHelper = new THREE.GridHelper(10, 10, 0x444444, 0x222222);
        scene.add(gridHelper);

        // Animation loop
        const animate = () => {
            frameIdRef.current = requestAnimationFrame(animate);
            controls.update();
            renderer.render(scene, camera);
        };
        animate();

        // Resize handler
        const handleResize = () => {
            if (!containerRef.current || !cameraRef.current || !rendererRef.current) return;
            const width = containerRef.current.clientWidth;
            const height = containerRef.current.clientHeight;
            cameraRef.current.aspect = width / height;
            cameraRef.current.updateProjectionMatrix();
            rendererRef.current.setSize(width, height);
        };
        window.addEventListener('resize', handleResize);

        return () => {
            window.removeEventListener('resize', handleResize);
            if (frameIdRef.current) cancelAnimationFrame(frameIdRef.current);
            renderer.dispose();
            if (containerRef.current?.contains(renderer.domElement)) {
                containerRef.current.removeChild(renderer.domElement);
            }
        };
    }, []);

    const loadModel = (url: string, extension: string) => {
        if (!sceneRef.current) return;

        setIsLoading(true);
        setError(null);

        // Remove previous model
        if (currentModelRef.current) {
            sceneRef.current.remove(currentModelRef.current);
        }

        let loader: any;
        if (extension === 'glb' || extension === 'gltf') {
            loader = new GLTFLoader();
        } else if (extension === 'fbx') {
            loader = new FBXLoader();
        } else if (extension === 'obj') {
            loader = new OBJLoader();
        }

        if (!loader) {
            setError('Unsupported loader for this extension.');
            setIsLoading(false);
            return;
        }

        loader.load(
            url,
            (object: any) => {
                let model: THREE.Object3D;

                if (extension === 'glb' || extension === 'gltf') {
                    model = object.scene;
                } else {
                    model = object;
                }

                // Center and scale model
                const box = new THREE.Box3().setFromObject(model);
                const center = box.getCenter(new THREE.Vector3());
                const size = box.getSize(new THREE.Vector3());

                const maxDim = Math.max(size.x, size.y, size.z);
                const scale = 5 / maxDim;
                model.scale.setScalar(scale);

                model.position.x += (model.position.x - center.x) * scale;
                model.position.y += (model.position.y - center.y) * scale;
                model.position.z += (model.position.z - center.z) * scale;

                sceneRef.current?.add(model);
                currentModelRef.current = model;

                // Adjust camera
                if (cameraRef.current) {
                    cameraRef.current.position.set(size.x * scale * 2, size.y * scale * 2, size.z * scale * 2);
                    if (controlsRef.current) {
                        controlsRef.current.target.set(0, 0, 0);
                    }
                }

                setIsLoading(false);
            },
            (xhr: any) => {
                // Progress tracking if needed
            },
            (err: any) => {
                console.error('An error happened', err);
                setError('Failed to load the 3D model. Make sure it is a valid file.');
                setIsLoading(false);
            }
        );
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const fileName = file.name.toLowerCase();
        const extension = fileName.split('.').pop() || '';

        if (!['glb', 'gltf', 'fbx', 'obj'].includes(extension)) {
            setError("Unsupported format. Please upload .glb, .gltf, .fbx, or .obj");
            return;
        }

        if (modelUrl) URL.revokeObjectURL(modelUrl);

        const newUrl = URL.createObjectURL(file);
        setModelUrl(newUrl);
        loadModel(newUrl, extension);
    };

    const resetView = () => {
        if (controlsRef.current && cameraRef.current) {
            cameraRef.current.position.set(5, 5, 5);
            controlsRef.current.target.set(0, 0, 0);
            controlsRef.current.update();
        }
    };

    return (
        <div className="flex flex-col gap-4 animate-in fade-in duration-300">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-bold flex items-center gap-2">
                        <Box className="w-5 h-5 text-primary" />
                        Universal 3D Viewer
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                        Supports GLB, GLTF, FBX, and OBJ formats
                    </p>
                </div>

                <div className="flex gap-2">
                    <input
                        type="file"
                        ref={fileInputRef}
                        className="hidden"
                        accept=".glb,.gltf,.fbx,.obj"
                        onChange={handleFileSelect}
                    />
                    <button
                        onClick={resetView}
                        className="flex items-center gap-2 px-3 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors text-xs font-medium"
                    >
                        <RotateCw className="w-3.5 h-3.5" />
                        Reset View
                    </button>
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors text-sm font-medium shadow-lg shadow-primary/20"
                    >
                        <Upload className="w-4 h-4" />
                        Load 3D Model
                    </button>
                </div>
            </div>

            {error && (
                <div className="p-3 bg-destructive/10 text-destructive border border-destructive/20 rounded-md text-sm">
                    {error}
                </div>
            )}

            <div className="w-full h-[600px] bg-neutral-950 rounded-xl overflow-hidden relative border border-white/10 group">
                <div ref={containerRef} className="w-full h-full" />

                {isLoading && (
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center gap-3 z-10">
                        <Loader2 className="w-10 h-10 text-primary animate-spin" />
                        <p className="text-primary font-medium animate-pulse">Processing 3D Geometry...</p>
                    </div>
                )}

                {!modelUrl && !isLoading && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground p-8 text-center">
                        <Box className="w-16 h-16 mb-4 opacity-20" />
                        <p className="text-lg font-medium">No Model Loaded</p>
                        <p className="max-w-xs mt-2 text-sm opacity-60">
                            Drag and drop a 3D file here or use the button above to start viewing.
                        </p>
                    </div>
                )}

                <div className="absolute bottom-4 left-4 flex gap-4 text-[10px] text-white/40 font-mono uppercase tracking-widest pointer-events-none">
                    <span>Orbit: Left Click</span>
                    <span>Zoom: Scroll</span>
                    <span>Pan: Right Click</span>
                </div>

                <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="bg-black/50 backdrop-blur-md p-2 rounded-lg border border-white/10">
                        <Maximize className="w-4 h-4 text-white/70" />
                    </div>
                </div>
            </div>
        </div>
    );
};