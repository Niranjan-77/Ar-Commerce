"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import shops from '../data/shops.json';
import products from '../data/products.json';


export default function HomePage() {
  const [searchTerm, setSearchTerm] = useState('');

  // Filter shops or products based on search
  const filteredShops = shops.filter(shop =>
    shop.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      {/* Search Bar */}
      <div className="mb-8 relative">
        <input
          type="text"
          placeholder="Search for shops or products..."
          className="w-full p-4 pl-12 rounded-lg border border-gray-300 shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <svg
          className="w-6 h-6 text-gray-400 absolute left-4 top-1/2 transform -translate-y-1/2"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>

      {/* Shops Section */}
      {!searchTerm && <h1 className="text-3xl font-bold mb-6">Nearby Shops</h1>}

      {searchTerm && filteredProducts.length > 0 && (
        <div className="mb-12">
          <h2 className="text-2xl font-bold mb-4">Products matching "{searchTerm}"</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((p) => (
              <Link key={p.id} href={`/product/${p.id}`}>
                <div className="bg-white rounded-lg shadow p-4 hover:shadow-xl transition-all cursor-pointer flex items-center gap-4">
                  <img src={p.thumbnail} alt={p.name} className="w-16 h-16 object-cover rounded" />
                  <div>
                    <h3 className="font-semibold">{p.name}</h3>
                    <p className="text-sm text-gray-500">₹{p.price.toLocaleString('en-IN')}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredShops.map((shop) => (
          <Link key={shop.id} href={`/shop/${shop.id}`} className="block h-full">
            <div className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-shadow duration-300 cursor-pointer group h-full flex flex-col">
              <div className="h-48 overflow-hidden flex-shrink-0">
                <img
                  src={shop.thumbnail}
                  alt={shop.name}
                  className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="p-6 flex flex-col flex-1">
                <div className="flex justify-between items-start mb-2">
                  <h2 className="text-xl font-bold text-gray-900">{shop.name}</h2>
                  <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full font-semibold flex items-center">
                    ★ {shop.rating}
                  </span>
                </div>
                <p className="text-gray-600 text-sm mb-4 line-clamp-2">{shop.description}</p>
                <div className="flex items-center text-sm text-gray-500 mt-auto">
                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {shop.deliveryTime}
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {filteredShops.length === 0 && filteredProducts.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          No shops or products found matching "{searchTerm}"
        </div>
      )}
    </div>
  );
}
