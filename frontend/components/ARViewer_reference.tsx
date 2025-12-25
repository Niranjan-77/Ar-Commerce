"use client";
import React, { useEffect, useRef } from 'react';

declare global {
    namespace JSX {
        interface IntrinsicElements {
            'model-viewer': any;
        }
    }
}

interface ARViewerProps {
    src: string;
    iosSrc?: string;
    alt: string;
    poster?: string;
    autoRotate?: boolean;
    cameraControls?: boolean;
    ar?: boolean;
    arModes?: string;
    scale?: string;
    arScale?: string;
    className?: string;
    style?: React.CSSProperties;
}

const ARViewer: React.FC<ARViewerProps> = ({
    src,
    iosSrc,
    alt,
    poster,
    autoRotate = true,
    cameraControls = true,
    ar = true,
    arModes = "webxr scene-viewer quick-look",
    scale = "1 1 1",
    arScale = "fixed",
    className,
    style,
}) => {
    const modelViewerRef = useRef<HTMLElement>(null);

    useEffect(() => {
        // Dynamically import model-viewer to avoid SSR issues
        import('@google/model-viewer').catch(console.error);
    }, []);

    return (
        <div className={`relative w-full h-full ${className || ''}`} style={style}>
            <model-viewer
                ref={modelViewerRef}
                src={src}
                ios-src={iosSrc}
                alt={alt}
                poster={poster}
                auto-rotate={autoRotate ? "" : undefined}
                camera-controls={cameraControls ? "" : undefined}
                ar={ar ? "" : undefined}
                ar-modes={arModes}
                onError={(e: any) => console.error('AR Error:', e)}
                ar-placement="floor"
                ar-scale={arScale}
                scale={scale}
                shadow-intensity="1"
                style={{ width: '100%', height: '100%' }}
            >
                <div slot="ar-button" className="absolute bottom-4 right-4">
                    <button className="bg-white text-black px-4 py-2 rounded-full shadow-lg font-semibold flex items-center gap-2 hover:bg-gray-100 transition-colors">
                        <span>View in your space</span>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M3 4a1 1 0 011-1h4a1 1 0 010 2H6.414l2.293 2.293a1 1 0 11-1.414 1.414L5 6.414V8a1 1 0 01-2 0V4zm9 1a1 1 0 010-2h4a1 1 0 011 1v4a1 1 0 01-2 0V6.414l-2.293 2.293a1 1 0 11-1.414-1.414L13.586 5H12zm-9 7a1 1 0 012 0v1.586l2.293-2.293a1 1 0 111.414 1.414L6.414 15H8a1 1 0 010 2H4a1 1 0 01-1-1v-4zm13-1a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 010-2h1.586l-2.293-2.293a1 1 0 111.414-1.414L15 13.586V12a1 1 0 011-1z" clipRule="evenodd" />
                        </svg>
                    </button>
                </div>
            </model-viewer>
        </div>
    );
};

export default ARViewer;
