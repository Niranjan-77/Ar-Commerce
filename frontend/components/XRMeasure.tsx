
'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { XR, ARButton, useHitTest, Interactive, useXR } from '@react-three/xr';
import { Vector3, Matrix4, BufferGeometry, Float32BufferAttribute } from 'three';
import { Line, Text, Billboard } from '@react-three/drei';
import AIAssistant from './AIAssistant';

type DimensionType = 'width' | 'height' | 'depth';

function MeasurementScene({
    points,
    currentDim,
    setWarning,
    cursorRef
}: {
    points: Record<DimensionType, Vector3[]>,
    currentDim: DimensionType,
    setWarning: (w: string | null) => void,
    cursorRef: React.MutableRefObject<Vector3>
}) {
    const reticleRef = useRef<any>(null);
    const dynamicLineRef = useRef<any>(null);
    const lastHitTime = useRef<number>(0);
    const currentWarningRef = useRef<string | null>(null);

    const updateWarning = (w: string | null) => {
        if (currentWarningRef.current !== w) {
            currentWarningRef.current = w;
            setWarning(w);
        }
    };

    useHitTest((hitMatrix: Matrix4, hit: any) => {
        // Smooth Reticle Movement (Lerp)
        const targetPos = new Vector3();
        const targetQuat = reticleRef.current.quaternion.clone();
        const targetScale = reticleRef.current.scale.clone();

        hitMatrix.decompose(targetPos, targetQuat, targetScale);

        // Lerp factor (0.1 = smooth, 1.0 = instant)
        reticleRef.current.position.lerp(targetPos, 0.5);
        reticleRef.current.quaternion.slerp(targetQuat, 0.5);
        reticleRef.current.scale.lerp(targetScale, 0.5);

        // Update shared cursor ref for "Add Point"
        cursorRef.current.copy(reticleRef.current.position);

        reticleRef.current.visible = true;
        lastHitTime.current = Date.now();

        // Distance Guidance
        const camPosition = new Vector3();
        // @ts-ignore - accessing camera position from hit test context if possible, 
        // but simpler to use the distance from the hit matrix translation to 0,0,0 relative to camera? 
        // Actually hitMatrix is in world space. We need camera position.
        // We can get camera from useThree() but useHitTest doesn't give it directly.
        // Let's do distance check in useFrame.
    });

    useFrame((state) => {
        const now = Date.now();

        // Tracking/Low Light Warning (Heuristic: No hits for 1s)
        if (now - lastHitTime.current > 1000) {
            updateWarning("Low light or no surface detected. Move device.");
            if (reticleRef.current) reticleRef.current.visible = false;
        } else {
            // Check distance
            if (reticleRef.current && reticleRef.current.visible) {
                const dist = state.camera.position.distanceTo(reticleRef.current.position);
                if (dist < 0.2) updateWarning("Too Close! Move Back.");
                else if (dist > 3.0) updateWarning("Too Far! Move Closer.");
                else updateWarning(null);
            }
        }

        // Update dynamic line if we have exactly 1 point
        const currentPoints = points[currentDim];
        if (currentPoints.length === 1 && reticleRef.current && reticleRef.current.visible && dynamicLineRef.current) {
            const start = currentPoints[0];
            const end = reticleRef.current.position;
            // Update the Line geometry directly
            const positions = new Float32Array([start.x, start.y, start.z, end.x, end.y, end.z]);
            dynamicLineRef.current.geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
            dynamicLineRef.current.geometry.attributes.position.needsUpdate = true;
        }
    });

    return (
        <>
            <ambientLight intensity={1} />
            <pointLight position={[10, 10, 10]} />

            {/* Reticle - Improved Precision Visuals */}
            <group ref={reticleRef} visible={false}>
                {/* Visual Child Group - No Rotation (Consistent for all dims) */}
                <group rotation-z={0}>
                    {/* Outer Ring */}
                    <mesh rotation-x={-Math.PI / 2}>
                        <ringGeometry args={[0.04, 0.045, 32]} />
                        <meshBasicMaterial color="white" opacity={0.8} transparent />
                    </mesh>
                    {/* Center Dot (Precise) */}
                    <mesh rotation-x={-Math.PI / 2}>
                        <circleGeometry args={[0.003, 32]} />
                        <meshBasicMaterial color="#00ff00" /> {/* Green dot for precision */}
                    </mesh>
                    {/* Crosshair lines for alignment help */}
                    <mesh rotation-x={-Math.PI / 2}>
                        <planeGeometry args={[0.1, 0.001]} />
                        <meshBasicMaterial color="white" opacity={0.3} transparent />
                    </mesh>
                    <mesh rotation-x={-Math.PI / 2}>
                        <planeGeometry args={[0.001, 0.1]} />
                        <meshBasicMaterial color="white" opacity={0.3} transparent />
                    </mesh>
                </group>
            </group>

            {/* Dynamic Line (While Measuring) */}
            {points[currentDim].length === 1 && (
                <Line
                    ref={dynamicLineRef}
                    points={[points[currentDim][0], points[currentDim][0]]} // Initial dummy points
                    color="white"
                    lineWidth={3}
                />
            )}

            {/* Render Lines for All Dimensions */}
            {/* Render Lines for All Dimensions - Memoized */}
            <StaticMeasurements points={points} />
        </>
    );
}

