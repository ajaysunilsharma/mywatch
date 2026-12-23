import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { FaCamera, FaShareAlt } from 'react-icons/fa';
import { getWatch, getReviews, createReview, voteWatch, getMyVotes, verifyWatch, uploadWatchPhoto } from '../utils/api';
import { validateWatchImage } from '../utils/imageValidator';
import { formatPrice } from '../utils/nlFilterParser';
import { useCurrency } from '../utils/useCurrency';
import WatchVisual from '../components/WatchVisual';
import PhotoUploader from '../components/PhotoUploader';
import crownBgImg from '../assets/crown-detail-3d.jpg';
import '../components/QuickAddWatchModal.css';
import './WatchDetail.css';

function WatchDetail({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [watch, setWatch] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [reviewCount, setReviewCount] = useState(0);
  const [userVote, setUserVote] = useState(0);
  const [loading, setLoading] = useState(true);
  const [reviewPage, setReviewPage] = useState(0);
  const [totalReviewPages, setTotalReviewPages] = useState(0);

  const [content, setContent] = useState('');
  const [reviewImage, setReviewImage] = useState(null);
  const [reviewPreview, setReviewPreview] = useState(null);
  const [ownedAck, setOwnedAck] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [toastAuth, setToastAuth] = useState(false);
  const [voting, setVoting] = useState(false);
  const [currency] = useCurrency();

  // Clickable "Photo wanted" modal state
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);
  const [coverOwnedAck, setCoverOwnedAck] = useState(false);
  const [coverValidating, setCoverValidating] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  const [coverError, setCoverError] = useState('');

  const showToast = (msg, needsAuth = false, ms = 3200) => {
    setToast(msg);
    setToastAuth(needsAuth);
    setTimeout(() => { setToast(''); setToastAuth(false); }, ms);
  };

  useEffect(() => {
    loadWatch();
    loadReviews();
  }, [id, reviewPage]);

  useEffect(() => {
    if (user) {
      getMyVotes()
        .then((res) => setUserVote(res.data?.[id] || 0))
        .catch(() => {});
    }
  }, [user, id]);

  const loadWatch = async () => {
    try {
      const response = await getWatch(id);
      setWatch(response.data.watch);
      setReviewCount(response.data.reviewCount || 0);
    } catch {
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const loadReviews = async () => {
    try {
      const response = await getReviews(id, reviewPage, 10);
      setReviews(response.data.reviews || []);
      setTotalReviewPages(response.data.totalPages || 0);
    } catch {
      setReviews([]);
    }
  };

  const handleVote = async (voteValue) => {
    if (!user) {
      showToast('Sign in to cast your vote on this timepiece.', true);
      return;
    }
    if (voting) return;
    setVoting(true);
    try {
      const response = await voteWatch(id, voteValue);
      setWatch(response.data.watch);
      setUserVote(response.data.userVote);
    } catch {
      setToast('Could not submit vote right now.');
      setTimeout(() => setToast(''), 3000);
    } finally {
      setVoting(false);
    }
  };

  const handleImageFile = async (file) => {
    if (!file) return;
    setIsValidating(true);
    setError('');
    const result = await validateWatchImage(file);
    if (result.isValid) {
      setReviewImage(result.file || file);
      setReviewPreview(result.previewUrl);
      if (result.warning) {
        showToast(result.warning, false, 4500);
      }
    } else {
      setError(result.error);
      setReviewImage(null);
      setReviewPreview(null);
    }
    setIsValidating(false);
  };

  const handleClearReviewImage = () => {
    setReviewImage(null);
    setReviewPreview(null);
    setOwnedAck(false);
  };

  const handleCoverFile = async (file) => {
    if (!file) return;
    setCoverValidating(true);
    setCoverError('');
    const result = await validateWatchImage(file);
    if (result.isValid) {
      setCoverFile(result.file || file);
      setCoverPreview(result.previewUrl);
      if (result.warning) showToast(result.warning, false, 4500);
    } else {
      setCoverError(result.error);
      setCoverFile(null);
      setCoverPreview(null);
    }
    setCoverValidating(false);
  };

  const handleCoverUpload = async (e) => {
    e.preventDefault();
    if (!coverFile) {
      setCoverError('Please take or select a wristshot first.');
      return;
    }
    if (!coverOwnedAck) {
      setCoverError('Please confirm you own this photo.');
      return;
    }
    setCoverUploading(true);
    setCoverError('');
    try {
      const data = new FormData();
      data.append('image', coverFile);
      const res = await uploadWatchPhoto(id, data);
      setWatch(res.data);
      setPhotoModalOpen(false);
      setCoverFile(null);
      setCoverPreview(null);
      setCoverOwnedAck(false);
      showToast('Wristshot uploaded — it is now the leaderboard cover!');
    } catch (err) {
      setCoverError(err.response?.data?.error || 'Failed to upload wristshot.');
    } finally {
      setCoverUploading(false);
    }
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/watch/${id}`;
    const shareText = `Check out the ${watch.brand} ${watch.model} on ApexDial — vote & share your take!`;
    if (navigator.share) {
      try {
        await navigator.share({ title: `${watch.brand} ${watch.model} | ApexDial`, text: shareText, url: shareUrl });
        return;
      } catch {
        // User cancelled or unsupported — fall back to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Link copied — paste it in your group chat!');
    } catch {
      showToast('Copy the URL from your browser bar to share.');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim() || content.length > 1000) {
      setError('Review must be between 1 and 1000 characters.');
      return;
    }
    if (reviewImage && !ownedAck) {
      setError('Please confirm you own the photo you are uploading.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const data = new FormData();
      data.append('content', content.trim());
      if (reviewImage) data.append('image', reviewImage);
      await createReview(id, data);
      setContent('');
      setReviewImage(null);
      setReviewPreview(null);
      setOwnedAck(false);
      setReviewPage(0);
      loadReviews();
      loadWatch();
      showToast(reviewImage ? 'Review posted! Wristshot live.' : 'Review posted!');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to post review.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <span>Loading timepiece…</span>
      </div>
    );
  }

  if (!watch) return null;

  const scorePct = Math.round((watch.rankingScore || 0) * 100);

  return (
    <div className="watch-detail">
      <div
        className="detail-3d-banner"
        style={{ backgroundImage: `url(${crownBgImg})` }}
        aria-hidden="true"
      />
      <div className="container detail-inner">
        <div className="detail-nav">
          <button onClick={() => navigate(-1)} className="btn-outline">
            ← Back to Leaderboard
          </button>
          {user?.role === 'ROLE_ADMIN' && (
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {watch.verified === false && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={async () => {
                    try {
                      const res = await verifyWatch(id);
                      setWatch(res.data);
                      setToast('Watch marked as verified.');
                      setTimeout(() => setToast(''), 2600);
                    } catch {
                      setToast('Could not verify watch.');
                      setTimeout(() => setToast(''), 2600);
                    }
                  }}
                >
                  ✓ Verify
                </button>
              )}
              <Link to={`/edit/${id}`} className="btn-burgundy">
                Edit Watch
              </Link>
            </div>
          )}
        </div>

        <div className="detail-hero-grid">
          <div
            className={`detail-media-card ${!watch.thumbnailUrl ? 'photo-wanted-clickable' : ''}`}
            onClick={() => {
              if (watch.thumbnailUrl) return;
              if (!user) {
                showToast('Sign in to upload a wristshot for this watch.', true);
                return;
              }
              setCoverError('');
              setPhotoModalOpen(true);
            }}
            role={!watch.thumbnailUrl ? 'button' : undefined}
            tabIndex={!watch.thumbnailUrl ? 0 : undefined}
            onKeyDown={(e) => {
              if (!watch.thumbnailUrl && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                if (!user) showToast('Sign in to upload a wristshot for this watch.', true);
                else setPhotoModalOpen(true);
              }
            }}
            aria-label={!watch.thumbnailUrl ? 'Upload a wristshot for this watch' : undefined}
          >
            <WatchVisual watch={watch} showAttribution />
            {!watch.thumbnailUrl && (
              <div className="photo-wanted-cta">
                <FaCamera size={13} aria-hidden="true" />
                <span>Add Wristshot</span>
              </div>
            )}
          </div>

          <div className="detail-info">
            <div className="detail-brand-row">
              <span className="detail-brand">{watch.brand}</span>
              {watch.style && <span className="watch-style">{watch.style}</span>}
              {watch.verified === false && <span className="community-badge">Community Added</span>}
            </div>

            <h1>{watch.model}</h1>

            <p className="detail-description">{watch.description}</p>

            <div className="detail-specs-grid">
              <div className="spec-box">
                <span>Approx. Price</span>
                <strong>{formatPrice(watch.priceUsd, currency)}</strong>
              </div>
              <div className="spec-box">
                <span>Movement</span>
                <strong>{watch.movement || '—'}</strong>
              </div>
              <div className="spec-box">
                <span>Origin</span>
                <strong>{watch.originCountry || '—'}</strong>
              </div>
              <div className="spec-box">
                <span>Wilson Score</span>
                <strong>{scorePct > 0 ? `${scorePct}%` : 'Unranked'}</strong>
              </div>
              {watch.referenceNumber && (
                <div className="spec-box">
                  <span>Reference</span>
                  <strong>{watch.referenceNumber}</strong>
                </div>
              )}
              {watch.year && (
                <div className="spec-box">
                  <span>Year</span>
                  <strong>{watch.year}</strong>
                </div>
              )}
            </div>

            <div className="detail-actions">
              <div className="vote-group detail-votes">
                <button
                  onClick={() => handleVote(1)}
                  disabled={voting}
                  className={`vote-btn up ${userVote === 1 ? 'active' : ''}`}
                >
                  <span>▲</span>
                  <span className="vote-num">{watch.upvotes || 0}</span>
                  <span>Love it</span>
                </button>
                <button
                  onClick={() => handleVote(-1)}
                  disabled={voting}
                  className={`vote-btn down ${userVote === -1 ? 'active' : ''}`}
                >
                  <span>▼</span>
                  <span className="vote-num">{watch.downvotes || 0}</span>
                </button>
              </div>

              <button type="button" onClick={handleShare} className="btn-outline detail-share-btn">
                <FaShareAlt size={13} aria-hidden="true" />
                <span>Share</span>
              </button>

              {watch.youtubeUrl && (
                <a
                  href={watch.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline"
                >
                  ▶ Watch Review
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Reviews */}
        <section className="reviews-section">
          <h2>Enthusiast Reviews <span>({reviewCount})</span></h2>

          {user ? (
            <form onSubmit={handleReviewSubmit} className="review-form-card">
              <h3>Share your take</h3>
              {error && <div className="error-message">{error}</div>}
              <div className="form-group">
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="How does it wear? What makes this reference unforgettable?"
                  rows="4"
                  required
                />
                <div className="char-count">{content.length}/1000</div>
              </div>

              <div className="form-group">
                <label>
                  Add your wristshot (optional)
                  {(!watch.thumbnailUrl || (watch.imageSourceUrl && watch.imageSourceUrl.includes('wikimedia.org'))) && (
                    <span className="cover-tip"> · Your photo becomes the leaderboard cover!</span>
                  )}
                </label>
                <PhotoUploader
                  idPrefix="review-photo"
                  onFileSelect={handleImageFile}
                  onClear={handleClearReviewImage}
                  previewUrl={reviewPreview}
                  fileName={reviewImage?.name}
                  validating={isValidating}
                  disabled={submitting}
                />
              </div>

              {reviewImage && (
                <label className="ownership-check">
                  <input
                    type="checkbox"
                    checked={ownedAck}
                    onChange={(e) => setOwnedAck(e.target.checked)}
                  />
                  <span>
                    I confirm I took or own the rights to this photo and grant ApexDial a non-exclusive license to display it.
                  </span>
                </label>
              )}

              <button type="submit" disabled={submitting || isValidating} className="btn-primary">
                {submitting ? 'Posting…' : 'Post Review'}
              </button>
            </form>
          ) : (
            <div className="review-signin-cta">
              <p>Sign in to upvote this watch, write a review, or share your own wristshot.</p>
              <Link to="/login" className="btn-primary">Sign in to participate</Link>
            </div>
          )}

          <div className="reviews-list">
            {reviews.length === 0 ? (
              <p className="no-reviews">No reviews yet — be the first collector to weigh in.</p>
            ) : (
              reviews.map((review) => (
                <article key={review.id} className="review-card">
                  <div className="review-header">
                    <strong>{review.authorName || 'Collector'}</strong>
                    <span>{new Date(review.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="review-body">{review.content}</p>
                  {review.imageUrl && (
                    <div className="review-photo">
                      <img src={review.imageUrl} alt="Community wristshot" loading="lazy" />
                    </div>
                  )}
                </article>
              ))
            )}

            {totalReviewPages > 1 && (
              <div className="pagination">
                <button
                  onClick={() => setReviewPage((p) => Math.max(0, p - 1))}
                  disabled={reviewPage === 0}
                  className="btn-outline"
                >
                  ← Previous
                </button>
                <span className="page-info">
                  Page {reviewPage + 1} of {totalReviewPages}
                </span>
                <button
                  onClick={() => setReviewPage((p) => Math.min(totalReviewPages - 1, p + 1))}
                  disabled={reviewPage >= totalReviewPages - 1}
                  className="btn-outline"
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      {photoModalOpen && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget && !coverUploading) setPhotoModalOpen(false);
          }}
        >
          <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="upload-cover-title">
            <div className="modal-header">
              <div>
                <span className="modal-eyebrow">Claim This Dial</span>
                <h2 id="upload-cover-title">Upload {watch.brand} {watch.model}</h2>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setPhotoModalOpen(false)}
                aria-label="Close"
                disabled={coverUploading}
              >
                ✕
              </button>
            </div>
            <p className="auth-subtitle" style={{ marginBottom: '1rem' }}>
              Your wristshot will replace the default illustration on the leaderboard with permanent credit to <strong>@{user?.username}</strong>.
            </p>
            {coverError && <div className="error-message" style={{ marginBottom: '0.85rem' }}>{coverError}</div>}
            <form onSubmit={handleCoverUpload}>
              <PhotoUploader
                idPrefix="cover-photo"
                onFileSelect={handleCoverFile}
                onClear={() => {
                  setCoverFile(null);
                  setCoverPreview(null);
                  setCoverOwnedAck(false);
                }}
                previewUrl={coverPreview}
                fileName={coverFile?.name}
                validating={coverValidating}
                disabled={coverUploading}
              />
              {coverFile && (
                <label className="ownership-check" style={{ marginTop: '0.9rem' }}>
                  <input
                    type="checkbox"
                    checked={coverOwnedAck}
                    onChange={(e) => setCoverOwnedAck(e.target.checked)}
                  />
                  <span>I confirm I took or own this photo and grant ApexDial a license to display it.</span>
                </label>
              )}
              <div className="modal-actions" style={{ marginTop: '1.15rem', display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                <button type="button" className="btn-outline" onClick={() => setPhotoModalOpen(false)} disabled={coverUploading}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={coverUploading || coverValidating || !coverFile}>
                  {coverUploading ? 'Uploading…' : 'Set as Leaderboard Photo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" role="status">
          {toast}
          {toastAuth && (
            <Link to="/login" style={{ color: '#F4DEBA', fontWeight: 600, marginLeft: '0.4rem', textDecoration: 'underline' }}>
              Sign in →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

export default WatchDetail;
