"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import shops from '../../../data/shops.json';
import products from '../../../data/products.json';
import XRProductViewer from '../../../components/XRProductViewer';

export default function ShopPage() {
    const router = useRouter();
    const params = useParams();
    const shopId = (params?.id as string) || '';

    const shop = shops.find(s => s.id === shopId);
    const shopProducts = products.filter(p => p.shopId === shopId);

    const [arModal, setArModal] = useState<{ open: boolean; product?: any }>(
        { open: false, product: undefined }
    );

    if (!shop) {
        return <div className="text-center py-12">Shop not found</div>;
    }

    return (
        <div>
            {/* Shop Header */}
            <div className="bg-white rounded-xl shadow-md overflow-hidden mb-8">
                <div className="h-64 relative">
                    <img
                        src={shop.thumbnail}
                        alt={shop.name}
                        className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent flex items-end">
                        <div className="p-8 text-white">
                            <h1 className="text-4xl font-bold mb-2">{shop.name}</h1>
                            <p className="text-lg opacity-90">{shop.description}</p>
                            <div className="flex items-center gap-4 mt-4 text-sm font-medium">
                                <span className="bg-green-500 px-2 py-1 rounded">★ {shop.rating}</span>
                                <span>• {shop.deliveryTime} delivery</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <h2 className="text-2xl font-bold mb-6">Products</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {shopProducts.map((p) => (
                    <div
                        key={p.id}
                        onClick={() => router.push(`/product/${p.id}`)}
                        className="bg-white rounded-lg shadow p-4 transition-transform duration-200 ease-in-out hover:shadow-xl hover:scale-[1.03] hover:border-indigo-500 border border-transparent cursor-pointer flex flex-col"
                    >
                        <div className="h-48 bg-gray-100 rounded-md mb-4 flex items-center justify-center overflow-hidden relative">
                            <img
                                src={p.images?.[0] || p.thumbnail}
                                alt={p.name}
                                className="object-contain h-full w-full rounded"
                                style={{ maxHeight: '11rem' }}
                            />
                        </div>
                        <h2 className="font-semibold text-lg">{p.name}</h2>
                        <p className="text-sm text-gray-600 mb-2 line-clamp-2">{p.description}</p>
                        <ul className="text-xs text-gray-500 mb-4 list-disc list-inside">
                            {p.specs.slice(0, 2).map((spec: string, idx: number) => (
                                <li key={idx}>{spec}</li>
                            ))}
                        </ul>
                        <div className="flex items-center justify-between mt-auto">
                            <div className="text-xl font-bold">₹{p.price.toLocaleString('en-IN')}</div>
                            <div className="flex gap-2">
                                <button
                                    className="px-3 py-1.5 bg-green-600 text-white rounded text-sm hover:bg-green-700 transition-colors"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setArModal({ open: true, product: p });
                                    }}
                                >
                                    AR View
                                </button>
                                <Link
                                    href={`/product/${p.id}`}
                                    className="px-3 py-1.5 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700 transition-colors"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    Details
                                </Link>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {shopProducts.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                    No products found in this shop.
                </div>
            )}

            {/* AR Modal */}
            {arModal.open && arModal.product && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4">
                    <div className="bg-white rounded-xl shadow-2xl overflow-hidden relative w-full h-full sm:h-[80vh] sm:max-w-4xl animate-in fade-in zoom-in duration-200 flex flex-col">
                        <div className="flex items-center justify-between p-4 border-b">
                            <h3 className="text-xl font-bold">AR View: {arModal.product.name}</h3>
                            <button
                                className="text-gray-500 hover:text-gray-700 transition-colors p-2"
                                onClick={() => setArModal({ open: false, product: undefined })}
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="flex-1 relative bg-black">
                            <XRProductViewer
                                modelUrl={arModal.product.model}
                                productName={arModal.product.name}
                                dimensions={arModal.product.dimensions}
                            />
                        </div>

                        <div className="p-4 bg-gray-50 text-center border-t">
                            <p className="text-sm text-gray-600">
                                <span className="font-medium text-indigo-600">Smart Placement Active:</span> Scan your space and tap to place.
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
