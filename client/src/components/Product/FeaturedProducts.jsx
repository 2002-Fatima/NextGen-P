import React, { useState, useMemo } from 'react';
import { useGetTopProductsQuery } from '../../redux/api/productApiSlice';
import { useGetDealsQuery } from '../../redux/api/dealApiSlice';
import ProductCard from './ProductCard';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';

const FeaturedProducts = () => {
  const { data: products, isLoading } = useGetTopProductsQuery({
    limit: 6
  });
  const { data: deals = [] } = useGetDealsQuery({ active: true });
  const [currentSlide, setCurrentSlide] = useState(0);

  // Map productId to deal for quick lookup
  const productDeals = useMemo(() => {
    const map = {};
    deals.forEach(deal => {
      deal.products.forEach(p => {
        map[p._id] = deal;
      });
    });
    return map;
  }, [deals]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  if (!products?.length) return null;

  const slidesToShow = 3;
  const totalSlides = Math.ceil(products.length / slidesToShow);

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % totalSlides);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
  };

  const visibleProducts = products.slice(
    currentSlide * slidesToShow,
    (currentSlide + 1) * slidesToShow
  );

  return (
    <div className="relative">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {visibleProducts.map((product) => (
          <ProductCard key={product._id} product={product} deal={productDeals[product._id]} />
        ))}
      </div>

      {totalSlides > 1 && (
        <div className="flex justify-center mt-6 space-x-4">
          <button
            onClick={prevSlide}
            className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
            aria-label="Previous slide"
          >
            <FaChevronLeft className="text-gray-600" />
          </button>
          <div className="flex space-x-2">
            {[...Array(totalSlides)].map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentSlide(index)}
                className={`w-2 h-2 rounded-full ${
                  currentSlide === index ? 'bg-indigo-600' : 'bg-gray-300'
                }`}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
          <button
            onClick={nextSlide}
            className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
            aria-label="Next slide"
          >
            <FaChevronRight className="text-gray-600" />
          </button>
        </div>
      )}
    </div>
  );
};

export default FeaturedProducts; 