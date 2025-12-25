'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { XR, ARButton, useHitTest, Interactive, useXR } from '@react-three/xr';
import { Vector3, Matrix4, Quaternion } from 'three';
import { useGLTF, Environment, Text, Billboard, Line, Center, OrbitControls } from '@react-three/drei';
import { Box3 } from 'three';
import { QRCodeSVG } from 'qrcode.react';

declare global {
    namespace JSX {
        interface IntrinsicElements {
            'model-viewer': any;
        }
    }
}

// Hardcoding API URL for mobile compatibility
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://localhost:8000';

interface XRProductViewerProps {
    modelUrl: string;
    scale?: string; // "x y z" string
    dimensions?: { width: number; height: number; depth: number };
    productName?: string;
    colors?: { name: string; value: string }[];
}

function SessionHandler({ onStart, onEnd }: { onStart: () => void, onEnd: () => void }) {
    const { isPresenting } = useXR();
    useEffect(() => {
        console.log("SessionHandler: isPresenting changed to", isPresenting);
        if (isPresenting) {
            console.log("SessionHandler: Starting session...");
            onStart();
        } else {
            console.log("SessionHandler: Ending session...");
            onEnd();
        }
    }, [isPresenting, onStart, onEnd]);
    return null;
}



function Reticle({ onPlace }: { onPlace: (pos: Vector3) => void }) {
    const reticleRef = useRef<any>(null);
    const [hit, setHit] = useState(false);

    useHitTest((hitMatrix: Matrix4) => {
        if (reticleRef.current) {
            hitMatrix.decompose(
                reticleRef.current.position,
                reticleRef.current.quaternion,
                reticleRef.current.scale
            );
            reticleRef.current.visible = true;
            setHit(true);
        }
    });

    // useFrame(() => {
    //     if (!reticleRef.current) return;
    //     reticleRef.current.rotation.z += 0.02;
    // });

    return (
        <group ref={reticleRef} visible={false}>
            <mesh rotation-x={-Math.PI / 2}>
                <ringGeometry args={[0.1, 0.11, 32]} />
                <meshBasicMaterial color="white" />
            </mesh>
            <mesh>
                <sphereGeometry args={[0.02]} />
                <meshBasicMaterial color="white" />
            </mesh>
            <Billboard position={[0, 0.2, 0]}>
                <Text fontSize={0.05} color="white" anchorX="center" anchorY="bottom">
                    Tap to Place
                </Text>
            </Billboard>
            {hit && (
                <Interactive onSelect={() => onPlace(reticleRef.current.position.clone())}>
                    <mesh rotation-x={-Math.PI / 2} visible={false}>
                        <planeGeometry args={[10, 10]} />
                        <meshBasicMaterial />
                    </mesh>
                </Interactive>
            )}
        </group>
    );
}



function DimensionLine({ start, end, label }: { start: Vector3, end: Vector3, label: string }) {
    const mid = new Vector3().addVectors(start, end).multiplyScalar(0.5);
    const color = "#ffffff"; // White color for visibility
    const thickness = 0.01; // 1cm thickness

    const length = start.distanceTo(end);
    const direction = new Vector3().subVectors(end, start).normalize();
    const quaternion = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction);

    console.log("Rendering DimensionLine", { start, end, length });

    return (
        <group renderOrder={1}>
            {/* The Line (Cylinder) */}
            <mesh position={mid} quaternion={quaternion} renderOrder={1}>
                <cylinderGeometry args={[thickness, thickness, length, 8]} />
                <meshBasicMaterial color={color} toneMapped={false} depthTest={false} />
            </mesh>

            {/* Endpoints (Arrows/Dots) */}
            <mesh position={start} renderOrder={1}>
                <sphereGeometry args={[thickness * 2]} />
                <meshBasicMaterial color={color} toneMapped={false} depthTest={false} />
            </mesh>
            <mesh position={end} renderOrder={1}>
                <sphereGeometry args={[thickness * 2]} />
                <meshBasicMaterial color={color} toneMapped={false} depthTest={false} />
            </mesh>

            {/* Label */}
            <Billboard position={mid}>
                <group>
                    {/* Background for better readability */}
                    <mesh position={[0, 0, -0.01]}>
                        <planeGeometry args={[0.25, 0.08]} />
                        <meshBasicMaterial color="white" opacity={0.8} transparent depthTest={false} />
                    </mesh>
                    <Text
                        fontSize={0.08}
                        color="black"
                        anchorX="center"
                        anchorY="middle"
                        fontWeight="bold"
                        outlineWidth={0.005}
                        outlineColor="white"
                    >
                        {label}
                    </Text>
                </group>
            </Billboard>
        </group>
    );
}

