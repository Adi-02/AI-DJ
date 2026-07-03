import { useEffect, useMemo, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

function Waveform({ active = false }) {
  const bars = [12, 19, 9, 28, 17, 34, 22, 14, 29, 20, 11, 25, 16, 31, 13, 23];
  return (
    <div className={`waveform ${active ? "waveform--active" : ""}`} aria-hidden="true">
      {bars.map((height, index) => (
        <span key={index} style={{ height }} />
      ))}
    </div>
  );
}

function TrackArtwork({ track, small = false }) {
  return (
    <div
      className={`artwork ${small ? "artwork--small" : ""}`}
      style={{ "--art-color": track.color }}
      aria-hidden="true"
    >
      <span />
      <span />
      <span />
    </div>
  );
}

function App() {
  const [tracks, setTracks] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isFinding, setIsFinding] = useState(false);
  const [error, setError] = useState("");

  const selectedTrack = useMemo(
    () => tracks.find((track) => track.id === selectedId),
    [tracks, selectedId],
  );

  const filteredTracks = useMemo(() => {
    const trimmed = searchTerm.trim().toLowerCase();
    if (!trimmed) return [];

    return tracks.filter((track) => {
      const haystack = `${track.title} ${track.artist}`.toLowerCase();
      return haystack.includes(trimmed);
    });
  }, [tracks, searchTerm]);

  useEffect(() => {
    async function loadTracks() {
      try {
        const response = await fetch(`${API_URL}/api/tracks`);
        if (!response.ok) throw new Error("Could not load the music catalogue.");
        const data = await response.json();
        setTracks(data);
      } catch (requestError) {
        setError(requestError.message);
      } finally {
        setIsLoading(false);
      }
    }
    loadTracks();
  }, []);

  async function findRecommendations(trackId = selectedId) {
    if (!trackId) return;
    setIsFinding(true);
    setError("");
    try {
      const response = await fetch(
        `${API_URL}/api/tracks/${trackId}/recommendations?limit=4`,
      );
      if (!response.ok) throw new Error("The recommendation engine missed a beat.");
      setRecommendations(await response.json());
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsFinding(false);
    }
  }

  function handleSelectTrack(track) {
    setSelectedId(track.id);
    setSearchTerm(`${track.title} — ${track.artist}`);
    setRecommendations([]);
    setError("");
    void findRecommendations(track.id);
  }

  function handleSubmit(event) {
    event.preventDefault();
    const trimmed = searchTerm.trim();

    if (!trimmed) {
      setError("Type a song title or artist to start.");
      return;
    }

    const directMatch = tracks.find(
      (track) => `${track.title} ${track.artist}`.toLowerCase() === trimmed.toLowerCase(),
    );
    const trackToUse = directMatch ?? filteredTracks[0];

    if (!trackToUse) {
      setRecommendations([]);
      setError("No matching songs were found in the current crate.");
      return;
    }

    handleSelectTrack(trackToUse);
  }

  return (
    <div className="app-shell">
      <header className="nav">
        <a className="brand" href="/" aria-label="Tempo home">
          <span className="brand-mark"><i /><i /><i /></span>
          tempo
        </a>
        <span className="prototype-label">Recommendation prototype</span>
      </header>

      <main>
        <section className="hero">
          <p className="eyebrow">Type a song, discover the next move</p>
          <h1>Search a song and<br /><em>find the right follow-up.</em></h1>
          <p className="hero-copy">
            Start with a track title or artist from the crate, then let Tempo surface
            the strongest matches for your set.
          </p>

          <form className="search-panel" onSubmit={handleSubmit}>
            <label className="search-field">
              <span>Song title or artist</span>
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Try Midnight Circuit"
                autoComplete="off"
              />
            </label>
            <button
              className="primary-button"
              type="submit"
              disabled={isFinding || isLoading}
            >
              {isFinding ? "Listening…" : "Find similar tracks"}
              <span>→</span>
            </button>
          </form>
          <p className="search-hints">Try “Midnight Circuit”, “Blue Hour”, or “Parallel Lines”</p>
        </section>

        <section className="results" aria-live="polite">
          <div className="section-heading">
            <div>
              <h2>Your next moves</h2>
            </div>
            <span className="match-note">Ranked for mix compatibility</span>
          </div>

          {selectedTrack && (
            <div className="selection-card selection-card--highlighted">
              <TrackArtwork track={selectedTrack} small />
              <div>
                <small>Current selection</small>
                <strong>{selectedTrack.title}</strong>
                <span>{selectedTrack.artist}</span>
              </div>
            </div>
          )}

          {error ? (
            <div className="error-card">{error} Check that the API is running.</div>
          ) : recommendations.length > 0 ? (
            <div className="recommendation-list">
              {recommendations.map(({ track, score, reason }, index) => (
                <article className="recommendation" key={track.id}>
                  <span className="rank">{String(index + 1).padStart(2, "0")}</span>
                  <TrackArtwork track={track} small />
                  <div className="recommendation-title">
                    <strong>{track.title}</strong>
                    <span>{track.artist}</span>
                  </div>
                  <Waveform active={index === 0} />
                  <div className="recommendation-tags">
                    <span>{track.bpm} BPM</span>
                    <span>{track.key}</span>
                    <span>{track.genre}</span>
                  </div>
                  <div className="match">
                    <strong>{Math.round(score * 100)}%</strong>
                    <span>{reason}</span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="status-card">Choose a song above to generate a shortlist of similar tracks.</div>
          )}
        </section>
      </main>

      <footer>
        <span>Tempo / v0.1</span>
        <span>Built for better transitions</span>
      </footer>
    </div>
  );
}

export default App;

