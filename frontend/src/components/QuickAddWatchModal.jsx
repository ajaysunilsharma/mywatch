import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { checkDuplicateWatch, autofillWatch, createWatch } from '../utils/api';
import { validateWatchImage } from '../utils/imageValidator';
import './QuickAddWatchModal.css';

function QuickAddWatchModal({ isOpen, onClose, user, brands = [], onAdded }) {
  const navigate = useNavigate();
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [showMore, setShowMore] = useState(false);
  const [details, setDetails] = useState({
    priceUsd: '',
    style: 'Everyday',
    movement: '',
    originCountry: '',
    description: '',
    referenceNumber: '',
    youtubeUrl: '',
  });
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [ownedAck, setOwnedAck] = useState(false);
  const [duplicate, setDuplicate] = useState(null);
  const [autofilling, setAutofilling] = useState(false);
  const [autofillMsg, setAutofillMsg] = useState('');
  const [validatingImg, setValidatingImg] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // Live duplicate check while typing
  useEffect(() => {
    if (!isOpen || brand.trim().length < 2 || model.trim().length < 2) {
      setDuplicate(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await checkDuplicateWatch(brand.trim(), model.trim());
        setDuplicate(res.data?.exists ? res.data.watch : null);
      } catch {
        setDuplicate(null);
      }
    }, 320);
    return () => clearTimeout(timer);
  }, [isOpen, brand, model]);

  if (!isOpen) return null;

  const handleAutofill = async () => {
    if (!brand.trim() && !model.trim()) {
      setError('Enter a brand and model first.');
      return;
    }
    setAutofilling(true);
    setAutofillMsg('');
    setError('');
    try {
      const res = await autofillWatch(brand.trim(), model.trim());
      const d = res.data || {};
      if (d.found) {
        setDetails((prev) => ({
          ...prev,
          description: d.description || prev.description,
          style: d.style || prev.style,
          movement: d.movement || prev.movement,
          originCountry: d.originCountry || prev.originCountry,
        }));
        setShowMore(true);
        setAutofillMsg(`Auto-filled from Wikipedia (“${d.sourceTitle}”). Feel free to tweak!`);
      } else {
        setAutofillMsg('No summary found — you can still add it with just brand & model!');
      }
    } catch {
      setAutofillMsg('Could not reach lookup right now — you can still add it directly.');
    } finally {
      setAutofilling(false);
    }
  };

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setValidatingImg(true);
    setError('');
    const result = await validateWatchImage(file);
    if (result.isValid) {
      setImage(result.file || file);
      setPreview(result.previewUrl);
      if (result.warning) setAutofillMsg(result.warning);
    } else {
      setError(result.error);
      setImage(null);
      setPreview(null);
      if (fileRef.current) fileRef.current.value = '';
    }
    setValidatingImg(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (duplicate) {
      navigate(`/watch/${duplicate.id}`);
      onClose();
      return;
    }
    if (brand.trim().length < 2 || !model.trim()) {
      setError('Please enter both the brand and model name.');
      return;
    }
    if (image && !ownedAck) {
      setError('Please confirm you own the photo you are uploading.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const data = new FormData();
      data.append('brand', brand.trim());
      data.append('model', model.trim());
      if (details.style) data.append('style', details.style);
      if (details.movement) data.append('movement', details.movement);
      if (details.originCountry) data.append('originCountry', details.originCountry);
      if (details.priceUsd) data.append('priceUsd', details.priceUsd);
      if (details.description) data.append('description', details.description);
      if (details.referenceNumber) data.append('referenceNumber', details.referenceNumber);
      if (details.youtubeUrl) data.append('youtubeUrl', details.youtubeUrl);
      if (image) data.append('image', image);

      const res = await createWatch(data);
      onAdded?.(res.data);
      onClose();
      navigate(`/watch/${res.data.id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not add watch. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="quick-add-title">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="modal-eyebrow">5-Second Add</span>
            <h2 id="quick-add-title">Add a Watch to ApexDial</h2>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        {!user ? (
          <div className="modal-signin-box">
            <p>Sign in to add any timepiece — it goes live immediately with your first upvote (+1)!</p>
            <div className="modal-signin-actions">
              <Link to="/login" onClick={onClose} className="btn-primary">Sign in</Link>
              <Link to="/signup" onClick={onClose} className="btn-outline">Create free account</Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="modal-form">
            {error && <div className="error-message">{error}</div>}
            {autofillMsg && <div className="autofill-note">{autofillMsg}</div>}

            <div className="modal-two-col">
              <div className="form-group">
                <label htmlFor="qa-brand">Brand *</label>
                <input
                  id="qa-brand"
                  list="apexdial-brands"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g. Seiko"
                  required
                  autoFocus
                />
                <datalist id="apexdial-brands">
                  {brands.map((b) => (
                    <option key={b} value={b} />
                  ))}
                </datalist>
              </div>

              <div className="form-group">
                <label htmlFor="qa-model">Model *</label>
                <input
                  id="qa-model"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="e.g. Alpinist SPB121"
                  required
                />
              </div>
            </div>

            {duplicate && (
              <div className="dup-banner">
                <div>
                  <strong>Already on ApexDial!</strong> {duplicate.brand} {duplicate.model} ({duplicate.upvotes} upvotes)
                </div>
                <Link to={`/watch/${duplicate.id}`} onClick={onClose} className="btn-outline dup-link">
                  View &amp; Upvote →
                </Link>
              </div>
            )}

            <div className="modal-helper-row">
              <button
                type="button"
                className="btn-autofill"
                onClick={handleAutofill}
                disabled={autofilling || (!brand.trim() && !model.trim())}
              >
                {autofilling ? 'Looking up…' : '✦ Auto-fill details'}
              </button>

              <button
                type="button"
                className="btn-toggle-more"
                onClick={() => setShowMore((s) => !s)}
              >
                {showMore ? 'Hide details ▲' : 'More details (optional) ▼'}
              </button>
            </div>

            {showMore && (
              <div className="modal-more-section">
                <div className="modal-two-col">
                  <div className="form-group">
                    <label htmlFor="qa-price">Approx. Price (USD)</label>
                    <input
                      id="qa-price"
                      type="number"
                      min="0"
                      step="1"
                      value={details.priceUsd}
                      onChange={(e) => setDetails((d) => ({ ...d, priceUsd: e.target.value }))}
                      placeholder="e.g. 725"
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="qa-style">Style</label>
                    <select
                      id="qa-style"
                      value={details.style}
                      onChange={(e) => setDetails((d) => ({ ...d, style: e.target.value }))}
                    >
                      {['Everyday', 'Diver', 'Dress', 'Chronograph', 'Field', 'Pilot', 'GMT', 'Integrated', 'Digital'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="modal-two-col">
                  <div className="form-group">
                    <label htmlFor="qa-movement">Movement</label>
                    <select
                      id="qa-movement"
                      value={details.movement}
                      onChange={(e) => setDetails((d) => ({ ...d, movement: e.target.value }))}
                    >
                      <option value="">Not sure</option>
                      {['Automatic', 'Manual', 'Quartz', 'Spring Drive', 'Solar', 'Digital Quartz'].map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="qa-country">Origin</label>
                    <input
                      id="qa-country"
                      value={details.originCountry}
                      onChange={(e) => setDetails((d) => ({ ...d, originCountry: e.target.value }))}
                      placeholder="e.g. Japan"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="qa-desc">Short pitch (optional)</label>
                  <textarea
                    id="qa-desc"
                    rows="2"
                    value={details.description}
                    onChange={(e) => setDetails((d) => ({ ...d, description: e.target.value }))}
                    placeholder="What makes this timepiece special?"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="qa-image">
                    Photo (optional · leave blank for our burgundy dial illustration)
                  </label>
                  <input
                    id="qa-image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageChange}
                    ref={fileRef}
                    disabled={validatingImg}
                  />
                  {validatingImg && <p className="validating-hint">Verifying watch photo with on-device AI…</p>}
                  {preview && (
                    <div className="modal-preview">
                      <img src={preview} alt="Preview" />
                    </div>
                  )}
                </div>

                {image && (
                  <label className="ownership-check">
                    <input type="checkbox" checked={ownedAck} onChange={(e) => setOwnedAck(e.target.checked)} />
                    <span>I own the rights to this photo and grant ApexDial a license to display it.</span>
                  </label>
                )}
              </div>
            )}

            <p className="modal-foot-note">
              Goes live immediately with your <strong>+1 upvote</strong> and a <strong>Community</strong> badge. Photo not required!
            </p>

            <div className="modal-actions">
              <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
              <button
                type="submit"
                className="btn-primary"
                disabled={submitting || validatingImg || !!duplicate}
              >
                {submitting ? 'Adding…' : 'Add & Upvote +1'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default QuickAddWatchModal;
