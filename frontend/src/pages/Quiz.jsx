import { useState } from 'react';
import { Link } from 'react-router-dom';
import { pickRandomFive, getScoreRank } from '../data/quizQuestions';
import crownBgImg from '../assets/crown-detail-3d.jpg';
import './Quiz.css';

function Quiz() {
  const [questions, setQuestions] = useState(() => pickRandomFive());
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [copied, setCopied] = useState(false);

  const current = questions[index];
  const progressPct = finished ? 100 : ((index + (selected !== null ? 1 : 0)) / questions.length) * 100;

  const handleChoose = (optIdx) => {
    if (selected !== null) return;
    setSelected(optIdx);
    if (optIdx === current.answer) {
      setScore((s) => s + 1);
    }
  };

  const handleNext = () => {
    if (index + 1 >= questions.length) {
      setFinished(true);
    } else {
      setIndex((i) => i + 1);
      setSelected(null);
    }
  };

  const handleRestart = () => {
    setQuestions(pickRandomFive());
    setIndex(0);
    setSelected(null);
    setScore(0);
    setFinished(false);
    setCopied(false);
  };

  const handleShare = async () => {
    const rank = getScoreRank(score);
    const text = `I scored ${score}/5 (${rank.title}) on the ApexDial Watch Quiz! Can you beat me? https://apexdial.com/quiz`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'ApexDial Horology Quiz', text });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2600);
    } catch {
      setCopied(false);
    }
  };

  const rank = getScoreRank(score);

  return (
    <div className="quiz-page">
      <div
        className="quiz-banner"
        style={{ backgroundImage: `url(${crownBgImg})` }}
        aria-hidden="true"
      />

      <div className="container quiz-inner">
        <div className="quiz-top-nav">
          <Link to="/" className="btn-outline quiz-back">← Leaderboard</Link>
          <span className="quiz-pill">5-Question Challenge</span>
        </div>

        <div className="quiz-card">
          <div className="quiz-progress-track" aria-hidden="true">
            <div className="quiz-progress-fill" style={{ width: `${progressPct}%` }} />
          </div>

          {!finished ? (
            <>
              <div className="quiz-meta">
                <span>Question {index + 1} of {questions.length}</span>
                <span className="quiz-score-live">Score: {score}</span>
              </div>

              <h1 className="quiz-question">{current.q}</h1>

              <div className="quiz-options">
                {current.options.map((opt, optIdx) => {
                  let cls = 'quiz-option';
                  if (selected !== null) {
                    if (optIdx === current.answer) cls += ' correct';
                    else if (optIdx === selected) cls += ' wrong';
                    else cls += ' muted';
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      className={cls}
                      onClick={() => handleChoose(optIdx)}
                      disabled={selected !== null}
                    >
                      <span className="opt-letter">{String.fromCharCode(65 + optIdx)}</span>
                      <span className="opt-text">{opt}</span>
                      {selected !== null && optIdx === current.answer && <span className="opt-mark">✓</span>}
                      {selected === optIdx && optIdx !== current.answer && <span className="opt-mark">✕</span>}
                    </button>
                  );
                })}
              </div>

              {selected !== null && (
                <div className="quiz-feedback">
                  <p>
                    <strong>{selected === current.answer ? 'Spot on!' : 'Good try!'}</strong> {current.fact}
                  </p>
                  <div className="quiz-feedback-actions">
                    <Link to={`/${current.exploreQuery}`} className="quiz-explore-link">
                      {current.exploreLabel} →
                    </Link>
                    <button type="button" onClick={handleNext} className="btn-primary">
                      {index + 1 >= questions.length ? 'See My Score →' : 'Next Question →'}
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="quiz-result">
              <span className="result-eyebrow">Quiz Complete</span>
              <div className="result-score">
                {score}<span>/5</span>
              </div>
              <h2>{rank.title}</h2>
              <p className="result-subtitle">{rank.subtitle}</p>

              <div className="result-actions">
                <button type="button" onClick={handleShare} className="btn-primary">
                  {copied ? '✓ Copied score!' : 'Share My Score'}
                </button>
                <button type="button" onClick={handleRestart} className="btn-outline">
                  Play Another 5
                </button>
              </div>

              <div className="result-explore">
                <Link to="/">Back to the Leaderboard →</Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Quiz;
