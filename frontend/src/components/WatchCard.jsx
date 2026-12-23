import { useState } from 'react';
import { Link } from 'react-router-dom';
import { voteWatch, deleteWatch } from '../utils/api';
import { formatPrice } from '../utils/nlFilterParser';
import { useCurrency } from '../utils/useCurrency';
import WatchVisual from './WatchVisual';
import './WatchCard.css';

function WatchCard({
  watch,
  rank,
  userVote = 0,
  onVoteUpdate,
  onAuthRequired,
  onDelete,
  user,
  layout = 'grid',
}) {
  const [voting, setVoting] = useState(false);
  const [currency] = useCurrency();

  const handleVote = async (e, voteValue) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      onAuthRequired?.('Sign in to upvote or downvote your favorite watches.');
      return;
    }
    if (voting) return;
    setVoting(true);
    try {
      const response = await voteWatch(watch.id, voteValue);
      onVoteUpdate?.(response.data.watch, response.data.userVote);
    } catch (err) {
      if (err.response?.status === 401) {
        onAuthRequired?.('Please sign in to vote.');
      }
    } finally {
      setVoting(false);
    }
  };

  const handleDelete = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (window.confirm(`Delete ${watch.brand} ${watch.model}?`)) {
      try {
        await deleteWatch(watch.id);
        onDelete?.(watch.id);
      } catch {
        alert('Failed to delete watch.');
      }
    }
  };

  const scorePct = Math.round((watch.rankingScore || 0) * 100);
  const rankBadgeClass = rank === 1 ? 'rank-gold' : rank === 2 ? 'rank-silver' : rank === 3 ? 'rank-bronze' : '';

  if (layout === 'list') {
    return (
      <div className="watch-row">
        <div className={`rank-num ${rankBadgeClass}`} title={watch._isTied ? `Tied for #${rank}` : undefined}>
          {watch._isTied ? `T${rank}` : `#${rank}`}
        </div>
        <Link to={`/watch/${watch.id}`} className="watch-row-main">
          <div className="watch-row-thumb">
            <WatchVisual watch={watch} />
          </div>
          <div className="watch-row-info">
            <div className="watch-row-brand">
              {watch.brand}
              {watch.style && <span className="meta-dot"> · {watch.style}</span>}
              {watch.originCountry && <span className="meta-dot"> · {watch.originCountry}</span>}
            </div>
            <h3 className="watch-row-model">{watch.model}</h3>
          </div>
        </Link>

        <div className="watch-row-meta">
          {watch.movement && <span className="spec-chip">{watch.movement}</span>}
          <span className="price-mono">{formatPrice(watch.priceUsd, currency)}</span>
        </div>

        <div className="vote-group">
          <button
            onClick={(e) => handleVote(e, 1)}
            disabled={voting}
            className={`vote-btn up ${userVote === 1 ? 'active' : ''}`}
            aria-label="Upvote"
            title={user ? 'Upvote' : 'Sign in to upvote'}
          >
            <span>▲</span>
            <span className="vote-num">{watch.upvotes || 0}</span>
          </button>
          <button
            onClick={(e) => handleVote(e, -1)}
            disabled={voting}
            className={`vote-btn down ${userVote === -1 ? 'active' : ''}`}
            aria-label="Downvote"
            title={user ? 'Downvote' : 'Sign in to downvote'}
          >
            <span>▼</span>
            <span className="vote-num">{watch.downvotes || 0}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <article className="watch-card">
      <Link to={`/watch/${watch.id}`} className="watch-card-link">
        <div className="watch-card-media">
          <WatchVisual watch={watch} />
          <div className={`rank-badge ${rankBadgeClass}`} title={watch._isTied ? `Tied for #${rank}` : undefined}>
            {watch._isTied ? `T${rank}` : `#${rank}`}
          </div>
          {watch.imageSourceUrl && watch.thumbnailUrl && (
            <span className="cc-badge" title={`Source: ${watch.imageAuthor || 'Wikimedia Commons'} (${watch.imageLicense || 'CC'})`}>
              CC
            </span>
          )}
          <div className="price-badge">{formatPrice(watch.priceUsd, currency)}</div>
        </div>

        <div className="watch-card-body">
          <div className="watch-card-kicker">
            <span className="watch-brand">{watch.brand}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              {watch.verified === false && <span className="community-badge">Community</span>}
              {watch.style && <span className="watch-style">{watch.style}</span>}
            </div>
          </div>
          <h3 className="watch-model">{watch.model}</h3>
          <p className="watch-desc">{watch.description}</p>

          <div className="watch-specs">
            {watch.movement && <span>{watch.movement}</span>}
            {watch.originCountry && <span>{watch.originCountry}</span>}
            {scorePct > 0 && <span className="score-tag">{scorePct}% Wilson</span>}
          </div>
        </div>
      </Link>

      <div className="watch-card-footer">
        <div className="vote-group">
          <button
            onClick={(e) => handleVote(e, 1)}
            disabled={voting}
            className={`vote-btn up ${userVote === 1 ? 'active' : ''}`}
            aria-label="Upvote"
            title={user ? 'Upvote' : 'Sign in to upvote'}
          >
            <span>▲</span>
            <span className="vote-num">{watch.upvotes || 0}</span>
          </button>
          <button
            onClick={(e) => handleVote(e, -1)}
            disabled={voting}
            className={`vote-btn down ${userVote === -1 ? 'active' : ''}`}
            aria-label="Downvote"
            title={user ? 'Downvote' : 'Sign in to downvote'}
          >
            <span>▼</span>
            <span className="vote-num">{watch.downvotes || 0}</span>
          </button>
        </div>

        <div className="card-footer-right">
          <Link to={`/watch/${watch.id}`} className="review-pill" title="Reviews">
            {watch.reviewCount || 0} reviews
          </Link>
          {user?.role === 'ROLE_ADMIN' && (
            <button onClick={handleDelete} className="delete-icon-btn" title="Delete watch">
              ✕
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export default WatchCard;
