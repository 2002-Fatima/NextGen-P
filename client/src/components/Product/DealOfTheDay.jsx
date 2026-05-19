import React, { useEffect, useState } from 'react';
import { useGetDealsQuery } from '../../redux/api/dealApiSlice';
import { Link } from 'react-router-dom';
import { formatDistanceStrict, parseISO, differenceInSeconds } from 'date-fns';

const getDiscountedPrice = (product, deal) => {
  if (!deal) return product.price;
  if (deal.discountType === 'percent') {
    return (product.price * (1 - deal.discountValue / 100)).toFixed(2);
  } else {
    return (product.price - deal.discountValue).toFixed(2);
  }
};

const Countdown = ({ end }) => {
  const [seconds, setSeconds] = useState(() => differenceInSeconds(parseISO(end), new Date()));
  useEffect(() => {
    if (seconds <= 0) return;
    const interval = setInterval(() => setSeconds(s => s - 1), 1000);
    return () => clearInterval(interval);
  }, [seconds]);
  if (seconds <= 0) return <span className="text-red-500 font-bold">Expired</span>;
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return <span className="font-mono text-lg">{hours}h {mins}m {secs}s</span>;
};

const DealOfTheDay = () => {
  const { data, isLoading, isError } = useGetDealsQuery({ type: 'daily', active: true });
  const deal = data && data.length ? data[0] : null;
  const product = deal && deal.products && deal.products[0];

  if (isLoading) return <div className="w-full flex justify-center py-12"><div className="animate-spin h-8 w-8 border-4 border-indigo-500 border-t-transparent rounded-full"></div></div>;
  if (isError) return <div className="w-full text-center text-red-500 py-8">Failed to load Deal of the Day.</div>;
  if (!deal || !product) return <div className="w-full text-center text-gray-500 py-8">No Deal of the Day currently active.</div>;

  const discounted = getDiscountedPrice(product, deal);

  return (
    <section className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl shadow-lg p-6 md:p-10 flex flex-col md:flex-row items-center gap-8 my-8">
      <div className="flex-shrink-0 w-48 h-48 bg-white rounded-lg overflow-hidden flex items-center justify-center border">
        <img src={product.image} alt={product.name} className="object-contain w-full h-full" />
      </div>
      <div className="flex-1 flex flex-col items-start">
        <span className="inline-block bg-indigo-600 text-white text-xs font-bold px-3 py-1 rounded mb-2">Deal of the Day</span>
        <h2 className="text-2xl md:text-3xl font-bold mb-2">{product.name}</h2>
        <div className="flex items-center space-x-3 mb-2">
          <span className="text-2xl font-bold text-indigo-700">${discounted}</span>
          <span className="text-gray-400 line-through">${product.price.toFixed(2)}</span>
          <span className="bg-green-100 text-green-700 text-xs font-semibold px-2 py-0.5 rounded">{deal.discountType === 'percent' ? `${deal.discountValue}% OFF` : `-$${deal.discountValue}`}</span>
        </div>
        <div className="mb-4">
          <span className="text-gray-600 font-medium mr-2">Ends in:</span>
          <Countdown end={deal.endDate} />
        </div>
        <Link to={`/product/${product._id}`} className="px-6 py-2 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition">Shop Now</Link>
      </div>
    </section>
  );
};

export default DealOfTheDay; 