function SessionHandler({ onStart, onEnd }: { onStart: () => void, onEnd: () => void }) {
    const { session } = useXR();
    useEffect(() => {
        if (session) onStart();
        else onEnd();
    }, [session, onStart, onEnd]);
    return null;
}

export default function XRMeasure() {
    const [isSupported, setIsSupported] = useState<boolean | null>(null);
    const [showAssistant, setShowAssistant] = useState(false);
    const [sessionStarted, setSessionStarted] = useState(false);

    // Multi-dimension State
    const [currentDim, setCurrentDim] = useState<DimensionType>('width');
    const [points, setPoints] = useState<Record<DimensionType, Vector3[]>>({
        width: [],
        height: [],
        depth: []
    });

    const [addPointTrigger, setAddPointTrigger] = useState(0);
    const [warning, setWarning] = useState<string | null>(null);
    const overlayRef = useRef<HTMLDivElement>(null);
    const cursorRef = useRef<Vector3>(new Vector3());

    useEffect(() => {
        if ('xr' in navigator) {
            (navigator as any).xr.isSessionSupported('immersive-ar')
                .then((supported: boolean) => setIsSupported(supported))
                .catch(() => setIsSupported(false));
        } else {
            setIsSupported(false);
        }
    }, []);

    const handleAddPoint = () => {
        // Use the shared cursor position directly
        const newPoint = new Vector3().copy(cursorRef.current);

        // Only add if not (0,0,0) - simple check, though 0,0,0 is valid it's unlikely to be the exact hit point
        if (newPoint.lengthSq() === 0) return;

        setPoints(prev => {
            const currentPoints = prev[currentDim];
            if (currentPoints.length < 2) {
                return { ...prev, [currentDim]: [...currentPoints, newPoint] };
            }
            return prev;
        });

        if (navigator.vibrate) navigator.vibrate(50);
    };

    const handleUndo = () => {
        setPoints(prev => {
            const currentPoints = prev[currentDim];
            if (currentPoints.length > 0) {
                return { ...prev, [currentDim]: currentPoints.slice(0, -1) };
            }
            return prev;
        });
    };

    const handleNextDim = () => {
        if (currentDim === 'width') setCurrentDim('height');
        else if (currentDim === 'height') setCurrentDim('depth');
        else setShowAssistant(true); // Finish
    };

    const getInstructions = () => {
        const p = points[currentDim];
        if (p.length === 0) return `Start measuring ${currentDim.toUpperCase()} `;
        if (p.length === 1) return `Place end point for ${currentDim.toUpperCase()}`;
        return `${currentDim.toUpperCase()} measured! Tap Next.`;
    };

    if (isSupported === false) {
        return (
            <div className="flex flex-col items-center justify-center h-full p-6 text-center bg-gray-50">
                <p>WebXR Not Supported. Use WebXR Viewer on iOS.</p>
            </div>
        );
    }

    return (
        <div className="relative w-full h-full bg-black" ref={overlayRef}>
            {/* Top Bar: Instructions */}
            <div className="absolute top-8 left-0 right-0 z-50 flex flex-col items-center pointer-events-none gap-2">
                <div className="bg-black/60 backdrop-blur-md text-white px-6 py-2 rounded-full font-bold shadow-lg border border-white/20">
                    {getInstructions()}
                </div>
            </div>

            {/* Center Alerts */}
            {warning && (
                <div className="absolute inset-0 z-40 flex items-center justify-center pointer-events-none">
                    <div className="bg-red-500/90 backdrop-blur-md text-white px-6 py-3 rounded-xl text-lg font-bold shadow-2xl animate-bounce border-2 border-white/50">
                        {warning}
                    </div>
                </div>
            )}

            {/* Dimension Selector (Interactive) */}
            <div className="absolute top-20 left-0 right-0 z-50 flex justify-center gap-2 pointer-events-auto">
                {(['width', 'height', 'depth'] as DimensionType[]).map(d => (
                    <button
                        key={d}
                        onClick={() => setCurrentDim(d)}
                        className={`px-4 py-2 rounded-full text-xs font-bold transition-all active:scale-95 touch-manipulation ${currentDim === d ? 'bg-white text-black shadow-lg scale-110' :
                            points[d].length === 2 ? 'bg-green-500 text-white' : 'bg-white/20 text-white/50 hover:bg-white/30'
                            }`}
                    >
                        {d.toUpperCase()}
                    </button>
                ))}
            </div>

            <Canvas dpr={[1, 2]} gl={{ preserveDrawingBuffer: true, antialias: true, alpha: true, powerPreference: 'high-performance' }}>
                <XR>
                    <SessionHandler onStart={() => setSessionStarted(true)} onEnd={() => setSessionStarted(false)} />
                    <MeasurementScene
                        points={points}
                        currentDim={currentDim}
                        setWarning={setWarning}
                        cursorRef={cursorRef}
                    />
                    {/* AddPointHandler removed - logic moved to main component via cursorRef */}
                </XR>
            </Canvas>

            {/* Bottom Controls */}
            <div className="absolute bottom-12 left-0 right-0 z-50 flex justify-center items-center gap-8 pointer-events-none">

                {/* Undo */}
                <button onClick={handleUndo} className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white pointer-events-auto active:scale-95">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" /></svg>
                </button>

                {/* Add Point (Only if < 2 points) */}
                {points[currentDim].length < 2 ? (
                    <button onClick={handleAddPoint} className="w-20 h-20 bg-white/20 backdrop-blur-md border-4 border-white rounded-full flex items-center justify-center text-white pointer-events-auto active:scale-95">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" /></svg>
                    </button>
                ) : (
                    /* Next / Finish Button */
                    <button onClick={handleNextDim} className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center text-white pointer-events-auto shadow-lg animate-bounce">
                        {currentDim === 'depth' ? 'Done' : 'Next'}
                    </button>
                )}

                {/* Reset / Clear All */}
                <button onClick={() => setPoints({ width: [], height: [], depth: [] })} className="w-12 h-12 bg-red-500/80 rounded-full flex items-center justify-center text-white pointer-events-auto active:scale-95">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </button>
            </div>


            {/* Start AR Button - Hidden when session started */}
            {!sessionStarted && (
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
                    <ARButton
                        className="px-6 py-3 bg-white text-black rounded-full font-bold shadow-lg"
                        sessionInit={{
                            requiredFeatures: ['hit-test', 'dom-overlay'],
                            optionalFeatures: ['light-estimation', 'camera-access'],
                            domOverlay: { root: overlayRef.current! }
                        }}
                    >
                        Start Measurement
                    </ARButton>
                </div>
            )}

            {
                showAssistant && (
                    <AIAssistant
                        width={points.width.length === 2 ? Math.round(points.width[0].distanceTo(points.width[1]) * 100) : 0}
                        height={points.height.length === 2 ? Math.round(points.height[0].distanceTo(points.height[1]) * 100) : 0}
                        depth={points.depth.length === 2 ? Math.round(points.depth[0].distanceTo(points.depth[1]) * 100) : 0}
                        onClose={() => setShowAssistant(false)}
                    />
                )
            }
        </div >
    );
}

