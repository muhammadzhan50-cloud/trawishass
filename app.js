const STORAGE_KEY = "wanderlist_gh_destinations_v1";
const BOOKINGS_KEY = "wanderlist_gh_bookings_v1";

const state = {
  destinations: [],
  bookings: [],
  filters: {
    country: "",
    sort: "recommended"
  },
  selectedDestination: null
};

const dom = {
  countryInput: document.getElementById("country-input"),
  countrySelect: document.getElementById("country-select"),
  sortSelect: document.getElementById("sort-select"),
  searchBtn: document.getElementById("search-btn"),
  resetBtn: document.getElementById("reset-btn"),
  quickChips: document.getElementById("quick-chips"),
  grid: document.getElementById("destinations-grid"),
  statusMessage: document.getElementById("status-message"),
  statTotal: document.getElementById("stat-total"),
  statVisited: document.getElementById("stat-visited"),
  statBudget: document.getElementById("stat-budget"),
  navCount: document.getElementById("nav-count"),
  navBookings: document.getElementById("nav-bookings"),
  addForm: document.getElementById("add-destination-form"),
  cityInput: document.getElementById("city-input"),
  countryFieldInput: document.getElementById("country-field-input"),
  seasonSelect: document.getElementById("season-select"),
  budgetInput: document.getElementById("budget-input"),
  visitedCheckbox: document.getElementById("visited-checkbox"),
  formFeedback: document.getElementById("form-feedback"),
  modal: document.getElementById("ticket-modal"),
  closeModalBtn: document.getElementById("close-modal-btn"),
  modalTitle: document.getElementById("modal-title"),
  modalDestCode: document.getElementById("modal-dest-code"),
  modalDestCountry: document.getElementById("modal-dest-country"),
  modalUnitPrice: document.getElementById("modal-unit-price"),
  modalSeason: document.getElementById("modal-season"),
  modalTotalFare: document.getElementById("modal-total-fare"),
  ticketForm: document.getElementById("ticket-form"),
  passengerName: document.getElementById("passenger-name"),
  passengerContact: document.getElementById("passenger-contact"),
  departureDate: document.getElementById("departure-date"),
  passengerCount: document.getElementById("passenger-count"),
  ticketFeedback: document.getElementById("ticket-feedback")
};

function formatKzt(value) {
  const num = Number(value) || 0;
  return `${num.toLocaleString("en-US")} KZT`;
}

function makeCode(city) {
  const clean = String(city || "DST").replace(/[^a-zA-Z]/g, "").toUpperCase();
  return (clean.slice(0, 3) || "DST").padEnd(3, "X");
}

