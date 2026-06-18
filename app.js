// State Management
const state = {
  activeView: 'home1',
  isDarkMode: localStorage.getItem('theme-dark') === 'true',
  isRtl: localStorage.getItem('direction-rtl') === 'true',
  tareProfiles: [
    { id: 'T-1001', name: 'Mason Jar Medium', weight: 450, material: 'Glass', barcode: '84012903' },
    { id: 'T-1002', name: 'Cotton Bread Bag', weight: 35, material: 'Fabric', barcode: '72839102' }
  ],
  deliveryBins: [
    { id: 'BIN-420', status: 2, deposit: 10, window: '2026-06-20' } // 2 = Delivered
  ],
  adminStats: {
    totalSales: 12450.75,
    activeMembers: 1420,
    plasticSaved: 4.8, // tons
    binsCirculation: 340
  }
};

// DOM Elements & Event Listeners setup
document.addEventListener('DOMContentLoaded', () => {
  // Apply initial theme and direction from localStorage
  document.body.classList.toggle('dark-mode', state.isDarkMode);
  document.documentElement.setAttribute('dir', state.isRtl ? 'rtl' : 'ltr');
  document.body.setAttribute('dir', state.isRtl ? 'rtl' : 'ltr');

  initRouter();
  initThemeSync();
  initDirectionSync();
  initCalculator();
  initMapLocator();
  initTareManager();
  initBulkReorder();
  initBinTracker();
  initAdminAudit();
  initAccordion();
  initAuthForms();
  initCharts();
  initDashboardSidebarToggle();
  
  // Mobile Hamburger Toggle
  const hamburger = document.querySelector('.hamburger');
  const navMenu = document.querySelector('.nav-menu');
  
  if (hamburger && navMenu) {
    hamburger.addEventListener('click', () => {
      hamburger.classList.toggle('active');
      navMenu.classList.toggle('active');
    });
  }

  // Mobile Header Dropdown Toggle
  const navLinks = document.querySelectorAll('.nav-link');
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      if (window.innerWidth <= 1024) {
        const parentItem = link.closest('.nav-item');
        const dropdown = parentItem ? parentItem.querySelector('.dropdown-menu') : null;
        if (dropdown) {
          e.preventDefault();
          e.stopPropagation();
          dropdown.classList.toggle('mobile-open');
        }
      }
    });
  });
});

