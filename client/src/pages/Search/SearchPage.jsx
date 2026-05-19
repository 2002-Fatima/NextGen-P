import { useState, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useSearchProductsQuery } from '../../redux/api/searchApiSlice';
import { FiSearch, FiSliders, FiChevronUp, FiChevronDown, FiX } from 'react-icons/fi';
import ProductCard from '../../components/Product/ProductCard';
import Loader from '../../components/Loader';
import Message from '../../components/Message';

const ITEMS_PER_PAGE = 12;

// Utility to highlight search terms in text
function highlightText(text, term) {
  if (!term) return text;
  const regex = new RegExp(`(${term.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')})`, 'ig');
  return text.split(regex).map((part, i) =>
    regex.test(part) ? <mark key={i} className="bg-yellow-200 px-1 rounded">{part}</mark> : part
  );
}

const SearchPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);

  // Extract query params from URL
  const filters = useMemo(() => ({
    query: searchParams.get('query') || '',
    category: searchParams.get('category') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    sort: searchParams.get('sort') || 'relevance',
    page: Number(searchParams.get('page')) || 1
  }), [searchParams]);

  // Memoize query input for RTK Query
  const queryOptions = useMemo(() => ({
    query: filters.query,
    category: filters.category,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    sort: filters.sort,
    page: filters.page,
    limit: ITEMS_PER_PAGE,
  }), [filters]);

  const { data, isLoading, error } = useSearchProductsQuery(queryOptions);

  // Update filter utility
  const updateFilter = (key, value) => {
    const updated = new URLSearchParams(searchParams);
    if (value) {
      updated.set(key, value);
    } else {
      updated.delete(key);
    }
    updated.set('page', '1'); // Reset page on new search/filter
    setSearchParams(updated);
  };

  // Handle search form submit
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const inputValue = e.target.elements.search.value.trim();
    updateFilter('query', inputValue);
  };

  // Clear all filters
  const clearAllFilters = () => {
    setSearchParams({});
  };

  // Handle page change
  const handlePageChange = (pageNum) => {
    const updated = new URLSearchParams(searchParams);
    updated.set('page', pageNum.toString());
    setSearchParams(updated);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // UI helpers
  const hasResults = data?.products?.length > 0;
  const totalCount = data?.total || 0;
  const totalPages = data?.pages || 1;
  const currentPage = filters.page;
  const searchTerm = filters.query;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Search Header */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          {searchTerm ? `Results for "${searchTerm}"` : 'Search Products'}
        </h1>
        <form onSubmit={handleSearchSubmit} className="relative w-full md:max-w-md">
          <input
            type="text"
            name="search"
            defaultValue={searchTerm}
            placeholder="Search products..."
            className="w-full px-4 pr-12 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            aria-label="Search products"
          />
          <button
            type="submit"
            className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-indigo-600"
            aria-label="Submit search"
          >
            <FiSearch className="w-5 h-5" />
          </button>
        </form>
      </div>

      {/* Filters */}
      <div className="flex justify-between items-center mb-6">
        <button
          onClick={() => setShowFilters(prev => !prev)}
          className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-md text-sm hover:bg-gray-50"
        >
          <FiSliders />
          Filters
          {showFilters ? <FiChevronUp /> : <FiChevronDown />}
        </button>
        {Object.values(filters).some(val => val && val !== 'relevance' && val !== 1) && (
          <button
            onClick={clearAllFilters}
            className="flex items-center gap-2 text-sm text-gray-600 hover:text-indigo-600"
          >
            <FiX />
            Clear Filters
          </button>
        )}
      </div>

      {showFilters && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 bg-white p-6 rounded-lg shadow mb-8 border">
          <div>
            <label className="block text-sm font-medium mb-1">Category</label>
            <select
              value={filters.category}
              onChange={(e) => updateFilter('category', e.target.value)}
              className="w-full px-3 py-2 border rounded-lg"
            >
              <option value="">All</option>
              {data?.categories?.map(cat => (
                <option key={cat._id} value={cat._id}>{cat.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Min Price</label>
            <input
              type="number"
              value={filters.minPrice}
              onChange={(e) => updateFilter('minPrice', e.target.value)}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Max Price</label>
            <input
              type="number"
              value={filters.maxPrice}
              onChange={(e) => updateFilter('maxPrice', e.target.value)}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Sort By</label>
            <select
              value={filters.sort}
              onChange={(e) => updateFilter('sort', e.target.value)}
              className="w-full px-3 py-2 border rounded-lg"
            >
              <option value="relevance">Relevance</option>
              <option value="newest">Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
              <option value="name">Name: A to Z</option>
            </select>
          </div>
        </div>
      )}

      {/* Product Results */}
      {isLoading ? (
        <div className="flex justify-center items-center h-60">
          <Loader />
        </div>
      ) : error ? (
        <Message variant="error">{error?.data?.message || 'Error loading products'}</Message>
      ) : !hasResults ? (
        <div className="text-center text-gray-600 py-12">
          <FiSearch className="w-16 h-16 mx-auto mb-4" />
          <h2 className="text-2xl font-semibold mb-2">No results found</h2>
          <p>Try different keywords or reset your filters.</p>
        </div>
      ) : (
        <>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
            <div className="text-gray-700 text-sm mb-2 md:mb-0">
              Showing <span className="font-semibold">{(currentPage - 1) * ITEMS_PER_PAGE + 1}</span> - <span className="font-semibold">{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}</span> of <span className="font-semibold">{totalCount}</span> products
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-12">
            {data.products.map(product => (
              <ProductCard
                key={product._id}
                product={{
                  ...product,
                  // Highlight search term in name and brand
                  name: highlightText(product.name, searchTerm),
                  brand: highlightText(product.brand, searchTerm)
                }}
              />
            ))}
          </div>
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center gap-2">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-4 py-2 border rounded-md text-sm disabled:opacity-50"
              >
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <button
                  key={page}
                  onClick={() => handlePageChange(page)}
                  className={`px-4 py-2 border rounded-md text-sm ${currentPage === page ? 'bg-indigo-600 text-white' : 'hover:bg-gray-100'}`}
                >
                  {page}
                </button>
              ))}
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="px-4 py-2 border rounded-md text-sm disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default SearchPage;
