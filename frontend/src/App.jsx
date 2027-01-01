import { useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft, ArrowLeftRight, ArrowRight, ArrowUpRight, Bell, CalendarDays, Car, Check, ChevronDown, ChevronLeft, ChevronRight,
  CircleHelp, Clock3, Compass, Download, Eye, EyeOff, Filter, Globe2, Heart, Instagram, Lock, LogOut, Mail, MapPin,
  Menu, MessageCircle, Minus, Mountain, Navigation, Pencil, Phone, Plus, Search, ShieldCheck,
  SlidersHorizontal, Star, Tag, Trash2, Upload, UserPlus, Users, X,
} from 'lucide-react'
import { api, authStorage } from './api.js'
import { formatPrice } from './data.js'
import PickupMapPicker from './PickupMapPicker.jsx'

function Brand({ light = false }) {
  return (
    <Link to="/" className={`brand ${light ? 'brand-light' : ''}`} aria-label="SDR Tours and Travels home">
      <img className="brand-logo" src="/logo.png" alt="SDR Travels" />
      <span className="brand-text">
        <strong>SDR Tours &amp; Travels</strong>
        <small>All Over India</small>
      </span>
    </Link>
  )
}

function PublicLayout({ children }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  useEffect(() => setMenuOpen(false), [location.pathname])
  return (
    <div className="site-shell">
      <div className="announcement">
        <span>Tour Packages &amp; Outstation Cabs Across India</span>
        <span className="announcement-sep">·</span>
        <a href="tel:+918712414494"><Phone size={12} /> +91 87124 14494</a>
        <span className="announcement-sep">·</span>
        <Link to="/track">Track booking <ArrowRight size={12} /></Link>
      </div>
      <header className="site-header">
        <div className="container header-inner">
          <Brand />
          <button className="mobile-toggle" aria-label="Toggle navigation" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X /> : <Menu />}
          </button>
          <nav className={`main-nav ${menuOpen ? 'nav-open' : ''}`}>
            <NavLink to="/packages">Tour Packages</NavLink>
            <NavLink to="/transfer">Cab Booking</NavLink>
            <NavLink to="/offers">Offers</NavLink>
            <a href="/#destinations">Destinations</a>
            <NavLink to="/track">Track Booking</NavLink>
            <NavLink to="/contact">Contact</NavLink>
            <Link to="/admin" className="admin-link">Travel Desk <ArrowUpRight size={14} /></Link>
          </nav>
        </div>
      </header>
      <main>{children}</main>
      <footer className="site-footer">
        <div className="container footer-top">
          <div className="footer-brand">
            <Brand light />
            <p>Guided small-group tours and private transfers across all regions of India.</p>
            <div className="socials">
              <a aria-label="Instagram" href="https://instagram.com"><Instagram size={16} /></a>
              <a aria-label="Email" href="mailto:sdrtravels.official@gmail.com"><Mail size={16} /></a>
            </div>
          </div>
          <div>
            <p className="footer-heading">Explore</p>
            <Link to="/packages">All Tour Packages</Link>
            <Link to="/transfer">Outstation &amp; Airport Cabs</Link>
            <Link to="/offers">Running Offers</Link>
            <a href="/#destinations">Destinations</a>
            <a href="/#how-it-works">How Booking Works</a>
          </div>
          <div>
            <p className="footer-heading">Support</p>
            <Link to="/track">Track a Booking</Link>
            <Link to="/policies">Policies &amp; Terms</Link>
            <Link to="/about">About Us</Link>
            <Link to="/contact">Contact Us</Link>
          </div>
          <div className="footer-note">
            <p className="footer-heading">Get in Touch</p>
            <a href="tel:+918712414494">+91 87124 14494</a>
            <a href="mailto:sdrtravels.official@gmail.com">sdrtravels.official@gmail.com</a>
            <span>Mon–Sat · 9:30 AM – 6:30 PM IST</span>
          </div>
        </div>
        <div className="container footer-bottom">
          <span>© 2026 SDR Tours and Travels. All rights reserved.</span>
          <span>New Delhi · Bengaluru</span>
        </div>
      </footer>
      <a className="whatsapp-float" href="https://wa.me/918712414494" aria-label="Chat with SDR Tours and Travels on WhatsApp">
        <MessageCircle size={20} />
      </a>
    </div>
  )
}

function showToast(message) {
  window.dispatchEvent(new CustomEvent('sdr-toast', { detail: message }))
}

function ToastHost() {
  const [message, setMessage] = useState('')
  useEffect(() => {
    let timer
    const onToast = (e) => {
      setMessage(String(e.detail || ''))
      clearTimeout(timer)
      timer = setTimeout(() => setMessage(''), 2600)
    }
    window.addEventListener('sdr-toast', onToast)
    return () => {
      window.removeEventListener('sdr-toast', onToast)
      clearTimeout(timer)
    }
  }, [])
  if (!message) return null
  return <div className="sdr-toast" role="status"><Check size={15} /> {message}</div>
}

function getSavedIds() {
  try {
    return JSON.parse(localStorage.getItem('sdr_saved_packages') || '[]')
  } catch {
    return []
  }
}