// AddPointHandler removed

const StaticMeasurements = React.memo(function StaticMeasurements({ points }: { points: Record<DimensionType, Vector3[]> }) {
    return (
        <>
            {(['width', 'height', 'depth'] as DimensionType[]).map(dim => {
                const dimPoints = points[dim];
                if (dimPoints.length < 2) return null;

                const start = dimPoints[0];
                const end = dimPoints[1];
                const distance = start.distanceTo(end);
                const midPoint = new Vector3().addVectors(start, end).multiplyScalar(0.5);

                // Color code dimensions: Width=White, Height=Yellow, Depth=Blue
                const color = dim === 'width' ? 'white' : dim === 'height' ? '#ffff00' : '#00ffff';

                return (
                    <group key={dim}>
                        <Line points={[start, end]} color={color} lineWidth={3} />
                        <mesh position={start}><sphereGeometry args={[0.008]} /><meshBasicMaterial color={color} /></mesh>
                        <mesh position={end}><sphereGeometry args={[0.008]} /><meshBasicMaterial color={color} /></mesh>

                        <Billboard position={midPoint}>
                            <group>
                                <mesh position={[0, 0, -0.001]}>
                                    <planeGeometry args={[0.14, 0.05]} />
                                    <meshBasicMaterial color="white" opacity={0.9} transparent />
                                </mesh>
                                <Text position={[0, 0.01, 0]} fontSize={0.015} color="gray" anchorX="center" anchorY="bottom">
                                    {dim.toUpperCase()}
                                </Text>
                                <Text position={[0, -0.005, 0]} fontSize={0.02} color="black" anchorX="center" anchorY="middle" fontWeight="bold">
                                    {(distance * 100).toFixed(0)} cm
                                </Text>
                            </group>
                        </Billboard>
                    </group>
                );
            })}
        </>
    );
});