function ProductModel({ url, position, scaleStr, dimensions, enableGestures = true, color }: { url: string, position: Vector3, scaleStr?: string, dimensions?: { width: number; height: number; depth: number }, enableGestures?: boolean, color?: string }) {
    const { scene } = useGLTF(url);
    const scaleVec = useRef(new Vector3(1, 1, 1));
    const [size, setSize] = useState<Vector3 | null>(null);
    const [modelOffsets, setModelOffsets] = useState<Vector3>(new Vector3(0, 0, 0));
    const [rotation, setRotation] = useState(0);

    // Gesture State
    const initialRotation = useRef(0);
    const initialAngle = useRef<number | null>(null);

    // Apply Color
    useEffect(() => {
        if (color && scene) {
            scene.traverse((child: any) => {
                if (child.isMesh) {
                    // Clone material to avoid affecting other instances or global cache if needed
                    // For simplicity, we modify directly but ideally should clone
                    // child.material = child.material.clone(); 
                    // child.material.color.set(color);

                    // Better approach: Check if it's a primary material we want to change
                    // For now, change all mesh colors to demonstrate
                    if (child.material && child.material.color) {
                        child.material.color.set(color);
                    }
                }
            });
        }
    }, [color, scene]);

    useEffect(() => {
        console.log("ProductModel: dimensions prop:", dimensions);
        console.log("ProductModel: scaleStr prop:", scaleStr);

        if (dimensions) {
            // Auto-scale based on dimensions
            // Calculate bounding box from MESHES ONLY to avoid invisible nodes/lights
            scene.updateMatrixWorld(true);
            const box = new Box3();
            scene.traverse((child) => {
                if ((child as any).isMesh) {
                    box.expandByObject(child);
                }
            });

            // If no meshes found (unlikely), fallback to scene
            if (box.isEmpty()) box.setFromObject(scene);

            const currentSize = new Vector3();
            box.getSize(currentSize);
            const center = new Vector3();
            box.getCenter(center);

            console.log("ProductModel: Original Size:", currentSize);

            // Strict scaling based on height to ensure 1:1 realism
            if (currentSize.y > 0) {
                const scale = dimensions.height / currentSize.y;
                scaleVec.current.set(scale, scale, scale);

                // Calculate the final size of the object in world units
                const finalSize = new Vector3(
                    currentSize.x * scale,
                    dimensions.height,
                    currentSize.z * scale
                );
                console.log("ProductModel: Calculated Scale:", scale);
                console.log("ProductModel: Final Size:", finalSize);
                setSize(finalSize);

                // Calculate offsets to center and ground the model
                // We want the bottom center of the model to be at (0,0,0)
                setModelOffsets(new Vector3(
                    -center.x * scale,
                    -box.min.y * scale,
                    -center.z * scale
                ));
            }
        } else if (scaleStr) {
            const [x, y, z] = scaleStr.split(' ').map(parseFloat);
            if (!isNaN(x) && !isNaN(y) && !isNaN(z)) {
                scaleVec.current.set(x, y, z);
                // Calculate size after scaling
                const box = new Box3().setFromObject(scene);
                const currentSize = new Vector3();
                box.getSize(currentSize);
                const center = new Vector3();
                box.getCenter(center);

                // Apply scale manually
                currentSize.multiply(scaleVec.current);
                setSize(currentSize);
                console.log("ProductModel: Manual Scale Size:", currentSize);

                // Grounding and centering for manual scale
                setModelOffsets(new Vector3(
                    -center.x * x,
                    -box.min.y * y,
                    -center.z * z
                ));
            }
        }
    }, [scaleStr, dimensions, scene]);

    // Touch Gesture Logic for Rotation
    useEffect(() => {
        if (!enableGestures) return;

        const handleTouchStart = (e: TouchEvent) => {
            if (e.touches.length === 2) {
                const dx = e.touches[0].clientX - e.touches[1].clientX;
                const dy = e.touches[0].clientY - e.touches[1].clientY;
                initialAngle.current = Math.atan2(dy, dx);
                initialRotation.current = rotation;
            }
        };

        const handleTouchMove = (e: TouchEvent) => {
            if (e.touches.length === 2 && initialAngle.current !== null) {
                const dx = e.touches[0].clientX - e.touches[1].clientX;
                const dy = e.touches[0].clientY - e.touches[1].clientY;
                const currentAngle = Math.atan2(dy, dx);
                const angleDiff = currentAngle - initialAngle.current;

                // Update rotation (inverted for natural feel)
                setRotation(initialRotation.current - angleDiff);
            }
        };

        const handleTouchEnd = () => {
            initialAngle.current = null;
        };

        window.addEventListener('touchstart', handleTouchStart);
        window.addEventListener('touchmove', handleTouchMove);
        window.addEventListener('touchend', handleTouchEnd);

        return () => {
            window.removeEventListener('touchstart', handleTouchStart);
            window.removeEventListener('touchmove', handleTouchMove);
            window.removeEventListener('touchend', handleTouchEnd);
        };
    }, [rotation, enableGestures]);

    // Calculate dimension line positions based on size
    // Model is grounded at Y=0, centered at X=0, Z=0
    const halfX = size ? size.x / 2 : 0;
    const height = size ? size.y : 0;
    const halfZ = size ? size.z / 2 : 0;
    const offset = 0.02; // Small offset for lines

    return (
        <group position={position}>
            {/* Rotating Group: Model + Labels */}
            <group rotation={[0, rotation, 0]}>
                {/* Apply offsets to center and ground the model */}
                <primitive object={scene} scale={scaleVec.current} position={modelOffsets} />

                {/* Dimension Lines - Aligned to edges */}
                {size && (
                    <>
                        {/* Width Line (Bottom Front) */}
                        <DimensionLine
                            start={new Vector3(-halfX, 0, halfZ + offset)}
                            end={new Vector3(halfX, 0, halfZ + offset)}
                            label={`${(size.x * 100).toFixed(0)} cm`}
                        />

                        {/* Height Line (Right Front) */}
                        <DimensionLine
                            start={new Vector3(halfX + offset, 0, halfZ + offset)}
                            end={new Vector3(halfX + offset, height, halfZ + offset)}
                            label={`${(size.y * 100).toFixed(0)} cm`}
                        />

                        {/* Depth Line (Right Bottom) */}
                        <DimensionLine
                            start={new Vector3(halfX + offset, 0, halfZ)}
                            end={new Vector3(halfX + offset, 0, -halfZ)}
                            label={`${(size.z * 100).toFixed(0)} cm`}
                        />

                        {/* Bounding Box Corners for better visualization (Optional) */}
                        <mesh position={[halfX, 0, halfZ]}>
                            <boxGeometry args={[0.02, 0.02, 0.02]} />
                            <meshBasicMaterial color="#2563eb" />
                        </mesh>
                        <mesh position={[-halfX, 0, halfZ]}>
                            <boxGeometry args={[0.02, 0.02, 0.02]} />
                            <meshBasicMaterial color="#2563eb" />
                        </mesh>
                        <mesh position={[halfX, 0, -halfZ]}>
                            <boxGeometry args={[0.02, 0.02, 0.02]} />
                            <meshBasicMaterial color="#2563eb" />
                        </mesh>
                    </>
                )}
            </group>
        </group>
    );
}

