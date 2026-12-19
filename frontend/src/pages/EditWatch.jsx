import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getWatch, updateWatch } from '../utils/api';
import { validateWatchImage } from '../utils/imageValidator';
import './AddWatch.css';

function EditWatch() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    brand: '',
    model: '',
    style: '',
    movement: '',
    originCountry: '',
    referenceNumber: '',
    year: '',
    priceUsd: '',
    description: '',
    youtubeUrl: '',
  });
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getWatch(id)
      .then((res) => {
        const w = res.data.watch;
        setFormData({
          brand: w.brand || '',
          model: w.model || '',
          style: w.style || '',
          movement: w.movement || '',
          originCountry: w.originCountry || '',
          referenceNumber: w.referenceNumber || '',
          year: w.year || '',
          priceUsd: w.priceUsd ?? '',
          description: w.description || '',
          youtubeUrl: w.youtubeUrl || '',
        });
        setPreview(w.thumbnailUrl);
      })
      .catch(() => setError('Failed to load watch.'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setIsValidating(true);
    setError('');
    const result = await validateWatchImage(file);
    if (result.isValid) {
      setImage(result.file || file);
      setPreview(result.previewUrl);
    } else {
      setError(result.error);
      setImage(null);
    }
    setIsValidating(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const data = new FormData();
      Object.entries(formData).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined) data.append(k, v);
      });
      if (image) data.append('image', image);
      await updateWatch(id, data);
      navigate(`/watch/${id}`);
    } catch {
      setError('Failed to save changes.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="add-watch">
      <div className="container">
        <div className="add-watch-header">
          <h1>Edit Watch</h1>
          <p>Update specifications, pricing, or imagery.</p>
        </div>

        <form onSubmit={handleSubmit} className="add-watch-form">
          {error && <div className="error-message">{error}</div>}

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="brand">Brand *</label>
              <input id="brand" name="brand" value={formData.brand} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label htmlFor="model">Model *</label>
              <input id="model" name="model" value={formData.model} onChange={handleChange} required />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="style">Style</label>
              <input id="style" name="style" value={formData.style} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label htmlFor="movement">Movement</label>
              <input id="movement" name="movement" value={formData.movement} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label htmlFor="originCountry">Origin</label>
              <input id="originCountry" name="originCountry" value={formData.originCountry} onChange={handleChange} />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="priceUsd">Price (USD)</label>
              <input id="priceUsd" name="priceUsd" type="number" min="0" step="1" value={formData.priceUsd} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label htmlFor="referenceNumber">Reference</label>
              <input id="referenceNumber" name="referenceNumber" value={formData.referenceNumber} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label htmlFor="year">Year</label>
              <input id="year" name="year" type="number" value={formData.year} onChange={handleChange} />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="description">Description *</label>
            <textarea id="description" name="description" rows="4" value={formData.description} onChange={handleChange} required />
          </div>

          <div className="form-group">
            <label htmlFor="youtubeUrl">YouTube Review URL</label>
            <input id="youtubeUrl" name="youtubeUrl" type="url" value={formData.youtubeUrl} onChange={handleChange} />
          </div>

          <div className="form-group">
            <label htmlFor="image">Replace Image (optional · AI verified on selection)</label>
            <input id="image" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageChange} disabled={isValidating} />
            {isValidating && <p className="validating-hint">Verifying watch photo with on-device AI…</p>}
            {preview && (
              <div className="image-preview">
                <img src={preview} alt="Preview" />
              </div>
            )}
          </div>

          <div className="form-actions">
            <button type="button" onClick={() => navigate(`/watch/${id}`)} className="btn-outline">Cancel</button>
            <button type="submit" disabled={submitting || isValidating} className="btn-primary">
              {submitting ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditWatch;
