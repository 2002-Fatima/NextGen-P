// 🧠 Cleaned useSearch.js — Prioritize liveResults from /products only
import { useState, useEffect, useRef } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';

import debounce from 'lodash.debounce';
import {
  useGetSearchProductsQuery,
  useSaveSearchTermMutation,
} from '../redux/api/searchApiSlice';

export const useSearch = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [localHistory, setLocalHistory] = useState(() => {
    const stored = localStorage.getItem('search_history');
    return stored ? JSON.parse(stored) : [];
  });

  const inputRef = useRef(null);
  const suggestionsRef = useRef(null);
  const dispatch = useDispatch();
  const navigate = useNavigate(); // 👈 here


  // 🔁 Save history locally
  const saveToLocalHistory = (term) => {
    if (!term) return;
    const newHistory = [term, ...localHistory.filter(t => t !== term)].slice(0, 10);
    setLocalHistory(newHistory);
    localStorage.setItem('search_history', JSON.stringify(newHistory));
  };

  const clearHistory = () => {
    setLocalHistory([]);
    localStorage.removeItem('search_history');
  };

  const handleInputChange = (e) => {
    setSearchTerm(e.target.value);
    setShowSuggestions(true);
  };

  const handleFocus = () => setShowSuggestions(true);
  const handleBlur = () => setTimeout(() => setShowSuggestions(false), 200);
  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') setSelectedIndex((prev) => prev + 1);
    if (e.key === 'ArrowUp') setSelectedIndex((prev) => Math.max(prev - 1, 0));
    if (e.key === 'Enter') handleSearchSubmit(e);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      saveToLocalHistory(searchTerm.trim());
      setShowSuggestions(false);
      navigate(`/search?query=${encodeURIComponent(searchTerm.trim())}`);
    }
  };


  const handleSuggestionClick = (item, type) => {
    let finalTerm = '';

    if (typeof item === 'string') {
      finalTerm = item;
    } else if (item?.name) {
      finalTerm = item.name;
    }

    if (finalTerm) {
      setSearchTerm(finalTerm);
      saveToLocalHistory(finalTerm);
      setShowSuggestions(false);
      navigate(`/search?query=${encodeURIComponent(finalTerm)}`); // ✅ Always navigate
    }
  };



  const clearSearch = () => setSearchTerm('');

  // ✅ Debounced product search
  const {
    data: searchResults = { products: [], total: 0 },
    isLoading: isLoadingSearchResults
  } = useGetSearchProductsQuery(
    { query: searchTerm, page: 1, limit: 6 },
    { skip: !searchTerm || searchTerm.length < 2 }
  );

  return {
    searchTerm,
    setSearchTerm,
    showSuggestions,
    selectedIndex,
    isFocused: showSuggestions,
    localHistory,
    suggestions: { products: [], categories: [], brands: [], filters: [] }, // 🚫 We no longer use suggestions
    searchResults,
    isLoadingSuggestions: false, // turned off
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
  };
};