function ARScene({ modelUrl, scale, dimensions, selectedColor }: XRProductViewerProps & { selectedColor?: string }) {
    const [placement, setPlacement] = useState<Vector3 | null>(null);
    const { isPresenting } = useXR();

    return (
        <>
            <ambientLight intensity={1} />
            <directionalLight position={[5, 10, 5]} intensity={1} castShadow />
            <Environment preset="sunset" background={false} />

            {!isPresenting ? (
                // 360 Preview Mode (Not in AR)
                <>
                    <OrbitControls makeDefault />
                    <ProductModel
                        url={modelUrl}
                        position={new Vector3(0, 0, 0)}
                        scaleStr={scale}
                        dimensions={dimensions}
                        enableGestures={false} // Let OrbitControls handle rotation
                        color={selectedColor}
                    />
                </>
            ) : (
                // AR Mode
                !placement ? (
                    <Reticle onPlace={(pos) => setPlacement(pos)} />
                ) : (
                    <ProductModel
                        url={modelUrl}
                        position={placement}
                        scaleStr={scale}
                        dimensions={dimensions}
                        enableGestures={true}
                        color={selectedColor}
                    />
                )
            )}
        </>
    );
}

export default function XRProductViewer(props: XRProductViewerProps) {
    const [sessionStarted, setSessionStarted] = useState(false);
    const overlayRef = useRef<HTMLDivElement>(null);
    const [advice, setAdvice] = useState<string>('');
    const [isMobile, setIsMobile] = useState(true); // Default to true to avoid flash
    const [isIOS, setIsIOS] = useState(false);
    const [qrUrl, setQrUrl] = useState('');
    const modelViewerRef = useRef<any>(null);
    const [blobUrl, setBlobUrl] = useState<string | null>(null);
    const [selectedColor, setSelectedColor] = useState<string | undefined>(props.colors?.[0]?.value);


    const sanitizedModelUrl = React.useMemo(() => {
        if (!props.modelUrl) return '';
        return props.modelUrl.replace('localhost', '172.16.63.184').replace('127.0.0.1', '172.16.63.184');
    }, [props.modelUrl]);

    useEffect(() => {
        if (sessionStarted) {
            // Force transparent background for AR
            const originalBodyBg = document.body.style.backgroundColor;
            const originalHtmlBg = document.documentElement.style.backgroundColor;

            document.body.style.backgroundColor = 'transparent';
            document.documentElement.style.backgroundColor = 'transparent';

            return () => {
                document.body.style.backgroundColor = originalBodyBg;
                document.documentElement.style.backgroundColor = originalHtmlBg;
            };
        }
    }, [sessionStarted]);


    useEffect(() => {
        if (isIOS && sanitizedModelUrl) {
            const url = new URL(sanitizedModelUrl, window.location.origin).toString();
            fetch(url)
                .then(response => response.blob())
                .then(blob => {
                    // Force the correct MIME type for GLB
                    const glbBlob = new Blob([blob], { type: 'model/gltf-binary' });
                    const objectUrl = URL.createObjectURL(glbBlob);
                    setBlobUrl(objectUrl);
                })
                .catch(err => {
                    console.error("Failed to pre-fetch model for iOS:", err);
                    alert("Failed to download model for AR. Please check connection.");
                });
        }
    }, [isIOS, sanitizedModelUrl]);

    useEffect(() => {
        // Check if mobile
        const checkMobile = () => {
            const userAgent = navigator.userAgent || navigator.vendor || (window as any).opera;
            // Simple check: user agent or small screen
            const isMobileDevice = /android|iPad|iPhone|iPod/i.test(userAgent) || window.innerWidth < 768;
            setIsMobile(isMobileDevice);

            // Check specifically for iOS
            const isIOSDevice = /iPad|iPhone|iPod/.test(userAgent) && !(window as any).MSStream;
            setIsIOS(isIOSDevice);
        };

        checkMobile();
        window.addEventListener('resize', checkMobile);

        // Set URL for QR code
        // Replace localhost with specific IP if needed, or just use current href
        const url = window.location.href.replace('localhost', '172.16.63.184').replace('127.0.0.1', '172.16.63.184');
        setQrUrl(url);

        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    // Scanner state removed


    useEffect(() => {
        if (props.productName) {
            fetch(`${API_BASE_URL}/api/agent/advice`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ product_name: props.productName, specs: [] })
            })
                .then(res => res.json())
                .then(data => setAdvice(data.advice))
                .catch(console.error);
        }
    }, [props.productName]);



    return (
        <div className={`relative w-full h-full ${sessionStarted ? 'bg-transparent' : 'bg-black'}`}>
            {/* Desktop QR Code View */}
            {!isMobile && (
                <div className="absolute inset-0 z-[100] bg-zinc-900 flex flex-col items-center justify-center text-white p-8">
                    {/* ... existing desktop code ... */}
                    <div className="bg-white p-4 rounded-2xl shadow-2xl mb-8">
                        {qrUrl && <QRCodeSVG value={qrUrl} size={200} />}
                    </div>
                    <h2 className="text-3xl font-bold mb-4">View in AR</h2>
                    <p className="text-zinc-400 text-center max-w-md text-lg mb-8">
                        Scan this code with your mobile device to view this product in your space.
                    </p>
                    <div className="flex items-center gap-2 text-sm text-zinc-600 bg-zinc-950 px-4 py-2 rounded-full font-mono border border-zinc-800">
                        <span>🔗</span>
                        <span className="truncate max-w-[300px]">{qrUrl}</span>
                    </div>

                    {/* Bypass for testing */}
                    <button
                        onClick={() => setIsMobile(true)}
                        className="mt-12 text-zinc-600 hover:text-zinc-400 text-sm underline"
                    >
                        Continue on Desktop (Dev)
                    </button>
                </div>
            )}



            {/* iOS AR Button using model-viewer slot */}
            {!sessionStarted && isIOS && blobUrl && (
                <model-viewer
                    ref={modelViewerRef}
                    src={blobUrl}
                    ar
                    ar-modes="quick-look"
                    ar-scale="fixed"
                    ar-placement="floor"
                    camera-controls
                    disable-zoom
                    auto-rotate
                    shadow-intensity="1"
                    style={{
                        position: 'absolute',
                        bottom: '32px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        width: '200px',
                        height: '60px',
                        zIndex: 60,
                        backgroundColor: 'transparent',
                        '--poster-color': 'transparent'
                    } as any}
                >
                    <button
                        slot="ar-button"
                        className="w-full h-full bg-white text-black rounded-full font-bold shadow-lg flex items-center justify-center"
                    >
                        Start AR (iOS)
                    </button>
                </model-viewer>
            )}

            {!sessionStarted && (
                <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                    <div className="text-white text-center p-4">
                        <p className="mb-4">Point at floor and tap to place.</p>
                    </div>
                </div>
            )}

            {/* DOM Overlay for WebXR - Scoped Container */}
            <div id="ar-overlay" className="absolute inset-0 z-50 pointer-events-none">
                <div ref={overlayRef} className="absolute inset-0">
                    {sessionStarted && advice && (
                        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 w-[90%] max-w-md bg-white/90 backdrop-blur-md p-4 rounded-xl shadow-xl border border-indigo-100 animate-in slide-in-from-top-4 fade-in duration-500 pointer-events-auto">
                            <div className="flex items-start gap-3">
                                <div className="text-2xl">🤖</div>
                                <div className="flex-1">
                                    <h4 className="font-bold text-indigo-900 text-sm mb-1">AI Suggestion</h4>
                                    <p className="text-sm text-gray-800 leading-relaxed font-medium">{advice}</p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Color Picker UI */}
                {sessionStarted && props.colors && props.colors.length > 0 && (
                    <div className="absolute bottom-8 left-0 right-0 flex items-center justify-center gap-4 pointer-events-auto">
                        <div className="bg-white/90 backdrop-blur-md p-2 rounded-full shadow-lg flex gap-3">
                            {props.colors.map((c) => (
                                <button
                                    key={c.value}
                                    onClick={() => setSelectedColor(c.value)}
                                    className={`w-8 h-8 rounded-full border-2 transition-transform ${selectedColor === c.value ? 'border-indigo-600 scale-110' : 'border-transparent hover:scale-105'}`}
                                    style={{ backgroundColor: c.value }}
                                    aria-label={`Select color ${c.name}`}
                                />
                            ))}
                        </div>
                    </div>
                )}

            </div>


            {!isIOS && !sessionStarted && (
                <ARButton
                    className={`absolute bottom-8 left-1/2 -translate-x-1/2 bg-white text-black px-6 py-3 rounded-full font-bold shadow-lg z-[60]`}
                    sessionInit={{
                        requiredFeatures: ['hit-test', 'dom-overlay', 'camera-access'],
                        optionalFeatures: ['light-estimation'],
                        domOverlay: { root: document.getElementById('ar-overlay') || document.body }
                    }}
                    onError={(err) => {
                        console.error("AR Session Error:", err);
                        alert(`AR Error: ${err.message}`);
                    }}
                >
                    Start AR
                </ARButton>
            )}

            <Canvas dpr={[1, 2]} gl={{ antialias: true, alpha: true }} style={{ background: 'transparent' }}>
                <XR>
                    <>
                        <SessionHandler onStart={() => setSessionStarted(true)} onEnd={() => setSessionStarted(false)} />
                        <ARScene {...props} modelUrl={sanitizedModelUrl} selectedColor={selectedColor} />
                    </>
                </XR>
            </Canvas>
        </div>
    );
}