function loadBookings() {
  try {
    const raw = localStorage.getItem(BOOKINGS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    state.bookings = Array.isArray(parsed) ? parsed : [];
  } catch {
    state.bookings = [];
  }
}

function saveBookings() {
  try {
    localStorage.setItem(BOOKINGS_KEY, JSON.stringify(state.bookings));
  } catch {
    // Ignore storage quota errors
  }
}

function loadSavedDestinations() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function saveDestinationsToStorage(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

async function fetchDestinationsData() {
  const cached = loadSavedDestinations();
  if (cached && cached.length > 0) {
    return cached;
  }

  // Try local ./destinations.json first (works on GitHub Pages)
  try {
    const res = await fetch("./destinations.json", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      const list = Array.isArray(data) ? data : Array.isArray(data?.destinations) ? data.destinations : [];
      if (list.length > 0) {
        saveDestinationsToStorage(list);
        return list;
      }
    }
  } catch {
    // Fallback to API if running locally with Node server
  }

  const apiRes = await fetch("/api/destinations");
  if (!apiRes.ok) {
    throw new Error("Could not load destinations");
  }
  const apiData = await apiRes.json();
  return Array.isArray(apiData) ? apiData : Array.isArray(apiData?.destinations) ? apiData.destinations : [];
}

function populateCountryFilters(items) {
  const countries = Array.from(
    new Set(items.map((item) => String(item.country || "").trim()).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));

  const currentSelect = dom.countrySelect.value;
  dom.countrySelect.innerHTML = `<option value="">All Countries</option>`;
  for (const country of countries) {
    const opt = document.createElement("option");
    opt.value = country;
    opt.textContent = country;
    dom.countrySelect.appendChild(opt);
  }
  if (countries.includes(currentSelect)) {
    dom.countrySelect.value = currentSelect;
  }

  dom.quickChips.innerHTML = "";
  const allBtn = document.createElement("button");
  allBtn.type = "button";
  allBtn.className = `chip ${state.filters.country === "" ? "active" : ""}`;
  allBtn.dataset.country = "";
  allBtn.textContent = "All";
  allBtn.addEventListener("click", () => {
    state.filters.country = "";
    dom.countryInput.value = "";
    dom.countrySelect.value = "";
    renderAll();
  });
  dom.quickChips.appendChild(allBtn);

  for (const country of countries) {
    const btn = document.createElement("button");
    btn.type = "button";
    const isActive = state.filters.country.toLowerCase() === country.toLowerCase();
    btn.className = `chip ${isActive ? "active" : ""}`;
    btn.dataset.country = country;
    btn.textContent = country;
    btn.addEventListener("click", () => {
      state.filters.country = country;
      dom.countryInput.value = country;
      dom.countrySelect.value = country;
      renderAll();
    });
    dom.quickChips.appendChild(btn);
  }
}

function getFilteredDestinations() {
  const query = state.filters.country.trim().toLowerCase();
  let list = state.destinations.filter((item) => {
    if (!query) return true;
    const country = String(item.country || "").toLowerCase();
    const city = String(item.city || "").toLowerCase();
    return country.includes(query) || city.includes(query);
  });

  if (state.filters.sort === "asc") {
    list = [...list].sort((a, b) => (Number(a.budgetKzt) || 0) - (Number(b.budgetKzt) || 0));
  } else if (state.filters.sort === "desc") {
    list = [...list].sort((a, b) => (Number(b.budgetKzt) || 0) - (Number(a.budgetKzt) || 0));
  }

  return list;
}

function updateStats(visibleList) {
  const totalCount = state.destinations.length;
  const visitedCount = state.destinations.filter((d) => Boolean(d.visited)).length;
  const totalBudget = visibleList.reduce((sum, d) => sum + (Number(d.budgetKzt) || 0), 0);

  dom.statTotal.textContent = String(totalCount);
  dom.statVisited.textContent = String(visitedCount);
  dom.statBudget.textContent = formatKzt(totalBudget);
  dom.navCount.textContent = String(totalCount);
  dom.navBookings.textContent = String(state.bookings.length);
}

function renderCards(list) {
  dom.grid.innerHTML = "";

  if (!list.length) {
    dom.statusMessage.hidden = false;
    dom.statusMessage.textContent = "No destinations found matching your filter.";
    return;
  }

  dom.statusMessage.hidden = true;

  for (const item of list) {
    const card = document.createElement("article");
    card.className = "destination-card";

    const season = item.bestSeason || "Any Season";
    const city = item.city || "Unknown City";
    const country = item.country || "Unknown Country";
    const budget = Number(item.budgetKzt) || 0;
    const visited = Boolean(item.visited);

    const top = document.createElement("div");
    top.className = "card-top";
    top.innerHTML = `<span class="season-badge">${season}</span>`;

    const title = document.createElement("h3");
    title.className = "card-title";
    title.textContent = `${city}, ${country}`;

    const route = document.createElement("p");
    route.className = "card-route";
    route.textContent = `From Astana (NQZ) • ${season}`;

    const price = document.createElement("p");
    price.className = "card-price";
    price.textContent = formatKzt(budget);

    const footer = document.createElement("div");
    footer.className = "card-footer";

    const statusSpan = document.createElement("span");
    statusSpan.className = visited ? "status-visited" : "status-wishlist";
    statusSpan.textContent = visited ? "Visited" : "Want to Visit";

    const bookBtn = document.createElement("button");
    bookBtn.type = "button";
    bookBtn.className = "btn btn-primary btn-sm";
    bookBtn.textContent = "Book Ticket";
    bookBtn.addEventListener("click", () => openTicketModal(item));

    footer.appendChild(statusSpan);
    footer.appendChild(bookBtn);

    card.appendChild(top);
    card.appendChild(title);
    card.appendChild(route);
    card.appendChild(price);
    card.appendChild(footer);

    dom.grid.appendChild(card);
  }
}

function renderAll() {
  populateCountryFilters(state.destinations);
  const filtered = getFilteredDestinations();
  updateStats(filtered);
  renderCards(filtered);
}

function updateModalTotal() {
  if (!state.selectedDestination) return;
  const unit = Number(state.selectedDestination.budgetKzt) || 0;
  const count = Number(dom.passengerCount.value) || 1;
  dom.modalTotalFare.textContent = formatKzt(unit * count);
}

function openTicketModal(destination) {
  state.selectedDestination = destination;
  dom.modalTitle.textContent = `${destination.city}, ${destination.country}`;
  dom.modalDestCode.textContent = makeCode(destination.city);
  dom.modalDestCountry.textContent = destination.country || "";
  dom.modalUnitPrice.textContent = formatKzt(destination.budgetKzt);
  dom.modalSeason.textContent = destination.bestSeason || "-";
  dom.passengerCount.value = "1";
  dom.ticketFeedback.textContent = "";
  updateModalTotal();
  dom.modal.hidden = false;
}

function closeTicketModal() {
  dom.modal.hidden = true;
  state.selectedDestination = null;
  dom.ticketForm.reset();
}

function validateNewDestination(payload) {
  if (!payload.city || payload.city.trim().length < 2) {
    return "City name must be at least 2 characters.";
  }
  if (!payload.country || payload.country.trim().length < 2) {
    return "Country name must be at least 2 characters.";
  }
  if (!payload.bestSeason) {
    return "Please select the best season.";
  }
  if (!Number.isFinite(payload.budgetKzt) || payload.budgetKzt < 0) {
    return "Budget must be a non-negative number.";
  }
  return null;
}

function bindEvents() {
  dom.searchBtn.addEventListener("click", () => {
    state.filters.country = dom.countryInput.value.trim() || dom.countrySelect.value;
    state.filters.sort = dom.sortSelect.value;
    renderAll();
  });

  dom.countryInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      state.filters.country = dom.countryInput.value.trim();
      dom.countrySelect.value = "";
      renderAll();
    }
  });

  dom.countrySelect.addEventListener("change", () => {
    state.filters.country = dom.countrySelect.value;
    dom.countryInput.value = dom.countrySelect.value;
    renderAll();
  });

  dom.sortSelect.addEventListener("change", () => {
    state.filters.sort = dom.sortSelect.value;
    renderAll();
  });

  dom.resetBtn.addEventListener("click", () => {
    state.filters.country = "";
    state.filters.sort = "recommended";
    dom.countryInput.value = "";
    dom.countrySelect.value = "";
    dom.sortSelect.value = "recommended";
    renderAll();
  });

  dom.addForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const payload = {
      id: `dest-${Date.now()}`,
      city: dom.cityInput.value.trim(),
      country: dom.countryFieldInput.value.trim(),
      bestSeason: dom.seasonSelect.value,
      budgetKzt: Number(dom.budgetInput.value),
      visited: Boolean(dom.visitedCheckbox.checked)
    };

    const errorMsg = validateNewDestination(payload);
    if (errorMsg) {
      dom.formFeedback.textContent = errorMsg;
      dom.formFeedback.className = "form-feedback error";
      return;
    }

    state.destinations = [payload, ...state.destinations];
    saveDestinationsToStorage(state.destinations);
    dom.addForm.reset();
    dom.formFeedback.textContent = `Added ${payload.city}, ${payload.country} to your wishlist.`;
    dom.formFeedback.className = "form-feedback success";
    renderAll();
  });

  dom.closeModalBtn.addEventListener("click", closeTicketModal);
  dom.modal.addEventListener("click", (e) => {
    if (e.target === dom.modal) {
      closeTicketModal();
    }
  });

  dom.passengerCount.addEventListener("change", updateModalTotal);

  dom.ticketForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!state.selectedDestination) return;

    const booking = {
      id: `book-${Date.now()}`,
      destination: `${state.selectedDestination.city}, ${state.selectedDestination.country}`,
      passenger: dom.passengerName.value.trim(),
      contact: dom.passengerContact.value.trim(),
      date: dom.departureDate.value,
      passengers: Number(dom.passengerCount.value) || 1,
      totalKzt: (Number(state.selectedDestination.budgetKzt) || 0) * (Number(dom.passengerCount.value) || 1)
    };

    state.bookings.push(booking);
    saveBookings();
    updateStats(getFilteredDestinations());
    dom.ticketFeedback.textContent = `Ticket registered for ${booking.passenger} (${formatKzt(booking.totalKzt)}).`;
    dom.ticketFeedback.className = "form-feedback success";
  });
}

async function init() {
  loadBookings();
  bindEvents();
  dom.statusMessage.hidden = false;
  dom.statusMessage.textContent = "Loading destinations...";

  try {
    state.destinations = await fetchDestinationsData();
    renderAll();
  } catch {
    dom.statusMessage.textContent = "Failed to load destinations.json.";
  }
}

init();
