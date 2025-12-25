import React, { useState, useEffect } from 'react';

interface Product {
    id: string;
    name: string;
    price: number;
    thumbnail: string;
    description: string;
}

interface AIAssistantProps {
    width: number;
    height: number;
    depth?: number;
    onClose: () => void;
}

export default function AIAssistant({ width, height, depth = 0, onClose }: AIAssistantProps) {
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState('');
    const [recommendations, setRecommendations] = useState<Product[]>([]);

    useEffect(() => {
        const fetchRecommendations = async () => {
            try {
                const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://localhost:8000';
                const res = await fetch(`${API_BASE_URL}/api/agent/consult`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        width_cm: width,
                        height_cm: height,
                        depth_cm: depth
                    }),
                });
                const data = await res.json();
                setMessage(data.message);
                setRecommendations(data.recommendations);
            } catch (e) {
                console.error("Agent Error:", e);
                setMessage("Sorry, I'm having trouble connecting to the shop brain right now.");
            } finally {
                setLoading(false);
            }
        };

        if (width > 0) {
            fetchRecommendations();
        }
    }, [width, height]);

    return (
        <div className="fixed bottom-0 left-0 right-0 z-50 p-4 pointer-events-none flex justify-center">
            <div className="bg-white/95 backdrop-blur-md shadow-2xl rounded-2xl w-full max-w-md pointer-events-auto overflow-hidden border border-gray-200 animate-slide-up">

                {/* Header */}
                <div className="bg-gradient-to-r from-purple-600 to-blue-600 p-4 flex items-center justify-between text-white">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-inner">
                            <span className="text-2xl">🤖</span>
                        </div>
                        <div>
                            <h3 className="font-bold text-lg leading-tight">Shop Assistant</h3>
                            <p className="text-xs opacity-80">AI-Powered Recommendations</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-white/80 hover:text-white">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Content */}
                <div className="p-5">
                    {loading ? (
                        <div className="flex items-center gap-3 text-gray-500 py-4">
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-purple-600"></div>
                            <span>Analyzing your space...</span>
                        </div>
                    ) : (
                        <>
                            <p className="text-gray-800 text-lg mb-4 font-medium leading-relaxed">
                                {message}
                            </p>

                            {recommendations.length > 0 && (
                                <div className="flex gap-4 overflow-x-auto pb-2 snap-x">
                                    {recommendations.map(product => (
                                        <div key={product.id} className="flex-shrink-0 w-40 snap-center bg-gray-50 rounded-xl p-3 border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                                            <div className="aspect-square bg-white rounded-lg mb-2 overflow-hidden">
                                                <img src={product.thumbnail} alt={product.name} className="w-full h-full object-contain" />
                                            </div>
                                            <h4 className="font-bold text-sm truncate">{product.name}</h4>
                                            <p className="text-purple-600 font-bold text-sm">₹{product.price.toLocaleString('en-IN')}</p>
                                            <a href={`/product/${product.id}`} className="block mt-2 text-center bg-black text-white text-xs py-1.5 rounded-lg hover:bg-gray-800">
                                                View Details
                                            </a>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