function PackageCard({ item }) {
  const [saved, setSaved] = useState(() => getSavedIds().includes(item.id))

  const toggleSave = (e) => {
    e.preventDefault()
    const current = getSavedIds()
    const next = current.includes(item.id)
      ? current.filter((id) => id !== item.id)
      : [...current, item.id]
    localStorage.setItem('sdr_saved_packages', JSON.stringify(next))
    const isNowSaved = !saved
    setSaved(isNowSaved)
    showToast(isNowSaved ? `Saved "${item.title}"` : `Removed "${item.title}"`)
  }

  return (
    <Link to={`/packages/${item.slug}`} className="package-card">
      <div className="package-image">
        <img src={item.image} alt={item.place} loading="lazy" />
        {item.tag && <span className="image-tag">{item.tag}</span>}
        <button
          className={`save-button ${saved ? 'saved' : ''}`}
          aria-label="Save this trip"
          onClick={toggleSave}
        >
          <Heart size={16} />
        </button>
      </div>
      <div className="package-card-info">
        <div className="card-eyebrow">
          <span>{item.region} · {item.category}</span>
          <span><Star size={13} fill="currentColor" /> {item.rating} <i>({item.reviews})</i></span>
        </div>
        <h3>{item.title}</h3>
        <p className="card-place"><MapPin size={14} />{item.place}</p>
        {item.dates?.[0] && (
          <div className="card-next-date">
            <CalendarDays size={13} />
            <span>Next: {new Date(`${item.dates[0]}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          </div>
        )}
        <div className="card-meta">
          <span><Clock3 size={14} />{item.duration.split(' · ')[0]}</span>
          <span><Users size={14} />{item.group}</span>
          <strong>₹{formatPrice(item.price)}<small> / person</small></strong>
        </div>
      </div>
    </Link>
  )
}

const STORIES = [
  {
    quote: '“Everything from the Shimla pickup to our homestay in Langza was handled smoothly. Our guide knew every family in the valley.”',
    initials: 'AM',
    author: 'Ananya Mehta',
    trip: 'Spiti Valley · October 2025',
  },
  {
    quote: '“Well-paced itinerary with zero rush. The private houseboat day and village lunch were the highlights of our trip.”',
    initials: 'KR',
    author: 'Karthik Rao',
    trip: 'Kerala Backwaters · January 2026',
  },
  {
    quote: '“Small group of 9 travellers, clean stays, and transparent pricing. Would gladly travel with SDR again.”',
    initials: 'NS',
    author: 'Nandini Sharma',
    trip: 'Meghalaya · February 2026',
  },
]

const HERO_SCENES = [
  {
    label: 'Himalayas',
    place: 'Spiti Valley, Himachal Pradesh',
    tag: 'High-Altitude Trails · May 2027',
    image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=2200&q=90',
  },
  {
    label: 'Kerala',
    place: 'Alappuzha Backwaters, Kerala',
    tag: 'Houseboats & Canals · Jan 2027',
    image: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=2200&q=90',
  },
  {
    label: 'Meghalaya',
    place: 'Living Root Bridges, Meghalaya',
    tag: 'Waterfalls & Forests · Feb 2027',
    image: 'https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=2200&q=90',
  },
  {
    label: 'Rajasthan',
    place: 'Jaisalmer & Thar Desert, Rajasthan',
    tag: 'Desert Camps & Forts · Jan 2027',
    image: 'https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=2200&q=90',
  },
]

function HomePage() {
  const [searchTab, setSearchTab] = useState('tours')
  const [sceneIndex, setSceneIndex] = useState(0)
  const [query, setQuery] = useState('')
  const [fromPlace, setFromPlace] = useState('')
  const [toPlace, setToPlace] = useState('')
  const [transferDate, setTransferDate] = useState('')
  const [allPackages, setAllPackages] = useState([])
  const [activeRegion, setActiveRegion] = useState('All')
  const [destinations, setDestinations] = useState([])
  const [offers, setOffers] = useState([])
  const [showOfferPopup, setShowOfferPopup] = useState(false)
  const [newsletterEmail, setNewsletterEmail] = useState('')
  const [newsletterMsg, setNewsletterMsg] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    api.getPackages().then(setAllPackages).catch(() => {})
    api.getDestinations().then(setDestinations).catch(() => {})
    api.getOffers(true).then((rows) => {
      setOffers(rows)
      if (rows.length > 0 && !sessionStorage.getItem('sdr_offer_dismissed')) {
        setShowOfferPopup(true)
      }
    }).catch(() => {})
  }, [])

  const closeOfferPopup = () => {
    setShowOfferPopup(false)
    sessionStorage.setItem('sdr_offer_dismissed', '1')
  }

  useEffect(() => {
    const timer = setInterval(() => setSceneIndex((i) => (i + 1) % HERO_SCENES.length), 6000)
    return () => clearInterval(timer)
  }, [])

  const activeScene = HERO_SCENES[sceneIndex]

  const regionTabs = ['All', ...new Set(allPackages.map((p) => p.region))]
  const visiblePackages = (activeRegion === 'All'
    ? allPackages.filter((p) => p.featured).slice(0, 3)
    : allPackages.filter((p) => p.region === activeRegion).slice(0, 3))

  const handleNewsletter = async (e) => {
    e.preventDefault()
    try {
      const res = await api.subscribeNewsletter(newsletterEmail)
      setNewsletterMsg(res.message)
      setNewsletterEmail('')
    } catch (err) {
      setNewsletterMsg(err.message)
    }
  }

  return (
    <PublicLayout>
      <section className="hero hero-fullscreen">
        <div className="hero-photo" style={{ backgroundImage: `url('${activeScene.image}')` }} />
        <div className="hero-shade" />
        <div className="container hero-content">
          <div className="hero-copy">
            <span className="hero-badge">Tour Packages &amp; Outstation Cabs · All Over India</span>
            <h1>Thoughtful journeys, planned by locals.</h1>
            <p>Fixed-departure group tours for 6–12 travellers and door-to-door outstation cabs all over India.</p>
            <div className="hero-actions">
              <button className="button button-primary" onClick={() => navigate('/packages')}>
                Explore Tour Packages <ArrowRight size={16} />
              </button>
              <Link className="button button-ghost" to="/transfer">Book a Cab</Link>
            </div>
          </div>
          <aside className="hero-highlight-card">
            <div className="hero-card-top">
              <span className="hero-card-rating"><Star size={14} fill="currentColor" /> 4.9 / 5</span>
              <span>Verified Travellers</span>
            </div>
            <div className="hero-card-stats">
              <div><strong>All Over India</strong><span>Guided tours &amp; cabs</span></div>
              <div><strong>6–12 Guests</strong><span>Small-group comfort</span></div>
              <div><strong>Zero Fees</strong><span>Pay after confirmation</span></div>
            </div>
            <a className="hero-card-call" href="tel:+918712414494">
              <Phone size={14} /> <span>Travel Desk: <strong>+91 87124 14494</strong></span>
            </a>
          </aside>
        </div>
        <div className="container hero-bottom-bar">
          <div className="hero-scene-pills" role="tablist" aria-label="Featured destinations">
            {HERO_SCENES.map((scene, idx) => (
              <button
                type="button"
                key={scene.label}
                className={idx === sceneIndex ? 'active' : ''}
                onClick={() => setSceneIndex(idx)}
              >
                <span>0{idx + 1}</span> {scene.label}
              </button>
            ))}
          </div>
          <span className="hero-scene-meta"><MapPin size={14} /> {activeScene.place} · {activeScene.tag}</span>
        </div>
      </section>

      <section className="search-dock container">
        <div className="search-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={searchTab === 'tours'}
            className={searchTab === 'tours' ? 'active' : ''}
            onClick={() => setSearchTab('tours')}
          >
            <Compass size={15} /> Tour Packages
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={searchTab === 'transfer'}
            className={searchTab === 'transfer' ? 'active' : ''}
            onClick={() => setSearchTab('transfer')}
          >
            <Car size={15} /> Cab Booking (Pickup &amp; Drop)
          </button>
        </div>

        {searchTab === 'tours' ? (
          <form onSubmit={(e) => { e.preventDefault(); navigate(`/packages${query ? `?q=${encodeURIComponent(query)}` : ''}`) }}>
            <label className="search-field">
              <span className="search-icon"><Search size={18} /></span>
              <span>
                <small>Destination or keyword</small>
                <input placeholder="Search Spiti, Kerala, Meghalaya, Nepal..." value={query} onChange={(e) => setQuery(e.target.value)} />
              </span>
            </label>
            <label className="search-field search-date">
              <span className="search-icon"><CalendarDays size={18} /></span>
              <span>
                <small>Travel window</small>
                <select defaultValue="">
                  <option value="">Any departure</option>
                  <option>January – March 2027</option>
                  <option>April – June 2027</option>
                  <option>September – November 2027</option>
                </select>
              </span>
              <ChevronDown size={14} />
            </label>
            <button className="button button-dark search-submit">Search Tours <ArrowRight size={16} /></button>
          </form>
        ) : (
          <form
            className="transfer-search-form"
            onSubmit={(e) => {
              e.preventDefault()
              const qs = new URLSearchParams()
              if (fromPlace) qs.set('from', fromPlace)
              if (toPlace) qs.set('to', toPlace)
              if (transferDate) qs.set('date', transferDate)
              navigate(`/transfer${qs.toString() ? `?${qs.toString()}` : ''}`)
            }}
          >
            <label className="search-field">
              <span className="search-icon"><MapPin size={18} /></span>
              <span>
                <small>Pickup location</small>
                <input placeholder="e.g. Delhi Airport (DEL)" value={fromPlace} onChange={(e) => setFromPlace(e.target.value)} required />
              </span>
            </label>
            <label className="search-field">
              <span className="search-icon"><Navigation size={18} /></span>
              <span>
                <small>Drop-off location</small>
                <input placeholder="e.g. Manali, Himachal" value={toPlace} onChange={(e) => setToPlace(e.target.value)} required />
              </span>
            </label>
            <label className="search-field search-date">
              <span className="search-icon"><CalendarDays size={18} /></span>
              <span>
                <small>Pickup date</small>
                <input type="date" value={transferDate} onChange={(e) => setTransferDate(e.target.value)} />
              </span>
            </label>
            <button className="button button-primary search-submit">Request Cab <ArrowRight size={16} /></button>
          </form>
        )}
      </section>

      <section className="trust-strip container">
        <div><Star size={16} fill="currentColor" /><span><strong>4.9 / 5</strong> Guest Rating</span></div>
        <div><Users size={16} /><span><strong>6–12 Guests</strong> Small Groups</span></div>
        <div><ShieldCheck size={16} /><span><strong>Zero</strong> Hidden Fees</span></div>
        <div><Car size={16} /><span><strong>Door-to-Door</strong> Outstation Cabs</span></div>
      </section>

      {showOfferPopup && offers.length > 0 && (
        <div className="offer-modal-backdrop" role="dialog" aria-modal="true" aria-label="Running offers" onClick={closeOfferPopup}>
          <div className="offer-modal" onClick={(e) => e.stopPropagation()}>
            <div className="offer-modal-head">
              <span><Tag size={15} /> Running Offers · SDR Tours &amp; Travels</span>
              <button type="button" className="offer-modal-close" aria-label="Close offers popup" onClick={closeOfferPopup}>
                <X size={18} />
              </button>
            </div>
            <div className="offer-modal-body">
              {offers.map((offer) => (
                <div className="offer-modal-item" key={offer.id}>
                  <div className="offer-card-top">
                    <span className="offer-badge">{offer.badge}</span>
                    {offer.code && <span className="offer-code">Code: {offer.code}</span>}
                  </div>
                  <h3>{offer.title}</h3>
                  {offer.description && <p>{offer.description}</p>}
                  <Link to={offer.targetPath || '/packages'} className="button button-dark" onClick={closeOfferPopup}>
                    Claim Offer <ArrowRight size={15} />
                  </Link>
                </div>
              ))}
              <Link to="/offers" className="text-link" style={{ alignSelf: 'center', marginTop: 4 }} onClick={closeOfferPopup}>
                View all offers on Offers page <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      )}

      {!showOfferPopup && offers.length > 0 && (
        <button type="button" className="offer-reopen-pill" onClick={() => setShowOfferPopup(true)}>
          <Tag size={14} /> {offers.length} Active Offer{offers.length === 1 ? '' : 's'}
        </button>
      )}

      <section className="featured-section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="section-label">Popular Departures</span>
              <h2>Featured Tour Packages</h2>
            </div>
            <Link className="text-link" to="/packages">View all packages <ArrowRight size={15} /></Link>
          </div>
          <div className="region-pills">
            {regionTabs.map((r) => (
              <button
                type="button"
                key={r}
                className={`region-pill ${activeRegion === r ? 'active' : ''}`}
                onClick={() => setActiveRegion(r)}
              >
                {r}
              </button>
            ))}
          </div>
          <div className="package-grid">
            {visiblePackages.map((item) => <PackageCard key={item.id} item={item} />)}
          </div>
        </div>
      </section>

      <section className="services-split container">
        <div className="service-card">
          <span className="section-label">Guided Group Departures</span>
          <h3>Fixed-Date Tour Packages</h3>
          <p>Travel with a small group of 6–12 curious travellers, curated homestays, and an experienced local tour leader.</p>
          <Link to="/packages" className="button button-dark">Browse Tours <ArrowRight size={15} /></Link>
        </div>
        <div className="service-card service-card-accent">
          <span className="section-label">Outstation &amp; Airport Cabs</span>
          <h3>Pickup &amp; Drop Cab Service</h3>
          <p>Need a cab from one city, airport, or railway station to another? Submit your route and our travel desk will call you with a confirmed fare.</p>
          <Link to="/transfer" className="button button-primary">Book a Cab <ArrowRight size={15} /></Link>
        </div>
      </section>

      <section className="destinations-section" id="destinations">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="section-label">Destinations</span>
              <h2>Explore by Region</h2>
            </div>
            <p className="heading-note">Choose a region to see upcoming group departures and full itineraries.</p>
          </div>
          <div className="destination-grid">
            {destinations.map((d, i) => (
              <Link to={`/packages?region=${encodeURIComponent(d.filter)}`} className={`destination-card destination-${i}`} key={d.name}>
                <img src={d.image} alt={d.name} loading="lazy" />
                <div className="destination-overlay" />
                <div className="destination-info">
                  <span>{d.count}</span>
                  <h3>{d.name}</h3>
                  <span className="destination-explore">View tours <ArrowUpRight size={14} /></span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="how-section container" id="how-it-works">
        <div className="how-left">
          <span className="section-label">How It Works</span>
          <h2>Simple, transparent booking in three steps.</h2>
          <p>No upfront payment is collected online. Submit a request for your preferred departure and our trip coordinator will confirm seat availability and share the final itinerary.</p>
          <Link to="/packages" className="button button-dark">Explore Packages <ArrowRight size={16} /></Link>
        </div>
        <div className="steps-list">
          <div className="step-item">
            <span className="step-num">01</span>
            <span className="step-icon"><Compass size={19} /></span>
            <div><h3>Choose your package &amp; date</h3><p>Compare day-by-day itineraries, inclusions, and group sizes.</p></div>
            <ChevronRight size={18} />
          </div>
          <div className="step-item">
            <span className="step-num">02</span>
            <span className="step-icon"><Users size={19} /></span>
            <div><h3>Send a booking request</h3><p>Share your group size and contact details. You’ll get a tracking ID immediately.</p></div>
            <ChevronRight size={18} />
          </div>
          <div className="step-item">
            <span className="step-num">03</span>
            <span className="step-icon"><Mountain size={19} /></span>
            <div><h3>Confirm with our team</h3><p>Our coordinator reaches out within one working day to finalize your spot.</p></div>
            <ChevronRight size={18} />
          </div>
        </div>
      </section>

      <section className="reviews-section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="section-label">Guest Reviews</span>
              <h2>Trusted by travellers across India</h2>
            </div>
          </div>
          <div className="reviews-grid">
            {STORIES.map((story) => (
              <article className="review-card" key={story.author}>
                <div className="review-stars">★★★★★</div>
                <blockquote>{story.quote}</blockquote>
                <div className="review-author">
                  <span className="avatar">{story.initials}</span>
                  <div>
                    <strong>{story.author}</strong>
                    <small>{story.trip}</small>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="newsletter-section container">
        <div>
          <span className="section-label">Departure Alerts</span>
          <h2>Get notified when new dates open.</h2>
          <p>Seasonal departure schedules and new routes, sent once a month.</p>
        </div>
        <form onSubmit={handleNewsletter}>
          <label htmlFor="newsletter-email">Email address</label>
          <div>
            <input
              id="newsletter-email"
              type="email"
              required
              placeholder="you@example.com"
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
            />
            <button type="submit" className="button button-dark">Subscribe</button>
          </div>
          <small>{newsletterMsg || 'Unsubscribe anytime.'}</small>
        </form>
      </section>
    </PublicLayout>
  )
}

function PackagesPage() {
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState(params.get('q') || '')
  const [region, setRegion] = useState(params.get('region') || 'All places')
  const [category, setCategory] = useState('Any trip')
  const [sort, setSort] = useState('Recommended')
  const [showFilters, setShowFilters] = useState(false)
  const [rows, setRows] = useState([])
  const [regions, setRegions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.getPackages().then((all) => {
      setRegions([...new Set(all.map((p) => p.region))])
    }).catch(() => {})
  }, [])

  useEffect(() => {
    const next = new URLSearchParams()
    if (search) next.set('q', search)
    if (region !== 'All places') next.set('region', region)
    setParams(next, { replace: true })
  }, [search, region, setParams])

  useEffect(() => {
    let active = true
    setLoading(true)
    api.getPackages({ q: search.trim(), region, category, sort })
      .then((data) => { if (active) setRows(data) })
      .catch(() => { if (active) setRows([]) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [search, region, category, sort])

  return (
    <PublicLayout>
      <section className="cab-hero">
        <div className="container">
          <div className="breadcrumbs"><Link to="/">Home</Link><ChevronRight size={13} /><span>Tour Packages</span></div>
          <span className="section-label">Guided Group Departures</span>
          <h1>All Tour Packages</h1>
          <p>Small-group itineraries all over India with local tour leaders, curated stays, and transparent pricing.</p>
          <div className="cab-trust-pills">
            <span><Users size={14} /> 6–12 Guests Max</span>
            <span><ShieldCheck size={14} /> Verified Stays</span>
            <span><Phone size={14} /> No Hidden Fees</span>
          </div>
        </div>
      </section>
      <section className="listing-main container">
        <div className="packages-filter-card">
          <div className="region-pills" style={{ marginBottom: 0 }}>
            {['All places', ...regions].map((r) => (
              <button
                type="button"
                key={r}
                className={`region-pill ${region === r ? 'active' : ''}`}
                onClick={() => setRegion(r)}
              >
                {r}
              </button>
            ))}
          </div>
          <div className="packages-filter-controls">
            <label className="table-search">
              <Search size={15} />
              <input placeholder="Search destination or package…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </label>
            <label className="pkg-select-box">
              <Globe2 size={14} />
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option>Any trip</option>
                <option>Domestic</option>
                <option>International</option>
              </select>
            </label>
            <label className="pkg-select-box">
              <span>Sort:</span>
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                <option>Recommended</option>
                <option>Top rated</option>
                <option>Price: low to high</option>
                <option>Price: high to low</option>
              </select>
            </label>
            {(search || region !== 'All places' || category !== 'Any trip') && (
              <button className="clear-filters" onClick={() => { setSearch(''); setRegion('All places'); setCategory('Any trip') }}>Reset</button>
            )}
          </div>
        </div>

        <div className="packages-count-bar">
          <strong>{rows.length} tour package{rows.length === 1 ? '' : 's'}</strong>
          <span>{region === 'All places' ? 'Showing all regions' : `Filtered by ${region}`}</span>
        </div>

        {loading ? (
          <div className="package-grid listing-grid">
            {[1, 2, 3].map((n) => (
              <div className="skeleton-card" key={n}>
                <div className="skeleton-img shimmer" />
                <div className="skeleton-body">
                  <div className="skeleton-line short shimmer" />
                  <div className="skeleton-line shimmer" />
                  <div className="skeleton-line medium shimmer" />
                </div>
              </div>
            ))}
          </div>
        ) : rows.length ? (
          <div className="package-grid listing-grid">{rows.map((item) => <PackageCard key={item.id} item={item} />)}</div>
        ) : (
          <div className="empty-state">
            <span><Search size={22} /></span>
            <h3>No matching packages</h3>
            <p>Try adjusting your search or clearing the active filters.</p>
            <button className="button button-dark" onClick={() => { setSearch(''); setRegion('All places'); setCategory('Any trip') }}>Reset Filters</button>
          </div>
        )}
        <div className="packages-cta-banner">
          <div>
            <strong>Need a private cab or custom group itinerary?</strong>
            <span>Our travel desk can arrange door-to-door cabs or tailor a tour for your family.</span>
          </div>
          <div className="hero-actions">
            <Link to="/transfer" className="button button-dark">Book a Cab <ArrowRight size={15} /></Link>
            <Link to="/contact" className="button button-primary">Contact Us</Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  )
}

function PackageDetailPage() {
  const { slug } = useParams()
  const [item, setItem] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState('')
  const [copied, setCopied] = useState(false)
  const [lightboxSrc, setLightboxSrc] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    api.getPackage(slug)
      .then((data) => {
        if (active) {
          setItem(data)
          setSelectedDate(data?.dates?.[0] || '')
        }
      })
      .catch(() => { if (active) setItem(null) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [slug])

  if (loading) {
    return (
      <PublicLayout>
        <div className="container detail-page">
          <div className="skeleton-line short shimmer" style={{ marginBottom: 14 }} />
          <div className="skeleton-line medium shimmer" style={{ height: 32, marginBottom: 18 }} />
          <div className="skeleton-img shimmer" style={{ height: 300, borderRadius: 12 }} />
        </div>
      </PublicLayout>
    )
  }
  if (!item) return <PublicLayout><NotFound /></PublicLayout>

  return (
    <PublicLayout>
      <div className="container detail-page">
        <div className="breadcrumbs"><Link to="/packages">Tour Packages</Link><ChevronRight size={13} /><span>{item.place}</span></div>
        <div className="detail-heading">
          <div>
            <span className="section-label">{item.region} · {item.days} Days</span>
            <h1>{item.title}</h1>
            <p><MapPin size={16} />{item.place}<span className="detail-rating"><Star size={14} fill="currentColor" /> {item.rating} <small>({item.reviews} reviews)</small></span></p>
          </div>
          <button
            className="share-button"
            onClick={() => {
              navigator.clipboard?.writeText(window.location.href)
              setCopied(true)
              showToast('Trip link copied to clipboard')
              setTimeout(() => setCopied(false), 2000)
            }}
          >
            <ArrowUpRight size={16} /> {copied ? 'Link copied' : 'Share'}
          </button>
        </div>
        <div className="detail-gallery">
          <img className="gallery-main" src={item.image} alt={item.place} onClick={() => setLightboxSrc(item.image)} title="Click to enlarge" />
          <img src={item.galleryImage || item.image} alt={item.title} onClick={() => setLightboxSrc(item.galleryImage || item.image)} title="Click to enlarge" />
        </div>
        {lightboxSrc && (
          <div className="lightbox-backdrop" onClick={() => setLightboxSrc('')}>
            <button type="button" className="lightbox-close" aria-label="Close photo" onClick={() => setLightboxSrc('')}><X size={20} /></button>
            <img src={lightboxSrc} alt={item.title} onClick={(e) => e.stopPropagation()} />
          </div>
        )}
        <div className="detail-layout">
          <div className="detail-content">
            <div className="detail-pills">
              <span><Clock3 size={15} />{item.duration}</span>
              <span><Users size={15} />Group size: {item.group}</span>
              <span><MapPin size={15} />{item.region}</span>
            </div>
            <p className="detail-description">{item.description}</p>
            <div className="detail-section">
              <h2>Trip Highlights</h2>
              <div className="highlights-grid">
                {item.highlights.map((h, i) => (
                  <div key={h}><span className="highlight-num">0{i + 1}</span><p>{h}</p></div>
                ))}
              </div>
            </div>
            <div className="detail-section itinerary-section">
              <h2>Day-by-Day Itinerary</h2>
              <div className="itinerary-list">
                {item.itinerary.map(([day, title, desc]) => (
                  <div key={day} className="itinerary-row">
                    <span>{day}</span>
                    <div><h3>{title}</h3><p>{desc}</p></div>
                    <span className="itinerary-dot" />
                  </div>
                ))}
              </div>
            </div>
            <div className="includes-block">
              <h3>What’s Included</h3>
              <div>
                <span><Check size={14} /> Handpicked stays &amp; breakfast</span>
                <span><Check size={14} /> Local tour leader throughout</span>
                <span><Check size={14} /> All in-trip ground transport</span>
                <span><Check size={14} /> Small group (max 12 guests)</span>
              </div>
              <small>Airfare/rail to the starting point and personal expenses are not included.</small>
            </div>
          </div>
          <aside className="booking-card">
            <span className="booking-card-label">PER PERSON (TWIN SHARING)</span>
            <div className="booking-price">₹{formatPrice(item.price)}</div>
            <p>Final quote confirmed by our coordinator. No online payment required.</p>
            <label>
              Select departure date
              <select id="departure-select" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)}>
                {item.dates.map((d) => (
                  <option key={d} value={d}>
                    {new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} />
            </label>
            <Link className="button button-dark booking-button" to={`/book/${item.slug}${selectedDate ? `?date=${encodeURIComponent(selectedDate)}` : ''}`}>
              Request Booking <ArrowRight size={16} />
            </Link>
            <div className="booking-trust">
              <ShieldCheck size={16} />
              <span>Free cancellation before confirmation.<br /><strong>Reply within 1 working day.</strong></span>
            </div>
            <div className="booking-help">
              <CircleHelp size={15} /><span>Questions? <Link to="/contact">Contact our team</Link></span>
            </div>
          </aside>
        </div>
      </div>
    </PublicLayout>
  )
}

function BookingPage() {
  const { slug } = useParams()
  const [searchParams] = useSearchParams()
  const initialDate = searchParams.get('date') || ''
  const navigate = useNavigate()
  const [item, setItem] = useState(null)
  const [loading, setLoading] = useState(true)
  const [adults, setAdults] = useState(1)
  const [children, setChildren] = useState(0)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [tourOffers, setTourOffers] = useState([])
  const [promoInput, setPromoInput] = useState('')
  const [appliedOffer, setAppliedOffer] = useState(null)
  const [promoError, setPromoError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    api.getPackage(slug)
      .then((data) => { if (active) setItem(data) })
      .catch(() => { if (active) setItem(null) })
      .finally(() => { if (active) setLoading(false) })
    api.getOffers(true)
      .then((rows) => {
        if (active) setTourOffers(Array.isArray(rows) ? rows.filter((o) => o.code && o.code.trim()) : [])
      })
      .catch(() => { if (active) setTourOffers([]) })
    return () => { active = false }
  }, [slug])

  if (loading) return <PublicLayout><div className="container form-page"><p>Loading trip…</p></div></PublicLayout>
  if (!item) return <PublicLayout><NotFound /></PublicLayout>

  const baseTotal = item.price * adults + Math.round(item.price * 0.5) * children
  const calcTourDiscount = (amount, offer) => {
    if (!amount || !offer?.badge) return 0
    const badge = String(offer.badge).replace(/,/g, '')
    const pctMatch = badge.match(/(\d+(?:\.\d+)?)\s*%/)
    if (pctMatch) return Math.min(amount, Math.round((amount * Number(pctMatch[1])) / 100))
    const flatMatch = badge.match(/₹\s*(\d+(?:\.\d+)?)/)
    if (flatMatch) return Math.min(amount, Math.round(Number(flatMatch[1])))
    return 0
  }
  const discountAmt = calcTourDiscount(baseTotal, appliedOffer)
  const finalTotal = Math.max(0, baseTotal - discountAmt)

  const applyTourPromo = () => {
    const code = promoInput.trim().toUpperCase()
    setPromoError('')
    if (!code) {
      setPromoError('Enter a promo code first.')
      return
    }
    const found = tourOffers.find((o) => o.code.trim().toUpperCase() === code)
    if (!found) {
      setAppliedOffer(null)
      setPromoError('Invalid or expired promo code.')
      return
    }
    if (found.targetPath && found.targetPath !== '/packages') {
      setAppliedOffer(null)
      setPromoError(`Code ${code} is only valid for cab bookings.`)
      return
    }
    setAppliedOffer(found)
    showToast(`Promo ${found.code} applied (${found.badge})`)
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    const data = new FormData(e.currentTarget)
    const name = String(data.get('name') || '').trim()
    const mobile = String(data.get('mobile') || '').replace(/\D/g, '')
    if (mobile.length < 10) {
      setError('Enter a valid 10-digit mobile number.')
      return
    }
    setSubmitting(true)
    const userNotes = String(data.get('notes') || '').trim()
    const totalNote = `Est. Total: ₹${formatPrice(finalTotal)}${appliedOffer ? ` (Promo ${appliedOffer.code} -₹${formatPrice(discountAmt)})` : ''}`
    const combinedNotes = [totalNote, userNotes].filter(Boolean).join(' | ').slice(0, 500)
    try {
      const booking = await api.createBooking({
        name,
        mobile,
        email: String(data.get('email') || ''),
        notes: combinedNotes,
        packageId: item.id,
        date: String(data.get('date') || item.dates[0]),
        adults,
        children,
      })
      navigate(`/booking-success/${booking.ref}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <PublicLayout>
      <section className="form-page container">
        <div className="breadcrumbs"><Link to={`/packages/${item.slug}`}>{item.title}</Link><ChevronRight size={13} /><span>Booking Request</span></div>
        <div className="form-layout">
          <div className="form-main">
            <span className="section-label">Booking Request</span>
            <h1>Reserve your seats</h1>
            <p className="form-intro">Submit your details below. Our trip coordinator will verify seat availability and follow up with the next steps.</p>
            <form className="booking-form" onSubmit={submit}>
              <div className="form-section-heading"><span>01</span><div><h2>Contact Details</h2><p>Used to send your booking confirmation and updates.</p></div></div>
              <div className="field-grid">
                <label className="full-field">Full name<input name="name" autoComplete="name" placeholder="e.g. Aarav Mehta" required maxLength="100" /></label>
                <label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required maxLength="254" /></label>
                <label>Mobile number<div className="phone-input"><span>+91</span><input name="mobile" type="tel" autoComplete="tel-national" placeholder="98765 43210" required maxLength="15" /></div></label>
              </div>
              <div className="form-section-heading count-heading"><span>02</span><div><h2>Travellers</h2><p>Select the number of adults and children in your group.</p></div></div>
              <div className="counter-row">
                <span><strong>Adults</strong><small>Ages 12 and up</small></span>
                <div className="counter">
                  <button type="button" aria-label="Remove adult" onClick={() => setAdults(Math.max(1, adults - 1))}><Minus size={15} /></button>
                  <strong>{adults}</strong>
                  <button type="button" aria-label="Add adult" onClick={() => setAdults(Math.min(12, adults + 1))}><Plus size={15} /></button>
                </div>
              </div>
              <div className="counter-row">
                <span><strong>Children</strong><small>Under 12</small></span>
                <div className="counter">
                  <button type="button" aria-label="Remove child" onClick={() => setChildren(Math.max(0, children - 1))}><Minus size={15} /></button>
                  <strong>{children}</strong>
                  <button type="button" aria-label="Add child" onClick={() => setChildren(Math.min(12, children + 1))}><Plus size={15} /></button>
                </div>
              </div>
              <div className="form-section-heading count-heading"><span>03</span><div><h2>Departure &amp; Notes</h2><p>Choose your preferred departure date.</p></div></div>
              <label className="full-field">
                Preferred departure
                <select name="date" defaultValue={initialDate && item.dates.includes(initialDate) ? initialDate : item.dates[0]}>
                  {item.dates.map((d) => (
                    <option key={d} value={d}>
                      {new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </option>
                  ))}
                </select>
              </label>
              <label className="full-field">
                Special requests <span className="optional-label">OPTIONAL</span>
                <textarea name="notes" rows="3" placeholder="Dietary requirements, room preferences, or questions." maxLength="500" />
              </label>
              <label className="privacy-check">
                <input type="checkbox" required />
                <span>I agree that SDR Tours and Travels can contact me regarding this booking request and accept the <Link to="/policies">Booking &amp; Cancellation Policies</Link>.</span>
              </label>
              {error && <p className="form-error">{error}</p>}
              <button className="button button-dark form-submit" disabled={submitting}>
                {submitting ? 'Submitting…' : 'Submit Request'} <ArrowRight size={17} />
              </button>
              <p className="no-payment"><ShieldCheck size={14} /> No payment is charged at this step.</p>
            </form>
          </div>
          <aside className="booking-summary">
            <img src={item.image} alt="" />
            <span className="summary-kicker">TRIP SUMMARY</span>
            <h3>{item.title}</h3>
            <p><MapPin size={14} />{item.place}</p>
            <div className="summary-meta"><span><Clock3 size={14} />{item.duration}</span><span><Users size={14} />{item.group}</span></div>
            <div className="summary-price"><span>Estimated per adult</span><strong>₹{formatPrice(item.price)}</strong></div>
            {children > 0 && (
              <div style={{ fontSize: 12, color: '#64748b', marginTop: -4, marginBottom: 8 }}>
                Children under 12: ₹{formatPrice(Math.round(item.price * 0.5))} each (50% fare)
              </div>
            )}
            <div style={{ margin: '10px 0', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="text"
                  placeholder="Promo code (e.g. SDR1500)"
                  value={promoInput}
                  onChange={(e) => {
                    setPromoInput(e.target.value.toUpperCase())
                    if (promoError) setPromoError('')
                  }}
                  maxLength={30}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    height: 36,
                    borderRadius: 8,
                    border: '1px solid #cbd5e1',
                    padding: '0 10px',
                    fontSize: 12.5,
                    fontWeight: 600,
                    letterSpacing: '0.04em',
                  }}
                />
                {appliedOffer ? (
                  <button
                    type="button"
                    className="action-btn action-reject"
                    style={{ height: 36, padding: '0 12px', borderRadius: 8 }}
                    onClick={() => {
                      setAppliedOffer(null)
                      setPromoInput('')
                    }}
                  >
                    Remove
                  </button>
                ) : (
                  <button
                    type="button"
                    className="action-btn action-confirm"
                    style={{ height: 36, padding: '0 14px', borderRadius: 8 }}
                    onClick={applyTourPromo}
                  >
                    Apply
                  </button>
                )}
              </div>
              {promoError && <small style={{ fontSize: 11.5, color: '#b91c1c', fontWeight: 600 }}>{promoError}</small>}
              {appliedOffer && (
                <small style={{ fontSize: 11.5, color: '#0f7a4c', fontWeight: 700 }}>
                  ✓ {appliedOffer.code} applied ({appliedOffer.badge} · Saved ₹{formatPrice(discountAmt)})
                </small>
              )}
            </div>
            <div className="summary-foot">
              <span>
                Total estimated for {adults + children} traveller{adults + children === 1 ? '' : 's'}:{' '}
                <strong>₹{formatPrice(finalTotal)}</strong>
                {appliedOffer && discountAmt > 0 && (
                  <span style={{ marginLeft: 6, color: '#64748b', textDecoration: 'line-through', fontSize: 12 }}>
                    ₹{formatPrice(baseTotal)}
                  </span>
                )}
              </span>
            </div>
          </aside>
        </div>
      </section>
    </PublicLayout>
  )
}

function SuccessPage() {
  const { ref } = useParams()
  const [booking, setBooking] = useState(null)
  const [pkg, setPkg] = useState(null)

  useEffect(() => {
    api.getBooking(ref).then((b) => {
      setBooking(b)
      return api.getPackage(b.packageId).then(setPkg).catch(() => {})
    }).catch(() => {})
  }, [ref])

  return (
    <PublicLayout>
      <section className="success-page container">
        <div className="success-check"><Check size={28} /></div>
        <span className="section-label">Request Received</span>
        <h1>Your booking request is submitted</h1>
        <p className="success-intro">Our coordinator will review seat availability and reach out within one working day.</p>
        <div className="success-ref">
          <span>BOOKING REFERENCE</span>
          <strong>{ref}</strong>
          <small>Save this reference number to check your request status anytime.</small>
        </div>
        {booking && (
          <div className="success-trip">
            {pkg && <img src={pkg.image} alt="" />}
            <div>
              <small>SELECTED PACKAGE</small>
              <strong>{booking.packageTitle}</strong>
              <span><CalendarDays size={14} />{new Date(`${booking.date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} · {booking.adults + booking.children} traveller{booking.adults + booking.children === 1 ? '' : 's'}</span>
            </div>
          </div>
        )}
        <div className="success-actions">
          <Link className="button button-dark" to={`/track?ref=${ref}`}>Track Request <ArrowRight size={16} /></Link>
          <Link className="text-link" to="/packages">Browse more packages <ArrowRight size={15} /></Link>
        </div>
      </section>
    </PublicLayout>
  )
}

function TrackPage() {
  const [params] = useSearchParams()
  const [ref, setRef] = useState(params.get('ref') || '')
  const [mobile, setMobile] = useState('')
  const [booking, setBooking] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const found = await api.trackBooking(ref.trim(), mobile)
      setBooking(found)
    } catch (err) {
      setBooking(null)
      setError(err.message || 'We could not find a booking matching those details.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <PublicLayout>
      <section className="track-page container">
        <div className="track-copy">
          <span className="section-label">Booking Status</span>
          <h1>Track your booking</h1>
          <p>Enter your 10-digit mobile number (and optionally your Booking ID) to check the latest status.</p>
        </div>
        <div className="track-card">
          <h2>Check Your Booking</h2>
          <form onSubmit={submit}>
            <label>Booking ID <span className="optional-label">OPTIONAL</span><input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="e.g. RB-261210-K4T7NP or TR-261218-..." autoCapitalize="characters" /></label>
            <label>Mobile number<div className="phone-input"><span>+91</span><input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="98765 43210" required type="tel" /></div></label>
            {error && <p className="form-error">{error}</p>}
            <button className="button button-dark" disabled={loading}>{loading ? 'Checking…' : 'Check Status'} <ArrowRight size={16} /></button>
          </form>
        </div>
        {booking && (
          <div className="track-result">
            <div className="result-top">
              <div><small>REFERENCE</small><strong>{booking.ref}</strong></div>
              <span className={`status-pill status-${booking.status.toLowerCase()}`}>
                {booking.status === 'ON_TRIP' ? 'ON TRIP' : booking.status}
              </span>
            </div>
            <h3>{booking.packageTitle}</h3>
            <div className="result-details">
              <span><CalendarDays size={15} />{new Date(`${booking.date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
              <span><Users size={15} />{booking.adults + booking.children} traveller{booking.adults + booking.children === 1 ? '' : 's'}</span>
            </div>
            {booking.assignedAgentName && (
              <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 10, background: '#f4f8ff', border: '1px solid #d7e5fb', fontSize: 13, color: '#0f2d5c' }}>
                <strong>Driver:</strong> {booking.assignedAgentName}
                {(booking.assignedVehicleName || booking.assignedVehicleNumber) && (
                  <span> · {[booking.assignedVehicleName, booking.assignedVehicleNumber].filter(Boolean).join(' · ')}</span>
                )}
              </div>
            )}
            {booking.pickupOtp && (booking.status === 'CONFIRMED' || booking.status === 'ON_TRIP') && (
              <div style={{ marginTop: 12, padding: '12px 16px', borderRadius: 12, background: 'linear-gradient(135deg,#eef6ff 0%,#e0edff 100%)', border: '1.5px solid #93b4e3', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <small style={{ display: 'block', fontSize: 10.5, fontWeight: 800, letterSpacing: '0.06em', color: '#0f4ea3' }}>PICKUP OTP</small>
                  <span style={{ fontSize: 12, color: '#334155' }}>Share with your driver only when boarding</span>
                </div>
                <strong style={{ fontFamily: 'Manrope, monospace', fontSize: 26, fontWeight: 800, letterSpacing: '0.2em', color: '#072452' }}>
                  {booking.pickupOtp}
                </strong>
              </div>
            )}
            {booking.packageId === 'transfer' && booking.status === 'COMPLETED' && (
              <div style={{ marginTop: 14 }}>
                <Link className="button button-dark" to={`/rate?ref=${booking.ref}`}>
                  <Star size={15} /> Rate Your Driver
                </Link>
              </div>
            )}
            <p className="result-note">Need to update your group count or departure date? Call us at +91 87124 14494.</p>
          </div>
        )}
      </section>
    </PublicLayout>
  )
}

function AboutPage() {
  return (
    <PublicLayout>
      <section className="editorial-page container">
        <span className="section-label">About Us</span>
        <h1>Built around local expertise and small groups.</h1>
        <div className="editorial-image" />
        <div className="editorial-copy">
          <h2>Travel with people who know the region firsthand.</h2>
          <div>
            <p>SDR Tours and Travels operates small-group journeys and private transfers all over India.</p>
            <p>Every route is designed with local hosts, vetted drivers, and realistic daily pacing—so you never feel rushed through a checklist.</p>
            <Link className="button button-dark" to="/packages">View Tour Packages <ArrowRight size={16} /></Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  )
}

function ContactPage() {
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    const data = new FormData(e.currentTarget)
    try {
      await api.submitContact({
        name: String(data.get('name') || ''),
        email: String(data.get('email') || ''),
        message: String(data.get('message') || ''),
      })
      setSent(true)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <PublicLayout>
      <section className="contact-page container">
        <div>
          <span className="section-label">Contact</span>
          <h1>Talk to our trip team</h1>
          <p>Questions about group departures, private family tours, or custom itineraries? Send us a message or call Monday to Saturday.</p>
          <a className="contact-email" href="mailto:sdrtravels.official@gmail.com">sdrtravels.official@gmail.com <ArrowUpRight size={16} /></a>
        </div>
        <form className="contact-form" onSubmit={submit}>
          {sent ? (
            <div className="contact-sent">
              <span><Check size={21} /></span>
              <h2>Message sent</h2>
              <p>Thank you for reaching out. Our team will reply within one working day.</p>
            </div>
          ) : (
            <>
              <label>Your name<input name="name" required placeholder="Full name" /></label>
              <label>Email address<input name="email" required type="email" placeholder="you@example.com" /></label>
              <label>Message<textarea name="message" required rows="4" placeholder="Tell us which trip or dates you’re interested in…" /></label>
              {error && <p className="form-error">{error}</p>}
              <button className="button button-dark">Send Message <ArrowRight size={16} /></button>
            </>
          )}
        </form>
      </section>
    </PublicLayout>
  )
}

const CAB_FLEET = [
  { id: 'Sedan', label: 'Sedan', seats: 'Up to 4 seats', ratePerKm: 14, rate: '₹14 / km', note: 'Dzire, Etios or similar' },
  { id: 'SUV', label: 'SUV', seats: 'Up to 6 seats', ratePerKm: 18, rate: '₹18 / km', note: 'Ertiga, Scorpio or similar' },
  { id: 'Innova Crysta', label: 'Innova Crysta', seats: '6–7 seats', ratePerKm: 25, rate: '₹25 / km', note: 'Premium AC MPV' },
  { id: 'Tempo Traveller', label: 'Tempo Traveller', seats: '7–14 seats', ratePerKm: null, rate: 'Contact Admin', note: 'Group & family travel' },
]

function haversineRoadKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
  const straightKm = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Math.max(1, straightKm * 1.25)
}

const KNOWN_PLACE_COORDS = [
  { match: /\b(hyd|hyderabad airport|rgia|shamshabad)\b/i, lat: 17.2403, lon: 78.4294 },
  { match: /\b(vga|vijayawada airport|gannavaram)\b/i, lat: 16.5304, lon: 80.7968 },
  { match: /\b(del|delhi airport|igi airport)\b/i, lat: 28.5562, lon: 77.1 },
  { match: /\b(blr|bengaluru airport|bangalore airport|kempegowda)\b/i, lat: 13.1986, lon: 77.7066 },
  { match: /\b(bom|mumbai airport|chhatrapati shivaji)\b/i, lat: 19.0896, lon: 72.8656 },
  { match: /\b(maa|chennai airport)\b/i, lat: 12.9941, lon: 80.1709 },
  { match: /\b(ccu|kolkata airport)\b/i, lat: 22.6547, lon: 88.4467 },
  { match: /\b(cok|kochi airport|cochin airport)\b/i, lat: 10.152, lon: 76.4019 },
  { match: /\b(goi|goa airport|dabolim)\b/i, lat: 15.3808, lon: 73.8314 },
  { match: /\b(vizag|visakhapatnam)\s*airport\b/i, lat: 17.7212, lon: 83.2245 },
]

async function geocodeIndiaPlace(query) {
  const cleaned = String(query || '').trim()
  if (!cleaned) return null
  for (const item of KNOWN_PLACE_COORDS) {
    if (item.match.test(cleaned)) {
      return { lat: item.lat, lon: item.lon }
    }
  }
  const noParens = cleaned.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim()
  const parts = noParens.split(',').map((s) => s.trim()).filter(Boolean)
  const candidates = Array.from(
    new Set(
      [
        noParens,
        parts.length > 2 ? parts.slice(1).join(', ') : '',
        parts.length > 3 ? parts.slice(-3).join(', ') : '',
        parts.length > 2 ? parts.slice(-2).join(', ') : '',
      ].filter((q) => q.length >= 3)
    )
  )
  for (const q of candidates) {
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(q)}`
      const resp = await fetch(url, { headers: { Accept: 'application/json' } })
      if (resp.ok) {
        const rows = await resp.json()
        if (Array.isArray(rows) && rows.length > 0) {
          return { lat: Number(rows[0].lat), lon: Number(rows[0].lon) }
        }
      }
    } catch {
      // fall through to backup geocoder
    }
    try {
      const pUrl = `https://photon.komoot.io/api/?limit=1&q=${encodeURIComponent(`${q}, India`)}`
      const pResp = await fetch(pUrl)
      if (pResp.ok) {
        const pData = await pResp.json()
        const feat = pData?.features?.[0]
        const coords = feat?.geometry?.coordinates
        if (Array.isArray(coords) && coords.length >= 2) {
          return { lat: Number(coords[1]), lon: Number(coords[0]) }
        }
      }
    } catch {
      // try next candidate
    }
  }
  return null
}

function formatDurationMin(minutes) {
  if (!minutes || minutes < 1) return ''
  const hrs = Math.floor(minutes / 60)
  const mins = Math.round(minutes % 60)
  if (hrs === 0) return `${mins} min`
  return mins > 0 ? `${hrs} hr ${mins} min` : `${hrs} hr`
}

const AIRPORT_PICKUP_EXTRA = 450

const AIRPORT_SLABS = [
  { id: 'up_to_15', label: 'Up to 15 km', basePrice: 1000, price: '₹1,000 Fixed' },
  { id: '15_to_30', label: '15 – 30 km', basePrice: 1500, price: '₹1,500 Fixed' },
  { id: '30_to_50', label: '30 – 50 km', basePrice: 2000, price: '₹2,000 Fixed' },
  { id: '50_plus', label: '50+ km', basePrice: null, price: 'Per-km by vehicle' },
]

function formatAirportSlabPrice(slab, isAirportToCity) {
  if (!slab) return 'On call'
  if (slab.basePrice === null) {
    return isAirportToCity ? `Per-km + ₹${AIRPORT_PICKUP_EXTRA}` : 'Per-km by vehicle'
  }
  const total = slab.basePrice + (isAirportToCity ? AIRPORT_PICKUP_EXTRA : 0)
  return `₹${total.toLocaleString('en-IN')} Fixed`
}

function TransferPage() {
  const [searchParams] = useSearchParams()
  const [tripType, setTripType] = useState(searchParams.get('tripType') === 'Two Way' ? 'Two Way' : 'One Way')
  const [fromPlace, setFromPlace] = useState(searchParams.get('from') || '')
  const [toPlace, setToPlace] = useState(searchParams.get('to') || '')
  const [travelDate, setTravelDate] = useState(searchParams.get('date') || '')
  const [pickupTime, setPickupTime] = useState('')
  const [returnDate, setReturnDate] = useState('')
  const formatPickupTime = (val) => {
    if (!val) return 'Not selected'
    const [hStr, mStr] = val.split(':')
    const h = Number(hStr)
    if (Number.isNaN(h)) return val
    const suffix = h >= 12 ? 'PM' : 'AM'
    const hour12 = h % 12 || 12
    return `${hour12}:${mStr || '00'} ${suffix}`
  }
  const [vehicleType, setVehicleType] = useState('SUV')
  const [isAirportTransfer, setIsAirportTransfer] = useState(() =>
    /airport/i.test(`${searchParams.get('from') || ''} ${searchParams.get('to') || ''}`)
  )
  const [airportSlab, setAirportSlab] = useState('up_to_15')
  const [airportDirection, setAirportDirection] = useState(() =>
    /airport/i.test(searchParams.get('from') || '') && !/airport/i.test(searchParams.get('to') || '')
      ? 'airport_to_city'
      : 'city_to_airport'
  )
  const isAirportToCity = isAirportTransfer && airportDirection === 'airport_to_city'
  const selectedCab = CAB_FLEET.find((c) => c.id === vehicleType)
  const selectedSlab = AIRPORT_SLABS.find((s) => s.id === airportSlab)
  const effectiveFareLabel =
    vehicleType === 'Tempo Traveller'
      ? 'Contact Admin'
      : isAirportTransfer
        ? airportSlab !== '50_plus'
          ? `${formatAirportSlabPrice(selectedSlab, isAirportToCity)} (${isAirportToCity ? 'Airport → City' : 'City → Airport'} · ${selectedSlab?.label})`
          : isAirportToCity
            ? `${selectedCab?.rate || 'On call'} + ₹${AIRPORT_PICKUP_EXTRA} (Airport → City)`
            : selectedCab?.rate || 'On call'
        : selectedCab?.rate || 'On call'
  const [passengers, setPassengers] = useState(2)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState(null)
  const [showPriceModal, setShowPriceModal] = useState(true)
  const [locating, setLocating] = useState(false)
  const [pickupPinUrl, setPickupPinUrl] = useState('')
  const [pickupCoords, setPickupCoords] = useState(null)
  const [showMapPicker, setShowMapPicker] = useState(false)
  const [pickupLandmark, setPickupLandmark] = useState('')
  const [routeInfo, setRouteInfo] = useState(null) // { distanceKm, durationMin, approx }
  const [calcLoading, setCalcLoading] = useState(false)
  const [calcError, setCalcError] = useState('')
  const [activeOffers, setActiveOffers] = useState([])
  const [promoInput, setPromoInput] = useState('')
  const [appliedOffer, setAppliedOffer] = useState(null)
  const [promoError, setPromoError] = useState('')

  useEffect(() => {
    api.getOffers(true)
      .then((rows) => setActiveOffers(Array.isArray(rows) ? rows.filter((o) => o.code && o.code.trim()) : []))
      .catch(() => setActiveOffers([]))
  }, [])

  const applyPromoCode = () => {
    const code = promoInput.trim().toUpperCase()
    setPromoError('')
    if (!code) {
      setPromoError('Enter a promo code first.')
      return
    }
    const found = activeOffers.find((o) => o.code.trim().toUpperCase() === code)
    if (!found) {
      setAppliedOffer(null)
      setPromoError('Invalid or expired promo code.')
      return
    }
    if (found.targetPath && found.targetPath !== '/transfer') {
      setAppliedOffer(null)
      setPromoError(`Code ${code} is only valid for tour packages.`)
      return
    }
    setAppliedOffer(found)
    showToast(`Promo ${found.code} applied (${found.badge})`)
  }

  const calcPromoDiscount = (baseAmount, offer) => {
    if (!baseAmount || !offer?.badge) return 0
    const badge = String(offer.badge).replace(/,/g, '')
    const pctMatch = badge.match(/(\d+(?:\.\d+)?)\s*%/)
    if (pctMatch) {
      return Math.min(baseAmount, Math.round((baseAmount * Number(pctMatch[1])) / 100))
    }
    const flatMatch = badge.match(/₹\s*(\d+(?:\.\d+)?)/)
    if (flatMatch) {
      return Math.min(baseAmount, Math.round(Number(flatMatch[1])))
    }
    return 0
  }

  const calculateRouteDistance = async (silent = false) => {
    const fromTxt = fromPlace.trim()
    const toTxt = toPlace.trim()
    if ((!pickupCoords && fromTxt.length < 3) || toTxt.length < 3) {
      if (!silent) setCalcError('Enter both pickup and drop locations to calculate distance.')
      return
    }
    setCalcLoading(true)
    setCalcError('')
    try {
      const start = pickupCoords || (await geocodeIndiaPlace(fromTxt))
      const end = await geocodeIndiaPlace(toTxt)
      if (!start || !end) {
        setRouteInfo(null)
        if (!silent) setCalcError('Could not locate route. Add a city name (e.g. Hyderabad, Vijayawada).')
        return
      }
      let distanceKm = null
      let durationMin = null
      let approx = false
      try {
        const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${start.lon},${start.lat};${end.lon},${end.lat}?overview=false`
        const resp = await fetch(osrmUrl)
        if (!resp.ok) throw new Error('OSRM failed')
        const data = await resp.json()
        const route = data?.routes?.[0]
        if (!route) throw new Error('No route')
        distanceKm = route.distance / 1000
        durationMin = route.duration / 60
      } catch {
        distanceKm = haversineRoadKm(start.lat, start.lon, end.lat, end.lon)
        durationMin = (distanceKm / 45) * 60
        approx = true
      }

      const roundedKm = Math.max(1, Math.round(distanceKm * 10) / 10)
      setRouteInfo({ distanceKm: roundedKm, durationMin, approx })

      if (isAirportTransfer || /airport/i.test(`${fromTxt} ${toTxt}`)) {
        if (roundedKm <= 15) setAirportSlab('up_to_15')
        else if (roundedKm <= 30) setAirportSlab('15_to_30')
        else if (roundedKm <= 50) setAirportSlab('30_to_50')
        else setAirportSlab('50_plus')
      }
    } catch {
      if (!silent) setCalcError('Unable to calculate distance right now.')
    } finally {
      setCalcLoading(false)
    }
  }

  useEffect(() => {
    const fromReady = Boolean(pickupCoords) || fromPlace.trim().length >= 4
    const toReady = toPlace.trim().length >= 4
    if (!fromReady || !toReady) {
      setRouteInfo(null)
      setCalcError('')
      return
    }
    const timer = setTimeout(() => {
      calculateRouteDistance(true)
    }, 850)
    return () => clearTimeout(timer)
  }, [fromPlace, toPlace, pickupCoords?.lat, pickupCoords?.lon])

  const computedEstimate = (() => {
    if (!selectedCab || selectedCab.ratePerKm === null) {
      return { amount: null, label: 'Contact Admin', breakdown: 'Custom quote for Tempo Traveller' }
    }
    const isRoundTrip = tripType === 'Two Way'
    const legs = isRoundTrip ? 2 : 1
    if (!routeInfo) {
      if (isAirportTransfer && airportSlab !== '50_plus' && selectedSlab?.basePrice !== null) {
        const legsTotal = selectedSlab.basePrice * legs + (isAirportToCity ? AIRPORT_PICKUP_EXTRA : 0)
        return {
          amount: legsTotal,
          label: `₹${legsTotal.toLocaleString('en-IN')}`,
          breakdown: `${selectedSlab.label} slab · ${isAirportToCity ? `Airport → City (+₹${AIRPORT_PICKUP_EXTRA})` : 'City → Airport'}${isRoundTrip ? ' (Round Trip)' : ''}`,
        }
      }
      return {
        amount: null,
        label: selectedCab.rate,
        breakdown: isAirportToCity
          ? `Airport → City (+₹${AIRPORT_PICKUP_EXTRA}) · enter route for exact km`
          : 'Enter pickup & drop city to calculate exact distance',
      }
    }
    const oneWayKm = routeInfo.distanceKm
    const billableKm = Math.round(oneWayKm * legs * 10) / 10

    if (isAirportTransfer) {
      const slab =
        oneWayKm <= 15
          ? AIRPORT_SLABS[0]
          : oneWayKm <= 30
            ? AIRPORT_SLABS[1]
            : oneWayKm <= 50
              ? AIRPORT_SLABS[2]
              : AIRPORT_SLABS[3]
      const extra = isAirportToCity ? AIRPORT_PICKUP_EXTRA : 0
      if (slab.basePrice !== null) {
        const total = slab.basePrice * legs + extra
        const parts = [`${slab.label} slab ₹${slab.basePrice.toLocaleString('en-IN')}${isRoundTrip ? ' × 2' : ''}`]
        if (extra > 0) parts.push(`Airport pickup +₹${extra}`)
        return { amount: total, label: `₹${total.toLocaleString('en-IN')}`, breakdown: parts.join(' + ') }
      }
      const total = Math.round(billableKm * selectedCab.ratePerKm + extra)
      const parts = [`${billableKm} km × ₹${selectedCab.ratePerKm}/km${isRoundTrip ? ' (Round Trip)' : ''}`]
      if (extra > 0) parts.push(`Airport pickup +₹${extra}`)
      return { amount: total, label: `₹${total.toLocaleString('en-IN')}`, breakdown: parts.join(' + ') }
    }

    const total = Math.round(billableKm * selectedCab.ratePerKm)
    return {
      amount: total,
      label: `₹${total.toLocaleString('en-IN')}`,
      breakdown: `${billableKm} km × ₹${selectedCab.ratePerKm}/km${isRoundTrip ? ' (Round Trip)' : ''}`,
    }
  })()

  useEffect(() => {
    if (!showPriceModal) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowPriceModal(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showPriceModal])

  const swapPlaces = () => {
    const nextFrom = toPlace
    const nextTo = fromPlace
    setFromPlace(nextFrom)
    setToPlace(nextTo)
    if (isAirportTransfer) {
      if (/airport/i.test(nextFrom) && !/airport/i.test(nextTo)) {
        setAirportDirection('airport_to_city')
      } else if (/airport/i.test(nextTo) && !/airport/i.test(nextFrom)) {
        setAirportDirection('city_to_airport')
      } else {
        setAirportDirection((d) => (d === 'airport_to_city' ? 'city_to_airport' : 'airport_to_city'))
      }
    }
  }

  const applyPinnedCoords = async (latitude, longitude, toastMsg = 'Exact pickup pin updated') => {
    const mapsUrl = `https://www.google.com/maps?q=${latitude.toFixed(6)},${longitude.toFixed(6)}`
    setPickupCoords({ lat: latitude, lon: longitude })
    setPickupPinUrl(mapsUrl)
    try {
      const resp = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&zoom=18&addressdetails=1&lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`,
        { headers: { Accept: 'application/json' } }
      )
      if (!resp.ok) throw new Error('Reverse geocode failed')
      const geo = await resp.json()
      const addr = geo?.address || {}
      const parts = [
        addr.house_number,
        addr.building || addr.amenity,
        addr.road,
        addr.neighbourhood || addr.residential,
        addr.suburb,
        addr.city || addr.town || addr.village || addr.county,
        addr.postcode,
      ].filter(Boolean)
      const rawLabel = parts.length >= 2
        ? parts.join(', ')
        : (geo?.display_name || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`).replace(/,\s*India$/i, '')
      const label = rawLabel.slice(0, 150)
      setFromPlace(label)
      if (/airport/i.test(`${label} ${toPlace}`)) setIsAirportTransfer(true)
      showToast(toastMsg)
    } catch {
      const coordsLabel = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`
      setFromPlace(coordsLabel)
      showToast('GPS pin saved for driver navigation')
    }
  }

  const fetchDeviceLocation = () => {
    if (!navigator.geolocation) {
      setError('Location access is not supported by this browser.')
      setShowMapPicker(true)
      return
    }
    setError('')
    setLocating(true)
    setShowMapPicker(true)
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        await applyPinnedCoords(coords.latitude, coords.longitude, 'Exact pin placed — drag on map to adjust if needed')
        setLocating(false)
      },
      (geoErr) => {
        setLocating(false)
        if (geoErr.code === 1) {
          setError('Location permission denied. Please tap or drag the pin on the map to set your exact pickup spot.')
        } else if (geoErr.code === 3) {
          setError('Location request timed out. Please tap your exact pickup spot on the map.')
        } else {
          setError('Unable to fetch GPS. Please tap your exact pickup spot on the map.')
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    )
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    const data = new FormData(e.currentTarget)
    const mobile = String(data.get('mobile') || '').replace(/\D/g, '')
    if (mobile.length < 10) {
      setError('Enter a valid 10-digit mobile number.')
      return
    }
    setSubmitting(true)
    const userNotes = String(data.get('notes') || '').trim()
    const discountAmt = calcPromoDiscount(computedEstimate.amount, appliedOffer)
    const finalAmt = computedEstimate.amount !== null ? Math.max(0, computedEstimate.amount - discountAmt) : null
    const fareNote = finalAmt !== null
      ? `Est. Fare: ₹${finalAmt.toLocaleString('en-IN')}${appliedOffer ? ` (after ${appliedOffer.code} -₹${discountAmt})` : ''} (${computedEstimate.breakdown})`
      : isAirportTransfer
        ? `Airport Transfer (${selectedSlab?.label}): ${effectiveFareLabel}`
        : `Rate: ${effectiveFareLabel}`
    const promoNote = appliedOffer && finalAmt === null ? `Promo: ${appliedOffer.code} (${appliedOffer.badge})` : ''
    const distanceNote = routeInfo
      ? `Distance: ${tripType === 'Two Way' ? `${routeInfo.distanceKm * 2} km (RT)` : `${routeInfo.distanceKm} km`}${routeInfo.approx ? ' approx' : ''}`
      : ''
    const timeNote = pickupTime ? `Pickup Time: ${formatPickupTime(pickupTime)}` : ''
    const landmarkNote = pickupLandmark.trim() ? `Landmark: ${pickupLandmark.trim()}` : ''
    const pinNote = pickupPinUrl ? `Pickup GPS: ${pickupPinUrl}` : ''
    const combinedNotes = [timeNote, distanceNote, fareNote, promoNote, landmarkNote, pinNote, userNotes].filter(Boolean).join(' | ').slice(0, 500)
    try {
      const res = await api.createTransfer({
        name: String(data.get('name') || '').trim(),
        email: String(data.get('email') || '').trim(),
        mobile,
        fromPlace: fromPlace.trim(),
        toPlace: toPlace.trim(),
        tripType,
        travelDate,
        returnDate: tripType === 'Two Way' ? returnDate : null,
        passengers,
        vehicleType,
        notes: combinedNotes,
      })
      setCreated(res)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <PublicLayout>
      <section className="cab-hero">
        <div className="container">
          <div className="breadcrumbs"><Link to="/">Home</Link><ChevronRight size={13} /><span>Cab Booking</span></div>
          <span className="section-label">Outstation &amp; Airport Cabs</span>
          <h1>Book a private cab</h1>
          <p>Door-to-door pickup and drop all over India with verified drivers and transparent fares.</p>
          <div className="cab-trust-pills">
            <span><ShieldCheck size={14} /> Verified Drivers</span>
            <span><Car size={14} /> Clean AC Vehicles</span>
            <span><Phone size={14} /> Instant Travel Desk Callback</span>
            <button type="button" className="cab-price-trigger" onClick={() => setShowPriceModal(true)}>
              <Tag size={14} /> View Price List
            </button>
          </div>
        </div>
      </section>

      {showPriceModal && !created && (
        <div
          className="offer-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cab-price-modal-title"
          onClick={() => setShowPriceModal(false)}
        >
          <div className="offer-modal cab-price-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cab-tariff-head">
              <div>
                <h2 id="cab-price-modal-title"><Car size={17} /> Cab Fare &amp; Tariff Chart</h2>
                <p>Transparent outstation &amp; airport rates · Zero hidden fees</p>
              </div>
              <button
                type="button"
                className="offer-modal-close"
                aria-label="Close price list"
                onClick={() => setShowPriceModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="cab-tariff-body">
              <div className="cab-tariff-col">
                <div className="cab-tariff-col-title">
                  <span>Outstation Rates</span>
                  <small>Per km</small>
                </div>
                <div className="cab-tariff-table">
                  {CAB_FLEET.map((cab) => (
                    <div key={cab.id} className="cab-tariff-row">
                      <div className="cab-tariff-vehicle">
                        <strong>{cab.label}</strong>
                        <small>{cab.seats} · {cab.note}</small>
                      </div>
                      <span className={`cab-tariff-price${cab.id === 'Tempo Traveller' ? ' is-contact' : ''}`}>
                        {cab.rate}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="cab-tariff-col">
                <div className="cab-tariff-col-title">
                  <span>City ↔ Airport</span>
                  <small>Drop · Pickup</small>
                </div>
                <div className="cab-tariff-table">
                  {AIRPORT_SLABS.map((slab) => (
                    <div key={slab.id} className="cab-tariff-row">
                      <div className="cab-tariff-vehicle">
                        <strong>{slab.label}</strong>
                        <small>
                          {slab.basePrice === null
                            ? `Airport → City: +₹${AIRPORT_PICKUP_EXTRA} extra`
                            : `Airport → City: ₹${(slab.basePrice + AIRPORT_PICKUP_EXTRA).toLocaleString('en-IN')} (+₹${AIRPORT_PICKUP_EXTRA})`}
                        </small>
                      </div>
                      <span className="cab-tariff-price">
                        {slab.basePrice === null ? 'Per-km' : `₹${slab.basePrice.toLocaleString('en-IN')}`}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="cab-tariff-info">
                  <ShieldCheck size={14} />
                  <span>Airport → City pickups include an extra ₹{AIRPORT_PICKUP_EXTRA}. Fixed slabs apply to Sedan, SUV &amp; Innova Crysta. Tempo Traveller is on request.</span>
                </div>
              </div>
            </div>

            <div className="cab-tariff-footer">
              <span className="cab-tariff-phone"><Phone size={14} /> Helpdesk: <strong>+91 87124 14494</strong></span>
              <button
                type="button"
                className="button button-dark cab-tariff-cta"
                onClick={() => setShowPriceModal(false)}
              >
                Continue to Booking <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </div>
      )}

      <section className="form-page container">
        {created ? (() => {
          const parsedCreated = parseTransferNotes(created.notes)
          return (
            <div className="cab-success-card">
              <div className="cab-success-badge"><Check size={26} /></div>
              <span className="cab-success-kicker">Request Received</span>
              <h1>Cab booking request sent</h1>
              <p className="cab-success-intro">
                Our travel desk will call or message you shortly with driver availability and final confirmation.
              </p>

              <div className="cab-success-ref">
                <div>
                  <small>{created.tripType === 'Two Way' ? 'ROUND TRIP' : 'ONE WAY'} BOOKING ID</small>
                  <strong>{created.ref}</strong>
                </div>
                <button
                  type="button"
                  className="cab-success-copy"
                  onClick={() => {
                    navigator.clipboard?.writeText(created.ref)
                    showToast('Booking ID copied')
                  }}
                >
                  Copy ID
                </button>
              </div>

              <div className="cab-success-details">
                <div className="cab-success-route">
                  <small>PICKUP</small>
                  <strong>{created.fromPlace}</strong>
                  {parsedCreated.landmark && <span>Landmark: {parsedCreated.landmark}</span>}
                </div>
                <div className="cab-success-route">
                  <small>DROP</small>
                  <strong>{created.toPlace}</strong>
                </div>
                <div className="cab-success-grid">
                  <div>
                    <small>DATE &amp; TIME</small>
                    <strong>
                      {new Date(`${created.travelDate}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      {parsedCreated.pickupTime ? ` · ${parsedCreated.pickupTime}` : ''}
                    </strong>
                  </div>
                  <div>
                    <small>VEHICLE &amp; SEATS</small>
                    <strong>{created.vehicleType} · {created.passengers} pax</strong>
                  </div>
                  <div>
                    <small>MOBILE</small>
                    <strong>+91 {created.mobile}</strong>
                  </div>
                  <div>
                    <small>FARE / ESTIMATE</small>
                    <strong>{parsedCreated.fare ? parsedCreated.fare.replace(/^(Est\. Fare|Rate|Airport Transfer):\s*/i, '') : 'On call'}</strong>
                  </div>
                </div>
              </div>

              <div className="cab-success-note">
                <Mail size={14} />
                <span>Confirmation copy is triggered to <strong>{created.email}</strong>. Need urgent help? Call <strong>+91 87124 14494</strong>.</span>
              </div>

              <div className="cab-success-actions">
                <Link className="button button-dark" to={`/track?ref=${created.ref}`}>Track Booking <ArrowRight size={16} /></Link>
                <button
                  type="button"
                  className="cab-success-secondary"
                  onClick={() => openCabReceiptWindow(created, parsedCreated)}
                >
                  <Download size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} /> Download Receipt
                </button>
              </div>
              <button
                type="button"
                className="text-link"
                style={{ marginTop: 14, background: 'none', border: 'none', cursor: 'pointer', fontSize: 13 }}
                onClick={() => {
                  setCreated(null)
                  setError('')
                  setPickupTime('')
                  setPickupLandmark('')
                  setPickupPinUrl('')
                  setPickupCoords(null)
                  setRouteInfo(null)
                  setAppliedOffer(null)
                  setPromoInput('')
                  setPromoError('')
                  setShowMapPicker(false)
                }}
              >
                Book Another Cab
              </button>
            </div>
          )
        })() : (
          <div className="cab-layout">
            <form className="cab-form-card" onSubmit={submit}>
              <div className="cab-card-head">
                <div>
                  <h2>1. Route &amp; Trip Type</h2>
                  <p>Choose One Way or Round Trip and enter your pickup and drop locations.</p>
                </div>
                <div className="trip-type-toggle" role="radiogroup" aria-label="Trip type">
                  {['One Way', 'Two Way'].map((mode) => (
                    <button
                      type="button"
                      key={mode}
                      className={tripType === mode ? 'active' : ''}
                      onClick={() => setTripType(mode)}
                    >
                      {mode === 'One Way' ? 'One Way' : 'Round Trip'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="cab-route-grid">
                <label className="cab-input-box">
                  <span className="cab-pickup-head">
                    <span className="cab-pickup-title"><MapPin size={14} /> Pickup location</span>
                    <span className="cab-pickup-actions">
                      <button
                        type="button"
                        className={`cab-mini-btn${showMapPicker ? ' is-active' : ''}`}
                        onClick={() => setShowMapPicker((v) => !v)}
                      >
                        {showMapPicker ? 'Hide map' : 'Pin on map'}
                      </button>
                      <button
                        type="button"
                        className="cab-mini-btn is-primary"
                        onClick={fetchDeviceLocation}
                        disabled={locating}
                      >
                        <Navigation size={11} /> {locating ? 'Locating…' : 'Use GPS'}
                      </button>
                    </span>
                  </span>
                  <input
                    value={fromPlace}
                    onChange={(e) => {
                      const val = e.target.value
                      setFromPlace(val)
                      const fromAir = /airport/i.test(val)
                      const toAir = /airport/i.test(toPlace)
                      if (fromAir || toAir) {
                        setIsAirportTransfer(true)
                        if (fromAir && !toAir) setAirportDirection('airport_to_city')
                        else if (toAir && !fromAir) setAirportDirection('city_to_airport')
                      }
                    }}
                    required
                    placeholder="e.g. Hyderabad Airport (HYD)"
                    maxLength="150"
                  />
                </label>
                <button type="button" className="cab-swap-btn" onClick={swapPlaces} title="Swap pickup and drop" aria-label="Swap pickup and drop">
                  <ArrowLeftRight size={16} />
                </button>
                <label className="cab-input-box">
                  <span><Navigation size={14} /> Drop location</span>
                  <input
                    value={toPlace}
                    onChange={(e) => {
                      const val = e.target.value
                      setToPlace(val)
                      const fromAir = /airport/i.test(fromPlace)
                      const toAir = /airport/i.test(val)
                      if (fromAir || toAir) {
                        setIsAirportTransfer(true)
                        if (fromAir && !toAir) setAirportDirection('airport_to_city')
                        else if (toAir && !fromAir) setAirportDirection('city_to_airport')
                      }
                    }}
                    required
                    placeholder="e.g. Vijayawada, Andhra Pradesh"
                    maxLength="150"
                  />
                </label>
              </div>
              {(showMapPicker || pickupPinUrl) && (
                <div className="cab-pin-card">
                  <div className="cab-pin-card-head">
                    <div className="cab-pin-card-title">
                      <strong>Exact Pickup Pin</strong>
                      <small>
                        {pickupPinUrl
                          ? 'Drag the pin to your gate or entrance for accurate pickup'
                          : 'Tap anywhere on the map or use GPS to place your pin'}
                      </small>
                    </div>
                    <div className="cab-pin-card-actions">
                      {pickupPinUrl && (
                        <>
                          <span className="cab-pin-status"><Check size={12} /> GPS Attached</span>
                          <a href={pickupPinUrl} target="_blank" rel="noreferrer" className="cab-pin-maplink">
                            Open in Maps <ArrowUpRight size={12} />
                          </a>
                          <button
                            type="button"
                            className="cab-pin-remove"
                            onClick={() => {
                              setPickupPinUrl('')
                              setPickupCoords(null)
                            }}
                          >
                            Remove
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {showMapPicker && (
                    <div className="cab-pin-mapwrap">
                      <PickupMapPicker
                        coords={pickupCoords}
                        onPick={(lat, lon) => applyPinnedCoords(lat, lon, 'Exact pickup pin updated')}
                      />
                    </div>
                  )}

                  {pickupPinUrl && fromPlace && (
                    <div className="cab-pin-address">
                      <MapPin size={14} />
                      <span>{fromPlace}</span>
                    </div>
                  )}

                  <label className="cab-pin-landmark">
                    <span>Landmark / House / Gate No.</span>
                    <input
                      value={pickupLandmark}
                      onChange={(e) => setPickupLandmark(e.target.value)}
                      placeholder="e.g. Plot 42, Opp. Metro Pillar 1732, Main Gate"
                      maxLength="150"
                    />
                  </label>
                </div>
              )}
              {!showMapPicker && !pickupPinUrl && (
                <label className="cab-input-box" style={{ marginBottom: 12 }}>
                  <span><MapPin size={14} /> House / Flat / Gate / Landmark <small style={{ fontWeight: 500, color: '#94a3b8', marginLeft: 4 }}>OPTIONAL</small></span>
                  <input
                    value={pickupLandmark}
                    onChange={(e) => setPickupLandmark(e.target.value)}
                    placeholder="e.g. Plot 42, Opp. Metro Pillar 1732, Main Gate"
                    maxLength="150"
                  />
                </label>
              )}

              <div className="cab-dates-grid">
                <label className="cab-input-box">
                  <span><CalendarDays size={14} /> Pickup date</span>
                  <input type="date" value={travelDate} onChange={(e) => setTravelDate(e.target.value)} required min="2026-01-01" />
                </label>
                <label className="cab-input-box">
                  <span><Clock3 size={14} /> Pickup time</span>
                  <input type="time" value={pickupTime} onChange={(e) => setPickupTime(e.target.value)} required />
                </label>
                {tripType === 'Two Way' && (
                  <label className="cab-input-box">
                    <span><CalendarDays size={14} /> Return date</span>
                    <input type="date" value={returnDate} onChange={(e) => setReturnDate(e.target.value)} required min={travelDate || '2026-01-01'} />
                  </label>
                )}
                <div className="cab-pax-box">
                  <div>
                    <strong>Travellers</strong>
                    <small>Total seats needed</small>
                  </div>
                  <div className="counter">
                    <button type="button" aria-label="Remove passenger" onClick={() => setPassengers(Math.max(1, passengers - 1))}><Minus size={15} /></button>
                    <strong>{passengers}</strong>
                    <button type="button" aria-label="Add passenger" onClick={() => setPassengers(Math.min(30, passengers + 1))}><Plus size={15} /></button>
                  </div>
                </div>
              </div>

              <div className="cab-section-divider" />

              <div className="cab-subhead">
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <div>
                    <h2>2. Choose Cab Type</h2>
                    <p>Select the vehicle size and route fare type.</p>
                  </div>
                  <div className="trip-type-toggle" role="radiogroup" aria-label="Route fare type">
                    <button
                      type="button"
                      className={!isAirportTransfer ? 'active' : ''}
                      onClick={() => setIsAirportTransfer(false)}
                    >
                      Outstation (Per km)
                    </button>
                    <button
                      type="button"
                      className={isAirportTransfer ? 'active' : ''}
                      onClick={() => setIsAirportTransfer(true)}
                    >
                      City ↔ Airport
                    </button>
                  </div>
                </div>
              </div>

              {isAirportTransfer && (
                <div style={{ background: '#f4f8ff', border: '1px solid #d7e5fb', borderRadius: 12, padding: 12, marginBottom: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                    <div>
                      <strong style={{ fontSize: '0.86rem', color: '#0f2d5c', display: 'block' }}>City ↔ Airport Distance Slab</strong>
                      <small style={{ fontSize: '0.76rem', color: '#475569' }}>Airport → City pickup includes ₹{AIRPORT_PICKUP_EXTRA} extra</small>
                    </div>
                    <div className="trip-type-toggle" role="radiogroup" aria-label="Airport trip direction">
                      <button
                        type="button"
                        className={airportDirection === 'city_to_airport' ? 'active' : ''}
                        onClick={() => setAirportDirection('city_to_airport')}
                      >
                        City → Airport
                      </button>
                      <button
                        type="button"
                        className={airportDirection === 'airport_to_city' ? 'active' : ''}
                        onClick={() => setAirportDirection('airport_to_city')}
                      >
                        Airport → City (+₹{AIRPORT_PICKUP_EXTRA})
                      </button>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: 8 }}>
                    {AIRPORT_SLABS.map((slab) => (
                      <button
                        type="button"
                        key={slab.id}
                        onClick={() => setAirportSlab(slab.id)}
                        style={{
                          textAlign: 'left',
                          padding: '8px 10px',
                          borderRadius: 10,
                          border: airportSlab === slab.id ? '1.5px solid #0f56b3' : '1px solid #cbd5e1',
                          background: airportSlab === slab.id ? '#e7f0ff' : '#ffffff',
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ fontWeight: 700, fontSize: '0.82rem', color: '#0f172a' }}>{slab.label}</div>
                        <div style={{ fontWeight: 600, fontSize: '0.78rem', color: '#0f56b3' }}>{formatAirportSlabPrice(slab, isAirportToCity)}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="cab-fleet-grid">
                {CAB_FLEET.map((cab) => {
                  const isRoundTrip = tripType === 'Two Way'
                  const legs = isRoundTrip ? 2 : 1
                  let displayRate = cab.rate
                  let subRate = ''
                  if (cab.ratePerKm === null) {
                    displayRate = 'Contact Admin'
                  } else if (routeInfo) {
                    const oneWayKm = routeInfo.distanceKm
                    const billableKm = Math.round(oneWayKm * legs * 10) / 10
                    if (isAirportTransfer) {
                      const slab =
                        oneWayKm <= 15
                          ? AIRPORT_SLABS[0]
                          : oneWayKm <= 30
                            ? AIRPORT_SLABS[1]
                            : oneWayKm <= 50
                              ? AIRPORT_SLABS[2]
                              : AIRPORT_SLABS[3]
                      const extra = isAirportToCity ? AIRPORT_PICKUP_EXTRA : 0
                      const total =
                        slab.basePrice !== null
                          ? slab.basePrice * legs + extra
                          : Math.round(billableKm * cab.ratePerKm + extra)
                      displayRate = `₹${total.toLocaleString('en-IN')}`
                      subRate = `${billableKm} km`
                    } else {
                      const total = Math.round(billableKm * cab.ratePerKm)
                      displayRate = `₹${total.toLocaleString('en-IN')}`
                      subRate = cab.rate
                    }
                  } else if (isAirportTransfer) {
                    displayRate =
                      airportSlab !== '50_plus'
                        ? formatAirportSlabPrice(selectedSlab, isAirportToCity)
                        : isAirportToCity
                          ? `${cab.rate} + ₹${AIRPORT_PICKUP_EXTRA}`
                          : cab.rate
                  }
                  return (
                    <button
                      type="button"
                      key={cab.id}
                      className={`cab-fleet-option ${vehicleType === cab.id ? 'selected' : ''}`}
                      onClick={() => setVehicleType(cab.id)}
                    >
                      <div className="cab-fleet-top">
                        <Car size={18} />
                        <strong>{cab.label}</strong>
                        <em style={{ marginLeft: 'auto', fontStyle: 'normal', fontWeight: 700, fontSize: '0.8rem', color: '#0f56b3', background: '#e0edff', padding: '2px 8px', borderRadius: 999 }}>
                          {displayRate}
                        </em>
                      </div>
                      <span>{cab.seats}{subRate ? ` · ${subRate}` : ''}</span>
                      <small>{cab.note}</small>
                    </button>
                  )
                })}
              </div>

              <div className="cab-section-divider" />

              <div className="cab-subhead">
                <h2>3. Contact Details</h2>
                <p>Our travel desk will call you on this number to confirm the cab and fare.</p>
              </div>
              <div className="field-grid">
                <label className="full-field">Full name<input name="name" required placeholder="e.g. Vikram Nair" maxLength="100" /></label>
                <label>Email address<input name="email" type="email" required placeholder="you@example.com" maxLength="254" /></label>
                <label>Mobile number<div className="phone-input"><span>+91</span><input name="mobile" type="tel" required placeholder="98765 43210" maxLength="15" /></div></label>
              </div>
              <label className="full-field">Special notes <span className="optional-label">OPTIONAL</span><textarea name="notes" rows="3" placeholder="Flight/train number, extra stops, or luggage notes." maxLength="500" /></label>
              {error && <p className="form-error">{error}</p>}
              <button className="button button-dark cab-submit-btn" disabled={submitting}>
                {submitting ? 'Sending request…' : 'Request Cab Booking'} <ArrowRight size={17} />
              </button>
              <p className="no-payment"><ShieldCheck size={14} /> No advance payment required. Pay after confirmation.</p>
            </form>

            <aside className="cab-summary-card">
              <div className="cab-summary-head">
                <span className="summary-kicker">TRIP SUMMARY</span>
                <span className="cab-trip-badge">{tripType === 'Two Way' ? 'Round Trip' : 'One Way'}</span>
              </div>
              <div className="cab-summary-route">
                <div>
                  <small>PICKUP</small>
                  <strong>{fromPlace || 'Select pickup city / airport'}</strong>
                </div>
                <div className="cab-route-line" />
                <div>
                  <small>DROP</small>
                  <strong>{toPlace || 'Select drop location'}</strong>
                </div>
              </div>
              <div className="cab-summary-rows">
                <div><span>Pickup Date</span><strong>{travelDate ? new Date(`${travelDate}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Not selected'}</strong></div>
                <div><span>Pickup Time</span><strong>{formatPickupTime(pickupTime)}</strong></div>
                {tripType === 'Two Way' && (
                  <div><span>Return Date</span><strong>{returnDate ? new Date(`${returnDate}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Not selected'}</strong></div>
                )}
                <div><span>Cab Type</span><strong>{vehicleType}</strong></div>
                {isAirportTransfer && (
                  <div><span>Direction</span><strong>{isAirportToCity ? 'Airport → City (+₹450)' : 'City → Airport'}</strong></div>
                )}
                <div>
                  <span>Distance</span>
                  <strong>
                    {calcLoading
                      ? 'Calculating…'
                      : routeInfo
                        ? `${tripType === 'Two Way' ? (routeInfo.distanceKm * 2).toFixed(1) : routeInfo.distanceKm} km${routeInfo.approx ? ' (approx)' : ''}`
                        : '—'}
                  </strong>
                </div>
                {routeInfo && routeInfo.durationMin > 0 && (
                  <div><span>Est. Drive Time</span><strong>{formatDurationMin(routeInfo.durationMin * (tripType === 'Two Way' ? 2 : 1))}</strong></div>
                )}
                <div>
                  <span>Rate</span>
                  <strong>
                    {vehicleType === 'Tempo Traveller'
                      ? 'Contact Admin'
                      : isAirportTransfer && airportSlab !== '50_plus'
                        ? formatAirportSlabPrice(selectedSlab, isAirportToCity)
                        : selectedCab?.rate || 'On call'}
                  </strong>
                </div>
                <div><span>Travellers</span><strong>{passengers} {passengers === 1 ? 'person' : 'people'}</strong></div>
                <div><span>GPS Pin</span><strong style={{ color: pickupPinUrl ? '#0f6b43' : '#64748b' }}>{pickupPinUrl ? 'Attached ✓' : 'Not pinned'}</strong></div>
                {pickupLandmark.trim() && (
                  <div><span>Landmark</span><strong>{pickupLandmark.trim()}</strong></div>
                )}
              </div>
              <div className="cab-estimate-box">
                <div className="cab-estimate-top">
                  <span>ESTIMATED TOTAL FARE</span>
                  <button
                    type="button"
                    className="cab-estimate-refresh"
                    onClick={() => calculateRouteDistance(false)}
                    disabled={calcLoading}
                  >
                    {calcLoading ? 'Calculating…' : 'Recalculate'}
                  </button>
                </div>
                {(() => {
                  const discount = calcPromoDiscount(computedEstimate.amount, appliedOffer)
                  const hasDiscount = computedEstimate.amount !== null && discount > 0 && appliedOffer
                  const finalAmount = hasDiscount ? Math.max(0, computedEstimate.amount - discount) : computedEstimate.amount
                  return (
                    <>
                      <strong className="cab-estimate-amount">
                        {calcLoading
                          ? 'Calculating…'
                          : hasDiscount
                            ? `₹${finalAmount.toLocaleString('en-IN')}`
                            : computedEstimate.label}
                        {hasDiscount && (
                          <span style={{ marginLeft: 8, fontSize: 14, fontWeight: 600, color: '#64748b', textDecoration: 'line-through' }}>
                            {computedEstimate.label}
                          </span>
                        )}
                      </strong>
                      <small className="cab-estimate-breakdown">
                        {computedEstimate.breakdown}
                        {hasDiscount ? ` · Saved ₹${discount.toLocaleString('en-IN')} (${appliedOffer.code})` : ''}
                      </small>
                    </>
                  )
                })()}
                {calcError && <small className="cab-estimate-error">{calcError}</small>}
              </div>
              <div style={{ margin: '10px 0 6px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    type="text"
                    placeholder="Promo code (e.g. CAB10)"
                    value={promoInput}
                    onChange={(e) => {
                      setPromoInput(e.target.value.toUpperCase())
                      if (promoError) setPromoError('')
                    }}
                    maxLength={30}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      height: 36,
                      borderRadius: 8,
                      border: '1px solid #cbd5e1',
                      padding: '0 10px',
                      fontSize: 12.5,
                      fontWeight: 600,
                      letterSpacing: '0.04em',
                    }}
                  />
                  {appliedOffer ? (
                    <button
                      type="button"
                      className="action-btn action-reject"
                      style={{ height: 36, padding: '0 12px', borderRadius: 8 }}
                      onClick={() => {
                        setAppliedOffer(null)
                        setPromoInput('')
                      }}
                    >
                      Remove
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="action-btn action-confirm"
                      style={{ height: 36, padding: '0 14px', borderRadius: 8 }}
                      onClick={applyPromoCode}
                    >
                      Apply
                    </button>
                  )}
                </div>
                {promoError && <small style={{ fontSize: 11.5, color: '#b91c1c', fontWeight: 600 }}>{promoError}</small>}
                {appliedOffer && (
                  <small style={{ fontSize: 11.5, color: '#0f7a4c', fontWeight: 700 }}>
                    ✓ {appliedOffer.code} applied ({appliedOffer.badge})
                  </small>
                )}
              </div>
              <div className="cab-summary-perks">
                <span><Check size={14} /> Verified &amp; licensed driver</span>
                <span><Check size={14} /> Instant Booking ID on submit</span>
                <span><Check size={14} /> Direct callback from +91 87124 14494</span>
                <Link to="/policies" className="text-link" style={{ marginTop: 6 }}>View cab &amp; cancellation policies <ArrowRight size={13} /></Link>
              </div>
            </aside>
          </div>
        )}
      </section>
    </PublicLayout>
  )
}

function AdminLayout({ children, pendingCount, newTransfersCount, adminUser, onLogout }) {
  const [menu, setMenu] = useState(false)
  const [collapsed, setCollapsed] = useState(true)
  const location = useLocation()
  const isSuperAdmin = adminUser?.role === 'super_admin'
  const operationsNav = [
    ['/admin', 'Overview', Compass],
    ['/admin/bookings', 'Tour Bookings', CalendarDays],
    ['/admin/transfers', 'Cab Bookings', Car],
  ]
  const manageNav = [
    ...(isSuperAdmin
      ? [
          ['/admin/packages', 'Packages', Mountain],
          ['/admin/offers', 'Offers', Tag],
          ['/admin/agents', 'Agents', UserPlus],
        ]
      : []),
    ['/admin/customers', 'Customers', Users],
    ...(isSuperAdmin ? [['/admin/settings', 'Settings', SlidersHorizontal]] : []),
  ]
  const allNav = [...operationsNav, ...manageNav]
  const activeSection = allNav.find(([to], idx) => (idx === 0 ? location.pathname === '/admin' : location.pathname.startsWith(to)))?.[1] || 'Overview'
  return (
    <div className="admin-shell">
      <aside className={`admin-sidebar ${collapsed ? 'collapsed' : ''} ${menu ? 'sidebar-open' : ''}`}>
        <div className="admin-brand-row">
          <Brand />
          <button
            type="button"
            className="sidebar-collapse-btn"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand menu' : 'Collapse menu'}
            onClick={() => setCollapsed((c) => !c)}
          >
            {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
          </button>
          <button className="mobile-toggle" onClick={() => setMenu(false)}><X /></button>
        </div>
        <div className="workspace-label">OPERATIONS</div>
        <nav>
          {operationsNav.map(([to, label, Icon], i) => (
            <NavLink end={i === 0} to={to} key={to} title={label} className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}>
              <span className="admin-nav-icon"><Icon size={17} /></span>
              <span className="admin-nav-label">{label}</span>
              {label === 'Tour Bookings' && pendingCount > 0 && <b>{pendingCount}</b>}
              {label === 'Cab Bookings' && newTransfersCount > 0 && <b className="badge-alert">{newTransfersCount}</b>}
            </NavLink>
          ))}
        </nav>
        <div className="workspace-label" style={{ marginTop: 18 }}>MANAGEMENT</div>
        <nav>
          {manageNav.map(([to, label, Icon]) => (
            <NavLink to={to} key={to} title={label} className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}>
              <span className="admin-nav-icon"><Icon size={17} /></span>
              <span className="admin-nav-label">{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <Link to="/" className="sidebar-public-link" title="Public Website">
            <span className="admin-nav-label">Public Website</span>
            <ArrowUpRight size={14} />
          </Link>
          <div className="admin-user" title={`${adminUser?.username || ''} · ${isSuperAdmin ? 'Super Admin' : 'Agent'}`}>
            <span className="admin-avatar">SD</span>
            <div className="admin-user-info">
              <strong>{adminUser?.name || 'SDR Operations'}</strong>
              <small>{isSuperAdmin ? 'SUPER ADMIN' : 'AGENT'}</small>
            </div>
          </div>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <button className="mobile-toggle" onClick={() => setMenu(!menu)}><Menu /></button>
          <div className="admin-breadcrumb">Travel Desk <ChevronRight size={14} /><span>{activeSection}</span></div>
          <div className="admin-top-actions">
            {newTransfersCount > 0 && (
              <Link to="/admin/transfers" className="notif-pill">
                <Bell size={13} /> {newTransfersCount} new cab request{newTransfersCount === 1 ? '' : 's'}
              </Link>
            )}
            <span className="top-live"><i /> Desk Online</span>
            <Link to="/" className="view-site-link">Public Website <ArrowUpRight size={14} /></Link>
            <button type="button" className="logout-btn" onClick={onLogout} title="Sign out">
              <LogOut size={14} /> Sign Out
            </button>
            <span className="admin-avatar">SD</span>
          </div>
        </header>
        <main className="admin-content">{children}</main>
      </div>
    </div>
  )
}

function AdminDashboard({ bookings, packages, transfers, onUpdateStatus, isSuperAdmin }) {
  const pending = bookings.filter((b) => b.status === 'PENDING')
  const confirmed = bookings.filter((b) => b.status === 'CONFIRMED')
  const newTransfers = transfers.filter((t) => t.status === 'NEW')
  const totalTravellers = bookings.reduce((sum, b) => sum + b.adults + b.children, 0)

  return (
    <>
      <div className="admin-page-heading">
        <div>
          <span className="section-label">{new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())}</span>
          <h1>Operations Overview</h1>
          <p>Live tour bookings, cab requests, and upcoming departures.</p>
        </div>
        <div className="admin-head-actions">
          <Link to="/admin/bookings" className="admin-link">Tour Bookings</Link>
          {isSuperAdmin && (
            <Link to="/admin/packages" className="button button-dark"><Plus size={15} /> Add Tour</Link>
          )}
        </div>
      </div>
      {newTransfers.length > 0 && (
        <div className="admin-alert-banner">
          <div className="admin-alert-copy">
            <Bell size={18} />
            <div>
              <strong>{newTransfers.length} passenger transfer request{newTransfers.length === 1 ? '' : 's'} waiting for contact</strong>
              <span>Latest: {newTransfers[0].name} ({newTransfers[0].fromPlace} → {newTransfers[0].toPlace})</span>
            </div>
          </div>
          <Link to="/admin/transfers" className="button button-primary">Contact Passenger <ArrowRight size={15} /></Link>
        </div>
      )}
      <div className="stats-grid">
        <div className="stat-card"><span>TOUR BOOKINGS</span><strong>{bookings.length}</strong><small>{pending.length} pending review</small></div>
        <div className="stat-card"><span>CAB ALERTS</span><strong>{newTransfers.length}</strong><small>{transfers.length} total cab bookings</small></div>
        <div className="stat-card">
          <span>CONFIRMED TOURS</span>
          <strong>{confirmed.length}</strong>
          <small>{totalTravellers} total travellers</small>
          <div className="stat-progress"><i style={{ width: `${bookings.length ? Math.round((confirmed.length / bookings.length) * 100) : 0}%` }} /></div>
        </div>
        <div className="stat-card"><span>ACTIVE PACKAGES</span><strong>{packages.length}</strong><small>Published on website</small></div>
      </div>
      <div className="admin-dashboard-grid">
        <section className="admin-panel requests-panel">
          <div className="panel-heading">
            <div><h2>Recent Tour Requests</h2><p>Confirm or reject pending inquiries</p></div>
            <Link to="/admin/bookings">View all <ArrowRight size={14} /></Link>
          </div>
          <div className="request-list">
            {bookings.slice(0, 6).map((b) => (
              <div className="request-row" key={b.ref}>
                <span className="request-avatar">{b.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}</span>
                <div className="request-person"><strong>{b.name}</strong><span>{b.packageTitle}</span></div>
                <div className="request-date"><strong>{new Date(`${b.date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</strong><span>{b.adults + b.children} seats</span></div>
                <span className={`status-pill status-${b.status.toLowerCase()}`}>{b.status}</span>
                <div className="request-actions">
                  <a className="action-btn" href={`tel:+91${b.mobile}`} title={`Call ${b.name}`}><Phone size={13} /></a>
                  {b.status === 'PENDING' && (
                    <>
                      <button title="Confirm request" onClick={() => onUpdateStatus(b.ref, 'CONFIRMED')}><Check size={15} /></button>
                      <button title="Reject request" onClick={() => onUpdateStatus(b.ref, 'REJECTED')}><X size={15} /></button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="admin-panel departures-panel">
          <div className="panel-heading">
            <div>
              <h2>{isSuperAdmin ? 'Recent Cab Bookings' : 'My Assigned Rides'}</h2>
              <p>{isSuperAdmin ? 'Travellers needing pickup, driver dispatch & drop' : 'Your upcoming pickups with GPS pin & customer phone'}</p>
            </div>
            <Link to="/admin/transfers">{isSuperAdmin ? 'Manage' : 'View all'} <ArrowRight size={14} /></Link>
          </div>
          {transfers.length === 0 && (
            <div style={{ padding: '18px 20px', color: '#64748b', fontSize: '0.88rem' }}>
              {isSuperAdmin ? 'No cab bookings yet.' : 'No rides assigned to you yet.'}
            </div>
          )}
          {transfers.slice(0, 5).map((t) => {
            const parsed = parseTransferNotes(t.notes)
            return (
              <div className="departure-row" key={t.ref}>
                <div>
                  <strong>{t.fromPlace} → {t.toPlace}</strong>
                  <span>
                    {t.name} · +91 {t.mobile} · {t.passengers} seats · {t.vehicleType}
                    {parsed.pickupTime ? ` · ${parsed.pickupTime}` : ''}
                    {isSuperAdmin && t.assignedAgentName ? ` · Driver: ${t.assignedAgentName}` : ''}
                  </span>
                </div>
                {parsed.gpsUrl && (
                  <a className="action-btn" href={parsed.gpsUrl} target="_blank" rel="noreferrer" title="Open GPS pin in Google Maps"><MapPin size={13} /></a>
                )}
                <a className="action-btn" href={`tel:+91${t.mobile}`} title={`Call ${t.name}`}><Phone size={13} /></a>
                <span className={`status-pill status-${t.status.toLowerCase()}`}>{t.status}</span>
              </div>
            )
          })}
        </section>
      </div>
    </>
  )
}

function buildTourWhatsAppUrl(b) {
  const digits = String(b.mobile || '').replace(/\D/g, '').slice(-10)
  if (!digits) return ''
  const lines = [
    `Hello ${b.name},`,
    `This is regarding your SDR Tours & Travels tour booking *${b.ref}*.`,
    `Package: ${b.packageTitle}`,
    `Departure: ${b.date}`,
    `Travellers: ${b.adults} adult(s)${b.children > 0 ? `, ${b.children} child(ren)` : ''}`,
    `Status: ${b.status}`,
    b.notes ? `Details: ${b.notes}` : '',
    `Helpdesk: +91 87124 14494`,
  ].filter(Boolean)
  return `https://wa.me/91${digits}?text=${encodeURIComponent(lines.join('\n'))}`
}

function openTourReceiptWindow(b) {
  const rows = [
    ['Booking Reference', b.ref],
    ['Status', b.status],
    ['Customer Name', b.name],
    ['Mobile', `+91 ${b.mobile}`],
    ['Email', b.email],
    ['Tour Package', b.packageTitle],
    ['Departure Date', b.date],
    ['Travellers', `${b.adults} Adult(s)${b.children > 0 ? `, ${b.children} Child(ren)` : ''}`],
    ['Details / Notes', b.notes || '—'],
  ]
  const rowsHtml = rows
    .map(([k, v]) => `<tr><td class="k">${escHtml(k)}</td><td class="v">${escHtml(v)}</td></tr>`)
    .join('')
  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Tour Receipt ${escHtml(b.ref)} — SDR Tours & Travels</title>
  <style>
    body{font-family:Arial,Helvetica,sans-serif;background:#f3f6fb;margin:0;padding:24px;color:#0f172a}
    .card{max-width:680px;margin:0 auto;background:#fff;border:1px solid #dbe5f2;border-radius:12px;overflow:hidden}
    .head{background:linear-gradient(120deg,#072452,#0f4ea3);color:#fff;padding:22px 26px;display:flex;justify-content:space-between;align-items:center}
    .head h1{margin:0;font-size:20px}
    .head p{margin:4px 0 0;font-size:12px;opacity:.85}
    .ref{text-align:right;font-size:12px}
    .ref strong{display:block;font-size:16px;letter-spacing:.04em}
    table{width:100%;border-collapse:collapse}
    td{padding:10px 26px;border-bottom:1px solid #e6edf5;font-size:13px}
    td.k{color:#64748b;width:36%}
    td.v{font-weight:600;color:#0f172a}
    .foot{padding:16px 26px;background:#f8fafd;font-size:12px;color:#475569;display:flex;justify-content:space-between;align-items:center}
    .print-btn{padding:8px 14px;border:0;border-radius:8px;background:#0f4ea3;color:#fff;font-weight:700;cursor:pointer}
    @media print{body{background:#fff;padding:0}.card{border:0}.print-btn{display:none}}
  </style>
</head>
<body>
  <div class="card">
    <div class="head">
      <div><h1>SDR Tours and Travels</h1><p>Tour Booking Receipt · All Over India</p></div>
      <div class="ref">BOOKING ID<strong>${escHtml(b.ref)}</strong></div>
    </div>
    <table>${rowsHtml}</table>
    <div class="foot">
      <span>Helpdesk: <strong>+91 87124 14494</strong> · sdrtravels.official@gmail.com</span>
      <button class="print-btn" onclick="window.print()">Print / Save PDF</button>
    </div>
  </div>
</body>
</html>`
  const win = window.open('', '_blank', 'width=760,height=820')
  if (!win) {
    showToast('Please allow pop-ups to download the receipt')
    return
  }
  win.document.open()
  win.document.write(html)
  win.document.close()
}

function AdminBookings({ bookings, onUpdateStatus }) {
  const [filter, setFilter] = useState('ALL')
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()
  const visible = bookings.filter((r) => {
    const statusOk = filter === 'ALL' || r.status === filter
    const searchOk = !needle || `${r.name} ${r.email} ${r.mobile} ${r.packageTitle} ${r.ref}`.toLowerCase().includes(needle)
    return statusOk && searchOk
  })
  return (
    <>
      <div className="admin-page-heading">
        <div>
          <span className="section-label">Bookings</span>
          <h1>Booking Requests</h1>
          <p>Manage incoming customer requests, contact travellers, and export records.</p>
        </div>
        <button
          className="button button-dark"
          onClick={() => {
            const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
            const csv = [
              'Reference,Name,Mobile,Email,Package,Date,Adults,Children,Status,Notes',
              ...visible.map((r) => [r.ref, r.name, r.mobile, r.email, r.packageTitle, r.date, r.adults, r.children, r.status, r.notes || ''].map(esc).join(',')),
            ].join('\n')
            const a = document.createElement('a')
            const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
            a.href = url
            a.download = `sdr-tours-bookings-${new Date().toISOString().slice(0, 10)}.csv`
            a.click()
            URL.revokeObjectURL(url)
            showToast(`Exported ${visible.length} tour booking(s)`)
          }}
        >
          <Download size={15} /> Export CSV
        </button>
      </div>
      <div className="admin-panel table-panel">
        <div className="table-toolbar">
          <div className="admin-tabs">
            {['ALL', 'PENDING', 'CONFIRMED', 'REJECTED'].map((v) => (
              <button className={filter === v ? 'selected' : ''} onClick={() => setFilter(v)} key={v}>
                {v === 'ALL' ? 'All' : v[0] + v.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
          <div className="table-toolbar-right">
            <label className="table-search">
              <Search size={14} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search traveller, package, ref…" />
            </label>
            <span className="filter-toggle"><Filter size={14} /> {visible.length} shown</span>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>TRAVELLER</th><th>PACKAGE</th><th>DEPARTURE</th><th>TRAVELLERS</th><th>STATUS</th><th>BOOKING ID</th><th>ACTIONS</th></tr></thead>
            <tbody>
              {visible.map((b) => (
                <tr key={b.ref}>
                  <td>
                    <div className="traveller-cell">
                      <span className="request-avatar">{b.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}</span>
                      <div>
                        <strong>{b.name}</strong>
                        <small>{b.email} · +91 {b.mobile}</small>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="package-cell-title">{b.packageTitle}</span>
                    {b.notes && (
                      <small style={{ display: 'block', color: '#475569', fontSize: 11.5, marginTop: 2, maxWidth: 260, whiteSpace: 'normal' }}>
                        {b.notes}
                      </small>
                    )}
                  </td>
                  <td>{new Date(`${b.date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                  <td>
                    <span className="pax-cell">
                      {b.adults} Adult{b.adults === 1 ? '' : 's'}
                      {b.children > 0 ? ` · ${b.children} Child${b.children === 1 ? '' : 'ren'}` : ''}
                    </span>
                  </td>
                  <td><span className={`status-pill status-${b.status.toLowerCase()}`}>{b.status}</span></td>
                  <td><span className="ref-badge">{b.ref}</span></td>
                  <td>
                    <span className="table-actions">
                      {b.status === 'PENDING' && (
                        <>
                          <button className="action-btn action-confirm" title="Confirm booking" onClick={() => onUpdateStatus(b.ref, 'CONFIRMED')}><Check size={14} /> Confirm</button>
                          <button className="action-btn action-reject" title="Reject booking" onClick={() => onUpdateStatus(b.ref, 'REJECTED')}><X size={14} /></button>
                        </>
                      )}
                      <a className="action-btn" href={`tel:+91${b.mobile}`} title={`Call ${b.name}`}><Phone size={13} /></a>
                      <a className="action-btn" href={buildTourWhatsAppUrl(b)} target="_blank" rel="noreferrer" title="Send WhatsApp update" style={{ color: '#15803d' }}><MessageCircle size={13} /></a>
                      <button className="action-btn" title="Download / Print receipt" onClick={() => openTourReceiptWindow(b)}><Download size={13} /> Receipt</button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {visible.length === 0 && <div className="table-empty">No booking requests match this filter.</div>}
        <div className="table-bottom">Showing {visible.length} of {bookings.length} requests</div>
      </div>
    </>
  )
}

function AdminPlaceholder({ title, desc }) {
  return (
    <>
      <div className="admin-page-heading">
        <div><span className="section-label">Trip Desk</span><h1>{title}</h1><p>{desc}</p></div>
      </div>
      <div className="admin-panel coming-panel">
        <h2>Section in development</h2>
        <p>Use the Bookings tab to review, confirm, reject, and export incoming tour requests.</p>
        <Link to="/admin/bookings" className="button button-dark">Go to Bookings <ArrowRight size={16} /></Link>
      </div>
    </>
  )
}

function AdminPackages({ packages, onPackageCreated, onPackageUpdated, onPackageDeleted }) {
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [imageUrl, setImageUrl] = useState('')
  const [galleryUrl, setGalleryUrl] = useState('')
  const [uploadingField, setUploadingField] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const openCreate = () => {
    setEditing(null)
    setImageUrl('')
    setGalleryUrl('')
    setError('')
    setShowForm(true)
  }

  const openEdit = (pkg) => {
    setEditing(pkg)
    setImageUrl(pkg.image || '')
    setGalleryUrl(pkg.galleryImage || '')
    setError('')
    setShowForm(true)
  }

  const handleFileUpload = async (e, field) => {
    const file = e.target.files?.[0]
    if (!file) return
    setError('')
    setUploadingField(field)
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result || ''))
        reader.onerror = () => reject(new Error('Could not read file'))
        reader.readAsDataURL(file)
      })
      const res = await api.uploadPackageImage(file.name, dataUrl)
      if (field === 'image') setImageUrl(res.url)
      else setGalleryUrl(res.url)
    } catch (err) {
      setError(err.message)
    } finally {
      setUploadingField('')
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    const data = new FormData(e.currentTarget)
    const days = Number(data.get('days') || 5)
    const rawDates = String(data.get('dates') || '').split(',').map((s) => s.trim()).filter(Boolean)
    const rawHighlights = String(data.get('highlights') || '').split('\n').map((s) => s.trim()).filter(Boolean)
    const payload = {
      title: String(data.get('title') || '').trim(),
      place: String(data.get('place') || '').trim(),
      region: String(data.get('region') || '').trim(),
      category: String(data.get('category') || 'Domestic'),
      days,
      duration: `${days} days · ${Math.max(days - 1, 0)} nights`,
      price: Number(data.get('price') || 15000),
      group: String(data.get('group') || '6–12').trim(),
      image: imageUrl.trim() || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1100&q=85',
      galleryImage: galleryUrl.trim() || null,
      tag: String(data.get('tag') || '').trim() || null,
      featured: Boolean(data.get('featured')),
      dates: rawDates.length ? rawDates : ['2027-03-15'],
      description: String(data.get('description') || '').trim(),
      highlights: rawHighlights,
    }
    setSaving(true)
    try {
      if (editing) {
        const updated = await api.updatePackage(editing.id, payload)
        onPackageUpdated(updated)
      } else {
        const created = await api.createPackage(payload)
        onPackageCreated(created)
      }
      setShowForm(false)
      setEditing(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="admin-page-heading">
        <div>
          <span className="section-label">Tour Catalog</span>
          <h1>Tour Packages</h1>
          <p>Add new tours, edit photos and details, or remove inactive packages.</p>
        </div>
        <button className="button button-dark" onClick={() => (showForm ? setShowForm(false) : openCreate())}>
          {showForm ? <><X size={15} /> Close Form</> : <><Plus size={15} /> Add Tour Package</>}
        </button>
      </div>

      {showForm && (
        <form key={editing ? editing.id : 'new'} className="admin-panel admin-tour-form" onSubmit={submit}>
          <h2>{editing ? `Edit: ${editing.title}` : 'New Tour Package'}</h2>
          <div className="field-grid">
            <label>Tour title<input name="title" required defaultValue={editing?.title || ''} placeholder="e.g. Kashmir Great Lakes Trek" /></label>
            <label>Destination / Place<input name="place" required defaultValue={editing?.place || ''} placeholder="e.g. Sonamarg, Jammu & Kashmir" /></label>
            <label>Region<input name="region" required defaultValue={editing?.region || ''} placeholder="e.g. Himalayas" /></label>
            <label>Category
              <select name="category" defaultValue={editing?.category || 'Domestic'}>
                <option value="Domestic">Domestic</option>
                <option value="International">International</option>
              </select>
            </label>
            <label>Days<input name="days" type="number" min="1" max="60" defaultValue={editing?.days || 6} required /></label>
            <label>Price per person (₹)<input name="price" type="number" min="500" defaultValue={editing?.price || 22500} required /></label>
            <label>Group size<input name="group" defaultValue={editing?.group || '6–12'} required /></label>
            <label>Tag (optional)<input name="tag" defaultValue={editing?.tag || ''} placeholder="e.g. New route" /></label>
            <label className="full-field">Departure dates (comma-separated YYYY-MM-DD)<input name="dates" defaultValue={editing?.dates?.join(', ') || '2027-04-15, 2027-05-20'} required /></label>

            <div className="photo-field">
              <label>Cover photo URL
                <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://... or upload a photo" />
              </label>
              <label className="upload-btn">
                <Upload size={14} /> {uploadingField === 'image' ? 'Uploading…' : 'Upload Cover'}
                <input type="file" accept="image/*" hidden onChange={(e) => handleFileUpload(e, 'image')} />
              </label>
              {imageUrl && <img className="photo-preview" src={imageUrl} alt="Cover preview" />}
            </div>

            <div className="photo-field">
              <label>Second gallery photo URL (optional)
                <input value={galleryUrl} onChange={(e) => setGalleryUrl(e.target.value)} placeholder="https://... or upload a photo" />
              </label>
              <label className="upload-btn">
                <Upload size={14} /> {uploadingField === 'gallery' ? 'Uploading…' : 'Upload Gallery'}
                <input type="file" accept="image/*" hidden onChange={(e) => handleFileUpload(e, 'gallery')} />
              </label>
              {galleryUrl && <img className="photo-preview" src={galleryUrl} alt="Gallery preview" />}
            </div>

            <label className="full-field">Description<textarea name="description" rows="3" required defaultValue={editing?.description || ''} placeholder="Describe the route, stays, and pace..." /></label>
            <label className="full-field">Highlights (one per line, optional)<textarea name="highlights" rows="3" defaultValue={editing?.highlights?.join('\n') || ''} placeholder="Alpine lakes&#10;Local Kashmiri homestay" /></label>
          </div>
          <label className="privacy-check">
            <input type="checkbox" name="featured" defaultChecked={Boolean(editing?.featured)} />
            <span>Feature this tour on the homepage</span>
          </label>
          {error && <p className="form-error">{error}</p>}
          <button className="button button-dark" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save Changes' : 'Publish Tour Package'}</button>
        </form>
      )}

      <div className="admin-panel table-panel">
        <div className="table-wrap">
          <table>
            <thead><tr><th>TOUR PACKAGE</th><th>REGION</th><th>DURATION</th><th>PRICE</th><th>NEXT DATE</th><th>STATUS</th><th>ACTIONS</th></tr></thead>
            <tbody>
              {packages.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="traveller-cell">
                      <img className="pkg-thumb" src={p.image} alt="" />
                      <div><strong>{p.title}</strong><small>{p.place}</small></div>
                    </div>
                  </td>
                  <td>{p.region}</td>
                  <td>{p.duration}</td>
                  <td>₹{formatPrice(p.price)}</td>
                  <td>{p.dates?.[0] || '—'}</td>
                  <td>{p.featured ? <span className="status-pill status-confirmed">FEATURED</span> : <span className="status-pill status-pending">STANDARD</span>}</td>
                  <td>
                    <span className="table-actions">
                      <button className="action-btn" title="Edit tour & photos" onClick={() => openEdit(p)}><Pencil size={13} /> Edit</button>
                      <Link title="View on website" to={`/packages/${p.slug}`}><ArrowUpRight size={15} /></Link>
                      <button className="action-btn action-reject" title="Delete tour" onClick={() => onPackageDeleted(p.id)}><Trash2 size={14} /></button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

function parseTransferNotes(notes = '') {
  const result = { pickupTime: '', fare: '', distance: '', landmark: '', gpsUrl: '', other: [] }
  String(notes || '').split('|').map((s) => s.trim()).filter(Boolean).forEach((part) => {
    if (/^Pickup Time:/i.test(part)) result.pickupTime = part.replace(/^Pickup Time:\s*/i, '')
    else if (/^Pickup GPS:/i.test(part)) result.gpsUrl = part.replace(/^Pickup GPS:\s*/i, '')
    else if (/^Landmark:/i.test(part)) result.landmark = part.replace(/^Landmark:\s*/i, '')
    else if (/^Distance:/i.test(part)) result.distance = part.replace(/^Distance:\s*/i, '')
    else if (/^(Est\. Fare|Airport Transfer|Rate):/i.test(part)) result.fare = part
    else result.other.push(part)
  })
  return result
}

function escHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function openCabReceiptWindow(t, parsed) {
  const vehicleInfo = [t.assignedVehicleName || t.vehicleType, t.assignedVehicleNumber].filter(Boolean).join(' · ')
  const rows = [
    ['Booking ID', t.ref],
    ['Status', t.status === 'ON_TRIP' ? 'ON TRIP' : t.status],
    ['Customer Name', t.name],
    ['Mobile', t.mobile && t.mobile !== 'Hidden' ? `+91 ${t.mobile}` : '—'],
    ['Email', t.email && t.email !== 'hidden@sdrtravels.shop' ? t.email : '—'],
    ['Pickup Location', t.fromPlace + (parsed.landmark ? ` (${parsed.landmark})` : '')],
    ['Drop Location', t.toPlace],
    ['Trip Type', t.tripType],
    ['Date & Time', `${t.travelDate}${parsed.pickupTime ? ` · ${parsed.pickupTime}` : ''}`],
    ['Vehicle & Seats', `${vehicleInfo} (${t.passengers} pax)`],
    ['Assigned Driver', t.assignedAgentName || 'To be assigned'],
    ['Distance', parsed.distance || '—'],
    ['Fare / Estimate', parsed.fare || 'As per confirmed quote'],
  ]
  const rowsHtml = rows
    .map(([k, v]) => `<tr><td class="k">${escHtml(k)}</td><td class="v">${escHtml(v)}</td></tr>`)
    .join('')
  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Receipt ${escHtml(t.ref)} — SDR Tours & Travels</title>
  <style>
    body{font-family:Arial,Helvetica,sans-serif;background:#f3f6fb;margin:0;padding:24px;color:#0f172a}
    .card{max-width:680px;margin:0 auto;background:#fff;border:1px solid #dbe5f2;border-radius:12px;overflow:hidden}
    .head{background:linear-gradient(120deg,#072452,#0f4ea3);color:#fff;padding:22px 26px;display:flex;justify-content:space-between;align-items:center}
    .head h1{margin:0;font-size:20px}
    .head p{margin:4px 0 0;font-size:12px;opacity:.85}
    .ref{text-align:right;font-size:12px}
    .ref strong{display:block;font-size:16px;letter-spacing:.04em}
    table{width:100%;border-collapse:collapse}
    td{padding:10px 26px;border-bottom:1px solid #e6edf5;font-size:13px}
    td.k{color:#64748b;width:36%}
    td.v{font-weight:600;color:#0f172a}
    .foot{padding:16px 26px;background:#f8fafd;font-size:12px;color:#475569;display:flex;justify-content:space-between;align-items:center}
    .print-btn{padding:8px 14px;border:0;border-radius:8px;background:#0f4ea3;color:#fff;font-weight:700;cursor:pointer}
    @media print{body{background:#fff;padding:0}.card{border:0}.print-btn{display:none}}
  </style>
</head>
<body>
  <div class="card">
    <div class="head">
      <div><h1>SDR Tours and Travels</h1><p>Cab Booking Receipt · All Over India</p></div>
      <div class="ref">BOOKING ID<strong>${escHtml(t.ref)}</strong></div>
    </div>
    <table>${rowsHtml}</table>
    <div class="foot">
      <span>Helpdesk: <strong>+91 87124 14494</strong> · sdrtravels.info@gmail.com</span>
      <button class="print-btn" onclick="window.print()">Print / Save PDF</button>
    </div>
  </div>
</body>
</html>`
  const win = window.open('', '_blank', 'width=760,height=820')
  if (!win) {
    showToast('Please allow pop-ups to download the receipt')
    return
  }
  win.document.open()
  win.document.write(html)
  win.document.close()
}

function buildCabWhatsAppUrl(t, parsed) {
  const digits = String(t.mobile || '').replace(/\D/g, '').slice(-10)
  if (!digits) return ''
  const vehicleInfo = [t.assignedVehicleName || t.vehicleType, t.assignedVehicleNumber].filter(Boolean).join(' · ')
  const lines = [
    `Hello ${t.name},`,
    `This is regarding your SDR Tours & Travels cab booking *${t.ref}*.`,
    `Pickup: ${t.fromPlace}${parsed.landmark ? ` (${parsed.landmark})` : ''}`,
    `Drop: ${t.toPlace}`,
    `Date: ${t.travelDate}${parsed.pickupTime ? ` at ${parsed.pickupTime}` : ''}`,
    `Vehicle: ${vehicleInfo}`,
    parsed.fare ? parsed.fare : '',
    t.assignedAgentName ? `Driver: ${t.assignedAgentName}` : '',
    parsed.gpsUrl ? `Pickup Pin: ${parsed.gpsUrl}` : '',
    `Helpdesk: +91 87124 14494`,
  ].filter(Boolean)
  return `https://wa.me/91${digits}?text=${encodeURIComponent(lines.join('\n'))}`
}

function AdminTransfers({
  transfers,
  onUpdateTransferStatus,
  agents = [],
  isSuperAdmin = false,
  onAssignTransfer,
  currentAgentId = null,
  onAcceptTransfer,
  onStartTransfer,
}) {
  const [filter, setFilter] = useState('ALL')
  const [query, setQuery] = useState('')
  const [assigningRef, setAssigningRef] = useState('')
  const [acceptingRef, setAcceptingRef] = useState('')
  const [otpInputs, setOtpInputs] = useState({})
  const [startingRef, setStartingRef] = useState('')
  const needle = query.trim().toLowerCase()
  const activeAgents = agents.filter((a) => a.active)
  const visible = transfers.filter((t) => {
    const isAvailable = !t.assignedAgentId && (t.status === 'NEW' || t.status === 'CONTACTED')
    const isMine = !isSuperAdmin && t.assignedAgentId !== null && t.assignedAgentId === currentAgentId
    const statusOk = isSuperAdmin
      ? filter === 'ALL' || t.status === filter
      : filter === 'ALL'
        ? true
        : filter === 'AVAILABLE'
          ? isAvailable
          : filter === 'MINE'
            ? isMine
            : t.status === filter
    const searchOk = !needle || `${t.name} ${t.mobile} ${t.fromPlace} ${t.toPlace} ${t.ref} ${t.assignedAgentName || ''}`.toLowerCase().includes(needle)
    return statusOk && searchOk
  })

  const handleAssign = async (ref, rawVal) => {
    if (!onAssignTransfer) return
    setAssigningRef(ref)
    try {
      await onAssignTransfer(ref, rawVal ? Number(rawVal) : null)
    } finally {
      setAssigningRef('')
    }
  }

  const handleAccept = async (ref) => {
    if (!onAcceptTransfer) return
    setAcceptingRef(ref)
    try {
      await onAcceptTransfer(ref)
    } finally {
      setAcceptingRef('')
    }
  }

  const handleStart = async (ref) => {
    if (!onStartTransfer) return
    const code = String(otpInputs[ref] || '').trim()
    if (code.length < 4) {
      showToast('Enter the 4-digit Pickup OTP from the customer')
      return
    }
    setStartingRef(ref)
    try {
      const ok = await onStartTransfer(ref, code)
      if (ok) setOtpInputs((prev) => ({ ...prev, [ref]: '' }))
    } finally {
      setStartingRef('')
    }
  }

  const extractFareAmount = (fareText = '') => {
    const m = String(fareText || '').replace(/,/g, '').match(/₹\s*(\d+(?:\.\d+)?)/)
    return m ? Math.round(Number(m[1])) : 0
  }

  const exportTransfersCsv = () => {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const headers = [
      'Ref', 'Customer', 'Mobile', 'Email', 'Pickup', 'Drop', 'Trip Type',
      'Date', 'Pickup Time', 'Vehicle', 'Passengers', 'Distance', 'Fare', 'Driver', 'Status', 'Created At',
    ]
    const lines = [headers.join(',')]
    visible.forEach((t) => {
      const p = parseTransferNotes(t.notes)
      lines.push([
        t.ref, t.name, t.mobile, t.email, t.fromPlace, t.toPlace, t.tripType,
        t.travelDate, p.pickupTime, t.vehicleType, t.passengers, p.distance,
        p.fare, t.assignedAgentName || 'Unassigned', t.status, t.createdAt,
      ].map(esc).join(','))
    })
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `sdr-cab-bookings-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    showToast(`Exported ${visible.length} cab booking(s) to CSV`)
  }

  const summaryRows = isSuperAdmin
    ? transfers
    : transfers.filter((t) => t.assignedAgentId !== null && t.assignedAgentId === currentAgentId)
  const completedRows = summaryRows.filter((t) => t.status === 'COMPLETED')
  const onTripRows = summaryRows.filter((t) => t.status === 'ON_TRIP')
  const completedRevenue = completedRows.reduce((sum, t) => sum + extractFareAmount(parseTransferNotes(t.notes).fare), 0)
  const driverTotals = isSuperAdmin
    ? Object.values(
        completedRows.reduce((acc, t) => {
          const key = t.assignedAgentName || 'Unassigned'
          if (!acc[key]) acc[key] = { name: key, rides: 0, amount: 0 }
          acc[key].rides += 1
          acc[key].amount += extractFareAmount(parseTransferNotes(t.notes).fare)
          return acc
        }, {})
      )
    : []

  return (
    <>
      <div className="admin-page-heading">
        <div>
          <span className="section-label">{isSuperAdmin ? 'Cab Dispatch & Bookings' : 'Driver Portal'}</span>
          <h1>{isSuperAdmin ? 'Cab Booking Requests' : 'Available & Assigned Rides'}</h1>
          <p>
            {isSuperAdmin
              ? 'Review pickup GPS pins, assign drivers, and track trip status.'
              : 'Accept available cab rides first-come-first-served. Rides taken by another agent are marked automatically.'}
          </p>
        </div>
        {isSuperAdmin && (
          <button className="button button-dark" onClick={exportTransfersCsv} disabled={visible.length === 0}>
            <Download size={15} /> Export CSV
          </button>
        )}
      </div>

      <div className="stats-grid" style={{ marginBottom: 14 }}>
        <div className="stat-card"><span>{isSuperAdmin ? 'TOTAL RIDES' : 'MY RIDES'}</span><strong>{summaryRows.length}</strong><small>{isSuperAdmin ? 'All cab requests' : 'Accepted / assigned'}</small></div>
        <div className="stat-card"><span>ON TRIP</span><strong>{onTripRows.length}</strong><small>OTP verified active</small></div>
        <div className="stat-card"><span>COMPLETED</span><strong>{completedRows.length}</strong><small>Finished trips</small></div>
        <div className="stat-card"><span>EST. REVENUE</span><strong>₹{formatPrice(completedRevenue)}</strong><small>From completed rides</small></div>
      </div>

      {isSuperAdmin && driverTotals.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
          {driverTotals.map((d) => (
            <span
              key={d.name}
              style={{
                padding: '6px 12px',
                borderRadius: 999,
                background: '#eef5ff',
                border: '1px solid #c5daf8',
                fontSize: 12,
                fontWeight: 700,
                color: '#072452',
              }}
            >
              {d.name}: {d.rides} completed · ₹{formatPrice(d.amount)}
            </span>
          ))}
        </div>
      )}
      <div className="admin-panel table-panel">
        <div className="table-toolbar">
          <div className="admin-tabs">
            {(isSuperAdmin
              ? ['ALL', 'NEW', 'CONTACTED', 'CONFIRMED', 'ON_TRIP', 'COMPLETED', 'CANCELLED']
              : ['ALL', 'AVAILABLE', 'MINE', 'ON_TRIP', 'COMPLETED']
            ).map((v) => (
              <button className={filter === v ? 'selected' : ''} onClick={() => setFilter(v)} key={v}>
                {v === 'ALL' ? 'All' : v === 'MINE' ? 'My Rides' : v === 'ON_TRIP' ? 'On Trip' : v[0] + v.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
          <div className="table-toolbar-right">
            <label className="table-search">
              <Search size={14} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search passenger, route, driver, ref…" />
            </label>
            <span className="filter-toggle"><Filter size={14} /> {visible.length} shown</span>
          </div>
        </div>
        <div className="table-wrap">
          <table className="transfers-table">
            <thead>
              <tr>
                <th>TRAVELLER &amp; CONTACT</th>
                <th>ROUTE &amp; PICKUP PIN</th>
                <th>DATE &amp; TIME</th>
                <th>CAB &amp; FARE</th>
                {isSuperAdmin && <th>DRIVER</th>}
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((t) => {
                const parsed = parseTransferNotes(t.notes)
                const isAvailable = !t.assignedAgentId && (t.status === 'NEW' || t.status === 'CONTACTED')
                const isTakenByOther =
                  !isSuperAdmin && t.assignedAgentId !== null && t.assignedAgentId !== currentAgentId
                const isMine =
                  !isSuperAdmin && t.assignedAgentId !== null && t.assignedAgentId === currentAgentId
                return (
                  <tr key={t.ref} style={isTakenByOther ? { opacity: 0.72 } : undefined}>
                    <td className="transfers-traveller-cell">
                      <div className="traveller-cell">
                        <span className="request-avatar">{t.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}</span>
                        <div>
                          <strong>{t.name}</strong>
                          <small><span className="ref-badge">{t.ref}</span></small>
                          {!isTakenByOther && !isAvailable && (
                            <div className="transfers-inline-contact">
                              <a href={`tel:+91${t.mobile}`} title={`Call ${t.mobile}`}><Phone size={12} /> {t.mobile}</a>
                              <a href={buildCabWhatsAppUrl(t, parsed)} target="_blank" rel="noreferrer" title="Send WhatsApp update" style={{ color: '#15803d' }}><MessageCircle size={12} /></a>
                              <a href={`mailto:${t.email}`} title={`Email ${t.email}`}><Mail size={12} /></a>
                            </div>
                          )}
                          {isSuperAdmin && isAvailable && (
                            <div className="transfers-inline-contact">
                              <a href={`tel:+91${t.mobile}`} title={`Call ${t.mobile}`}><Phone size={12} /> {t.mobile}</a>
                              <a href={buildCabWhatsAppUrl(t, parsed)} target="_blank" rel="noreferrer" title="Send WhatsApp update" style={{ color: '#15803d' }}><MessageCircle size={12} /></a>
                              <a href={`mailto:${t.email}`} title={`Email ${t.email}`}><Mail size={12} /></a>
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="transfers-route-cell">
                      <strong>{t.fromPlace}</strong>
                      <small className="transfers-drop">→ {t.toPlace}</small>
                      {parsed.landmark && (
                        <small className="transfers-meta">Landmark: {parsed.landmark}</small>
                      )}
                      {parsed.gpsUrl && !isTakenByOther && (
                        <a href={parsed.gpsUrl} target="_blank" rel="noreferrer" className="cab-driver-map-btn">
                          <MapPin size={12} /> {isSuperAdmin ? 'Open GPS Pin' : 'Navigate in Maps'} <ArrowUpRight size={12} />
                        </a>
                      )}
                      {parsed.other.length > 0 && (
                        <small className="transfers-meta">{parsed.other.join(' · ')}</small>
                      )}
                    </td>
                    <td className="transfers-date-cell">
                      <strong>{new Date(`${t.travelDate}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</strong>
                      {parsed.pickupTime && (
                        <small className="transfers-time">{parsed.pickupTime}</small>
                      )}
                      <small className="transfers-meta">
                        {t.tripType}{t.returnDate ? ` · Return ${new Date(`${t.returnDate}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}` : ''}
                      </small>
                    </td>
                    <td className="transfers-fare-cell">
                      <strong>{t.vehicleType}</strong>
                      <small className="transfers-meta">{t.passengers} pax{parsed.distance ? ` · ${parsed.distance}` : ''}</small>
                      {parsed.fare ? (
                        <small className="transfers-fare-badge">{parsed.fare}</small>
                      ) : (
                        <small className="transfers-fare-badge">
                          {CAB_FLEET.find((c) => c.id === t.vehicleType)?.rate || 'Rate on call'}
                        </small>
                      )}
                    </td>
                    {isSuperAdmin && (
                      <td className="transfers-driver-cell">
                        <div className="driver-assign-cell">
                          <select
                            className="driver-assign-select"
                            value={t.assignedAgentId || ''}
                            disabled={assigningRef === t.ref}
                            onChange={(e) => handleAssign(t.ref, e.target.value)}
                          >
                            <option value="">Unassigned</option>
                            {activeAgents.map((a) => (
                              <option key={a.id} value={a.id}>
                                {a.name}{a.vehicleNumber ? ` (${a.vehicleNumber})` : ''}
                              </option>
                            ))}
                          </select>
                          {t.assignedAgentName && (
                            <small>
                              {[t.assignedVehicleName, t.assignedVehicleNumber].filter(Boolean).join(' · ') || 'Driver assigned'}
                            </small>
                          )}
                        </div>
                      </td>
                    )}
                    <td>
                      {isTakenByOther ? (
                        <span className="status-pill status-cancelled">TAKEN</span>
                      ) : !isSuperAdmin && isAvailable ? (
                        <span className="status-pill status-pending">AVAILABLE</span>
                      ) : (
                        <span className={`status-pill status-${t.status.toLowerCase()}`}>
                          {t.status === 'ON_TRIP' ? 'ON TRIP' : t.status}
                        </span>
                      )}
                      {isSuperAdmin && t.pickupOtp && t.status === 'CONFIRMED' && (
                        <small style={{ display: 'block', marginTop: 4, fontSize: 11, fontWeight: 700, color: '#0f4ea3' }}>
                          OTP: {t.pickupOtp}
                        </small>
                      )}
                      {t.rating && (
                        <small
                          title={t.feedback || ''}
                          style={{ display: 'block', marginTop: 4, fontSize: 11.5, fontWeight: 700, color: '#b45309' }}
                        >
                          {'★'.repeat(t.rating)}{'☆'.repeat(5 - t.rating)} ({t.rating}/5)
                        </small>
                      )}
                    </td>
                    <td>
                      <div className="transfers-actions">
                        {!isSuperAdmin && isAvailable && (
                          <button
                            className="action-btn action-confirm"
                            disabled={acceptingRef === t.ref}
                            onClick={() => handleAccept(t.ref)}
                          >
                            <Check size={13} /> {acceptingRef === t.ref ? 'Accepting…' : 'Accept Ride'}
                          </button>
                        )}
                        {isTakenByOther && (
                          <span style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>
                            Accepted by an agent
                          </span>
                        )}
                        {isSuperAdmin && t.status === 'NEW' && (
                          <button className="action-btn" title="Mark contacted" onClick={() => onUpdateTransferStatus(t.ref, 'CONTACTED')}><Phone size={13} /> Contacted</button>
                        )}
                        {isSuperAdmin && (t.status === 'NEW' || t.status === 'CONTACTED') && (
                          <>
                            <button className="action-btn action-confirm" title="Confirm transfer" onClick={() => onUpdateTransferStatus(t.ref, 'CONFIRMED')}><Check size={13} /> Confirm</button>
                            <button className="action-btn action-reject transfers-cancel-btn" title="Cancel transfer" onClick={() => onUpdateTransferStatus(t.ref, 'CANCELLED')}><X size={13} /></button>
                          </>
                        )}
                        {(isSuperAdmin || isMine) && t.status === 'CONFIRMED' && t.pickupOtp !== '' && (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={4}
                              placeholder="OTP"
                              value={otpInputs[t.ref] || ''}
                              onChange={(e) => setOtpInputs((prev) => ({ ...prev, [t.ref]: e.target.value.replace(/\D/g, '') }))}
                              style={{ width: 60, height: 30, borderRadius: 7, border: '1px solid #cbd5e1', padding: '0 7px', fontSize: 12, fontWeight: 700, textAlign: 'center', letterSpacing: '0.1em' }}
                            />
                            <button
                              className="action-btn action-confirm"
                              disabled={startingRef === t.ref}
                              onClick={() => handleStart(t.ref)}
                            >
                              {startingRef === t.ref ? '…' : 'Start'}
                            </button>
                          </div>
                        )}
                        {(isSuperAdmin || isMine) && t.status === 'ON_TRIP' && (
                          <button className="action-btn action-confirm" title="Mark ride completed" onClick={() => onUpdateTransferStatus(t.ref, 'COMPLETED')}><Check size={13} /> Complete</button>
                        )}
                        {isSuperAdmin && t.status === 'CONFIRMED' && (
                          <button className="action-btn" title="Mark ride completed" onClick={() => onUpdateTransferStatus(t.ref, 'COMPLETED')}>Complete</button>
                        )}
                        {(isSuperAdmin || isMine) && (
                          <button className="action-btn" title="Download / Print receipt" onClick={() => openCabReceiptWindow(t, parsed)}><Download size={13} /> Receipt</button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {visible.length === 0 && (
          <div className="table-empty">
            {isSuperAdmin ? 'No transfer requests match this filter.' : 'No rides assigned to you yet.'}
          </div>
        )}
        <div className="table-bottom">Showing {visible.length} of {transfers.length} {isSuperAdmin ? 'transfer requests' : 'assigned rides'}</div>
      </div>
    </>
  )
}

function AdminCustomers({ bookings, transfers }) {
  const [query, setQuery] = useState('')
  const directory = Object.values(
    [...bookings.map((b) => ({ name: b.name, email: b.email, mobile: b.mobile, trip: b.packageTitle, kind: 'Tour' })),
     ...transfers.map((t) => ({ name: t.name, email: t.email, mobile: t.mobile, trip: `${t.fromPlace} → ${t.toPlace}`, kind: 'Transfer' }))]
      .reduce((acc, item) => {
        const key = `${item.mobile}-${item.email}`.toLowerCase()
        if (!acc[key]) {
          acc[key] = { name: item.name, email: item.email, mobile: item.mobile, count: 0, lastTrip: item.trip, kinds: new Set() }
        }
        acc[key].count += 1
        acc[key].kinds.add(item.kind)
        return acc
      }, {}),
  )
  const needle = query.trim().toLowerCase()
  const visible = directory.filter((c) => !needle || `${c.name} ${c.email} ${c.mobile} ${c.lastTrip}`.toLowerCase().includes(needle))

  return (
    <>
      <div className="admin-page-heading">
        <div>
          <span className="section-label">Directory</span>
          <h1>Customers</h1>
          <p>Travellers who have submitted tour bookings or point-to-point transfer requests.</p>
        </div>
      </div>
      <div className="admin-panel table-panel">
        <div className="table-toolbar">
          <strong style={{ fontSize: '13px' }}>{visible.length} travellers</strong>
          <label className="table-search">
            <Search size={14} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, phone, email…" />
          </label>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>TRAVELLER</th><th>PHONE</th><th>EMAIL</th><th>REQUESTS</th><th>LATEST TRIP / ROUTE</th><th>CONTACT</th></tr></thead>
            <tbody>
              {visible.map((c) => (
                <tr key={`${c.mobile}-${c.email}`}>
                  <td>
                    <div className="traveller-cell">
                      <span className="request-avatar">{c.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}</span>
                      <div><strong>{c.name}</strong><small>{[...c.kinds].join(' · ')}</small></div>
                    </div>
                  </td>
                  <td>+91 {c.mobile}</td>
                  <td>{c.email}</td>
                  <td>{c.count}</td>
                  <td>{c.lastTrip}</td>
                  <td>
                    <span className="contact-links">
                      <a href={`tel:+91${c.mobile}`}><Phone size={13} /> Call</a>
                      <a href={`mailto:${c.email}`}><Mail size={13} /></a>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

function AdminSettings() {
  const [saved, setSaved] = useState(false)
  const [cabAlerts, setCabAlerts] = useState(true)
  const [tourAlerts, setTourAlerts] = useState(true)

  return (
    <>
      <div className="admin-page-heading">
        <div>
          <span className="section-label">Configuration</span>
          <h1>Travel Desk Settings</h1>
          <p>Agency contact details and desk notification preferences.</p>
        </div>
      </div>
      <div className="admin-settings-grid">
        <div className="admin-panel admin-settings-card">
          <h2>Agency Profile</h2>
          <div className="cab-summary-rows">
            <div><span>Brand Name</span><strong>SDR Tours &amp; Travels</strong></div>
            <div><span>Coverage</span><strong>All Over India</strong></div>
            <div><span>Contact Phone</span><strong>+91 87124 14494</strong></div>
            <div><span>Support Email</span><strong>sdrtravels.official@gmail.com</strong></div>
          </div>
        </div>
        <div className="admin-panel admin-settings-card">
          <h2>Desk Notifications</h2>
          <label className="setting-toggle">
            <div><strong>Instant cab booking alerts</strong><small>Show red badge and topbar alert for new pickup &amp; drop requests</small></div>
            <input type="checkbox" checked={cabAlerts} onChange={(e) => setCabAlerts(e.target.checked)} />
          </label>
          <label className="setting-toggle">
            <div><strong>Tour inquiry badges</strong><small>Highlight pending tour bookings in the Travel Desk sidebar</small></div>
            <input type="checkbox" checked={tourAlerts} onChange={(e) => setTourAlerts(e.target.checked)} />
          </label>
          <button
            type="button"
            className="button button-dark"
            style={{ marginTop: 14 }}
            onClick={() => { setSaved(true); setTimeout(() => setSaved(false), 2000) }}
          >
            {saved ? <><Check size={15} /> Preferences Saved</> : 'Save Preferences'}
          </button>
        </div>
      </div>
    </>
  )
}

function AdminOffers({ offers, onOfferCreated, onOfferUpdated, onOfferDeleted }) {
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    const form = e.currentTarget
    const data = new FormData(form)
    setSaving(true)
    try {
      const created = await api.createOffer({
        title: String(data.get('title') || '').trim(),
        badge: String(data.get('badge') || '').trim(),
        code: String(data.get('code') || '').trim(),
        description: String(data.get('description') || '').trim(),
        targetPath: String(data.get('targetPath') || '/packages'),
        active: Boolean(data.get('active')),
      })
      onOfferCreated(created)
      form.reset()
      setShowForm(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="admin-page-heading">
        <div>
          <span className="section-label">Promotions</span>
          <h1>Running Offers</h1>
          <p>Create and toggle live offers displayed on the landing page.</p>
        </div>
        <button className="button button-dark" onClick={() => setShowForm((v) => !v)}>
          {showForm ? <><X size={15} /> Close Form</> : <><Plus size={15} /> Add Offer</>}
        </button>
      </div>

      {showForm && (
        <form className="admin-panel admin-tour-form" onSubmit={submit}>
          <h2>New Running Offer</h2>
          <div className="field-grid">
            <label>Offer title<input name="title" required placeholder="e.g. Summer Spiti Group Deal" maxLength="120" /></label>
            <label>Discount badge<input name="badge" required placeholder="e.g. FLAT ₹2,000 OFF or 15% OFF" maxLength="40" /></label>
            <label>Promo code (optional)<input name="code" placeholder="e.g. SPITI2000" maxLength="30" /></label>
            <label>Links to
              <select name="targetPath" defaultValue="/packages">
                <option value="/packages">Tour Packages (/packages)</option>
                <option value="/transfer">Cab Booking (/transfer)</option>
              </select>
            </label>
            <label className="full-field">Short description<input name="description" placeholder="e.g. Valid on bookings confirmed before 30th." maxLength="240" /></label>
          </div>
          <label className="privacy-check">
            <input type="checkbox" name="active" defaultChecked />
            <span>Show immediately on landing page</span>
          </label>
          {error && <p className="form-error">{error}</p>}
          <button className="button button-dark" disabled={saving}>{saving ? 'Saving…' : 'Publish Offer'}</button>
        </form>
      )}

      <div className="admin-panel table-panel">
        <div className="table-wrap">
          <table>
            <thead><tr><th>OFFER</th><th>BADGE</th><th>PROMO CODE</th><th>TARGET</th><th>STATUS</th><th>ACTIONS</th></tr></thead>
            <tbody>
              {offers.map((o) => (
                <tr key={o.id}>
                  <td><strong>{o.title}</strong><small>{o.description || '—'}</small></td>
                  <td><span className="offer-badge">{o.badge}</span></td>
                  <td>{o.code ? <span className="ref-badge">{o.code}</span> : '—'}</td>
                  <td>{o.targetPath === '/transfer' ? 'Cab Booking' : 'Tour Packages'}</td>
                  <td>
                    <span className={`status-pill ${o.active ? 'status-confirmed' : 'status-cancelled'}`}>
                      {o.active ? 'ACTIVE' : 'PAUSED'}
                    </span>
                  </td>
                  <td>
                    <span className="table-actions">
                      <button
                        className="action-btn"
                        onClick={() => onOfferUpdated(o.id, { active: !o.active })}
                      >
                        {o.active ? 'Pause' : 'Activate'}
                      </button>
                      <button className="action-btn action-reject" title="Delete offer" onClick={() => onOfferDeleted(o.id)}>
                        <Trash2 size={14} />
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {offers.length === 0 && <div className="table-empty">No offers created yet.</div>}
      </div>
    </>
  )
}

function PasswordInput({ value, onChange, name, placeholder = 'Enter password', required = true, minLength, maxLength = 128 }) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="password-input-wrap">
      <input
        name={name}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        minLength={minLength}
        maxLength={maxLength}
      />
      <button
        type="button"
        className="password-toggle-btn"
        aria-label={visible ? 'Hide password' : 'Show password'}
        title={visible ? 'Hide password' : 'Show password'}
        onClick={() => setVisible((v) => !v)}
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  )
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error(`Could not read ${file.name}`))
    reader.readAsDataURL(file)
  })
}

function AdminAgents({ agents, onAgentCreated, onAgentUpdated, onAgentDeleted }) {
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const uploadOptionalDoc = async (file) => {
    if (!file || !file.size) return null
    const dataUrl = await readFileAsDataUrl(file)
    const uploaded = await api.uploadAgentDocument(file.name, dataUrl)
    return uploaded.url
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    const form = e.currentTarget
    const data = new FormData(form)
    setSaving(true)
    try {
      const [rcDocUrl, dlDocUrl, fitnessDocUrl, permitDocUrl] = await Promise.all([
        uploadOptionalDoc(data.get('rcFile')),
        uploadOptionalDoc(data.get('dlFile')),
        uploadOptionalDoc(data.get('fitnessFile')),
        uploadOptionalDoc(data.get('permitFile')),
      ])

      const created = await api.createAgent({
        name: String(data.get('name') || '').trim(),
        email: String(data.get('email') || '').trim(),
        password: String(data.get('password') || ''),
        vehicleName: String(data.get('vehicleName') || '').trim() || null,
        vehicleNumber: String(data.get('vehicleNumber') || '').trim() || null,
        permitDetails: String(data.get('permitDetails') || '').trim() || null,
        rcDocUrl,
        dlDocUrl,
        fitnessDocUrl,
        permitDocUrl,
      })
      onAgentCreated(created)
      form.reset()
      setShowForm(false)
      showToast(`Agent "${created.name}" added`)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="admin-page-heading">
        <div>
          <span className="section-label">Super Admin</span>
          <h1>Travel Desk Agents</h1>
          <p>Add team agents so they can sign in and manage tour &amp; cab bookings.</p>
        </div>
        <button className="button button-dark" onClick={() => setShowForm((v) => !v)}>
          {showForm ? <><X size={15} /> Close Form</> : <><UserPlus size={15} /> Add Agent</>}
        </button>
      </div>

      {showForm && (
        <form className="admin-panel admin-tour-form" onSubmit={submit}>
          <h2>New Agent Account</h2>
          <div className="field-grid">
            <label>Full name<input name="name" required placeholder="e.g. Rahul Sharma" maxLength="100" /></label>
            <label>Agent email<input name="email" type="email" required placeholder="agent@sdrtours.travel" maxLength="254" /></label>
            <label className="full-field">Password<PasswordInput name="password" minLength={8} placeholder="Minimum 8 characters" /></label>
          </div>

          <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--line, #e2e8f0)' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 4 }}>Vehicle &amp; Documents</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--muted, #64748b)', marginBottom: 12 }}>
              Enter vehicle details and upload RC, Driving Licence, and Permit. Fitness certificate is optional.
            </p>
            <div className="field-grid">
              <label>Vehicle name<input name="vehicleName" required placeholder="e.g. Toyota Innova Crysta / Tempo Traveller" maxLength="120" /></label>
              <label>Vehicle number<input name="vehicleNumber" required placeholder="e.g. TS 09 AB 1234" maxLength="40" /></label>
              <label className="full-field">Permit / required details<input name="permitDetails" required placeholder="e.g. All India Tourist Permit, 7-seater AC" maxLength="500" /></label>
              <label>RC document<input name="rcFile" type="file" required accept="image/*,.pdf" /></label>
              <label>Driving licence<input name="dlFile" type="file" required accept="image/*,.pdf" /></label>
              <label>Fitness certificate (Optional)<input name="fitnessFile" type="file" accept="image/*,.pdf" /></label>
              <label>Permit document<input name="permitFile" type="file" required accept="image/*,.pdf" /></label>
            </div>
          </div>

          {error && <p className="form-error">{error}</p>}
          <button className="button button-dark" style={{ marginTop: 14 }} disabled={saving}>{saving ? 'Creating…' : 'Create Agent'}</button>
        </form>
      )}

      <div className="admin-panel table-panel">
        <div className="table-wrap">
          <table>
            <thead><tr><th>AGENT</th><th>EMAIL</th><th>VEHICLE &amp; DOCS</th><th>STATUS</th><th>CREATED</th><th>ACTIONS</th></tr></thead>
            <tbody>
              {agents.map((a) => {
                const docs = [
                  ['RC', a.rcDocUrl],
                  ['DL', a.dlDocUrl],
                  ['Fitness', a.fitnessDocUrl],
                  ['Permit', a.permitDocUrl],
                ].filter(([, url]) => Boolean(url))
                return (
                  <tr key={a.id}>
                    <td>
                      <div className="traveller-cell">
                        <span className="request-avatar">{a.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}</span>
                        <div><strong>{a.name}</strong><small>Agent</small></div>
                      </div>
                    </td>
                    <td>{a.email}</td>
                    <td>
                      {(a.vehicleName || a.vehicleNumber || a.permitDetails || docs.length > 0) ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          {(a.vehicleName || a.vehicleNumber) && (
                            <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                              {[a.vehicleName, a.vehicleNumber].filter(Boolean).join(' · ')}
                            </span>
                          )}
                          {a.permitDetails && (
                            <small style={{ color: 'var(--muted, #64748b)' }}>{a.permitDetails}</small>
                          )}
                          {docs.length > 0 && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
                              {docs.map(([label, url]) => (
                                <button
                                  type="button"
                                  key={label}
                                  className="action-btn"
                                  style={{ fontSize: '0.75rem', padding: '2px 8px' }}
                                  onClick={async () => {
                                    try {
                                      const token = authStorage.get()
                                      const resp = await fetch(url, {
                                        headers: token ? { Authorization: `Bearer ${token}` } : {},
                                      })
                                      if (!resp.ok) throw new Error('Unable to open document')
                                      const blob = await resp.blob()
                                      const objUrl = URL.createObjectURL(blob)
                                      window.open(objUrl, '_blank', 'noopener,noreferrer')
                                      setTimeout(() => URL.revokeObjectURL(objUrl), 60000)
                                    } catch (err) {
                                      showToast(err.message || 'Could not open document')
                                    }
                                  }}
                                >
                                  {label}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span style={{ color: 'var(--muted, #94a3b8)' }}>—</span>
                      )}
                    </td>
                    <td>
                      <span className={`status-pill ${a.active ? 'status-confirmed' : 'status-cancelled'}`}>
                        {a.active ? 'ACTIVE' : 'DISABLED'}
                      </span>
                    </td>
                    <td>{new Date(a.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                    <td>
                      <span className="table-actions">
                        <button
                          className="action-btn"
                          title="Reset agent password"
                          onClick={() => {
                            const nextPw = window.prompt(`Enter a new password for ${a.name} (minimum 8 characters):`)
                            if (nextPw === null) return
                            if (nextPw.trim().length < 8) {
                              showToast('Password must be at least 8 characters')
                              return
                            }
                            onAgentUpdated(a.id, { password: nextPw.trim() })
                            showToast(`Password reset for ${a.name}`)
                          }}
                        >
                          <Lock size={13} /> Reset Password
                        </button>
                        <button className="action-btn" onClick={() => onAgentUpdated(a.id, { active: !a.active })}>
                          {a.active ? 'Disable' : 'Enable'}
                        </button>
                        <button className="action-btn action-reject" title="Delete agent" onClick={() => onAgentDeleted(a.id)}>
                          <Trash2 size={14} />
                        </button>
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {agents.length === 0 && <div className="table-empty">No agents added yet. Click “Add Agent” to create one.</div>}
      </div>
    </>
  )
}

function AdminLogin({ onSuccess }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const res = await api.login(username.trim(), password)
      authStorage.set(res.access_token)
      showToast(`Signed in as ${res.name || res.username}`)
      onSuccess({ username: res.username, role: res.role, name: res.name, id: res.id ?? null })
    } catch (err) {
      setError(err.message || 'Invalid email or password.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="admin-login-shell">
      <div className="admin-login-card">
        <div className="admin-login-head">
          <Brand />
          <span className="admin-login-lock"><Lock size={16} /></span>
        </div>
        <h1>Travel Desk Sign In</h1>
        <p>Sign in with your Super Admin or Agent email to manage bookings, cabs, packages, and offers.</p>
        <form onSubmit={submit}>
          <label>Email<input type="email" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="sdrtravels.official@gmail.com" required autoFocus /></label>
          <label>Password<PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter password" /></label>
          {error && <p className="form-error">{error}</p>}
          <button className="button button-dark" disabled={submitting} style={{ width: '100%', marginTop: 6 }}>
            {submitting ? 'Signing in…' : 'Sign In to Travel Desk'} <ArrowRight size={16} />
          </button>
        </form>
        <Link to="/" className="text-link" style={{ alignSelf: 'center', marginTop: 14 }}>
          Back to Public Website <ArrowUpRight size={14} />
        </Link>
      </div>
    </div>
  )
}

function AdminPage() {
  const [authReady, setAuthReady] = useState(false)
  const [adminUser, setAdminUser] = useState(null)
  const [bookings, setBookings] = useState([])
  const [packages, setPackages] = useState([])
  const [transfers, setTransfers] = useState([])
  const [offers, setOffers] = useState([])
  const [agents, setAgents] = useState([])

  const loadAdminData = (user) => {
    api.getBookings().then(setBookings).catch(() => {})
    api.getPackages().then(setPackages).catch(() => {})
    api.getTransfers().then(setTransfers).catch(() => {})
    api.getOffers().then(setOffers).catch(() => {})
    if (user?.role === 'super_admin') {
      api.getAgents().then(setAgents).catch(() => {})
    }
  }

  useEffect(() => {
    const token = authStorage.get()
    if (!token) {
      setAdminUser(null)
      setAuthReady(true)
    } else {
      api.me()
        .then((user) => {
          setAdminUser(user)
          loadAdminData(user)
        })
        .catch(() => {
          authStorage.clear()
          setAdminUser(null)
        })
        .finally(() => setAuthReady(true))
    }

    const onExpired = () => setAdminUser(null)
    window.addEventListener('sdr-auth-expired', onExpired)
    return () => window.removeEventListener('sdr-auth-expired', onExpired)
  }, [])

  // Auto-refresh cab rides every 20s so available & accepted rides stay in sync
  useEffect(() => {
    if (!adminUser) return
    const timer = setInterval(() => {
      api.getTransfers().then(setTransfers).catch(() => {})
    }, 20000)
    return () => clearInterval(timer)
  }, [adminUser])

  const handleLoginSuccess = (user) => {
    setAdminUser(user)
    loadAdminData(user)
  }

  const handleLogout = () => {
    authStorage.clear()
    setAdminUser(null)
    setBookings([])
    setTransfers([])
    setAgents([])
    showToast('Signed out of Travel Desk')
  }

  if (!authReady) {
    return <div className="admin-login-shell"><p style={{ color: '#4b6180' }}>Checking session…</p></div>
  }

  if (!adminUser) {
    return <AdminLogin onSuccess={handleLoginSuccess} />
  }

  const updateStatus = async (ref, status) => {
    try {
      const updated = await api.updateBookingStatus(ref, status)
      setBookings((rows) => rows.map((row) => (row.ref === ref ? updated : row)))
    } catch {
      // ignore failed update
    }
  }

  const updateTransferStatus = async (ref, status) => {
    try {
      const updated = await api.updateTransferStatus(ref, status)
      setTransfers((rows) => rows.map((row) => (row.ref === ref ? updated : row)))
      showToast(`Ride ${ref} marked ${status}`)
    } catch (err) {
      showToast(err.message || 'Could not update ride status')
    }
  }

  const assignTransfer = async (ref, agentId) => {
    try {
      const updated = await api.assignTransfer(ref, agentId)
      setTransfers((rows) => rows.map((row) => (row.ref === ref ? updated : row)))
      showToast(updated.assignedAgentName ? `Assigned to ${updated.assignedAgentName}` : 'Driver unassigned')
    } catch (err) {
      showToast(err.message || 'Could not assign driver')
    }
  }

  const acceptTransfer = async (ref) => {
    try {
      const updated = await api.acceptTransfer(ref)
      setTransfers((rows) => rows.map((row) => (row.ref === ref ? updated : row)))
      showToast(`Ride ${ref} accepted! Customer notified.`)
    } catch (err) {
      showToast(err.message || 'This ride has already been accepted by another agent.')
      api.getTransfers().then(setTransfers).catch(() => {})
    }
  }

  const startTransfer = async (ref, otp) => {
    try {
      const updated = await api.startTransfer(ref, otp)
      setTransfers((rows) => rows.map((row) => (row.ref === ref ? updated : row)))
      showToast(`OTP verified! Ride ${ref} started.`)
      return true
    } catch (err) {
      showToast(err.message || 'Invalid OTP')
      return false
    }
  }

  const handlePackageCreated = (created) => {
    setPackages((rows) => [created, ...rows])
  }

  const handlePackageUpdated = (updated) => {
    setPackages((rows) => rows.map((p) => (p.id === updated.id ? updated : p)))
  }

  const handlePackageDeleted = async (id) => {
    try {
      await api.deletePackage(id)
      setPackages((rows) => rows.filter((p) => p.id !== id))
    } catch {
      // ignore failed delete
    }
  }

  const handleOfferCreated = (created) => {
    setOffers((rows) => [created, ...rows])
  }

  const handleOfferUpdated = async (id, patch) => {
    try {
      const updated = await api.updateOffer(id, patch)
      setOffers((rows) => rows.map((o) => (o.id === id ? updated : o)))
    } catch {
      // ignore failed update
    }
  }

  const handleOfferDeleted = async (id) => {
    try {
      await api.deleteOffer(id)
      setOffers((rows) => rows.filter((o) => o.id !== id))
    } catch {
      // ignore failed delete
    }
  }

  const handleAgentCreated = (created) => {
    setAgents((rows) => [created, ...rows])
  }

  const handleAgentUpdated = async (id, patch) => {
    try {
      const updated = await api.updateAgent(id, patch)
      setAgents((rows) => rows.map((a) => (a.id === id ? updated : a)))
    } catch {
      // ignore failed update
    }
  }

  const handleAgentDeleted = async (id) => {
    try {
      await api.deleteAgent(id)
      setAgents((rows) => rows.filter((a) => a.id !== id))
    } catch {
      // ignore failed delete
    }
  }

  const pendingCount = bookings.filter((b) => b.status === 'PENDING').length
  const newTransfersCount = transfers.filter((t) => t.status === 'NEW').length

  return (
    <AdminLayout pendingCount={pendingCount} newTransfersCount={newTransfersCount} adminUser={adminUser} onLogout={handleLogout}>
      <Routes>
        <Route index element={<AdminDashboard bookings={bookings} packages={packages} transfers={transfers} onUpdateStatus={updateStatus} isSuperAdmin={adminUser?.role === 'super_admin'} />} />
        <Route path="bookings" element={<AdminBookings bookings={bookings} onUpdateStatus={updateStatus} />} />
        <Route
          path="transfers"
          element={
            <AdminTransfers
              transfers={transfers}
              onUpdateTransferStatus={updateTransferStatus}
              agents={agents}
              isSuperAdmin={adminUser?.role === 'super_admin'}
              onAssignTransfer={assignTransfer}
              currentAgentId={adminUser?.id ?? null}
              onAcceptTransfer={acceptTransfer}
              onStartTransfer={startTransfer}
            />
          }
        />
        {adminUser?.role === 'super_admin' && (
          <>
            <Route path="packages/*" element={<AdminPackages packages={packages} onPackageCreated={handlePackageCreated} onPackageUpdated={handlePackageUpdated} onPackageDeleted={handlePackageDeleted} />} />
            <Route path="offers/*" element={<AdminOffers offers={offers} onOfferCreated={handleOfferCreated} onOfferUpdated={handleOfferUpdated} onOfferDeleted={handleOfferDeleted} />} />
            <Route path="agents/*" element={<AdminAgents agents={agents} onAgentCreated={handleAgentCreated} onAgentUpdated={handleAgentUpdated} onAgentDeleted={handleAgentDeleted} />} />
            <Route path="settings/*" element={<AdminSettings />} />
          </>
        )}
        <Route path="customers/*" element={<AdminCustomers bookings={bookings} transfers={transfers} />} />
        <Route path="*" element={<AdminDashboard bookings={bookings} packages={packages} transfers={transfers} onUpdateStatus={updateStatus} isSuperAdmin={adminUser?.role === 'super_admin'} />} />
      </Routes>
    </AdminLayout>
  )
}

function RateRidePage() {
  const [searchParams] = useSearchParams()
  const refParam = (searchParams.get('ref') || '').trim().toUpperCase()
  const [ride, setRide] = useState(null)
  const [loading, setLoading] = useState(Boolean(refParam))
  const [rating, setRating] = useState(5)
  const [feedback, setFeedback] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  useEffect(() => {
    if (!refParam) return
    setLoading(true)
    api.getTransferPublic(refParam)
      .then((data) => {
        setRide(data)
        if (data.rating) {
          setRating(data.rating)
          setFeedback(data.feedback || '')
          setSubmitted(true)
        }
      })
      .catch((err) => setError(err.message || 'Ride not found.'))
      .finally(() => setLoading(false))
  }, [refParam])

  const submit = async (e) => {
    e.preventDefault()
    if (!refParam) return
    setError('')
    setSubmitting(true)
    try {
      const updated = await api.rateTransfer(refParam, rating, feedback.trim())
      setRide(updated)
      setSubmitted(true)
      showToast('Thank you for rating your ride!')
    } catch (err) {
      setError(err.message || 'Could not submit rating.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <PublicLayout>
      <section className="cab-hero">
        <div className="container">
          <div className="breadcrumbs"><Link to="/">Home</Link><ChevronRight size={13} /><span>Rate Your Ride</span></div>
          <span className="section-label">Driver Feedback</span>
          <h1>Rate your journey</h1>
          <p>Your rating helps us maintain safe, punctual, and comfortable rides across India.</p>
        </div>
      </section>
      <section className="form-page container">
        <div className="cab-success-card" style={{ textAlign: 'left' }}>
          {!refParam ? (
            <p className="form-error">Missing booking reference. Open the rating link from your completed ride email.</p>
          ) : loading ? (
            <p style={{ color: '#475569' }}>Loading ride details…</p>
          ) : error && !ride ? (
            <p className="form-error">{error}</p>
          ) : ride && submitted ? (
            <div style={{ textAlign: 'center' }}>
              <div className="cab-success-badge"><Star size={24} fill="#0f7a4c" /></div>
              <span className="cab-success-kicker">Feedback Saved</span>
              <h1>Thank you for rating!</h1>
              <p className="cab-success-intro">
                You rated ride <strong>{ride.ref}</strong>{' '}
                {ride.assignedAgentName ? <>with <strong>{ride.assignedAgentName}</strong> </> : ''}
                <strong>{rating}/5 stars</strong>.
              </p>
              <Link className="button button-dark" to="/">Back to Home <ArrowRight size={15} /></Link>
            </div>
          ) : ride ? (
            <form onSubmit={submit}>
              <div className="cab-success-details" style={{ marginBottom: 16 }}>
                <div className="cab-success-route">
                  <small>BOOKING {ride.ref}</small>
                  <strong>{ride.fromPlace} → {ride.toPlace}</strong>
                  <span>{ride.vehicleType}{ride.assignedAgentName ? ` · Driver: ${ride.assignedAgentName}` : ''}</span>
                </div>
              </div>
              <label style={{ display: 'block', marginBottom: 14 }}>
                <strong style={{ display: 'block', fontSize: 13.5, marginBottom: 8 }}>How was your ride?</strong>
                <div style={{ display: 'flex', gap: 8 }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      aria-label={`Rate ${star} star${star === 1 ? '' : 's'}`}
                      onClick={() => setRating(star)}
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 10,
                        border: star <= rating ? '1.5px solid #f59e0b' : '1px solid #cbd5e1',
                        background: star <= rating ? '#fef3c7' : '#ffffff',
                        color: star <= rating ? '#d97706' : '#94a3b8',
                        display: 'grid',
                        placeItems: 'center',
                        cursor: 'pointer',
                      }}
                    >
                      <Star size={20} fill={star <= rating ? '#f59e0b' : 'none'} />
                    </button>
                  ))}
                </div>
              </label>
              <label className="full-field" style={{ display: 'block', marginBottom: 14 }}>
                <strong style={{ display: 'block', fontSize: 13.5, marginBottom: 6 }}>Comments (Optional)</strong>
                <textarea
                  rows="3"
                  maxLength={500}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Cleanliness, punctuality, driving comfort…"
                  style={{ width: '100%', borderRadius: 10, border: '1px solid #cbd5e1', padding: 10, fontSize: 13.5 }}
                />
              </label>
              {error && <p className="form-error">{error}</p>}
              <button className="button button-dark" style={{ width: '100%' }} disabled={submitting}>
                {submitting ? 'Submitting…' : `Submit ${rating}-Star Rating`} <ArrowRight size={15} />
              </button>
            </form>
          ) : null}
        </div>
      </section>
    </PublicLayout>
  )
}

function OffersPage() {
  const [offers, setOffers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.getOffers(true)
      .then(setOffers)
      .catch(() => setOffers([]))
      .finally(() => setLoading(false))
  }, [])

  return (
    <PublicLayout>
      <section className="cab-hero">
        <div className="container">
          <div className="breadcrumbs"><Link to="/">Home</Link><ChevronRight size={13} /><span>Offers</span></div>
          <span className="section-label">Running Offers</span>
          <h1>Deals on Tours &amp; Cabs</h1>
          <p>Limited-time seasonal discounts and promo codes across tour packages and outstation cab bookings.</p>
          <div className="cab-trust-pills">
            <span><Tag size={14} /> Verified Promo Codes</span>
            <span><ShieldCheck size={14} /> Instant Booking Discount</span>
            <span><Phone size={14} /> Call +91 87124 14494</span>
          </div>
        </div>
      </section>
      <section className="listing-main container">
        {loading ? (
          <div className="empty-state"><h3>Loading offers…</h3></div>
        ) : offers.length ? (
          <div className="offers-grid">
            {offers.map((offer) => (
              <div className="offer-card" key={offer.id}>
                <div className="offer-card-top">
                  <span className="offer-badge">{offer.badge}</span>
                  {offer.code && <span className="offer-code">Code: {offer.code}</span>}
                </div>
                <h3>{offer.title}</h3>
                {offer.description && <p>{offer.description}</p>}
                <Link to={offer.targetPath || '/packages'} className="button button-dark" style={{ alignSelf: 'flex-start', minHeight: 38, marginTop: 6 }}>
                  Claim Offer <ArrowRight size={15} />
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <span><Tag size={22} /></span>
            <h3>No active offers right now</h3>
            <p>Check back soon or browse our latest tour packages and cab bookings.</p>
            <Link className="button button-dark" to="/packages">Explore Tour Packages</Link>
          </div>
        )}
      </section>
    </PublicLayout>
  )
}

function PoliciesPage() {
  const sections = [
    {
      title: '1. Booking & Confirmation Policy',
      points: [
        'All tour package and cab booking requests submitted on the website generate an instant Booking ID (RB-... or TR-...).',
        'No online payment is collected during initial request submission. Our travel desk confirms seat or cab availability within 1 working day.',
        'Travellers must carry a valid government-issued photo ID (Aadhaar, Passport, or Driving Licence) during the journey.',
      ],
    },
    {
      title: '2. Cancellation & Refund Policy',
      points: [
        'Tour Packages — 15+ days before departure: 100% refund of any advance paid (excluding non-refundable permit/ticket fees).',
        'Tour Packages — 7 to 14 days before departure: 50% refund of the tour amount.',
        'Tour Packages — Less than 7 days before departure or no-show: Non-refundable, though date transfers may be considered subject to availability.',
        'Outstation & Airport Cabs: Free cancellation up to 6 hours prior to scheduled pickup time.',
      ],
    },
    {
      title: '3. Outstation & Airport Cab Terms',
      points: [
        'Final cab fare is shared and confirmed by our travel desk on +91 87124 14494 before dispatch.',
        'Toll charges, state border taxes, and airport/station parking fees are billed transparently as per actual receipts unless included in a fixed quote.',
        'For Round Trip bookings, return date and waiting/night-halt terms are finalized with the coordinator at confirmation.',
      ],
    },
    {
      title: '4. Privacy & Data Protection',
      points: [
        'Your name, mobile number, and email are used strictly to process your tour or cab booking and share trip updates.',
        'We never sell, rent, or share traveller contact details with third-party marketers.',
        'For booking updates, corrections, or data removal requests, call +91 87124 14494 or email sdrtravels.official@gmail.com.',
      ],
    },
  ]

  return (
    <PublicLayout>
      <section className="cab-hero">
        <div className="container">
          <div className="breadcrumbs"><Link to="/">Home</Link><ChevronRight size={13} /><span>Policies</span></div>
          <span className="section-label">Travel Policies</span>
          <h1>Booking, Cancellation &amp; Privacy Policies</h1>
          <p>Clear, transparent terms for SDR Tours &amp; Travels tour packages and outstation cab bookings.</p>
        </div>
      </section>
      <section className="listing-main container">
        <div className="policies-grid">
          {sections.map((sec) => (
            <article className="policy-card" key={sec.title}>
              <h2>{sec.title}</h2>
              <ul>
                {sec.points.map((pt) => <li key={pt}>{pt}</li>)}
              </ul>
            </article>
          ))}
        </div>
        <div className="packages-cta-banner">
          <div>
            <strong>Have a question about our policies?</strong>
            <span>Speak directly with our travel desk at +91 87124 14494 or send us a message.</span>
          </div>
          <div className="hero-actions">
            <Link to="/contact" className="button button-dark">Contact Us <ArrowRight size={15} /></Link>
            <Link to="/packages" className="button button-primary">Browse Packages</Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  )
}

function NotFound() {
  return (
    <div className="not-found">
      <span className="section-label">404</span>
      <h1>Page not found</h1>
      <p>The page you’re looking for doesn’t exist or may have moved.</p>
      <Link className="button button-dark" to="/">Return Home <ArrowRight size={16} /></Link>
    </div>
  )
}

export default function App() {
  return (
    <>
      <ToastHost />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/packages" element={<PackagesPage />} />
        <Route path="/packages/:slug" element={<PackageDetailPage />} />
        <Route path="/transfer" element={<TransferPage />} />
        <Route path="/offers" element={<OffersPage />} />
        <Route path="/rate" element={<RateRidePage />} />
        <Route path="/policies" element={<PoliciesPage />} />
        <Route path="/book/:slug" element={<BookingPage />} />
        <Route path="/booking-success/:ref" element={<SuccessPage />} />
        <Route path="/track" element={<TrackPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/admin/*" element={<AdminPage />} />
        <Route path="*" element={<PublicLayout><NotFound /></PublicLayout>} />
      </Routes>
    </>
  )
}
