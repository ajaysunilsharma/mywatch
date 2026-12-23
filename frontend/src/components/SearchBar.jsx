import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { searchWatches } from '../utils/api';
import { formatPrice } from '../utils/nlFilterParser';
import { useCurrency } from '../utils/useCurrency';
import WatchVisual from './WatchVisual';
import './SearchBar.css';

function SearchBar() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [currency] = useCurrency();
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowResults(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (query.trim().length >= 2) {
        try {
          const response = await searchWatches(query.trim());
          setResults(response.data.slice(0, 7));
          setShowResults(true);
        } catch {
          setResults([]);
        }
      } else {
        setResults([]);
        setShowResults(false);
      }
    }, 240);
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div className="search-bar-container" ref={searchRef}>
      <div className="search-input-wrapper">
        <span className="search-icon" aria-hidden="true">⌕</span>
        <input
          type="text"
          className="search-input"
          placeholder="Quick find brand or model..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => query.trim().length >= 2 && setShowResults(true)}
        />
      </div>

      {showResults && (
        <div className="search-results">
          {results.length > 0 ? (
            results.map((watch) => (
              <Link
                key={watch.id}
                to={`/watch/${watch.id}`}
                className="search-result-item"
                onClick={() => {
                  setShowResults(false);
                  setQuery('');
                }}
              >
                <div className="result-thumb">
                  <WatchVisual watch={watch} />
                </div>
                <div className="result-info">
                  <div className="result-brand">{watch.brand}</div>
                  <div className="result-model">{watch.model}</div>
                </div>
                <div className="result-price">{formatPrice(watch.priceUsd, currency)}</div>
              </Link>
            ))
          ) : (
            <div className="no-results">No watches match “{query}”</div>
          )}
        </div>
      )}
    </div>
  );
}

export default SearchBar;
