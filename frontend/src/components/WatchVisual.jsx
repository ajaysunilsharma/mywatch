import { useState } from 'react';
import diverArt from '../assets/categories/diver.jpg';
import chronoArt from '../assets/categories/chronograph.jpg';
import dressArt from '../assets/categories/dress.jpg';
import pilotArt from '../assets/categories/pilot.jpg';
import gmtArt from '../assets/categories/gmt.jpg';
import fieldArt from '../assets/categories/field.jpg';
import integratedArt from '../assets/categories/integrated.jpg';
import everydayArt from '../assets/categories/everyday.jpg';
import digitalArt from '../assets/categories/digital.jpg';
import './WatchVisual.css';

function resolveCategoryArt(style = '') {
  const s = (style || '').toLowerCase();
  if (s.includes('diver')) return diverArt;
  if (s.includes('chrono')) return chronoArt;
  if (s.includes('dress')) return dressArt;
  if (s.includes('pilot')) return pilotArt;
  if (s.includes('gmt')) return gmtArt;
  if (s.includes('field')) return fieldArt;
  if (s.includes('integrated')) return integratedArt;
  if (s.includes('digital')) return digitalArt;
  return everydayArt;
}

/**
 * Displays a community wristshot / R2 Wikimedia photo with attribution, or a
 * matching unbranded White Swiss Burgundy 3D concept render for the watch style.
 */
function ConceptRender({ style = 'Everyday', brand = '' }) {
  const src = resolveCategoryArt(style);
  return (
    <div className="watch-concept-fallback" aria-label={`${brand || style} concept artwork`}>
      <img
        src={src}
        alt={`Unbranded ${style || 'watch'} concept artwork`}
        className="watch-concept-img"
        loading="lazy"
      />
      <span className="watch-fallback-tag">Concept Art · Photo wanted</span>
    </div>
  );
}

export default function WatchVisual({ watch, className = '', showAttribution = false }) {
  const [imgError, setImgError] = useState(false);
  const hasPhoto = watch?.thumbnailUrl && !imgError;

  return (
    <div className={`watch-visual ${className}`}>
      {hasPhoto ? (
        <img
          src={watch.thumbnailUrl}
          alt={`${watch.brand} ${watch.model}`}
          className="watch-visual-img"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
        />
      ) : (
        <ConceptRender style={watch?.style} brand={watch?.brand} />
      )}

      {showAttribution && hasPhoto && (watch?.imageSourceUrl || watch?.imageLicense === 'Community Wristshot') && (
        <div className="watch-attribution">
          {watch.imageSourceUrl ? (
            <>
              <span>Photo: </span>
              {watch.imageAuthorUrl ? (
                <a href={watch.imageAuthorUrl} target="_blank" rel="noopener noreferrer">
                  {watch.imageAuthor || 'Contributor'}
                </a>
              ) : (
                <span>{watch.imageAuthor || 'Contributor'}</span>
              )}
              {' · '}
              <a href={watch.imageSourceUrl} target="_blank" rel="noopener noreferrer">
                {watch.imageLicense || 'Wikimedia Commons'}
              </a>
            </>
          ) : (
            <span>Wristshot by @{watch.imageAuthor || 'community'}</span>
          )}
        </div>
      )}
    </div>
  );
}
