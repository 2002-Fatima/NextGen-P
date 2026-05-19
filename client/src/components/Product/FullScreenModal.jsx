import React, { useState, useRef } from 'react';
import {
  FiX,
  FiChevronLeft,
  FiChevronRight,
  FiZoomIn,
  FiZoomOut,
} from 'react-icons/fi';

const FullscreenModal = ({ images, currentIndex, onClose }) => {
  const [index, setIndex] = useState(currentIndex);
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomPosition, setZoomPosition] = useState({ x: 50, y: 50 });
  const containerRef = useRef(null);

  const handlePrev = () => {
    setIndex(i => (i === 0 ? images.length - 1 : i - 1));
    setIsZoomed(false);
  };

  const handleNext = () => {
    setIndex(i => (i === images.length - 1 ? 0 : i + 1));
    setIsZoomed(false);
  };

  const handleMouseMove = (e) => {
    if (!isZoomed || !containerRef.current) return;

    const { left, top, width, height } = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setZoomPosition({ x, y });
  };

  const toggleZoom = () => {
    setIsZoomed(prev => !prev);
    if (!isZoomed) setZoomPosition({ x: 50, y: 50 });
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      {/* Close Button */}
      <button
        onClick={(e) => { e.stopPropagation(); onClose(); }}
        className="absolute top-4 right-4 text-white p-2"
        aria-label="Close fullscreen preview"
      >
        <FiX size={24} />
      </button>

      {/* Prev Button */}
      <button
        onClick={(e) => { e.stopPropagation(); handlePrev(); }}
        className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white p-2 z-10"
        aria-label="Previous image"
      >
        <FiChevronLeft size={32} />
      </button>

      {/* Main Image Container */}
      <div
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full h-full max-w-[90vw] max-h-[90vh] flex items-center justify-center overflow-hidden"
      >
        <img
          src={images[index].url}
          alt={images[index].alt || `Image ${index + 1}`}
          className={`transition-transform duration-200 select-none ${isZoomed ? 'cursor-zoom-out, object-none' : 'cursor-zoom-in, object-contain'
            }`}
          style={{
            maxWidth: '100%',
            maxHeight: '100%',
            width: isZoomed ? 'auto' : '100%',
            height: isZoomed ? 'auto' : '100%',
            transform: isZoomed ? 'scale(2)' : 'scale(1)',
            transformOrigin: `${zoomPosition.x}% ${zoomPosition.y}%`,
          }}
          onClick={toggleZoom}
        />


        {/* Zoom Button */}
        <button
          onClick={(e) => { e.stopPropagation(); toggleZoom(); }}
          className="absolute bottom-4 right-4 p-2 bg-white rounded-full shadow-md hover:bg-gray-100 transition"
          title={isZoomed ? 'Zoom Out' : 'Zoom In'}
        >
          {isZoomed ? <FiZoomOut className="w-5 h-5" /> : <FiZoomIn className="w-5 h-5" />}
        </button>
      </div>

      {/* Next Button */}
      <button
        onClick={(e) => { e.stopPropagation(); handleNext(); }}
        className="absolute right-4 top-1/2 transform -translate-y-1/2 text-white p-2 z-10"
        aria-label="Next image"
      >
        <FiChevronRight size={32} />
      </button>
    </div>
  );
};

export default FullscreenModal;
