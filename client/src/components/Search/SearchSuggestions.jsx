import React from 'react';
import { Link } from 'react-router-dom';
import {
  FiSearch,
  FiClock,
  FiTag,
  FiGrid,
  FiStar,
  FiDollarSign,
  FiX,
  FiTrendingUp
} from 'react-icons/fi';

// Utility to highlight search terms in text
function highlightText(text, term) {
  if (!term) return text;
  const regex = new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig');
  return text.split(regex).map((part, i) =>
    regex.test(part) ? <mark key={i} className="bg-yellow-200 px-1 rounded">{part}</mark> : part
  );
}

const SearchSuggestions = ({
  suggestions,
  localHistory,
  selectedIndex,
  onSuggestionClick,
  onClearHistory,
  isLoading,
  searchTerm,
  liveResults = [],
  isLoadingLiveResults = false
}) => {
  const { products = [], categories = [], brands = [], filters = [] } = suggestions;

  // Deduplicate liveResults and suggestions.products by _id
  const dedupedLiveResults = liveResults.filter(
    lr => !products.some(p => p._id === lr._id)
  );
  const allProductResults = [...dedupedLiveResults, ...products];

  const renderProductSuggestion = (product, index) => (
    <button
      key={`product-${product._id}`}
      onClick={() => onSuggestionClick(product, 'product')}
      className={`w-full flex items-center p-3 hover:bg-gray-50 transition-colors ${index === selectedIndex ? 'bg-indigo-50 border-l-4 border-indigo-500' : ''
        }`}
      aria-label={`View ${product.name}`}
    >
      <img
        src={product.image}
        alt={product.name}
        className="w-12 h-12 object-cover rounded-lg mr-3"
        loading="lazy"
      />
      <div className="flex-1 text-left">
        <div className="font-medium text-gray-900 truncate">{highlightText(product.name, searchTerm)}</div>
        <div className="text-sm text-gray-500 flex items-center gap-2">
          <span className="font-medium text-indigo-600">${product.price}</span>
          {product.rating > 0 && (
            <div className="flex items-center">
              <FiStar className="w-3 h-3 text-yellow-400 fill-current" />
              <span className="text-xs ml-1">{product.rating.toFixed(1)}</span>
            </div>
          )}
          {product.brand && (
            <span className="text-xs text-gray-500">{highlightText(product.brand, searchTerm)}</span>
          )}
          {product.category?.name && (
            <span className="text-xs bg-gray-100 px-2 py-1 rounded">
              {product.category.name}
            </span>
          )}
        </div>
      </div>
    </button>
  );

  const renderCategorySuggestion = (category, index) => (
    <button
      key={`category-${category._id}`}
      onClick={() => onSuggestionClick(category, 'category')}
      className={`w-full flex items-center p-3 hover:bg-gray-50 transition-colors ${index === selectedIndex ? 'bg-indigo-50 border-l-4 border-indigo-500' : ''
        }`}
      aria-label={`Browse ${category.name}`}
    >
      <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center mr-3">
        <FiGrid className="w-5 h-5 text-white" />
      </div>
      <div className="flex-1 text-left">
        <div className="font-medium text-gray-900">{category.name}</div>
        <div className="text-sm text-gray-500">
          {category.productCount || 0} products
        </div>
      </div>
    </button>
  );

  const renderBrandSuggestion = (brand, index) => (
    <button
      key={`brand-${brand}`}
      onClick={() => onSuggestionClick(brand, 'brand')}
      className={`w-full flex items-center p-3 hover:bg-gray-50 transition-colors ${index === selectedIndex ? 'bg-indigo-50 border-l-4 border-indigo-500' : ''
        }`}
      aria-label={`Search ${brand} products`}
    >
      <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center mr-3">
        <FiTag className="w-5 h-5 text-gray-600" />
      </div>
      <div className="flex-1 text-left">
        <div className="font-medium text-gray-900">{brand}</div>
        <div className="text-sm text-gray-500">Brand</div>
      </div>
    </button>
  );

  const renderFilterSuggestion = (filter, index) => (
    <button
      key={`filter-${filter.label}`}
      onClick={() => onSuggestionClick(filter, 'filter')}
      className={`w-full flex items-center p-3 hover:bg-gray-50 transition-colors ${index === selectedIndex ? 'bg-indigo-50 border-l-4 border-indigo-500' : ''
        }`}
      aria-label={`Apply filter: ${filter.label}`}
    >
      <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center mr-3">
        {filter.type === 'price' ? (
          <FiDollarSign className="w-5 h-5 text-green-600" />
        ) : filter.type === 'rating' ? (
          <FiStar className="w-5 h-5 text-green-600" />
        ) : (
          <FiGrid className="w-5 h-5 text-green-600" />
        )}
      </div>
      <div className="flex-1 text-left">
        <div className="font-medium text-gray-900">{filter.label}</div>
        <div className="text-sm text-gray-500">Filter</div>
      </div>
    </button>
  );

  const renderHistoryItem = (item, index) => (
    <button
      key={`history-${item}`}
      onClick={() => onSuggestionClick(item, 'history')}
      className={`w-full flex items-center p-3 hover:bg-gray-50 transition-colors ${index === selectedIndex ? 'bg-indigo-50 border-l-4 border-indigo-500' : ''
        }`}
      aria-label={`Search for ${item}`}
    >
      <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center mr-3">
        <FiClock className="w-5 h-5 text-gray-600" />
      </div>
      <div className="flex-1 text-left">
        <div className="font-medium text-gray-900">{item}</div>
        <div className="text-sm text-gray-500">Recent search</div>
      </div>
    </button>
  );

  const renderPopularSearches = () => (
    <div className="p-3 border-b border-gray-100">
      <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 flex items-center">
        <FiTrendingUp className="w-3 h-3 mr-1" />
        Popular Searches
      </div>
      <div className="flex flex-wrap gap-2">
        {['electronics', 'clothing', 'books', 'home'].map((term) => (
          <button
            key={term}
            onClick={() => onSuggestionClick(term, 'history')}
            className="text-xs bg-gray-100 hover:bg-gray-200 px-3 py-1 rounded-full transition-colors"
          >
            {term}
          </button>
        ))}
      </div>
    </div>
  );

  const renderLoadingState = () => (
    <div className="p-4 text-center">
      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600 mx-auto mb-2"></div>
      <div className="text-sm text-gray-500">Searching...</div>
    </div>
  );

  const renderEmptyState = () => (
    <div className="p-4 text-center">
      <FiSearch className="w-8 h-8 text-gray-400 mx-auto mb-2" />
      <div className="text-sm text-gray-500">
        {searchTerm ? 'No results found' : 'Start typing to search'}
      </div>
    </div>
  );

  // Calculate total items for proper indexing
  const totalItems = allProductResults.length + categories.length + brands.length + filters.length + localHistory.length;
  const hasResults = totalItems > 0 || isLoading || isLoadingLiveResults;

  if (!hasResults && !searchTerm) {
    return (
      <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-lg shadow-lg border border-gray-200 max-h-96 overflow-y-auto z-50">
        {renderPopularSearches()}
        {localHistory.length > 0 && (
          <div className="p-3">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center">
                <FiClock className="w-3 h-3 mr-1" />
                Recent Searches
              </div>
              <button
                onClick={onClearHistory}
                className="text-xs text-gray-400 hover:text-gray-600"
                aria-label="Clear search history"
              >
                <FiX className="w-3 h-3" />
              </button>
            </div>
            {localHistory.map((item, index) => renderHistoryItem(item, index))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-lg shadow-lg border border-gray-200 max-h-96 overflow-y-auto z-50">
      {(isLoading || isLoadingLiveResults) && (
        <div className="p-4 text-center">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600 mx-auto mb-2"></div>
          <div className="text-sm text-gray-500">Searching...</div>
        </div>
      )}
      {!isLoading && !isLoadingLiveResults && (
        <>
          {/* Live Product Results */}
          {allProductResults.length > 0 && (
            <div className="p-2">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-2 py-1">
                Products
              </div>
              {allProductResults.map((product, index) => renderProductSuggestion(product, index))}
            </div>
          )}

          {/* Categories */}
          {categories.length > 0 && (
            <div className="p-2 border-t border-gray-100">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-2 py-1">
                Categories
              </div>
              {categories.map((category, index) => renderCategorySuggestion(category, index))}
            </div>
          )}

          {/* Brands */}
          {brands.length > 0 && (
            <div className="p-2 border-t border-gray-100">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-2 py-1">
                Brands
              </div>
              {brands.map((brand, index) => renderBrandSuggestion(brand, index))}
            </div>
          )}

          {/* Filters */}
          {filters.length > 0 && (
            <div className="p-2 border-t border-gray-100">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-2 py-1">
                Quick Filters
              </div>
              {filters.map((filter, index) => renderFilterSuggestion(filter, index))}
            </div>
          )}

          {/* History */}
          {localHistory.length > 0 && !searchTerm && (
            <div className="p-2 border-t border-gray-100">
              <div className="flex items-center justify-between px-2 py-1">
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center">
                  <FiClock className="w-3 h-3 mr-1" />
                  Recent Searches
                </div>
                <button
                  onClick={onClearHistory}
                  className="text-xs text-gray-400 hover:text-gray-600"
                  aria-label="Clear search history"
                >
                  <FiX className="w-3 h-3" />
                </button>
              </div>
              {localHistory.map((item, index) => renderHistoryItem(item, index))}
            </div>
          )}

          {/* No results */}
          {totalItems === 0 && searchTerm && (
            <div className="p-4 text-center">
              <FiSearch className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <div className="text-sm text-gray-500">No results found</div>
            </div>
          )}

          {/* View all results button */}
          {searchTerm && allProductResults.length > 0 && (
            <div className="p-2 border-t border-gray-100 text-center">
              <button
                onClick={() => onSuggestionClick(searchTerm, 'history')}
                className="inline-block px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium"
                aria-label={`View all results for ${searchTerm}`}
              >
                View all results for <span className="font-semibold">{searchTerm}</span>
              </button>
            </div>
          )}

        </>
      )}
    </div>
  );
};

export default SearchSuggestions; 