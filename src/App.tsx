
import { useEffect, useMemo, useState } from 'react'
import './App.css'

type MediaType = 'movie' | 'tv'

type TmdbItem = {
  id: number
  title?: string
  name?: string
  overview: string
  release_date?: string
  first_air_date?: string
  vote_average: number
  poster_path: string | null
  backdrop_path: string | null
  genre_ids: number[]
  media_type?: MediaType
}

type TmdbGenre = {
  id: number
  name: string
}

type TmdbCast = {
  id: number
  name: string
  character?: string
  profile_path: string | null
}

type TmdbVideo = {
  id: string
  key: string
  name: string
  type: string
  site: string
}

const heroBadgesFallback = ['Action', 'Comedy', 'Crime', 'Mystery']
const TMDB_API_KEY = import.meta.env.VITE_TMDB_API_KEY as string | undefined
const TMDB_BASE = 'https://api.themoviedb.org/3'
const IMAGE_BASE = 'https://image.tmdb.org/t/p/'

const toPoster = (path?: string | null, size = 'w500') =>
  path ? `${IMAGE_BASE}${size}${path}` : ''
const toBackdrop = (path?: string | null, size = 'w1280') =>
  path ? `${IMAGE_BASE}${size}${path}` : ''

const thrillerFallback = [
  { title: 'The Dark Knight', year: '2008', rating: '8.5' },
  { title: 'Fight Club', year: '1999', rating: '8.3' },
  { title: 'Pulp Fiction', year: '1994', rating: '8.8' },
  { title: 'Se7en', year: '1995', rating: '8.7' },
  { title: 'Parasite', year: '2019', rating: '8.4' },
  { title: 'Shutter Island', year: '2010', rating: '8.1' },
  { title: 'The Departed', year: '2006', rating: '8.1' },
]

const dnaStats = [
  { label: 'Thriller Bias', value: '42%', note: 'Your top genre in 2025' },
  { label: 'Slow Burn Score', value: '78', note: 'High tolerance for tension' },
  { label: 'Director Loop', value: '5', note: 'Repeat directors this year' },
]

const insightCards = [
  {
    title: 'Compatibility',
    value: '84% match',
    meta: 'with Alex Rivera',
  },
  {
    title: 'Taste Expansion',
    value: '12 countries',
    meta: 'new cinema explored',
  },
  {
    title: 'Mood Shift',
    value: 'Documentary',
    meta: 'up 18% this month',
  },
]

const recommendations = [
  {
    title: 'Because you loved Prisoners',
    percent: '82% aligned',
    note: 'High match for your Thriller bias',
  },
  {
    title: 'Hidden gem in your top genre',
    percent: '76% aligned',
    note: 'Low popularity, high thematic match',
  },
  {
    title: 'Director recurrence',
    percent: '71% aligned',
    note: 'Same cinematographer as your top 5',
  },
]

