const API_BASE = '/api/destinations';
const BOOKINGS_STORAGE_KEY = 'wanderlist_ticket_registrations_v1';
const DEPARTURE_CITY = 'Astana';
const DEPARTURE_CODE = 'NQZ';

const CITY_IMAGES = {
  tokyo: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=900&q=80',
  kyoto: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=900&q=80',
  istanbul: 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=900&q=80',
  cappadocia: 'https://images.unsplash.com/photo-1570939274717-7eda259b50ed?auto=format&fit=crop&w=900&q=80',
  rome: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=900&q=80',
  venice: 'https://images.unsplash.com/photo-1514890547357-a9ee288728e0?auto=format&fit=crop&w=900&q=80',
  paris: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=900&q=80',
  nice: 'https://images.unsplash.com/photo-1533929736458-ca588d080e5e?auto=format&fit=crop&w=900&q=80',
  seoul: 'https://images.unsplash.com/photo-1538485399081-7191377e8241?auto=format&fit=crop&w=900&q=80',
  busan: 'https://images.unsplash.com/photo-1578637387939-43a6d5630a85?auto=format&fit=crop&w=900&q=80',
  dubai: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=900&q=80',
  'abu dhabi': 'https://images.unsplash.com/photo-1512632578888-169bbbc64f33?auto=format&fit=crop&w=900&q=80',
  london: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=900&q=80',
  barcelona: 'https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=900&q=80',
  madrid: 'https://images.unsplash.com/photo-1539037116277-4db20889f2d4?auto=format&fit=crop&w=900&q=80',
  reykjavik: 'https://images.unsplash.com/photo-1476610182048-b716b8518aae?auto=format&fit=crop&w=900&q=80',
  bishkek: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=900&q=80',
  samarkand: 'https://images.unsplash.com/photo-1565008576549-57569a49371d?auto=format&fit=crop&w=900&q=80',
  tashkent: 'https://images.unsplash.com/photo-1596484552834-6a58f850e0a1?auto=format&fit=crop&w=900&q=80',
  bangkok: 'https://images.unsplash.com/photo-1508009603885-50cf7c579365?auto=format&fit=crop&w=900&q=80'
};

const FALLBACK_IMAGES = [
  'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=900&q=80'
];

// DOM Elements
const gridEl = document.getElementById('destinations-grid');
const loadingEl = document.getElementById('loading-state');
const emptyEl = document.getElementById('empty-state');
const resultsTitleEl = document.getElementById('results-title');
const resultsSubtitleEl = document.getElementById('results-subtitle');

const countryFilterInput = document.getElementById('country-filter');
const countrySelectEl = document.getElementById('country-select');
const sortSelectEl = document.getElementById('sort-select');
const countryChipsEl = document.getElementById('country-chips');
const applyFilterBtn = document.getElementById('apply-filter-btn');
const resetFilterBtn = document.getElementById('reset-filter-btn');
const emptyResetBtn = document.getElementById('empty-reset-btn');

const statTotalEl = document.getElementById('stat-total');
const statVisitedEl = document.getElementById('stat-visited');
const statBudgetEl = document.getElementById('stat-budget');
const navCountEl = document.getElementById('nav-count');
const navBookingsEl = document.getElementById('nav-bookings');

const formEl = document.getElementById('destination-form');
const feedbackEl = document.getElementById('form-feedback');
const submitBtn = document.getElementById('submit-btn');

// Modal & Ticket Registration Elements
const modalEl = document.getElementById('ticket-modal');
const closeModalBtn = document.getElementById('close-modal-btn');
const regFormEl = document.getElementById('ticket-register-form');
const regFeedbackEl = document.getElementById('reg-feedback');
const passengerNameInput = document.getElementById('passenger-name');
const passengerContactInput = document.getElementById('passenger-contact');
const departureDateInput = document.getElementById('departure-date');
const ticketCountSelect = document.getElementById('ticket-count');
const regTotalPriceEl = document.getElementById('reg-total-price');
const regListBoxEl = document.getElementById('registrations-box');
const regListEl = document.getElementById('registrations-list');

let allDestinationsCache = [];
let currentDisplayed = [];
let activeCountry = '';
let selectedDestination = null;

