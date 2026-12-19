import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createWatch } from '../utils/api';
import { validateWatchImage } from '../utils/imageValidator';
import './AddWatch.css';

function AddWatch() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    brand: '',
    model: '',
    style: 'Diver',
    movement: 'Automatic',
    originCountry: 'Switzerland',
    priceUsd: '',
    referenceNumber: '',
    year: '',
    description: '',
    youtubeUrl: '',
    imageAuthor: '',
    imageLicense: 'Community Upload',
  });
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState('');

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
      setPreview(null);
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
      const res = await createWatch(data);
      navigate(`/watch/${res.data.id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add watch.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="add-watch">
      <div className="container">
        <div className="add-watch-header">
          <h1>Add a Watch</h1>
          <p>Add a verified timepiece to the ApexDial catalog.</p>
        </div>

        <form onSubmit={handleSubmit} className="add-watch-form">
          {error && <div className="error-message">{error}</div>}

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="brand">Brand *</label>
              <input id="brand" name="brand" value={formData.brand} onChange={handleChange} required placeholder="e.g. Rolex" />
            </div>
            <div className="form-group">
              <label htmlFor="model">Model *</label>
              <input id="model" name="model" value={formData.model} onChange={handleChange} required placeholder="e.g. Submariner Date" />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="style">Style</label>
              <select id="style" name="style" value={formData.style} onChange={handleChange}>
                {['Diver', 'Dress', 'Chronograph', 'Field', 'Pilot', 'GMT', 'Integrated', 'Everyday', 'Digital'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="movement">Movement</label>
              <select id="movement" name="movement" value={formData.movement} onChange={handleChange}>
                {['Automatic', 'Manual', 'Quartz', 'Spring Drive', 'Solar', 'Digital Quartz'].map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="originCountry">Origin</label>
              <input id="originCountry" name="originCountry" value={formData.originCountry} onChange={handleChange} />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="priceUsd">Approx. Price (USD)</label>
              <input id="priceUsd" name="priceUsd" type="number" min="0" step="1" value={formData.priceUsd} onChange={handleChange} placeholder="e.g. 950" />
            </div>
            <div className="form-group">
              <label htmlFor="referenceNumber">Reference</label>
              <input id="referenceNumber" name="referenceNumber" value={formData.referenceNumber} onChange={handleChange} placeholder="e.g. 124060" />
            </div>
            <div className="form-group">
              <label htmlFor="year">Year</label>
              <input id="year" name="year" type="number" min="1800" max={new Date().getFullYear()} value={formData.year} onChange={handleChange} />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="description">Pitch / Description *</label>
            <textarea id="description" name="description" rows="4" value={formData.description} onChange={handleChange} required />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="youtubeUrl">YouTube Review URL</label>
              <input id="youtubeUrl" name="youtubeUrl" type="url" value={formData.youtubeUrl} onChange={handleChange} placeholder="https://www.youtube.com/watch?v=..." />
            </div>
            <div className="form-group">
              <label htmlFor="imageAuthor">Image Author (optional)</label>
              <input id="imageAuthor" name="imageAuthor" value={formData.imageAuthor} onChange={handleChange} />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="image">Image (JPEG/PNG/WebP, max 5MB · AI verified on selection)</label>
            <input id="image" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageChange} disabled={isValidating} />
            {isValidating && <p className="validating-hint">Verifying watch photo with on-device AI…</p>}
            {preview && (
              <div className="image-preview">
                <img src={preview} alt="Preview" />
              </div>
            )}
          </div>

          <div className="form-actions">
            <button type="button" onClick={() => navigate('/')} className="btn-outline">Cancel</button>
            <button type="submit" disabled={submitting || isValidating} className="btn-primary">
              {submitting ? 'Adding…' : 'Add Watch'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddWatch;