// Toast Notification Helper
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
      <polyline points="22 4 12 14.01 9 11.01"></polyline>
    </svg>
    <span>${message}</span>
  `;
  
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.transform = 'translateX(120%)';
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// 1. SPA Router
function initRouter() {
  const links = document.querySelectorAll('[data-view-target]');
  const globalHeader = document.querySelector('.global-header');
  const globalFooter = document.querySelector('.global-footer');

  links.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetView = link.getAttribute('data-view-target');
      navigateTo(targetView);

      // Close mobile navigation drawer if open
      const hamburger = document.querySelector('.hamburger');
      const navMenu = document.querySelector('.nav-menu');
      if (hamburger && navMenu) {
        hamburger.classList.remove('active');
        navMenu.classList.remove('active');
      }
    });
  });

  // Check initial search param/state if needed
  const urlParams = new URLSearchParams(window.location.search);
  const viewParam = urlParams.get('view');
  if (viewParam) {
    navigateTo(viewParam);
  } else {
    navigateTo('home1');
  }
}

function navigateTo(viewId) {
  state.activeView = viewId;
  
  // Update view visibility
  document.querySelectorAll('.spa-view').forEach(view => {
    view.classList.remove('active');
  });
  
  const activeViewEl = document.getElementById(`view-${viewId}`);
  if (activeViewEl) {
    activeViewEl.classList.add('active');
  }

  // Header, Footer & Public Page Container visibility control
  const globalHeader = document.querySelector('.global-header');
  const globalFooter = document.querySelector('.global-footer');
  const publicPageContainer = document.querySelector('.public-page');
  const body = document.body;

  if (viewId === 'user-dashboard' || viewId === 'admin-dashboard' || viewId === 'login' || viewId === 'register') {
    if (globalHeader) globalHeader.style.display = 'none';
    if (globalFooter) globalFooter.style.display = 'none';
    if (publicPageContainer) publicPageContainer.style.display = 'none';
    body.style.paddingTop = '0'; // Remove top bar padding
  } else {
    if (globalHeader) globalHeader.style.display = 'block';
    if (globalFooter) globalFooter.style.display = 'block';
    if (publicPageContainer) publicPageContainer.style.display = 'flex';
    body.style.paddingTop = 'var(--header-height)';
  }

  // Update navbar active link class
  document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
  document.querySelectorAll('[data-view-target]').forEach(el => el.classList.remove('active'));

  // Find all elements targeting the active view
  const activeTargets = document.querySelectorAll(`[data-view-target="${viewId}"]`);
  activeTargets.forEach(el => {
    el.classList.add('active');
    
    // Set parent nav-item as active
    const parentNavItem = el.closest('.nav-item');
    if (parentNavItem) {
      parentNavItem.classList.add('active');
    }
  });

  // Close mobile navigation drawer
  const hamburger = document.querySelector('.hamburger');
  const navMenu = document.querySelector('.nav-menu');
  if (hamburger && navMenu) {
    hamburger.classList.remove('active');
    navMenu.classList.remove('active');
  }

  // Re-render components or charts if necessary
  if (viewId === 'user-dashboard') {
    renderUserCharts();
  } else if (viewId === 'admin-dashboard') {
    renderAdminCharts();
  }
  
  window.scrollTo(0, 0);
  showToast(`Navigated to ${viewId.charAt(0).toUpperCase() + viewId.slice(1).replace('-', ' ')}`, 'info');
}

// 2. Theme Toggling (Synchronized between header & dashboards)
function initThemeSync() {
  const themeToggles = document.querySelectorAll('.theme-toggle');
  
  themeToggles.forEach(toggle => {
    toggle.addEventListener('click', () => {
      state.isDarkMode = !state.isDarkMode;
      document.body.classList.toggle('dark-mode', state.isDarkMode);
      localStorage.setItem('theme-dark', state.isDarkMode);
      
      // Update charts grid/label colors for readability
      updateChartsTheme();
      
      showToast(state.isDarkMode ? 'Dark mode enabled' : 'Light mode enabled', 'info');
    });
  });
}

// 3. Direction (LTR/RTL) Toggling (Synchronized)
function initDirectionSync() {
  const dirToggles = document.querySelectorAll('.dir-toggle');
  
  // Set initial text
  dirToggles.forEach(toggle => {
    toggle.innerText = state.isRtl ? 'RTL' : 'LTR';
  });

  dirToggles.forEach(toggle => {
    toggle.addEventListener('click', () => {
      state.isRtl = !state.isRtl;
      const htmlDir = state.isRtl ? 'rtl' : 'ltr';
      document.documentElement.setAttribute('dir', htmlDir);
      document.body.setAttribute('dir', htmlDir);
      localStorage.setItem('direction-rtl', state.isRtl);
      
      // Update text in all toggles
      dirToggles.forEach(t => {
        t.innerText = state.isRtl ? 'RTL' : 'LTR';
      });
      
      showToast(state.isRtl ? 'Direction set to RTL' : 'Direction set to LTR', 'info');
    });
  });
}

// 4. Interactive waste reduction calculator (Home 1)
function initCalculator() {
  const sliders = document.querySelectorAll('.calc-slider');
  const totalSavedEl = document.getElementById('calc-saved-weight');
  const co2El = document.getElementById('calc-co2');
  const pointsEl = document.getElementById('calc-points');

  if (!sliders.length) return;

  function recalculate() {
    let totalPlasticsSaved = 0;
    
    sliders.forEach(slider => {
      const val = parseInt(slider.value, 10);
      const factor = parseFloat(slider.getAttribute('data-factor') || '0.1');
      const valBadge = document.getElementById(`${slider.id}-val`);
      if (valBadge) valBadge.innerText = val;
      
      totalPlasticsSaved += val * factor;
    });

    const yearlySaved = totalPlasticsSaved * 52; // kg per year
    const co2Saved = yearlySaved * 6; // ~6kg CO2 per kg plastic saved
    const loyaltyPointsEarned = Math.round(yearlySaved * 10);

    if (totalSavedEl) totalSavedEl.innerText = yearlySaved.toFixed(1);
    if (co2El) co2El.innerText = co2Saved.toFixed(0);
    if (pointsEl) pointsEl.innerText = loyaltyPointsEarned;
  }

  sliders.forEach(slider => {
    slider.addEventListener('input', recalculate);
  });

  recalculate(); // Init values
}

// 5. Leaflet Map Locator (Home 2)
function initMapLocator() {
  const mapElement = document.getElementById('leaflet-map');
  if (!mapElement) return;

  // Portland coordinates base
  const map = L.map('leaflet-map', {
    center: [45.5152, -122.6846],
    zoom: 12,
    zoomControl: false
  });

  // Custom beautiful light voyager tile layer matching our premium theme
  L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
  }).addTo(map);

  L.control.zoom({ position: 'topright' }).addTo(map);

  const locations = [
    {
      id: 'downtown',
      title: 'EcoRefill Downtown',
      coords: [45.5152, -122.6846],
      address: '142 Pine Street, Metro District',
      hours: '8:00 AM - 8:00 PM'
    },
    {
      id: 'northside',
      title: 'Northside Bulk Emporium',
      coords: [45.5586, -122.6800],
      address: '789 Oak Boulevard, Northside',
      hours: '9:00 AM - 7:00 PM'
    },
    {
      id: 'westend',
      title: 'West End Green Market',
      coords: [45.5200, -122.7100],
      address: '23 Orchard Ave, West End',
      hours: '8:00 AM - 9:00 PM'
    }
  ];

  const markers = {};

  // Custom green marker icon
  const greenIcon = L.icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  });

  locations.forEach(loc => {
    const marker = L.marker(loc.coords, { icon: greenIcon })
      .addTo(map)
      .bindPopup(`
        <div style="font-family: var(--font-body); padding: 8px;">
          <h4 style="margin: 0 0 4px 0; color: var(--primary); font-family: var(--font-heading); font-size: 1.05rem;">${loc.title}</h4>
          <p style="margin: 0 0 8px 0; font-size: 0.85rem; color: var(--text-muted); line-height: 1.4;">${loc.address}</p>
          <span style="font-size: 0.8rem; background-color: var(--accent-light); color: var(--accent); padding: 3px 6px; border-radius: 4px; font-weight: bold; display: inline-block;">Open: ${loc.hours}</span>
        </div>
      `);

    markers[loc.id] = marker;

    marker.on('click', () => {
      const sidebarCards = document.querySelectorAll('.locator-card');
      sidebarCards.forEach(card => {
        const cardTitle = card.querySelector('h4').innerText;
        if (cardTitle === loc.title) {
          sidebarCards.forEach(c => c.classList.remove('active'));
          card.classList.add('active');
          card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    });
  });

  const locatorCards = document.querySelectorAll('.locator-card');
  locatorCards.forEach((card, index) => {
    card.addEventListener('click', () => {
      locatorCards.forEach(c => c.classList.remove('active'));
      card.classList.add('active');

      const loc = locations[index];
      if (loc) {
        map.setView(loc.coords, 13, { animate: true });
        markers[loc.id].openPopup();
        showToast(`Selected store: ${loc.title}`, 'info');
      }
    });
  });

  // Handle redraw / viewport size updates on view target switches
  const links = document.querySelectorAll('[data-view-target]');
  links.forEach(link => {
    link.addEventListener('click', () => {
      setTimeout(() => {
        map.invalidateSize();
      }, 300);
    });
  });
}


// 6. Tare-Weight Profile Manager (User Dashboard)
function initTareManager() {
  const form = document.getElementById('add-tare-form');
  const profileListEl = document.getElementById('tare-profiles-list');
  const searchInput = document.getElementById('tare-search');

  if (!form || !profileListEl) return;

  function renderProfiles(list = state.tareProfiles) {
    profileListEl.innerHTML = '';
    
    if (list.length === 0) {
      profileListEl.innerHTML = '<div style="padding: 20px; text-align: center; color: var(--text-muted);">No containers found.</div>';
      return;
    }

    list.forEach(p => {
      const item = document.createElement('div');
      item.className = 'tare-profile-item';
      item.innerHTML = `
        <div class="profile-main-info">
          <h5>${p.name}</h5>
          <span>Material: ${p.material} | ID: ${p.id}</span>
        </div>
        <div style="display:flex; align-items:center; gap: 12px;">
          <div class="profile-badge">${p.weight}g</div>
          <button class="btn btn-outline" style="padding: 4px 8px; font-size: 0.8rem;" onclick="simulatePrintBarcode('${p.name}', '${p.barcode}')">
            Print Label
          </button>
        </div>
      `;
      profileListEl.appendChild(item);
    });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('container-name').value;
    const weight = parseInt(document.getElementById('container-weight').value, 10);
    const material = document.getElementById('container-material').value;
    
    if (!name || isNaN(weight)) return;

    const newProfile = {
      id: `T-${1000 + state.tareProfiles.length + 1}`,
      name,
      weight,
      material,
      barcode: Math.floor(10000000 + Math.random() * 90000000).toString()
    };

    state.tareProfiles.push(newProfile);
    renderProfiles();
    form.reset();
    showToast('Successfully registered new container tare-weight!');
  });

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      const query = e.target.value.toLowerCase();
      const filtered = state.tareProfiles.filter(p => p.name.toLowerCase().includes(query) || p.material.toLowerCase().includes(query));
      renderProfiles(filtered);
    });
  }

  // Global access for printed barcode click
  window.simulatePrintBarcode = (name, barcode) => {
    showToast(`Printing sticker label for ${name} [Barcode: ${barcode}]...`);
  };

  renderProfiles();
}

// 7. Bulk Dry Items Reorder Sliders (User Dashboard)
function initBulkReorder() {
  const rows = document.querySelectorAll('.bulk-reorder-item');
  if (!rows.length) return;

  rows.forEach(row => {
    const slider = row.querySelector('.calc-slider');
    const valueBadge = row.querySelector('.calc-value-badge');
    const priceText = row.querySelector('.bulk-price-calc');
    const basePrice = parseFloat(slider.getAttribute('data-price') || '1.0');

    function updatePrice() {
      const quantity = parseFloat(slider.value);
      valueBadge.innerText = `${quantity} kg`;
      const totalPrice = quantity * basePrice;
      const originalPrice = quantity * (basePrice * 1.25); // 25% savings in bulk
      const savings = originalPrice - totalPrice;
      
      priceText.innerHTML = `<strong>$${totalPrice.toFixed(2)}</strong> <span style="font-size:0.75rem; color:var(--status-success);">Saved $${savings.toFixed(2)}</span>`;
    }

    slider.addEventListener('input', updatePrice);
    updatePrice();
  });

  window.orderBulkRefill = (productName) => {
    showToast(`Added refill request for ${productName} to your delivery bin!`);
  };
}

// 8. Delivery Bin Tracker (User Dashboard)
function initBinTracker() {
  const steps = document.querySelectorAll('.bin-flow-step');
  const triggerBtn = document.getElementById('schedule-bin-pickup-btn');

  if (!steps.length) return;

  function renderTracker() {
    const currentStatus = state.deliveryBins[0].status; // e.g. 2
    steps.forEach((step, idx) => {
      step.classList.remove('active', 'completed');
      if (idx < currentStatus) {
        step.classList.add('completed');
        step.querySelector('.bin-flow-dot').innerHTML = '✓';
      } else if (idx === currentStatus) {
        step.classList.add('active');
        step.querySelector('.bin-flow-dot').innerHTML = idx + 1;
      } else {
        step.querySelector('.bin-flow-dot').innerHTML = idx + 1;
      }
    });
  }

  if (triggerBtn) {
    triggerBtn.addEventListener('click', () => {
      if (state.deliveryBins[0].status === 2) {
        state.deliveryBins[0].status = 3; // Empty return scheduled
        renderTracker();
        showToast('Empty bin pickup scheduled! Leave the empty bin on your porch.');
        triggerBtn.innerText = 'Pickup Scheduled';
        triggerBtn.disabled = true;
      }
    });
  }

  renderTracker();
}

// 9. Admin Member Waste Audit Form (Admin Dashboard)
function initAdminAudit() {
  const auditForm = document.getElementById('admin-audit-form');
  if (!auditForm) return;

  auditForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const memberId = document.getElementById('audit-member-id').value;
    const weight = parseFloat(document.getElementById('audit-weight').value);
    
    if (!memberId || isNaN(weight)) return;

    // Update simulation state
    state.adminStats.plasticSaved += (weight * 0.25) / 1000; // 25% of weight saved as packaging
    
    // Update statistical cards
    const statSavingEl = document.getElementById('admin-stat-plastic');
    if (statSavingEl) {
      statSavingEl.innerText = `${state.adminStats.plasticSaved.toFixed(2)} Tons`;
    }

    showToast(`Audit complete for Member ${memberId}! Logged ${weight}kg refill. Added ${(weight * 10).toFixed(0)} loyalty points.`);
    auditForm.reset();
  });

  window.simulateBinScan = () => {
    state.adminStats.binsCirculation -= 1;
    const countEl = document.getElementById('admin-stat-bins');
    if (countEl) countEl.innerText = state.adminStats.binsCirculation;
    showToast('Scanned returned bin #BIN-420. Checked into system, updated status to "Sanitized". Deposit refunded.');
  };
}

// 10. FAQ Accordions (Home 2)
function initAccordion() {
  const faqQuestions = document.querySelectorAll('.faq-question');
  faqQuestions.forEach(q => {
    q.addEventListener('click', () => {
      const item = q.closest('.faq-item');
      const isActive = item.classList.contains('active');
      
      document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('active'));
      if (!isActive) {
        item.classList.add('active');
      }
    });
  });
}

// 11. Login / Register Pages Form Handlers
function initAuthForms() {
  const loginForm = document.getElementById('login-page-form');
  const registerForm = document.getElementById('register-page-form');

  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('login-page-email').value;
      showToast('Logged in successfully!');
      
      // Simulate redirection to User Dashboard
      setTimeout(() => {
        navigateTo('user-dashboard');
      }, 800);
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('register-page-name').value;
      const email = document.getElementById('register-page-email').value;
      showToast(`Account created for ${name}! Please sign in.`);
      
      // Simulate redirection to Login Page
      setTimeout(() => {
        navigateTo('login');
      }, 800);
    });
  }
}

// 12. Charts Integration using Chart.js
let charts = {};

function initCharts() {
  // We will initialize placeholders. Dynamic rendering occurs when user clicks dashboard view.
}

function getChartColors() {
  const isDark = document.body.classList.contains('dark-mode');
  return {
    text: isDark ? '#d9eee1' : '#1b4332',
    mutedText: isDark ? '#a8cbb4' : '#6b7c75',
    grid: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)',
    primary: '#2d9e4c',
    primaryLight: 'rgba(45, 158, 76, 0.15)',
    accent: '#1b4332',
    accentLight: 'rgba(27, 67, 50, 0.2)'
  };
}

function renderUserCharts() {
  const colors = getChartColors();
  
  // 1. Line Chart: Monthly Plastic Savings Trend
  const ctxLine = document.getElementById('userSavingsLineChart')?.getContext('2d');
  if (ctxLine) {
    if (charts.userLine) charts.userLine.destroy();
    charts.userLine = new Chart(ctxLine, {
      type: 'line',
      data: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        datasets: [{
          label: 'Plastic Waste Saved (kg)',
          data: [4.2, 5.8, 8.1, 9.4, 11.2, 14.5],
          borderColor: colors.primary,
          backgroundColor: colors.primaryLight,
          borderWidth: 3,
          fill: true,
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: colors.text, font: { family: 'Outfit' } } }
        },
        scales: {
          x: { grid: { color: colors.grid }, ticks: { color: colors.mutedText } },
          y: { grid: { color: colors.grid }, ticks: { color: colors.mutedText } }
        }
      }
    });
  }

  // 2. Bar Chart: Packaging waste saved by category
  const ctxBar = document.getElementById('userSavingsBarChart')?.getContext('2d');
  if (ctxBar) {
    if (charts.userBar) charts.userBar.destroy();
    charts.userBar = new Chart(ctxBar, {
      type: 'bar',
      data: {
        labels: ['Dry Goods', 'Liquids', 'Produce Bags', 'Personal Care', 'Cleaning'],
        datasets: [{
          label: 'Saved Containers',
          data: [45, 28, 120, 15, 22],
          backgroundColor: [colors.primary, '#38b000', '#70e000', '#9ef01a', '#ccff33'],
          borderWidth: 0,
          borderRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: colors.mutedText } },
          y: { grid: { color: colors.grid }, ticks: { color: colors.mutedText } }
        }
      }
    });
  }

  // 3. Pie Chart: Purchase distribution by category
  const ctxPie = document.getElementById('userPurchasesPieChart')?.getContext('2d');
  if (ctxPie) {
    if (charts.userPie) charts.userPie.destroy();
    charts.userPie = new Chart(ctxPie, {
      type: 'doughnut',
      data: {
        labels: ['Dry Bulk', 'Liquid Refills', 'Zero-Waste Tools'],
        datasets: [{
          data: [65, 25, 10],
          backgroundColor: [colors.primary, '#457b9d', '#e63946'],
          borderWidth: 2,
          borderColor: document.body.classList.contains('dark-mode') ? '#121e17' : '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { color: colors.text, font: { family: 'Inter' } } }
        }
      }
    });
  }
}

function renderAdminCharts() {
  const colors = getChartColors();

  // 1. Line Chart: Store Daily Sales/Refill Volume
  const ctxLine = document.getElementById('adminSalesLineChart')?.getContext('2d');
  if (ctxLine) {
    if (charts.adminLine) charts.adminLine.destroy();
    charts.adminLine = new Chart(ctxLine, {
      type: 'line',
      data: {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        datasets: [{
          label: 'Total Store Refills (kg)',
          data: [220, 290, 310, 410, 480, 680, 590],
          borderColor: colors.primary,
          backgroundColor: colors.primaryLight,
          borderWidth: 3,
          fill: true,
          tension: 0.3
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: colors.text } }
        },
        scales: {
          x: { grid: { color: colors.grid }, ticks: { color: colors.mutedText } },
          y: { grid: { color: colors.grid }, ticks: { color: colors.mutedText } }
        }
      }
    });
  }

  // 2. Bar Chart: Bins returned vs. Bins pending by route
  const ctxBar = document.getElementById('adminBinsBarChart')?.getContext('2d');
  if (ctxBar) {
    if (charts.adminBar) charts.adminBar.destroy();
    charts.adminBar = new Chart(ctxBar, {
      type: 'bar',
      data: {
        labels: ['Downtown', 'Northside', 'West End', 'Metro East', 'South Bay'],
        datasets: [
          {
            label: 'Returned',
            data: [42, 35, 68, 55, 30],
            backgroundColor: colors.primary,
            borderRadius: 6
          },
          {
            label: 'Pending Pickup',
            data: [12, 18, 22, 10, 15],
            backgroundColor: '#ffb703',
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { color: colors.text } }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: colors.mutedText } },
          y: { grid: { color: colors.grid }, ticks: { color: colors.mutedText } }
        }
      }
    });
  }

  // 3. Pie Chart: Top 5 bulk items sold
  const ctxPie = document.getElementById('adminProductsPieChart')?.getContext('2d');
  if (ctxPie) {
    if (charts.adminPie) charts.adminPie.destroy();
    charts.adminPie = new Chart(ctxPie, {
      type: 'pie',
      data: {
        labels: ['Organic Oats', 'Raw Walnuts', 'Basmati Rice', 'Liquid Dish Soap', 'Dr. Bronners'],
        datasets: [{
          data: [35, 22, 18, 15, 10],
          backgroundColor: [colors.primary, '#457b9d', '#e63946', '#ffb703', '#a8cbb4'],
          borderWidth: 2,
          borderColor: document.body.classList.contains('dark-mode') ? '#121e17' : '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { color: colors.text, font: { size: 11 } } }
        }
      }
    });
  }
}

function updateChartsTheme() {
  if (state.activeView === 'user-dashboard') {
    renderUserCharts();
  } else if (state.activeView === 'admin-dashboard') {
    renderAdminCharts();
  }
}

// 13. Mobile Dashboard Sidebar Toggle Handler
function initDashboardSidebarToggle() {
  const toggleBtns = document.querySelectorAll('.sidebar-toggle-btn');
  toggleBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const layout = btn.closest('.dashboard-layout');
      const sidebar = layout ? layout.querySelector('.dashboard-sidebar') : null;
      if (sidebar) {
        sidebar.classList.toggle('active');
      }
    });
  });

  // Close dashboard sidebar when clicking a sidebar link and update active class
  const sidebarLinks = document.querySelectorAll('.dashboard-sidebar .sidebar-link');
  sidebarLinks.forEach(link => {
    link.addEventListener('click', () => {
      const sidebar = link.closest('.dashboard-sidebar');
      if (sidebar) {
        sidebar.classList.remove('active');
        sidebar.querySelectorAll('.sidebar-link').forEach(item => {
          item.classList.remove('active');
        });
      }
      link.classList.add('active');
    });
  });

  const sidebarFooterBtns = document.querySelectorAll('.dashboard-sidebar .sidebar-footer button');
  sidebarFooterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const sidebar = btn.closest('.dashboard-sidebar');
      if (sidebar) {
        sidebar.classList.remove('active');
      }
    });
  });

  // Close dashboard sidebar when clicking outside the sidebar on mobile
  document.addEventListener('click', (e) => {
    const activeSidebars = document.querySelectorAll('.dashboard-sidebar.active');
    activeSidebars.forEach(sidebar => {
      if (!sidebar.contains(e.target) && !e.target.closest('.sidebar-toggle-btn')) {
        sidebar.classList.remove('active');
      }
    });
  });
}