const formatDate = (value?: string) => {
  if (!value) return '—'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return '—'
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

const getTitle = (item: TmdbItem) => item.title ?? item.name ?? 'Untitled'

function App() {
  const [activeTab, setActiveTab] = useState('Trending')
  const [rating, setRating] = useState(7.0)
  const [mood, setMood] = useState('Tense')
  const [showWhy, setShowWhy] = useState(false)
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [activeGenre, setActiveGenre] = useState('All')
  const [sortBy, setSortBy] = useState('Rating')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [visiblePage, setVisiblePage] = useState(1)
  const [watchlist, setWatchlist] = useState<number[]>([])
  const [selectedItem, setSelectedItem] = useState<
    { item: TmdbItem; mediaType: MediaType } | null
  >(null)
  const [genres, setGenres] = useState<TmdbGenre[]>([])
  const [trendingMovies, setTrendingMovies] = useState<TmdbItem[]>([])
  const [nowPlaying, setNowPlaying] = useState<TmdbItem[]>([])
  const [trendingTv, setTrendingTv] = useState<TmdbItem[]>([])
  const [heroMovie, setHeroMovie] = useState<TmdbItem | null>(null)
  const [thrillerMovies, setThrillerMovies] = useState<TmdbItem[]>([])
  const [catalog, setCatalog] = useState<TmdbItem[]>([])
  const [catalogTotal, setCatalogTotal] = useState(0)
  const [catalogLoading, setCatalogLoading] = useState(false)
  const [catalogError, setCatalogError] = useState<string | null>(null)
  const [detailCast, setDetailCast] = useState<TmdbCast[]>([])
  const [detailVideos, setDetailVideos] = useState<TmdbVideo[]>([])
  const [detailSimilar, setDetailSimilar] = useState<TmdbItem[]>([])

  const genreMap = useMemo(() => {
    return new Map(genres.map((genre) => [genre.id, genre.name]))
  }, [genres])

  const genreOptions = useMemo(() => {
    const set = new Set(genres.map((item) => item.name))
    return ['All', ...Array.from(set)]
  }, [genres])

  const heroBadges = useMemo(() => {
    if (!heroMovie) return heroBadgesFallback
    const badges = heroMovie.genre_ids
      .map((id) => genreMap.get(id))
      .filter(Boolean)
    return badges.length > 0 ? badges : heroBadgesFallback
  }, [genreMap, heroMovie])

  const fetchJson = async (url: string) => {
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error(`Request failed: ${response.status}`)
    }
    return response.json()
  }

  useEffect(() => {
    const stored = localStorage.getItem('cinedna_watchlist')
    if (stored) {
      try {
        setWatchlist(JSON.parse(stored))
      } catch (error) {
        setWatchlist([])
      }
    }
  }, [])

  useEffect(() => {
    localStorage.setItem('cinedna_watchlist', JSON.stringify(watchlist))
  }, [watchlist])

  useEffect(() => {
    if (!TMDB_API_KEY) {
      setCatalogError('Missing TMDB API key. Add VITE_TMDB_API_KEY to .env.')
      return
    }

    const loadLanding = async () => {
      try {
        const [genreData, nowPlayingData, trendingMovieData, trendingTvData] =
          await Promise.all([
            fetchJson(`${TMDB_BASE}/genre/movie/list?api_key=${TMDB_API_KEY}`),
            fetchJson(`${TMDB_BASE}/movie/now_playing?api_key=${TMDB_API_KEY}`),
            fetchJson(`${TMDB_BASE}/trending/movie/week?api_key=${TMDB_API_KEY}`),
            fetchJson(`${TMDB_BASE}/trending/tv/week?api_key=${TMDB_API_KEY}`),
          ])

        setGenres(genreData.genres ?? [])
        setNowPlaying(nowPlayingData.results ?? [])
        setTrendingMovies(trendingMovieData.results ?? [])
        setTrendingTv(trendingTvData.results ?? [])

        const hero =
          nowPlayingData.results?.[0] ?? trendingMovieData.results?.[0] ?? null
        setHeroMovie(hero)

        const thrillerGenre = (genreData.genres ?? []).find(
          (item: TmdbGenre) => item.name.toLowerCase() === 'thriller',
        )
        if (thrillerGenre) {
          const thrillerData = await fetchJson(
            `${TMDB_BASE}/discover/movie?api_key=${TMDB_API_KEY}&with_genres=${thrillerGenre.id}&sort_by=vote_average.desc&vote_count.gte=500`,
          )
          setThrillerMovies(thrillerData.results ?? [])
        }
      } catch (error) {
        setCatalogError('Unable to reach TMDB right now. Try again.')
      }
    }

    void loadLanding()
  }, [])

  useEffect(() => {
    if (!TMDB_API_KEY) return
    const activeGenreId = genres.find((item) => item.name === activeGenre)?.id
    const baseParams = [
      `api_key=${TMDB_API_KEY}`,
      'include_adult=false',
      `page=${visiblePage}`,
    ]

    if (activeGenreId) {
      baseParams.push(`with_genres=${activeGenreId}`)
    }

    let url = `${TMDB_BASE}/discover/movie?${baseParams.join('&')}`

    if (sortBy === 'Rating') {
      url += '&sort_by=vote_average.desc&vote_count.gte=200'
    }

    if (sortBy === 'Year') {
      url += '&sort_by=primary_release_date.desc'
    }

    if (sortBy === 'A-Z') {
      url += '&sort_by=original_title.asc'
    }

    if (debouncedQuery.trim().length > 1) {
      const encoded = encodeURIComponent(debouncedQuery.trim())
      url = `${TMDB_BASE}/search/movie?${baseParams.join('&')}&query=${encoded}`
    }

    const loadCatalog = async () => {
      setCatalogLoading(true)
      setCatalogError(null)
      try {
        const data = await fetchJson(url)
        let results = data.results ?? []

        if (debouncedQuery.trim().length > 1 && activeGenreId) {
          results = results.filter((movie: TmdbItem) =>
            movie.genre_ids.includes(activeGenreId),
          )
        }

        setCatalogTotal(data.total_results ?? results.length)
        setCatalog((prev) =>
          visiblePage === 1 ? results : [...prev, ...results],
        )
      } catch (error) {
        setCatalogError('Failed to load catalog. Check your TMDB key.')
      } finally {
        setCatalogLoading(false)
      }
    }

    void loadCatalog()
  }, [activeGenre, genres, debouncedQuery, sortBy, visiblePage])

  useEffect(() => {
    const handle = setTimeout(() => {
      setDebouncedQuery(query)
    }, 350)
    return () => clearTimeout(handle)
  }, [query])

  useEffect(() => {
    const loadDetails = async () => {
      if (!selectedItem || !TMDB_API_KEY) return
      const endpoint = selectedItem.mediaType === 'tv' ? 'tv' : 'movie'
      try {
        const [creditsData, videosData, similarData] = await Promise.all([
          fetchJson(
            `${TMDB_BASE}/${endpoint}/${selectedItem.item.id}/credits?api_key=${TMDB_API_KEY}`,
          ),
          fetchJson(
            `${TMDB_BASE}/${endpoint}/${selectedItem.item.id}/videos?api_key=${TMDB_API_KEY}`,
          ),
          fetchJson(
            `${TMDB_BASE}/${endpoint}/${selectedItem.item.id}/similar?api_key=${TMDB_API_KEY}`,
          ),
        ])
        setDetailCast((creditsData.cast ?? []).slice(0, 8))
        setDetailVideos(
          (videosData.results ?? []).filter(
            (video: TmdbVideo) =>
              video.site === 'YouTube' && video.type === 'Trailer',
          ),
        )
        setDetailSimilar((similarData.results ?? []).slice(0, 8))
      } catch (error) {
        setDetailCast([])
        setDetailVideos([])
        setDetailSimilar([])
      }
    }

    void loadDetails()
  }, [selectedItem])

  const filteredTrending = useMemo(() => {
    if (activeTab === 'Trending') {
      return { items: trendingMovies, mediaType: 'movie' as MediaType }
    }
    if (activeTab === 'Movies') {
      return { items: nowPlaying, mediaType: 'movie' as MediaType }
    }
    return { items: trendingTv, mediaType: 'tv' as MediaType }
  }, [activeTab, nowPlaying, trendingMovies, trendingTv])

  const visibleCatalog = useMemo(() => catalog, [catalog])

  const toggleWatchlist = (id: number) => {
    setWatchlist((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  const onFilterReset = (value: string) => {
    setVisiblePage(1)
    setCatalog([])
    setActiveGenre(value)
  }

  const onQueryChange = (value: string) => {
    setVisiblePage(1)
    setCatalog([])
    setQuery(value)
  }

  const onSortChange = (value: string) => {
    setVisiblePage(1)
    setCatalog([])
    setSortBy(value)
  }

  const heroBackdrop = toBackdrop(heroMovie?.backdrop_path)
  const heroPoster = toPoster(heroMovie?.poster_path)

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">CINEDNA</div>
        <div className="nav-group">
          <button className="icon-btn active" aria-label="Home">
            <span>H</span>
          </button>
          <button className="icon-btn" aria-label="Browse">
            <span>B</span>
          </button>
          <button className="icon-btn" aria-label="Play">
            <span>P</span>
          </button>
          <button className="icon-btn" aria-label="Favorites">
            <span>F</span>
          </button>
          <button className="icon-btn" aria-label="Settings">
            <span>S</span>
          </button>
        </div>
        <div className="sidebar-footer">
          <span className="pulse" />
          <p>
            Taste engine
            <span>online</span>
          </p>
        </div>
      </aside>

      <div className="page">
        <header className="topbar">
          <div className="search">
            <input
              placeholder="Search titles, directors, moods"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
            />
            <span className="search-icon">⌕</span>
          </div>
          <div className="top-actions">
            <button className="ghost">Compare</button>
            <button className="ghost">Watchlist {watchlist.length}</button>
            <button className="avatar">AR</button>
          </div>
        </header>

        <main>
          <section
            className="hero"
            style={{ ['--hero-image' as string]: `url(${heroBackdrop})` }}
          >
            <div className="hero-backdrop" />
            <div className="hero-grid">
              <div className="hero-left">
                <div
                  className="hero-poster"
                  style={{ backgroundImage: `url(${heroPoster})` }}
                />
              </div>
              <div className="hero-info">
                <p className="eyebrow">Now playing</p>
                <h1>{heroMovie?.title ?? 'CINEDNA'}</h1>
                <div className="chips">
                  {heroBadges.map((item) => (
                    <span key={item}>{item}</span>
                  ))}
                </div>
                <div className="hero-meta">
                  <span>Release {formatDate(heroMovie?.release_date)}</span>
                  <span>
                    Rating{' '}
                    {heroMovie?.vote_average
                      ? heroMovie.vote_average.toFixed(1)
                      : '—'}
                  </span>
                </div>
                <p className="synopsis">
                  {heroMovie?.overview ??
                    'A cinematic identity engine built from official metadata and official posters.'}
                </p>
                <div className="hero-actions">
                  <button className="primary">Play</button>
                  <button className="secondary">Add to</button>
                  <button
                    className="tertiary"
                    onClick={() => setShowWhy((prev) => !prev)}
                  >
                    Why this matches you
                  </button>
                </div>
                {showWhy && (
                  <div className="why-panel">
                    <p className="label">Why this matches you</p>
                    <p className="muted">
                      Weighted against your Crime + Mystery affinity, high
                      slow-burn tolerance, and a strong 2010s neo-noir cluster.
                    </p>
                  </div>
                )}
              </div>
              <div className="hero-right">
                <div className="match-card">
                  <div>
                    <p className="label">Taste match</p>
                    <h3>87% aligned</h3>
                    <p className="muted">Based on your Crime + Mystery affinity</p>
                  </div>
                  <div className="match-meter">
                    <span style={{ width: '87%' }} />
                  </div>
                </div>
                <div className="stacked">
                  {recommendations.map((item) => (
                    <div className="rec" key={item.title}>
                      <div>
                        <p className="rec-title">{item.title}</p>
                        <p className="muted">{item.note}</p>
                      </div>
                      <span className="pill">{item.percent}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="carousel">
            <div className="section-head">
              <h2>Now playing movies</h2>
              <div className="tabs">
                {['Trending', 'Movies', 'TV Shows'].map((tab) => (
                  <button
                    key={tab}
                    className={`tab ${activeTab === tab ? 'active' : ''}`}
                    onClick={() => setActiveTab(tab)}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>
            <div className="scroll-row">
              {filteredTrending.items.map((movie) => (
                <article
                  className="movie-card"
                  key={movie.id}
                  onClick={() =>
                    setSelectedItem({
                      item: movie,
                      mediaType: filteredTrending.mediaType,
                    })
                  }
                >
                  <div
                    className="poster"
                    style={{ backgroundImage: `url(${toPoster(movie.poster_path)})` }}
                  />
                  <div className="card-body">
                    <h3>{getTitle(movie)}</h3>
                    <p>
                      {(movie.release_date ?? movie.first_air_date)?.slice(0, 4) ??
                        '—'}{' '}
                      · Rating {movie.vote_average?.toFixed(1) ?? '—'}
                    </p>
                    <div className="tags">
                      <span>{filteredTrending.mediaType === 'tv' ? 'TV' : 'Movie'}</span>
                      <span>HD</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="dna">
            <div className="section-head">
              <h2>Your Cinematic DNA</h2>
              <p className="muted">
                The emotional and visual centerpiece of your profile. Dynamic
                gradients shift with genre balance, rating tendencies, and mood
                patterns.
              </p>
            </div>
            <div className="dna-grid">
              <div className="dna-orb">
                <div className="orb-core" />
                <div className="orb-glow" />
                <div className="orb-ring" />
                <div className="orb-ring ring-two" />
                <div className="orb-data">
                  <p className="eyebrow">Cinematic aura</p>
                  <h3>Shadow luminous, cerebral, and intimate</h3>
                  <p className="muted">Mood profile generated from 428 logs</p>
                </div>
              </div>
              <div className="dna-details">
                {dnaStats.map((stat) => (
                  <div className="dna-card" key={stat.label}>
                    <p className="label">{stat.label}</p>
                    <h3>{stat.value}</h3>
                    <p className="muted">{stat.note}</p>
                  </div>
                ))}
                <div className="dna-chart">
                  <div className="chart-header">
                    <p className="label">Genre radar</p>
                    <button className="ghost">Export</button>
                  </div>
                  <div className="radar">
                    <span />
                    <span />
                    <span />
                  </div>
                  <div className="legend">
                    <span>Thriller</span>
                    <span>Drama</span>
                    <span>Neo-noir</span>
                    <span>Indie</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="split">
            <div>
              <h2>Elegant cataloging system</h2>
              <p className="muted">
                Logging feels frictionless. Rate with a single motion, tag a mood,
                and get instant UI feedback without clutter.
              </p>
              <div className="rating">
                <p className="label">Rate The Wrecking Crew</p>
                <div className="slider">
                  <span>1</span>
                  <div className="track">
                    <div className="fill" style={{ width: `${rating * 10}%` }} />
                    <div className="thumb" style={{ left: `${rating * 10}%` }} />
                    <input
                      type="range"
                      min="1"
                      max="10"
                      step="0.1"
                      value={rating}
                      onChange={(event) => setRating(Number(event.target.value))}
                      aria-label="Rate this movie"
                    />
                  </div>
                  <span>10</span>
                </div>
                <div className="moods">
                  {['Tense', 'Raw', 'Poetic', 'Witty'].map((item) => (
                    <button
                      key={item}
                      className={`chip ${mood === item ? 'active' : ''}`}
                      onClick={() => setMood(item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>
                <div className="quick-actions">
                  <button className="primary">Log now</button>
                  <button className="secondary">Add to watchlist</button>
                </div>
                <p className="rating-readout">
                  Current score: <strong>{rating.toFixed(1)}</strong> · Mood:{' '}
                  <strong>{mood}</strong>
                </p>
              </div>
            </div>
            <div className="insights">
              {insightCards.map((card) => (
                <div className="insight" key={card.title}>
                  <p className="label">{card.title}</p>
                  <h3>{card.value}</h3>
                  <p className="muted">{card.meta}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="carousel compact">
            <div className="section-head">
              <h2>Top thriller</h2>
              <p className="muted">Because you rate high-intensity narratives.</p>
            </div>
            <div className="scroll-row compact-row">
              {(thrillerMovies.length > 0 ? thrillerMovies : []).map((movie) => (
                <article
                  className="mini-card"
                  key={movie.id}
                  onClick={() =>
                    setSelectedItem({
                      item: movie,
                      mediaType: 'movie',
                    })
                  }
                >
                  <div
                    className="mini-poster"
                    style={{ backgroundImage: `url(${toPoster(movie.poster_path)})` }}
                  />
                  <div>
                    <h3>{getTitle(movie)}</h3>
                    <p>
                      {movie.release_date?.slice(0, 4) ?? '—'} · Rating{' '}
                      {movie.vote_average?.toFixed(1) ?? '—'}
                    </p>
                  </div>
                </article>
              ))}
              {thrillerMovies.length === 0 &&
                thrillerFallback.map((movie) => (
                  <article className="mini-card" key={movie.title}>
                    <div className="mini-poster" />
                    <div>
                      <h3>{movie.title}</h3>
                      <p>
                        {movie.year} · Rating {movie.rating}
                      </p>
                    </div>
                  </article>
                ))}
            </div>
          </section>

          <section className="catalog">
            <div className="section-head">
              <div>
                <h2>Catalog</h2>
                <p className="muted">
                  Browse the full cinematic archive. Filter by genre, sort by
                  rating, and save to watchlist.
                </p>
              </div>
              <div className="view-toggle">
                <button
                  className={viewMode === 'grid' ? 'tab active' : 'tab'}
                  onClick={() => setViewMode('grid')}
                >
                  Grid
                </button>
                <button
                  className={viewMode === 'list' ? 'tab active' : 'tab'}
                  onClick={() => setViewMode('list')}
                >
                  List
                </button>
              </div>
            </div>

            <div className="filters">
              <div className="genre-chips">
                {genreOptions.map((genre) => (
                  <button
                    key={genre}
                    className={`chip ${activeGenre === genre ? 'active' : ''}`}
                    onClick={() => onFilterReset(genre)}
                  >
                    {genre}
                  </button>
                ))}
              </div>
              <div className="sort">
                <label htmlFor="sort">Sort by</label>
                <select
                  id="sort"
                  value={sortBy}
                  onChange={(event) => onSortChange(event.target.value)}
                >
                  <option>Rating</option>
                  <option>Year</option>
                  <option>A-Z</option>
                </select>
              </div>
              <div className="results">
                <span className="label">Results</span>
                <strong>{catalogTotal.toLocaleString()}</strong>
              </div>
            </div>

            {catalogError && <p className="muted">{catalogError}</p>}

            <div className={`catalog-grid ${viewMode}`}>
              {visibleCatalog.map((item) => (
                <article className="catalog-card" key={item.id}>
                  <div
                    className="catalog-poster"
                    style={{ backgroundImage: `url(${toPoster(item.poster_path)})` }}
                  />
                  <div className="catalog-body">
                    <div className="catalog-top">
                      <div>
                        <h3>{getTitle(item)}</h3>
                        <p className="muted">
                          {item.release_date?.slice(0, 4) ?? '—'} ·{' '}
                          {item.genre_ids
                            .slice(0, 2)
                            .map((id) => genreMap.get(id))
                            .filter(Boolean)
                            .join(' / ') || '—'}
                        </p>
                      </div>
                      <span className="score">
                        {item.vote_average?.toFixed(1) ?? '—'}
                      </span>
                    </div>
                    <p className="tagline">
                      {item.overview || 'No overview available.'}
                    </p>
                    <div className="catalog-actions">
                      <button
                        className="ghost"
                        onClick={() => setSelectedItem({ item, mediaType: 'movie' })}
                      >
                        Details
                      </button>
                      <button
                        className={`secondary ${watchlist.includes(item.id) ? 'active' : ''}`}
                        onClick={() => toggleWatchlist(item.id)}
                      >
                        {watchlist.includes(item.id)
                          ? 'Saved'
                          : 'Add to watchlist'}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {!catalogLoading && visibleCatalog.length === 0 && (
              <div className="empty-state">
                <h3>No titles found</h3>
                <p className="muted">
                  Try a different search or clear filters.
                </p>
              </div>
            )}

            {catalogLoading && <p className="muted">Loading more titles...</p>}

            {visibleCatalog.length < catalogTotal && !catalogLoading && (
              <div className="load-more">
                <button
                  className="primary"
                  onClick={() => setVisiblePage((prev) => prev + 1)}
                >
                  Load more
                </button>
              </div>
            )}
          </section>
        </main>

        {selectedItem && (
          <div className="modal-backdrop" onClick={() => setSelectedItem(null)}>
            <div
              className="modal"
              role="dialog"
              aria-modal="true"
              onClick={(event) => event.stopPropagation()}
            >
              <div
                className="modal-poster"
                style={{
                  backgroundImage: `url(${toPoster(selectedItem.item.poster_path, 'w780')})`,
                }}
              />
              <div className="modal-body">
                <div className="modal-header">
                  <div>
                    <h3>{getTitle(selectedItem.item)}</h3>
                    <p className="muted">
                      {(selectedItem.item.release_date ??
                        selectedItem.item.first_air_date)?.slice(0, 4) ?? '—'}{' '}
                      · Rating {selectedItem.item.vote_average?.toFixed(1) ?? '—'}
                    </p>
                  </div>
                  <button className="ghost" onClick={() => setSelectedItem(null)}>
                    Close
                  </button>
                </div>
                <p className="tagline">
                  {selectedItem.item.overview || 'No overview available.'}
                </p>
                <div className="modal-section">
                  <h4>Top cast</h4>
                  <div className="cast-grid">
                    {detailCast.map((member) => (
                      <div key={member.id} className="cast-card">
                        <div
                          className="cast-photo"
                          style={{
                            backgroundImage: `url(${toPoster(member.profile_path, 'w185')})`,
                          }}
                        />
                        <div>
                          <p>{member.name}</p>
                          <span className="muted">{member.character ?? '—'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="modal-section">
                  <h4>Trailers</h4>
                  <div className="video-list">
                    {detailVideos.length === 0 && (
                      <p className="muted">No trailers found.</p>
                    )}
                    {detailVideos.slice(0, 3).map((video) => (
                      <a
                        key={video.id}
                        className="video-link"
                        href={`https://www.youtube.com/watch?v=${video.key}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {video.name}
                      </a>
                    ))}
                  </div>
                </div>
                <div className="modal-section">
                  <h4>Similar titles</h4>
                  <div className="similar-grid">
                    {detailSimilar.map((movie) => (
                      <div
                        key={movie.id}
                        className="similar-card"
                        onClick={() =>
                          setSelectedItem({
                            item: movie,
                            mediaType: selectedItem.mediaType,
                          })
                        }
                      >
                        <div
                          className="similar-poster"
                          style={{
                            backgroundImage: `url(${toPoster(movie.poster_path)})`,
                          }}
                        />
                        <p>{getTitle(movie)}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="catalog-actions">
                  <button
                    className="secondary"
                    onClick={() => toggleWatchlist(selectedItem.item.id)}
                  >
                    {watchlist.includes(selectedItem.item.id)
                      ? 'Saved'
                      : 'Add to watchlist'}
                  </button>
                  <button className="ghost">View on TMDB</button>
                </div>
              </div>
            </div>
          </div>
        )}

        <footer className="footer">
          <div>
            <h3>CINEDNA</h3>
            <p className="muted">
              Reimagining IMDb for the streaming era. Built as a cinematic taste
              engine, not a diary.
            </p>
          </div>
          <div className="footer-links">
            <a>Landing</a>
            <a>Profile</a>
            <a>Compare</a>
            <a>Settings</a>
          </div>
        </footer>
      </div>
    </div>
  )
}

export default App
