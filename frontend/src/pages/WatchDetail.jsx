import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getWatch, getReviews, createReview, voteWatch, getMyVotes, verifyWatch } from '../utils/api';
import { validateWatchImage } from '../utils/imageValidator';
import { formatPrice } from '../utils/nlFilterParser';
import WatchVisual from '../components/WatchVisual';
import crownBgImg from '../assets/crown-detail-3d.jpg';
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
  const [ownedAck, setOwnedAck] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [voting, setVoting] = useState(false);
  const fileInputRef = useRef(null);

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
      setToast('Sign in to cast your vote on this timepiece.');
      setTimeout(() => setToast(''), 3200);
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

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setIsValidating(true);
    setError('');
    const result = await validateWatchImage(file);
    if (result.isValid) {
      setReviewImage(result.file || file);
      if (result.warning) {
        setToast(result.warning);
        setTimeout(() => setToast(''), 4000);
      }
    } else {
      setError(result.error);
      setReviewImage(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
    setIsValidating(false);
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
      setOwnedAck(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setReviewPage(0);
      loadReviews();
      loadWatch();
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
          <div className="detail-media-card">
            <WatchVisual watch={watch} showAttribution />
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
                <strong>{formatPrice(watch.priceUsd)}</strong>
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
                <label htmlFor="review-image">
                  Add your wristshot (optional · JPEG/PNG/WebP, max 5MB · verified automatically)
                </label>
                <input
                  type="file"
                  id="review-image"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                  ref={fileInputRef}
                  disabled={isValidating}
                />
                {isValidating && (
                  <p className="validating-hint">Verifying watch photo with on-device AI…</p>
                )}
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

      {toast && (
        <div className="toast" role="status">
          {toast}{' '}
          <Link to="/login" style={{ color: '#F4DEBA', fontWeight: 600, marginLeft: '0.4rem', textDecoration: 'underline' }}>
            Sign in →
          </Link>
        </div>
      )}
    </div>
  );
}

export default WatchDetail;