function loadRegistrations() {
  try {
    const raw = localStorage.getItem(BOOKINGS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRegistrations(list) {
  try {
    localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

function updateBookingCounter() {
  const bookings = loadRegistrations();
  navBookingsEl.textContent = bookings.length;
}

function formatKzt(amount) {
  return `${Number(amount || 0).toLocaleString('en-US')} KZT`;
}

function getDestinationImage(city, index = 0) {
  const key = String(city || '').trim().toLowerCase();
  return CITY_IMAGES[key] || FALLBACK_IMAGES[index % FALLBACK_IMAGES.length];
}

function getSeasonClass(season) {
  const s = String(season || '').trim().toLowerCase();
  if (s === 'spring') return 'season-spring';
  if (s === 'summer') return 'season-summer';
  if (s === 'autumn' || s === 'fall') return 'season-autumn';
  return 'season-winter';
}

function showFeedback(el, message, type = 'error') {
  el.textContent = message;
  el.className = `feedback ${type}`;
  el.classList.remove('hidden');
}

function hideFeedback(el) {
  el.classList.add('hidden');
}

function updateStats(items) {
  const total = items.length;
  const visitedCount = items.filter((item) => Boolean(item.visited)).length;
  const totalBudget = items.reduce((sum, item) => sum + (Number(item.budgetKzt) || 0), 0);

  statTotalEl.textContent = total;
  statVisitedEl.textContent = visitedCount;
  statBudgetEl.textContent = formatKzt(totalBudget);
  navCountEl.textContent = allDestinationsCache.length || total;
  updateBookingCounter();
}

function populateCountryControls(items) {
  const countries = [...new Set(items.map((d) => d.country).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b)
  );

  const currentSelectValue = countrySelectEl.value;
  countrySelectEl.innerHTML = '<option value="">All Countries</option>';
  countries.forEach((country) => {
    const opt = document.createElement('option');
    opt.value = country;
    opt.textContent = country;
    countrySelectEl.appendChild(opt);
  });
  countrySelectEl.value = activeCountry || currentSelectValue || '';

  countryChipsEl.innerHTML = '';
  const allChip = document.createElement('button');
  allChip.type = 'button';
  allChip.className = `chip ${activeCountry === '' ? 'active' : ''}`;
  allChip.textContent = 'All';
  allChip.addEventListener('click', () => applyCountryFilter(''));
  countryChipsEl.appendChild(allChip);

  countries.forEach((country) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `chip ${activeCountry.toLowerCase() === country.toLowerCase() ? 'active' : ''}`;
    chip.textContent = country;
    chip.addEventListener('click', () => applyCountryFilter(country));
    countryChipsEl.appendChild(chip);
  });
}

function sortDestinations(items) {
  const mode = sortSelectEl.value;
  const copy = [...items];
  if (mode === 'asc') {
    copy.sort((a, b) => Number(a.budgetKzt) - Number(b.budgetKzt));
  } else if (mode === 'desc') {
    copy.sort((a, b) => Number(b.budgetKzt) - Number(a.budgetKzt));
  }
  return copy;
}

function renderDestinations(items) {
  currentDisplayed = items;
  const sorted = sortDestinations(items);
  updateStats(sorted);

  const allBookings = loadRegistrations();
  gridEl.innerHTML = '';

  if (sorted.length === 0) {
    emptyEl.classList.remove('hidden');
    return;
  }

  emptyEl.classList.add('hidden');

  sorted.forEach((dest, idx) => {
    const card = document.createElement('article');
    card.className = 'dest-card';

    const imgUrl = getDestinationImage(dest.city, idx);
    const seasonClass = getSeasonClass(dest.bestSeason);
    const isVisited = Boolean(dest.visited);
    const hasBooking = allBookings.some((b) => b.destinationId === dest.id);

    card.innerHTML = `
      <div class="card-media">
        <img src="${imgUrl}" alt="${dest.city}, ${dest.country}" loading="lazy" />
        <span class="season-badge ${seasonClass}">${dest.bestSeason || 'Any Season'}</span>
      </div>
      <div class="card-body">
        <div class="card-title-row">
          <div>
            <h3 class="card-title">${dest.city}, ${dest.country}</h3>
            <span class="card-country">From ${DEPARTURE_CITY} (${DEPARTURE_CODE}) • ${dest.bestSeason}</span>
          </div>
        </div>
        <div class="card-price">${formatKzt(dest.budgetKzt)}</div>
        <div class="card-footer">
          <span class="status-tag ${isVisited ? 'visited' : 'planned'}">
            ${isVisited ? '✔ Visited' : '● Want to Visit'}
          </span>
          <button type="button" class="card-btn ${hasBooking ? 'booked' : ''}">
            ${hasBooking ? 'Ticket Registered' : 'Book Ticket'}
          </button>
        </div>
      </div>
    `;

    card.querySelector('.card-btn').addEventListener('click', () => openTicketModal(dest));
    gridEl.appendChild(card);
  });
}

function updateModalTotalFare() {
  if (!selectedDestination) return;
  const count = Math.max(1, Number(ticketCountSelect.value) || 1);
  const unitPrice = Number(selectedDestination.budgetKzt) || 0;
  regTotalPriceEl.textContent = formatKzt(unitPrice * count);
}

function renderDestinationRegistrations(destId) {
  const list = loadRegistrations().filter((item) => item.destinationId === destId);
  regListEl.innerHTML = '';

  if (list.length === 0) {
    regListBoxEl.classList.add('hidden');
    return;
  }

  regListBoxEl.classList.remove('hidden');
  list.forEach((rec) => {
    const li = document.createElement('li');
    li.className = 'reg-item';
    li.innerHTML = `
      <div>
        <strong>${rec.passengerName}</strong> • <span>${DEPARTURE_CODE} → ${rec.destinationCode}</span> • <span>${rec.passengers} pax</span> • <span>${rec.departureDate}</span>
      </div>
      <span class="reg-code">${rec.bookingCode}</span>
    `;
    regListEl.appendChild(li);
  });
}

function openTicketModal(dest) {
  selectedDestination = dest;
  hideFeedback(regFeedbackEl);
  regFormEl.reset();
  ticketCountSelect.value = '1';

  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  departureDateInput.value = tomorrow;

  document.getElementById('modal-city').textContent = `${dest.city}, ${dest.country}`;
  document.getElementById('modal-country').textContent = dest.country;
  document.getElementById('modal-dest-code').textContent = String(dest.city || 'DST')
    .replace(/[^a-zA-Z]/g, '')
    .slice(0, 3)
    .toUpperCase()
    .padEnd(3, 'X');
  document.getElementById('modal-budget').textContent = formatKzt(dest.budgetKzt);
  document.getElementById('modal-status').textContent = dest.visited ? 'Visited ✔' : 'Planned / Ready to Book';

  const badge = document.getElementById('modal-season-badge');
  badge.textContent = dest.bestSeason;
  badge.className = `season-badge ${getSeasonClass(dest.bestSeason)}`;

  updateModalTotalFare();
  renderDestinationRegistrations(dest.id);
  modalEl.classList.remove('hidden');
  passengerNameInput.focus();
}

function closeTicketModal() {
  modalEl.classList.add('hidden');
  selectedDestination = null;
}

regFormEl.addEventListener('submit', (e) => {
  e.preventDefault();
  hideFeedback(regFeedbackEl);

  if (!selectedDestination) return;

  const fullName = passengerNameInput.value.trim();
  const contact = passengerContactInput.value.trim();
  const departureDate = departureDateInput.value;
  const passengers = Number(ticketCountSelect.value) || 1;

  if (!fullName || fullName.length < 2) {
    showFeedback(regFeedbackEl, 'Please enter passenger full name (at least 2 characters).', 'error');
    return;
  }

  if (!contact || contact.length < 4) {
    showFeedback(regFeedbackEl, 'Please enter a valid email address or phone number.', 'error');
    return;
  }

  if (!departureDate) {
    showFeedback(regFeedbackEl, 'Please select a departure date.', 'error');
    return;
  }

  const destCode = String(selectedDestination.city || 'DST')
    .replace(/[^a-zA-Z]/g, '')
    .slice(0, 3)
    .toUpperCase()
    .padEnd(3, 'X');
  const bookingCode = `NQZ-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
  const totalFare = (Number(selectedDestination.budgetKzt) || 0) * passengers;

  const newRegistration = {
    bookingCode,
    departureCity: DEPARTURE_CITY,
    departureCode: DEPARTURE_CODE,
    destinationCode: destCode,
    destinationId: selectedDestination.id,
    city: selectedDestination.city,
    country: selectedDestination.country,
    passengerName: fullName,
    contact,
    departureDate,
    passengers,
    totalFare,
    createdAt: new Date().toISOString()
  };

  const currentBookings = loadRegistrations();
  currentBookings.unshift(newRegistration);
  saveRegistrations(currentBookings);

  renderDestinationRegistrations(selectedDestination.id);
  updateBookingCounter();
  renderDestinations(currentDisplayed);

  showFeedback(
    regFeedbackEl,
    `Ticket registered from ${DEPARTURE_CITY} (${DEPARTURE_CODE})! Code: ${bookingCode} for ${fullName} (${passengers} pax, ${formatKzt(totalFare)}).`,
    'success'
  );
  regFormEl.reset();
  ticketCountSelect.value = '1';
  departureDateInput.value = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  updateModalTotalFare();
});

ticketCountSelect.addEventListener('change', updateModalTotalFare);

async function fetchDestinations(country = '') {
  loadingEl.classList.remove('hidden');
  emptyEl.classList.add('hidden');
  gridEl.innerHTML = '';

  try {
    const trimmed = country.trim();
    const url = trimmed
      ? `${API_BASE}?country=${encodeURIComponent(trimmed)}`
      : API_BASE;

    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to load destinations');
    }

    if (!trimmed) {
      allDestinationsCache = data;
    } else if (allDestinationsCache.length === 0) {
      fetch(API_BASE)
        .then((r) => (r.ok ? r.json() : []))
        .then((full) => {
          if (Array.isArray(full)) {
            allDestinationsCache = full;
            populateCountryControls(allDestinationsCache);
          }
        })
        .catch(() => {});
    }

    populateCountryControls(allDestinationsCache.length ? allDestinationsCache : data);

    if (trimmed) {
      resultsTitleEl.textContent = `Destinations in "${trimmed}"`;
      resultsSubtitleEl.textContent = `Filtered via GET ${url}`;
    } else {
      resultsTitleEl.textContent = 'All Dream Destinations';
      resultsSubtitleEl.textContent = 'Showing all saved destinations from your wishlist';
    }

    renderDestinations(data);
  } catch (err) {
    emptyEl.classList.remove('hidden');
    emptyEl.querySelector('h3').textContent = 'Could not load destinations';
    emptyEl.querySelector('p').textContent = err.message;
  } finally {
    loadingEl.classList.add('hidden');
  }
}

function applyCountryFilter(countryValue) {
  activeCountry = countryValue.trim();
  countryFilterInput.value = activeCountry;
  countrySelectEl.value = activeCountry;
  fetchDestinations(activeCountry);
}

// Event Listeners
applyFilterBtn.addEventListener('click', () => {
  applyCountryFilter(countryFilterInput.value);
});

countryFilterInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    applyCountryFilter(countryFilterInput.value);
  }
});

countrySelectEl.addEventListener('change', () => {
  applyCountryFilter(countrySelectEl.value);
});

sortSelectEl.addEventListener('change', () => {
  renderDestinations(currentDisplayed);
});

resetFilterBtn.addEventListener('click', () => applyCountryFilter(''));
emptyResetBtn.addEventListener('click', () => applyCountryFilter(''));

formEl.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideFeedback(feedbackEl);

  const payload = {
    city: document.getElementById('city').value.trim(),
    country: document.getElementById('country').value.trim(),
    bestSeason: document.getElementById('bestSeason').value,
    budgetKzt: Number(document.getElementById('budgetKzt').value),
    visited: document.getElementById('visited').checked
  };

  submitBtn.disabled = true;
  submitBtn.textContent = 'Saving...';

  try {
    const response = await fetch(API_BASE, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    if (!response.ok) {
      showFeedback(feedbackEl, result.error || 'Invalid destination data.', 'error');
      return;
    }

    showFeedback(feedbackEl, `Successfully added ${result.city}, ${result.country}!`, 'success');
    formEl.reset();

    const allRes = await fetch(API_BASE);
    if (allRes.ok) {
      allDestinationsCache = await allRes.json();
    }
    await fetchDestinations(activeCountry);
  } catch {
    showFeedback(feedbackEl, 'Network error while connecting to server.', 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Add to Wishlist';
  }
});

closeModalBtn.addEventListener('click', closeTicketModal);
modalEl.addEventListener('click', (e) => {
  if (e.target === modalEl) closeTicketModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modalEl.classList.contains('hidden')) {
    closeTicketModal();
  }
});

// Initial load
updateBookingCounter();
fetchDestinations();