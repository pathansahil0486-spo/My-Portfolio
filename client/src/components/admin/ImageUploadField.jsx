import React, { useEffect, useMemo, useRef, useState } from 'react';
import { UploadCloud, Image as ImageIcon, RotateCcw } from 'lucide-react';
import { resolveMediaUrl } from '../../utils/mediaUrl';

const ImageUploadField = ({
  label = 'Upload Image from Device',
  existingImage = '',
  fallbackImage = '/images/saffron.png',
  selectedFile = null,
  onFileSelect,
  helperText = 'Supports PNG, JPG, WEBP, GIF, SVG up to 10MB',
  circular = false
}) => {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState('');

  const localPreviewUrl = useMemo(() => {
    if (!selectedFile) return '';
    return URL.createObjectURL(selectedFile);
  }, [selectedFile]);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  const previewSrc = localPreviewUrl || resolveMediaUrl(existingImage, fallbackImage);

  const validateAndPick = (file) => {
    if (!file) return;
    const isImageMime = file.type && file.type.startsWith('image/');
    const isImageExt = /\.(png|jpe?g|webp|gif|svg|avif|jfif|bmp|ico)$/i.test(file.name || '');
    if (!isImageMime && !isImageExt) {
      setFileError('Please choose a valid image file (PNG, JPG, WEBP, GIF, SVG).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setFileError('Image must be 10MB or smaller.');
      return;
    }
    setFileError('');
    onFileSelect(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    validateAndPick(file);
  };

  return (
    <div className="form-group">
      <label>{label}</label>

      <div
        className={`device-upload-zone ${isDragging ? 'dragging' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            validateAndPick(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        <div className="device-upload-preview-wrap">
          {previewSrc ? (
            <img
              src={previewSrc}
              alt="Preview"
              className={`device-upload-preview ${circular ? 'circular' : ''}`}
              onError={(e) => {
                if (fallbackImage && e.target.src !== fallbackImage) {
                  e.target.src = fallbackImage;
                }
              }}
            />
          ) : (
            <div className={`device-upload-placeholder ${circular ? 'circular' : ''}`}>
              <ImageIcon size={24} />
            </div>
          )}
        </div>

        <div className="device-upload-meta">
          <div className="device-upload-title-row">
            <UploadCloud size={17} className="upload-cloud-icon" />
            <span>
              {selectedFile
                ? `Selected: ${selectedFile.name}`
                : existingImage
                ? 'Click or drag & drop to replace image from device'
                : 'Click or drag & drop an image from your device'}
            </span>
          </div>

          <span className="device-upload-sub">
            {selectedFile
              ? `${(selectedFile.size / 1024).toFixed(1)} KB • Ready to save permanently in MongoDB via Multer`
              : existingImage
              ? 'Current image will remain untouched if no new file is selected'
              : helperText}
          </span>

          <div className="device-upload-actions" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => inputRef.current?.click()}
            >
              <UploadCloud size={14} />
              <span>{selectedFile || existingImage ? 'Choose Another Image' : 'Browse Device'}</span>
            </button>

            {selectedFile && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setFileError('');
                  onFileSelect(null);
                }}
              >
                <RotateCcw size={14} />
                <span>Keep Existing</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {fileError && <small className="upload-error-text">{fileError}</small>}
    </div>
  );
};

export default ImageUploadField;
