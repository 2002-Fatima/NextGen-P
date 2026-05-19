import React, { useState, useMemo } from 'react';
import { useGetDealsQuery } from '../redux/api/dealApiSlice';
import { Link } from 'react-router-dom';
import { FiTrendingUp } from 'react-icons/fi';
import ProductCard from '../components/Product/ProductCard';

const HotDeals = () => {
  // Optional: category/price filter state (stubbed for now)
  const [category, setCategory] = useState('');
  const [priceRange, setPriceRange] = useState('');

  const { data, isLoading, isError } = useGetDealsQuery({ type: 'hot', active: true });
  // Flatten all products from all deals
  const productsWithDeals = useMemo(() => {
    if (!data) return [];
    return data.flatMap(deal =>
      deal.products.map(product => ({ product, deal }))
    );
  }, [data]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 min-h-screen">
      <div className="flex items-center mb-8 gap-4">
        <FiTrendingUp className="w-8 h-8 text-red-500" />
        <h1 className="text-3xl font-bold">Hot Deals</h1>
      </div>
      {/* Optional: Filters (stubbed) */}
      {/* <div className="mb-6 flex gap-4">
        <select value={category} onChange={e => setCategory(e.target.value)} className="border rounded px-2 py-1">
          <option value="">All Categories</option>
        </select>
        <select value={priceRange} onChange={e => setPriceRange(e.target.value)} className="border rounded px-2 py-1">
          <option value="">All Prices</option>
        </select>
      </div> */}
      {isLoading ? (
        <div className="flex justify-center py-20"><div className="animate-spin h-8 w-8 border-4 border-red-500 border-t-transparent rounded-full"></div></div>
      ) : isError ? (
        <div className="text-center text-red-500 py-20">Failed to load hot deals.</div>
      ) : !productsWithDeals.length ? (
        <div className="text-center text-gray-500 py-20">No hot deals available right now.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
          {productsWithDeals.map(({ product, deal }) => (
            <ProductCard key={product._id + deal._id} product={product} deal={deal} />
          ))}
        </div>
      )}
    </div>
  );
};

export default HotDeals; 