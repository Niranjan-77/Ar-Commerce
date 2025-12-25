'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { XR, ARButton, useHitTest, Interactive, useXR } from '@react-three/xr';
import { Vector3, Matrix4 } from 'three';
import { useGLTF, Environment, Text, Billboard } from '@react-three/drei';

import { Box3 } from 'three';

interface XRProductViewerProps {
    modelUrl: string;
    scale?: string; // "x y z" string
    dimensions?: { width: number; height: number; depth: number };
}

function SessionHandler({ onStart, onEnd }: { onStart: () => void, onEnd: () => void }) {
    const { isPresenting } = useXR();
    useEffect(() => {
        if (isPresenting) onStart();
        else onEnd();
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

    // Hide if no hit for a while (optional, but good for feedback)
    useFrame(() => {
        if (!reticleRef.current) return;
        // Simple rotation to show it's active
        reticleRef.current.rotation.z += 0.02;
    });

    return (
        <group ref={reticleRef} visible={false}>
            {/* Ring */}
            <mesh rotation-x={-Math.PI / 2}>
                <ringGeometry args={[0.1, 0.11, 32]} />
                <meshBasicMaterial color="white" />
            </mesh>
            {/* Dot */}
            <mesh>
                <sphereGeometry args={[0.02]} />
                <meshBasicMaterial color="white" />
            </mesh>
            {/* Label */}
            <Billboard position={[0, 0.2, 0]}>
                <Text fontSize={0.05} color="white" anchorX="center" anchorY="bottom">
                    Tap to Place
                </Text>
            </Billboard>

            {/* Interactive Hit Area */}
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

function ProductModel({ url, position, scaleStr, dimensions, onMove }: { url: string, position: Vector3, scaleStr?: string, dimensions?: { width: number; height: number; depth: number }, onMove: () => void }) {
    const { scene } = useGLTF(url);
    const scaleVec = useRef(new Vector3(1, 1, 1));

    useEffect(() => {
        if (dimensions) {
            // Auto-scale based on dimensions
            const box = new Box3().setFromObject(scene);
            const size = new Vector3();
            box.getSize(size);

            // Calculate scale factors to match target dimensions
            // We use the largest scale factor required to fit within the box or match specific dimensions
            // Here we prioritize height as it's usually the most critical for furniture/appliances
            // Or we can try to match all if the aspect ratio is correct.
            // Let's try to match the largest dimension to ensure it fits?
            // Actually, if we have W/H/D, we can calculate the scale for each axis.
            // However, uniform scaling is usually preferred to avoid distortion.
            // Let's use height as the primary driver for scale if available, or average.

            // If the model is well-formed, uniform scaling should work.
            // Let's calculate scale based on height first.
            if (size.y > 0) {
                const scale = dimensions.height / size.y;
                scaleVec.current.set(scale, scale, scale);
            }
        } else if (scaleStr) {
            const [x, y, z] = scaleStr.split(' ').map(parseFloat);
            if (!isNaN(x) && !isNaN(y) && !isNaN(z)) {
                scaleVec.current.set(x, y, z);
            }
        }
    }, [scaleStr, dimensions, scene]);

    return (
        <group position={position}>
            <primitive object={scene} scale={scaleVec.current} />

            {/* Move Button floating above object */}
            <Billboard position={[0, 0.8, 0]}>
                <Interactive onSelect={onMove}>
                    <group>
                        <mesh position={[0, 0, -0.01]}>
                            <planeGeometry args={[0.3, 0.1]} />
                            <meshBasicMaterial color="black" opacity={0.7} transparent />
                        </mesh>
                        <Text fontSize={0.05} color="white" anchorX="center" anchorY="middle">
                            Move
                        </Text>
                    </group>
                </Interactive>
            </Billboard>
        </group>
    );
}

function ARScene({ modelUrl, scale, dimensions }: XRProductViewerProps) {
    const [placement, setPlacement] = useState<Vector3 | null>(null);

    return (
        <>
            <ambientLight intensity={1} />
            <directionalLight position={[5, 10, 5]} intensity={1} castShadow />
            <Environment preset="sunset" />

            {!placement ? (
                <Reticle onPlace={(pos) => setPlacement(pos)} />
            ) : (
                <ProductModel
                    url={modelUrl}
                    position={placement}
                    scaleStr={scale}
                    dimensions={dimensions}
                    onMove={() => setPlacement(null)}
                />
            )}
        </>
    );
}

export default function XRProductViewer(props: XRProductViewerProps) {
    const [sessionStarted, setSessionStarted] = useState(false);
    const overlayRef = useRef<HTMLDivElement>(null);

    return (
        <div className="relative w-full h-full bg-black">
            {!sessionStarted && (
                <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                    <div className="text-white text-center p-4">
                        <p className="mb-4">Point at floor and tap to place.</p>
                    </div>
                </div>
            )}

            <div ref={overlayRef} className="absolute inset-0 pointer-events-none">
                {/* Overlay UI if needed */}
            </div>

            <ARButton
                className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-white text-black px-6 py-3 rounded-full font-bold shadow-lg z-20"
                sessionInit={{
                    requiredFeatures: ['hit-test', 'dom-overlay'],
                    optionalFeatures: ['light-estimation'],
                    domOverlay: { root: overlayRef.current! }
                }}
            >
                Start AR
            </ARButton>

            <Canvas>
                <XR>
                    <SessionHandler onStart={() => setSessionStarted(true)} onEnd={() => setSessionStarted(false)} />
                    <ARScene {...props} />
                </XR>
            </Canvas>
        </div>
    );
}
