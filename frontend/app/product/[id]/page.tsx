'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import products from '../../../data/products.json';
import dynamic from 'next/dynamic';
import XRMeasure from '../../../components/XRMeasure';
import XRProductViewer from '../../../components/XRProductViewer';

declare global {
  namespace JSX {
    interface IntrinsicElements {
      'model-viewer': any;
      [elemName: string]: any;
    }
  }
}

import { useChat } from '../../../context/ChatContext';

export default function ProductPage() {
  const router = useRouter();
  const params = useParams() ?? {};
  const id = typeof params.id === 'string' ? params.id : Array.isArray(params.id) ? params.id[0] : '';
  const product = products.find((p) => p.id === id);

  const [showAR, setShowAR] = useState(false);
  const [showXRMeasure, setShowXRMeasure] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const { openChat } = useChat();

  const handleDealerChat = () => {
    if (!product) return;
    const inquiry = `I am looking for ${product.name}. Can you provide the details of it? How many days take to deliver?`;
    openChat(inquiry);
  };

  if (!product) {
    return (
      <div>
        <h2 className="text-xl font-semibold">Product not found</h2>
        <button
          onClick={() => router.push('/')}
          className="mt-4 px-3 py-2 bg-indigo-600 text-white rounded"
        >
          Back
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded shadow p-4 flex flex-col">
          <div className="mb-4 h-[480px] flex items-center justify-center bg-gray-100 rounded relative group">
            <img
              src={product.images?.[currentImageIndex] || product.thumbnail}
              alt={product.name}
              className="object-contain h-full w-full rounded transition-opacity duration-300"
              style={{ maxHeight: '480px' }}
            />

            {/* Carousel Navigation */}
            {product.images && product.images.length > 1 && (
              <>
                <button
                  onClick={() => setCurrentImageIndex((prev) => (prev === 0 ? product.images!.length - 1 : prev - 1))}
                  className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white p-2 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <svg className="w-6 h-6 text-gray-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <button
                  onClick={() => setCurrentImageIndex((prev) => (prev === product.images!.length - 1 ? 0 : prev + 1))}
                  className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white p-2 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <svg className="w-6 h-6 text-gray-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>

                {/* Dots Indicator */}
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                  {product.images.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setCurrentImageIndex(idx)}
                      className={`w-2 h-2 rounded-full transition-colors ${idx === currentImageIndex ? 'bg-indigo-600' : 'bg-gray-400/50 hover:bg-gray-400'
                        }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
          <div className="flex gap-3 mt-4">
            <button
              onClick={() => setShowAR(true)}
              className="inline-flex items-center px-3 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300"
            >
              View in AR
            </button>
            <button
              onClick={() => setShowXRMeasure(true)}
              className="inline-flex items-center px-3 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
            >
              Precision Measure (WebXR)
            </button>
            <button
              onClick={handleDealerChat}
              className="inline-flex items-center px-3 py-2 bg-sky-600 text-white rounded hover:bg-sky-700"
            >
              Chat with Dealer
            </button>
          </div>
        </div>

        {/* AR Modal */}
        {showAR && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-0 sm:p-4">
            <div className="bg-black sm:bg-white rounded-none sm:rounded-xl shadow-2xl p-0 sm:p-6 relative w-full h-full sm:h-auto sm:max-w-4xl animate-in fade-in zoom-in duration-200 flex flex-col">
              <button
                className="absolute top-4 right-4 z-50 text-white sm:text-gray-400 hover:text-gray-200 sm:hover:text-gray-600 transition-colors bg-black/50 sm:bg-transparent p-2 rounded-full"
                onClick={() => setShowAR(false)}
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              <h3 className="text-xl font-bold mb-4">AR View: {product.name}</h3>
              <div className="relative w-full h-[80vh] bg-black rounded-lg overflow-hidden flex items-center justify-center border border-gray-100">
                <XRProductViewer
                  modelUrl={product.model}
                  productName={product.name}
                  dimensions={product.dimensions}
                />
              </div>
              <div className="mt-4 text-center">
                <p className="text-sm text-gray-600">
                  Use your fingers to rotate and zoom.
                  <br />
                  <span className="font-medium text-indigo-600">Tap the AR button inside to view in your room!</span>
                </p>
              </div>
            </div>
          </div>
        )}

        {/* XR Measure Modal */}
        {showXRMeasure && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
            <div className="relative w-full max-w-4xl h-[80vh] bg-white rounded-lg overflow-hidden">
              <button
                onClick={() => setShowXRMeasure(false)}
                className="absolute top-4 right-4 z-10 bg-white/80 p-2 rounded-full hover:bg-white"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              <XRMeasure />
            </div>
          </div>
        )}

        <div className="bg-white rounded shadow p-6">
          <h1 className="text-2xl font-semibold mb-2">{product.name}</h1>
          <div className="text-xl font-bold mb-4">₹{product.price.toLocaleString('en-IN')}</div>
          <p className="text-gray-700 mb-4">{product.description}</p>
          <h3 className="font-semibold mb-2">Specifications</h3>
          <ul className="list-disc list-inside mb-4 text-sm text-gray-700">
            {product.specs.map((s: string, idx: number) => (
              <li key={idx}>{s}</li>
            ))}
          </ul>
          <button
            onClick={() => alert('Checkout flow not implemented in demo')}
            className="w-full px-3 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
          >
            Buy Now
          </button>
        </div>
      </div>
    </div>
  );
}
