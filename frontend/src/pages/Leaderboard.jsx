import { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { getWatches, getFacets, getMyVotes } from '../utils/api';
import { parseNaturalQuery, POPULAR_PRESETS, INDIA_FAVORITE_BRANDS, formatPrice, applyGeoDefaultCurrency } from '../utils/nlFilterParser';
import { useCurrency } from '../utils/useCurrency';
import { detectVisitorGeo, getCachedGeo } from '../utils/geo';
import WatchCard from '../components/WatchCard';
import QuickAddWatchModal from '../components/QuickAddWatchModal';
import heroWatchImg from '../assets/hero-watch-swiss-3d.jpg';
import movementBgImg from '../assets/movement-3d-bg.jpg';
import './Leaderboard.css';

function Leaderboard({ user }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [watches, setWatches] = useState([]);
  const [facets, setFacets] = useState({ brands: [], styles: [], movements: [], countries: [], totalWatches: 0 });
  const [userVotes, setUserVotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [layout, setLayout] = useState('grid');
  const [geo, setGeo] = useState(() => getCachedGeo());
  const [nlInput, setNlInput] = useState('');
  const [activePreset, setActivePreset] = useState(() => {
    const viewAll = searchParams.get('view') === 'all';
    const hasFilter = ['brand', 'style', 'movement', 'country', 'minPrice', 'maxPrice', 'q'].some((k) => searchParams.get(k));
    if (viewAll) return 'all';
    if (hasFilter) return 'custom';
    const cached = getCachedGeo();
    if (cached && !cached.isIndia) return 'all';
    return 'india-favs';
  });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [showFab, setShowFab] = useState(false);
  const [currency, setCurrency] = useCurrency();
  const [toast, setToast] = useState('');
  const heroCtaRef = useRef(null);

  const hasExplicitUrlFilter = useMemo(() => {
    const viewAll = searchParams.get('view') === 'all';
    return !!(
      viewAll ||
      searchParams.get('brand') ||
      searchParams.get('style') ||
      searchParams.get('movement') ||
      searchParams.get('country') ||
      searchParams.get('minPrice') ||
      searchParams.get('maxPrice') ||
      searchParams.get('q')
    );
  }, [searchParams]);

  const filters = useMemo(() => {
    const rawBrand = searchParams.get('brand') || '';
    const rawStyle = searchParams.get('style') || '';
    const rawMovement = searchParams.get('movement') || '';
    const rawCountry = searchParams.get('country') || '';
    const rawMinPrice = searchParams.get('minPrice') || '';
    const rawMaxPrice = searchParams.get('maxPrice') || '';
    const rawQ = searchParams.get('q') || '';
    const applyIndiaDefault = !hasExplicitUrlFilter && !!geo?.isIndia;

    return {
      sort: searchParams.get('sort') || 'top',
      brand: hasExplicitUrlFilter ? rawBrand : (applyIndiaDefault ? INDIA_FAVORITE_BRANDS : ''),
      style: rawStyle,
      movement: rawMovement,
      country: rawCountry,
      minPrice: rawMinPrice,
      maxPrice: rawMaxPrice,
      q: rawQ,
      page: parseInt(searchParams.get('page') || '0', 10) || 0,
      _isDefaultIndia: applyIndiaDefault,
    };
  }, [searchParams, hasExplicitUrlFilter, geo]);

  const isForHerActive = (filters.style || '').toLowerCase() === 'dress';

  const handleToggleForHer = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('page');
    if (isForHerActive) {
      next.delete('style');
    } else {
      next.set('style', 'Dress');
      next.delete('view');
    }
    setSearchParams(next);
    setActivePreset(isForHerActive && !next.get('brand') ? (geo?.isIndia ? 'india-favs' : 'all') : 'custom');
  };

  const updateFilters = (patch, presetId = null) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => {
      if (v === undefined || v === null || v === '') next.delete(k);
      else next.set(k, String(v));
    });
    if (!('page' in patch)) next.delete('page');
    setSearchParams(next);
    if (presetId !== null) setActivePreset(presetId);
  };

  const replaceFilters = (nextFilters, presetId = 'custom') => {
    const next = new URLSearchParams();
    Object.entries(nextFilters).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') next.set(k, String(v));
    });
    setSearchParams(next);
    setActivePreset(presetId);
  };

  useEffect(() => {
    getFacets().then((res) => setFacets(res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    detectVisitorGeo().then((resolved) => {
      if (!active) return;
      setGeo(resolved);
      applyGeoDefaultCurrency(resolved.suggestedCurrency);
      if (!hasExplicitUrlFilter) {
        setActivePreset(resolved.isIndia ? 'india-favs' : 'all');
      }
    });
    return () => { active = false; };
  }, [hasExplicitUrlFilter]);

  useEffect(() => {
    if (user) {
      getMyVotes().then((res) => setUserVotes(res.data || {})).catch(() => {});
    } else {
      setUserVotes({});
    }
  }, [user]);

  useEffect(() => {
    // Wait for geo detection once on bare "/" so we don't double-fetch the wrong default catalog
    if (!hasExplicitUrlFilter && !geo) return;
    let cancelled = false;
    setLoading(true);
    const { _isDefaultIndia, ...apiFilters } = filters;
    getWatches({ ...apiFilters, size: 24 })
      .then((res) => {
        if (cancelled) return;
        setWatches(res.data.watches || []);
        setTotalPages(res.data.totalPages || 0);
        setTotalItems(res.data.totalItems || 0);
      })
      .catch(() => {
        if (!cancelled) setWatches([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [filters, hasExplicitUrlFilter, geo]);

  useEffect(() => {
    if (searchParams.get('add') === '1') {
      setQuickAddOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('add');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    const openQuickAdd = () => setQuickAddOpen(true);
    window.addEventListener('apexdial:quick-add', openQuickAdd);
    return () => window.removeEventListener('apexdial:quick-add', openQuickAdd);
  }, []);

  // Only show the floating mobile + Add Watch pill after the hero CTA scrolls out of view
  useEffect(() => {
    const el = heroCtaRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setShowFab(!entry.isIntersecting),
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const handleNaturalSubmit = (e) => {
    e.preventDefault();
    if (!nlInput.trim()) {
      replaceFilters({ view: 'all' }, 'all');
      return;
    }
    const parsed = parseNaturalQuery(nlInput, facets.brands || []);
    replaceFilters({ sort: 'top', ...parsed }, 'custom');
  };

  const handlePresetClick = (preset) => {
    setNlInput(preset.id === 'all' || preset.id === 'india-favs' ? '' : preset.label);
    replaceFilters(preset.filters, preset.id);
  };

  const handleVoteUpdate = (updatedWatch, newUserVote) => {
    setWatches((prev) => prev.map((w) => (w.id === updatedWatch.id ? updatedWatch : w)));
    setUserVotes((prev) => ({ ...prev, [updatedWatch.id]: newUserVote }));
  };

  const handleDelete = (deletedId) => {
    setWatches((prev) => prev.filter((w) => w.id !== deletedId));
    setTotalItems((n) => Math.max(0, n - 1));
  };

  const activeChips = [];
  if (filters._isDefaultIndia) {
    activeChips.push({ key: 'india', label: 'India Favorites' });
  } else if (filters.brand) {
    const label = filters.brand === INDIA_FAVORITE_BRANDS ? 'India Favorites' : `Brand: ${filters.brand}`;
    activeChips.push({ key: 'brand', label });
  }
  if (filters.style) {
    activeChips.push({ key: 'style', label: filters.style === 'Dress' ? 'For Her / Dress' : `Style: ${filters.style}` });
  }
  if (filters.movement) activeChips.push({ key: 'movement', label: `Movement: ${filters.movement}` });
  if (filters.country) activeChips.push({ key: 'country', label: `Origin: ${filters.country}` });
  if (filters.minPrice) activeChips.push({ key: 'minPrice', label: `Min ${formatPrice(filters.minPrice, currency)}` });
  if (filters.maxPrice) activeChips.push({ key: 'maxPrice', label: `Under ${formatPrice(filters.maxPrice, currency)}` });
  if (filters.q) activeChips.push({ key: 'q', label: `“${filters.q}”` });

  const startRank = filters.page * 24 + 1;

  const rankedWatches = useMemo(() => {
    const isVoteSort = !filters.sort || filters.sort === 'top' || filters.sort === 'votes';
    let currentRank = startRank;
    const enriched = watches.map((w, idx) => {
      if (isVoteSort && idx > 0) {
        const prev = watches[idx - 1];
        const sameVotes =
          (w.upvotes || 0) === (prev.upvotes || 0) &&
          (w.downvotes || 0) === (prev.downvotes || 0);
        if (!sameVotes) currentRank = startRank + idx;
      } else {
        currentRank = startRank + idx;
      }
      return { ...w, _rank: currentRank };
    });
    const counts = {};
    enriched.forEach((w) => { counts[w._rank] = (counts[w._rank] || 0) + 1; });
    return enriched.map((w) => ({ ...w, _isTied: isVoteSort && counts[w._rank] > 1 }));
  }, [watches, startRank, filters.sort]);

  return (
    <div className="leaderboard">
      {/* White Swiss Editorial Hero with Bespoke 3D Burgundy Watch */}
      <section className="hero">
        <div
          className="hero-3d-bg"
          style={{ backgroundImage: `url(${heroWatchImg})` }}
          aria-hidden="true"
        />
        <div className="hero-scrim" aria-hidden="true" />
        <div className="container hero-inner">
          <div className="hero-copy">
            <span className="hero-eyebrow">Community-Ranked Horology</span>
            <h1>
              The Greatest Watches,<br />
              <span>Ranked by Enthusiasts.</span>
            </h1>
            <p className="hero-lead">
              Explore iconic timepieces across every era and budget. Ask naturally, compare by style or origin, and upvote the pieces that belong in every collection.
            </p>

            {/* Mobile integrated watch + stats showcase (fills the left studio space cleanly) */}
            <div className="hero-mobile-card">
              <img src={heroWatchImg} alt="Luxury burgundy dial timepiece" className="hero-mobile-img" />
              <div className="hero-mobile-overlay">
                <div className="mobile-stat">
                  <strong>{facets.totalWatches || totalItems || '—'}</strong>
                  <span>Curated Icons</span>
                </div>
                <div className="mobile-stat">
                  <strong>{facets.brands?.length || '—'}</strong>
                  <span>Maisons</span>
                </div>
                <div className="mobile-stat">
                  <strong>Wilson</strong>
                  <span>Fair Ranking</span>
                </div>
              </div>
            </div>

            {/* Primary Hero CTA row — above the fold on mobile & desktop */}
            <div className="hero-actions" ref={heroCtaRef}>
              <button
                type="button"
                className="btn-primary hero-add-btn"
                onClick={() => setQuickAddOpen(true)}
              >
                + Add My Watch
              </button>
              <Link to="/quiz" className="btn-outline hero-quiz-btn">
                5-Q Quiz
              </Link>
            </div>

            {/* Natural-language command bar */}
            <form onSubmit={handleNaturalSubmit} className="nl-bar" role="search">
              <span className="nl-spark" aria-hidden="true">✦</span>
              <input
                type="text"
                value={nlInput}
                onChange={(e) => setNlInput(e.target.value)}
                placeholder='Ask: "diver under $1000" or "best Rolex"'
                aria-label="Natural language watch filter"
              />
              <button type="submit" className="btn-primary nl-submit">
                Explore
              </button>
            </form>

            <div className="hero-examples">
              <span>Try:</span>
              {['most loved diver under $1000', 'best Rolex', 'Japanese icons under $800', 'Holy Trinity'].map((ex) => (
                <button
                  key={ex}
                  type="button"
                  className="example-link"
                  onClick={() => {
                    setNlInput(ex);
                    replaceFilters({ sort: 'top', ...parseNaturalQuery(ex, facets.brands || []) }, 'custom');
                  }}
                >
                  {ex}
                </button>
              ))}
            </div>

            <div className="hero-stats desktop-hero-stats">
              <div className="stat-item">
                <strong>{facets.totalWatches || totalItems || '—'}</strong>
                <span>Curated Icons</span>
              </div>
              <div className="stat-item">
                <strong>{facets.brands?.length || '—'}</strong>
                <span>Maisons</span>
              </div>
              <div className="stat-item">
                <strong>Wilson</strong>
                <span>Fair Ranking</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Section */}
      <section className="catalog-section">
        <div className="container">
          {/* Popular Presets */}
          <div className="presets-row" role="tablist" aria-label="Popular filters">
            {POPULAR_PRESETS.map((preset) => {
              let label = preset.label;
              if (currency === 'INR' && preset.id === 'under-500') label = 'Under ₹42k';
              if (currency === 'INR' && preset.id === 'under-1000') label = 'Under ₹84k';
              return (
                <button
                  key={preset.id}
                  type="button"
                  className={`preset-pill ${activePreset === preset.id ? 'active' : ''}`}
                  onClick={() => handlePresetClick(preset)}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Crisp Structured Controls (collapsible on mobile) */}
          <div className="filter-panel">
            <div className="filter-mobile-bar">
              <button
                type="button"
                className="btn-outline filter-toggle-btn"
                onClick={() => setFiltersOpen((o) => !o)}
                aria-expanded={filtersOpen}
              >
                ⚙ Filters{activeChips.length > 0 && !filters._isDefaultIndia ? ` (${activeChips.length})` : ''}
              </button>

              <button
                type="button"
                className={`for-her-pill ${isForHerActive ? 'active' : ''}`}
                onClick={handleToggleForHer}
                aria-pressed={isForHerActive}
              >
                For Her
              </button>

              <div className="view-toggle" role="group" aria-label="View layout">
                <button
                  type="button"
                  className={layout === 'grid' ? 'active' : ''}
                  onClick={() => setLayout('grid')}
                >
                  Grid
                </button>
                <button
                  type="button"
                  className={layout === 'list' ? 'active' : ''}
                  onClick={() => setLayout('list')}
                >
                  List
                </button>
              </div>
            </div>

            <div className={`filter-selects ${filtersOpen ? 'open' : ''}`}>
              <label className="filter-field">
                <span>Brand</span>
                <select
                  value={filters.brand.includes(',') ? '' : filters.brand}
                  onChange={(e) => updateFilters({ brand: e.target.value }, 'custom')}
                >
                  <option value="">All brands</option>
                  {(facets.brands || []).map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </label>

              <label className="filter-field">
                <span>Style</span>
                <select
                  value={filters.style}
                  onChange={(e) => updateFilters({ style: e.target.value }, 'custom')}
                >
                  <option value="">All styles</option>
                  {(facets.styles || []).map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </label>

              <label className="filter-field">
                <span>Movement</span>
                <select
                  value={filters.movement}
                  onChange={(e) => updateFilters({ movement: e.target.value }, 'custom')}
                >
                  <option value="">Any movement</option>
                  {(facets.movements || []).map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </label>

              <label className="filter-field">
                <span>Origin</span>
                <select
                  value={filters.country}
                  onChange={(e) => updateFilters({ country: e.target.value }, 'custom')}
                >
                  <option value="">Anywhere</option>
                  {(facets.countries || []).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>

              <label className="filter-field">
                <span>Max Price</span>
                <select
                  value={filters.maxPrice}
                  onChange={(e) => updateFilters({ maxPrice: e.target.value }, 'custom')}
                >
                  <option value="">Any budget</option>
                  <option value="250">Under {formatPrice(250, currency)}</option>
                  <option value="500">Under {formatPrice(500, currency)}</option>
                  <option value="1000">Under {formatPrice(1000, currency)}</option>
                  <option value="2500">Under {formatPrice(2500, currency)}</option>
                  <option value="5000">Under {formatPrice(5000, currency)}</option>
                  <option value="10000">Under {formatPrice(10000, currency)}</option>
                  <option value="25000">Under {formatPrice(25000, currency)}</option>
                </select>
              </label>

              <label className="filter-field">
                <span>Sort</span>
                <select
                  value={filters.sort}
                  onChange={(e) => updateFilters({ sort: e.target.value })}
                >
                  <option value="top">Top Rated (Wilson)</option>
                  <option value="popular">Most Upvoted</option>
                  <option value="reviews">Most Reviewed</option>
                  <option value="price_asc">Price: Low → High</option>
                  <option value="price_desc">Price: High → Low</option>
                  <option value="newest">Newest Added</option>
                </select>
              </label>
            </div>

            <div className="filter-meta-row">
              <div className="active-chips">
                <span className="result-count">
                  {loading ? 'Updating…' : `${totalItems} timepiece${totalItems === 1 ? '' : 's'}`}
                </span>
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    className="active-chip"
                    onClick={() => {
                      if (chip.key === 'india') {
                        replaceFilters({ view: 'all' }, 'all');
                      } else {
                        updateFilters({ [chip.key]: '' }, 'custom');
                      }
                    }}
                  >
                    {chip.label} <span>×</span>
                  </button>
                ))}
                {activeChips.length > 0 && (
                  <button
                    type="button"
                    className="clear-chips-btn"
                    onClick={() => {
                      setNlInput('');
                      replaceFilters({ view: 'all' }, 'all');
                    }}
                  >
                    Clear all
                  </button>
                )}
              </div>

              <div className="meta-controls">
                <button
                  type="button"
                  className={`for-her-pill desktop-for-her-pill ${isForHerActive ? 'active' : ''}`}
                  onClick={handleToggleForHer}
                  aria-pressed={isForHerActive}
                >
                  For Her
                </button>

                <div className="view-toggle currency-toggle" role="group" aria-label="Currency">
                  <button
                    type="button"
                    className={currency === 'USD' ? 'active' : ''}
                    onClick={() => setCurrency('USD')}
                  >
                    $ USD
                  </button>
                  <button
                    type="button"
                    className={currency === 'INR' ? 'active' : ''}
                    onClick={() => setCurrency('INR')}
                  >
                    ₹ INR
                  </button>
                </div>

                <div className="view-toggle desktop-view-toggle" role="group" aria-label="View layout">
                <button
                  type="button"
                  className={layout === 'grid' ? 'active' : ''}
                  onClick={() => setLayout('grid')}
                >
                  Grid
                </button>
                <button
                  type="button"
                  className={layout === 'list' ? 'active' : ''}
                  onClick={() => setLayout('list')}
                >
                  List
                </button>
              </div>
              </div>
            </div>
          </div>

          {/* Results */}
          {loading ? (
            <div className="watches-grid skeleton-grid" aria-label="Loading watches">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="skeleton-card">
                  <div className="skeleton-media shimmer" />
                  <div className="skeleton-body">
                    <div className="skeleton-line short shimmer" />
                    <div className="skeleton-line shimmer" />
                    <div className="skeleton-line med shimmer" />
                  </div>
                </div>
              ))}
            </div>
          ) : watches.length === 0 ? (
            <div className="empty-state">
              <h2>No watches match those filters</h2>
              <p>Try widening your budget — or add the missing timepiece in 5 seconds.</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.65rem' }}>
                <button type="button" className="btn-primary" onClick={() => setQuickAddOpen(true)}>
                  + Add This Watch
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => {
                    setNlInput('');
                    replaceFilters({}, 'all');
                  }}
                >
                  Reset filters
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className={layout === 'grid' ? 'watches-grid' : 'watches-list'}>
                {rankedWatches.slice(0, 4).map((watch) => (
                  <WatchCard
                    key={watch.id}
                    watch={watch}
                    rank={watch._rank}
                    userVote={userVotes[watch.id] || 0}
                    onVoteUpdate={handleVoteUpdate}
                    onAuthRequired={showToast}
                    onDelete={handleDelete}
                    user={user}
                    layout={layout}
                  />
                ))}
              </div>

              {/* Slim mid-leaderboard community add strip (placed after card #4 for mobile visibility) */}
              <div className="mid-add-strip">
                <div className="mid-add-text">
                  <strong>Don&apos;t see your watch in the list?</strong>
                  <span>Add it in 5 seconds — just brand &amp; model, no photo required.</span>
                </div>
                <button type="button" className="btn-primary" onClick={() => setQuickAddOpen(true)}>
                  + Add My Watch
                </button>
              </div>

              {rankedWatches.length > 4 && (
                <div className={layout === 'grid' ? 'watches-grid' : 'watches-list'}>
                  {rankedWatches.slice(4).map((watch) => (
                    <WatchCard
                      key={watch.id}
                      watch={watch}
                      rank={watch._rank}
                      userVote={userVotes[watch.id] || 0}
                      onVoteUpdate={handleVoteUpdate}
                      onAuthRequired={showToast}
                      onDelete={handleDelete}
                      user={user}
                      layout={layout}
                    />
                  ))}
                </div>
              )}

              {/* Quiz Challenge CTA */}
              <div className="inline-cta-card quiz-cta" style={{ marginTop: '2.25rem' }}>
                <div>
                  <span className="cta-eyebrow">Horology Challenge</span>
                  <h3>How well do you know iconic watches?</h3>
                  <p>5 quick trivia questions — one at a time, no sign-in needed. Share your rank with friends!</p>
                </div>
                <Link to="/quiz" className="btn-outline quiz-cta-btn">
                  Play 5-Question Quiz →
                </Link>
              </div>

              {totalPages > 1 && (
                <div className="pagination">
                  <button
                    onClick={() => updateFilters({ page: Math.max(0, filters.page - 1) })}
                    disabled={filters.page === 0}
                    className="btn-outline"
                  >
                    ← Prev
                  </button>
                  <span className="page-info">
                    {filters.page + 1} / {totalPages}
                  </span>
                  <button
                    onClick={() => updateFilters({ page: Math.min(totalPages - 1, filters.page + 1) })}
                    disabled={filters.page >= totalPages - 1}
                    className="btn-outline"
                  >
                    Next →
                  </button>
                </div>
              )}
            </>
          )}

          {/* Burgundy 3D Movement Exhibition Feature Card */}
          <aside className="movement-banner">
            <div
              className="movement-banner-bg"
              style={{ backgroundImage: `url(${movementBgImg})` }}
              aria-hidden="true"
            />
            <div className="movement-banner-scrim" aria-hidden="true" />
            <div className="movement-banner-content">
              <span className="banner-eyebrow">Fair Community Ranking</span>
              <h2>Ranked by Wilson Score — not hype or paid placement.</h2>
              <p>
                Every timepiece is judged on upvotes, downvotes, and real enthusiast reviews, balancing popularity with sample size so hidden gems rise beside icons.
              </p>
              {!user && (
                <Link to="/signup" className="btn-banner">
                  Join ApexDial &amp; Vote
                </Link>
              )}
            </div>
          </aside>
        </div>
      </section>

      <QuickAddWatchModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        user={user}
        brands={facets.brands || []}
        onAdded={(newWatch) => {
          setTotalItems((n) => n + 1);
          setWatches((prev) => [newWatch, ...prev]);
        }}
      />

      {/* Mobile thumb-zone floating CTA — glides in only after hero CTA scrolls out */}
      <button
        type="button"
        className={`mobile-add-fab ${showFab ? 'visible' : ''}`}
        onClick={() => setQuickAddOpen(true)}
        aria-label="Add my watch"
        aria-hidden={!showFab}
        tabIndex={showFab ? 0 : -1}
      >
        + Add Watch
      </button>

      {toast && (
        <div className="toast" role="status">
          {toast}{' '}
          <Link to="/login" style={{ color: '#F4DEBA', fontWeight: 600, marginLeft: '0.35rem', textDecoration: 'underline' }}>
            Sign in →
          </Link>
        </div>
      )}
    </div>
  );
}

export default Leaderboard;
