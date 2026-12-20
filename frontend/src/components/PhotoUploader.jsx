import { useRef, useState } from 'react';
import { FaCamera, FaImages, FaTimes } from 'react-icons/fa';
import './PhotoUploader.css';

/**
 * Swiss-styled wristshot uploader with dedicated Take Photo (mobile camera)
 * and Choose Photo (gallery / desktop file picker + drag-and-drop) actions.
 */
function PhotoUploader({
  onFileSelect,
  onClear,
  previewUrl,
  fileName,
  validating = false,
  disabled = false,
  hint = 'JPEG, PNG or WebP · auto-resized for fast upload',
  idPrefix = 'photo-upload',
}) {
  const galleryRef = useRef(null);
  const cameraRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const emitFile = (file) => {
    if (!file || disabled || validating) return;
    onFileSelect?.(file);
  };

  const handleInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) emitFile(file);
    // Allow re-selecting the same photo after clearing
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) emitFile(file);
  };

  return (
    <div
      className={`photo-uploader ${dragging ? 'dragging' : ''} ${validating ? 'validating' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled && !validating) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
    >
      {/* Gallery / desktop file picker */}
      <input
        ref={galleryRef}
        id={`${idPrefix}-gallery`}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleInputChange}
        disabled={disabled || validating}
        className="photo-uploader-input"
      />
      {/* Mobile camera capture */}
      <input
        ref={cameraRef}
        id={`${idPrefix}-camera`}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleInputChange}
        disabled={disabled || validating}
        className="photo-uploader-input"
      />

      {validating ? (
        <div className="photo-uploader-state">
          <div className="photo-spinner" aria-hidden="true" />
          <span>Optimizing &amp; checking watch photo…</span>
        </div>
      ) : previewUrl ? (
        <div className="photo-uploader-preview">
          <img src={previewUrl} alt="Selected wristshot preview" className="photo-preview-img" />
          <div className="photo-preview-meta">
            <span className="photo-preview-name">{fileName || 'Wristshot ready'}</span>
            <div className="photo-preview-actions">
              <button
                type="button"
                className="photo-chip-btn"
                onClick={() => cameraRef.current?.click()}
                disabled={disabled}
              >
                <FaCamera size={12} aria-hidden="true" /> Retake
              </button>
              <button
                type="button"
                className="photo-chip-btn"
                onClick={() => galleryRef.current?.click()}
                disabled={disabled}
              >
                <FaImages size={12} aria-hidden="true" /> Replace
              </button>
              <button
                type="button"
                className="photo-chip-btn remove"
                onClick={onClear}
                disabled={disabled}
                aria-label="Remove photo"
              >
                <FaTimes size={12} aria-hidden="true" /> Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="photo-uploader-empty">
          <div className="photo-uploader-buttons">
            <button
              type="button"
              className="photo-action-btn primary"
              onClick={() => cameraRef.current?.click()}
              disabled={disabled}
            >
              <FaCamera size={15} aria-hidden="true" />
              <span>Take Photo</span>
            </button>
            <button
              type="button"
              className="photo-action-btn secondary"
              onClick={() => galleryRef.current?.click()}
              disabled={disabled}
            >
              <FaImages size={15} aria-hidden="true" />
              <span>Choose File</span>
            </button>
          </div>
          <p className="photo-uploader-hint">{hint}</p>
        </div>
      )}
    </div>
  );
}

export default PhotoUploader;
