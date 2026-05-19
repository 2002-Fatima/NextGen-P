import React, { useEffect } from 'react';
import { FiSearch, FiX, FiMic, FiCamera } from 'react-icons/fi';
import { useSearch } from '../../hooks/useSearch';
import SearchSuggestions from './SearchSuggestions';

const EnhancedSearchBar = ({ 
  className = '', 
  placeholder = 'Search products, categories, brands...',
  showVoiceSearch = true,
  showImageSearch = false,
  variant = 'default' // 'default', 'compact', 'expanded'
}) => {
  const {
    searchTerm,
    showSuggestions,
    selectedIndex,
    isFocused,
    localHistory,
    suggestions,
    isLoadingSuggestions,
    searchResults,
    isLoadingSearchResults,
    inputRef,
    suggestionsRef,
    handleInputChange,
    handleSearchSubmit,
    handleSuggestionClick,
    handleKeyDown,
    handleFocus,
    handleBlur,
    clearSearch,
    clearHistory,
  } = useSearch();

  // Handle click outside to close suggestions
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target) &&
        !inputRef.current?.contains(event.target)
      ) {
        handleBlur();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [handleBlur]);

  const getVariantClasses = () => {
    switch (variant) {
      case 'compact':
        return 'max-w-md';
      case 'expanded':
        return 'max-w-2xl';
      default:
        return 'max-w-lg';
    }
  };

  const getInputClasses = () => {
    const baseClasses = 'w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200';
    
    if (isFocused) {
      return `${baseClasses} shadow-lg`;
    }
    
    return baseClasses;
  };

  const handleVoiceSearch = () => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';
      
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        if (inputRef.current) {
          inputRef.current.value = transcript;
          handleInputChange({ target: { value: transcript } });
        }
      };
      
      recognition.start();
    } else {
      alert('Speech recognition is not supported in this browser.');
    }
  };

  const handleImageSearch = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (file) {
        // Here you would typically upload the image and perform visual search
        // For now, we'll just show a placeholder
        console.log('Image search:', file.name);
        alert('Image search feature coming soon!');
      }
    };
    input.click();
  };

  return (
    <div className={`relative ${getVariantClasses()} ${className}`}>
      <form onSubmit={handleSearchSubmit} className="relative">
        <div className="relative">
          <input
            ref={inputRef}
            type="text"
            placeholder={placeholder}
            defaultValue={searchTerm}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onFocus={handleFocus}
            onBlur={handleBlur}
            className={getInputClasses()}
            aria-label="Search products"
            aria-expanded={showSuggestions}
            aria-haspopup="listbox"
            role="combobox"
            autoComplete="off"
          />
          
          {/* Search Icon */}
          <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
            <FiSearch className="w-5 h-5" />
          </div>

          {/* Action Buttons */}
          <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center space-x-1">
            {/* Voice Search */}
            {showVoiceSearch && (
              <button
                type="button"
                onClick={handleVoiceSearch}
                className="p-1 text-gray-400 hover:text-indigo-600 transition-colors"
                aria-label="Voice search"
              >
                <FiMic className="w-4 h-4" />
              </button>
            )}

            {/* Image Search */}
            {showImageSearch && (
              <button
                type="button"
                onClick={handleImageSearch}
                className="p-1 text-gray-400 hover:text-indigo-600 transition-colors"
                aria-label="Image search"
              >
                <FiCamera className="w-4 h-4" />
              </button>
            )}

            {/* Clear Button */}
            {searchTerm && (
              <button
                type="button"
                onClick={clearSearch}
                className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                aria-label="Clear search"
              >
                <FiX className="w-4 h-4" />
              </button>
            )}

            {/* Search Button */}
            <button
              type="submit"
              className="p-1 text-gray-400 hover:text-indigo-600 transition-colors"
              aria-label="Submit search"
            >
              <FiSearch className="w-4 h-4" />
            </button>
          </div>
        </div>
      </form>

      {/* Search Suggestions */}
      {showSuggestions && (
        <div ref={suggestionsRef}>
          <SearchSuggestions
            suggestions={suggestions}
            localHistory={localHistory}
            selectedIndex={selectedIndex}
            onSuggestionClick={handleSuggestionClick}
            onClearHistory={clearHistory}
            isLoading={isLoadingSuggestions}
            searchTerm={searchTerm}
            liveResults={searchResults.products}
            isLoadingLiveResults={isLoadingSearchResults}
          />
        </div>
      )}

      {/* Keyboard Shortcuts Help */}
      {isFocused && (
        <div className="absolute top-full left-0 right-0 mt-2 p-2 bg-gray-50 rounded-lg text-xs text-gray-500 border border-gray-200">
          <div className="flex items-center justify-between">
            <span>Use ↑↓ to navigate, Enter to select, Esc to close</span>
            <span className="text-gray-400">⌘K</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default EnhancedSearchBar; 