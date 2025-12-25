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

    const [isDesktop, setIsDesktop] = React.useState(false);
    const [currentUrl, setCurrentUrl] = React.useState('');

    useEffect(() => {
        // Dynamically import model-viewer to avoid SSR issues
        import('@google/model-viewer').catch(console.error);

        // Check if desktop
        setIsDesktop(window.innerWidth > 768);
        setCurrentUrl(window.location.href);

        const handleResize = () => setIsDesktop(window.innerWidth > 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Import QRCode dynamically to avoid SSR issues if needed, but standard import is fine for client component
    const { QRCodeSVG } = require('qrcode.react');

    // AI Advice State
    const [advice, setAdvice] = React.useState<string>('');
    const [showAdvice, setShowAdvice] = React.useState(true);

    useEffect(() => {
        if (alt && !advice) {
            // Fetch advice
            // We need specs, but ARViewer only gets src/alt. 
            // Ideally we pass product object, but for now let's just pass name and empty specs 
            // or try to infer. The backend handles empty specs gracefully.
            fetch('https://172.16.63.184:8000/api/agent/advice', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ product_name: alt, specs: [] })
            })
                .then(res => res.json())
                .then(data => setAdvice(data.advice))
                .catch(console.error);
        }
    }, [alt]);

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

            {/* AI Advice Overlay */}
            {advice && showAdvice && (
                <div className="absolute top-4 left-1/2 transform -translate-x-1/2 w-[90%] max-w-md bg-white/95 backdrop-blur-md p-4 rounded-xl shadow-xl border border-indigo-100 animate-in slide-in-from-top-4 fade-in duration-500 z-20">
                    <div className="flex items-start gap-3">
                        <div className="text-2xl">🤖</div>
                        <div className="flex-1">
                            <h4 className="font-bold text-indigo-900 text-sm mb-1">AI Placement Tip</h4>
                            <p className="text-sm text-gray-700 leading-relaxed">{advice}</p>
                        </div>
                        <button
                            onClick={() => setShowAdvice(false)}
                            className="text-gray-400 hover:text-gray-600"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>
            )}

            {/* Desktop QR Code Overlay */}
            {isDesktop && currentUrl && (
                <div className="absolute top-4 left-4 bg-white/90 backdrop-blur p-3 rounded-xl shadow-lg border border-gray-200 flex flex-col items-center gap-2 max-w-[140px] animate-in fade-in zoom-in duration-300">
                    <div className="bg-white p-1 rounded-lg">
                        <QRCodeSVG value={currentUrl} size={100} />
                    </div>
                    <p className="text-[10px] font-bold text-center text-gray-600 leading-tight">
                        Scan to view in AR on mobile
                    </p>
                </div>
            )}
        </div>
    );
};

export default ARViewer;
