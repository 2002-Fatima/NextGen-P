import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { FiUpload, FiX, FiImage, FiStar } from 'react-icons/fi';
import { motion, AnimatePresence } from 'framer-motion';

const ImageUploader = ({ images = [], onChange, maxFiles = 5 }) => {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const onDrop = useCallback(async (acceptedFiles) => {
    if (images.length + acceptedFiles.length > maxFiles) {
      setError(`Maximum ${maxFiles} images allowed`);
      return;
    }

    setUploading(true);
    setError('');

    try {
      const formData = new FormData();
      acceptedFiles.forEach(file => {
        formData.append('images', file);
      });

      const response = await fetch('/api/upload/multiple', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      const data = await response.json();
      const incomingImages = data.images.map((img, i) => ({
        ...img,
        isMain: images.length === 0 && i === 0, // first image uploaded gets isMain if none exists
      }));
      const newImages = [...images, ...incomingImages];
      onChange(newImages);

    } catch (err) {
      setError(err.message || 'Failed to upload images');
    } finally {
      setUploading(false);
    }
  }, [images, maxFiles, onChange]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/jpeg': [],
      'image/png': [],
      'image/webp': []
    },
    maxSize: 5 * 1024 * 1024, // 5MB
    disabled: uploading || images.length >= maxFiles
  });

  const handleRemoveImage = (index) => {
    const newImages = [...images];
    newImages.splice(index, 1);

    // If we removed the main image, make the first remaining image the main one
    if (newImages.length > 0 && images[index].isMain) {
      newImages[0].isMain = true;
    }

    onChange(newImages);
  };

  const handleSetMainImage = (index) => {
    const newImages = images.map((img, i) => ({
      ...img,
      isMain: i === index
    }));
    onChange(newImages);
  };


  return (
    <div className="space-y-4">
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors
          ${isDragActive ? 'border-indigo-500 bg-indigo-50' : 'border-gray-300 hover:border-indigo-400'}
          ${uploading || images.length >= maxFiles ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <input {...getInputProps()} />
        <FiUpload className="mx-auto h-12 w-12 text-gray-400" />
        <p className="mt-2 text-sm text-gray-600">
          {isDragActive ? (
            "Drop the images here..."
          ) : (
            <>
              Drag & drop images here, or click to select files
              <br />
              <span className="text-xs text-gray-500">
                (Maximum {maxFiles} images, up to 5MB each)
              </span>
            </>
          )}
        </p>
      </div>

      {error && (
        <div className="text-red-500 text-sm">{error}</div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <AnimatePresence>
          {images.map((image, index) => (
            <motion.div
              key={image.url}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="relative group"
            >
              <div className="aspect-w-1 aspect-h-1 rounded-lg overflow-hidden bg-gray-100">
                <img
                  src={image.url}
                  alt={image.alt || `Product image ${index + 1}`}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-opacity flex items-center justify-center">
                  <div className="flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      type="button" // ← ADD THIS
                      onClick={() => handleSetMainImage(index)}
                      className={`p-2 rounded-full ${image.isMain
                        ? 'bg-yellow-500 text-white'
                        : 'bg-white text-gray-700 hover:bg-yellow-500 hover:text-white'
                        }`}
                      title={image.isMain ? "Main image" : "Set as main image"}
                    >
                      <FiStar className="w-4 h-4" />
                    </button>
                    <button
                      type="button" // ← ADD THIS
                      onClick={() => handleRemoveImage(index)}
                      className="p-2 rounded-full bg-white text-gray-700 hover:bg-red-500 hover:text-white"
                      title="Remove image"
                    >
                      <FiX className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
              {image.isMain && (
                <div className="absolute top-2 left-2 bg-yellow-500 text-white text-xs px-2 py-1 rounded-full">
                  Main
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {uploading && (
        <div className="text-center text-gray-600">
          Uploading images...
        </div>
      )}
    </div>
  );
};

export default ImageUploader; 