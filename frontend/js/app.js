// ============================================
// SAFARIO - FRONTEND APPLICATION LOGIC
// ============================================

const API_BASE_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' 
  ? 'http://localhost:5000/api' 
  : 'https://safario.onrender.com/api';

// ========== DETECT CURRENT PAGE ========== 
const currentPage = window.location.pathname.split('/').pop() || 'index.html';

// ========== INITIALIZE PAGE ========== 
document.addEventListener('DOMContentLoaded', () => {
  initMobileMenu(); // Initialize mobile menu
  initNavbarScroll(); // Dynamic navbar scrolling

  // Apply alternate theme for non-home pages
  const navbar = document.querySelector('.navbar');
  if (navbar && currentPage !== 'index.html' && currentPage !== '') {
    navbar.classList.add('alt-theme');
  }


  if (currentPage === 'plan.html' || currentPage === 'plan') {
    initPlanPage();
  } else if (currentPage === 'result.html' || currentPage === 'result') {
    initResultPage();
  } else {
    initHomePage();
  }
});

// ========== NAVBAR SCROLL EFFECT ==========
function initNavbarScroll() {
  const navbar = document.querySelector('.navbar');
  if (!navbar) return;

  const handleScroll = () => {
    if (window.scrollY > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  };

  // Initial check
  handleScroll();
  window.addEventListener('scroll', handleScroll);
}

// ========== MOBILE MENU TOGGLE ==========
function initMobileMenu() {
  const menuToggle = document.getElementById('mobile-menu');
  const navLinks = document.querySelector('.nav-links');

  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      menuToggle.classList.toggle('active');
      navLinks.classList.toggle('active');
    });

    // Close menu when a link is clicked
    navLinks.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        menuToggle.classList.remove('active');
        navLinks.classList.remove('active');
      });
    });
  }
}

// ========== HOME PAGE INITIALIZATION ========== 
function initHomePage() {
  console.log('📍 Home Page Loaded');
  initHomeWeather(); // Initialize the Google-style animated weather
}

// ========== PLAN PAGE INITIALIZATION ========== 
function initPlanPage() {
  console.log('📍 Plan Page Loaded');

  const tripForm = document.getElementById('tripForm');
  const submitBtn = document.getElementById('submitBtn');
  const calcBudget = document.getElementById('calcBudget');
  const calcPeople = document.getElementById('calcPeople');
  const calcDays = document.getElementById('calcDays');

  // Enable submit button when form is valid
  tripForm.addEventListener('change', () => {
    const allFilled = tripForm.destination.value &&
      tripForm.members.value &&
      tripForm.days.value &&
      tripForm.budgetPerPerson.value;
    submitBtn.disabled = !allFilled;
  });

  // Form submission
  tripForm.addEventListener('submit', handleTripSubmit);

  // Budget calculator - real-time updates
  calcBudget.addEventListener('input', updateCalculator);
  calcPeople.addEventListener('input', updateCalculator);
  calcDays.addEventListener('input', updateCalculator);

  // Initial calculator state
  updateCalculator();
}

// ========== HANDLE TRIP FORM SUBMISSION ========== 
async function handleTripSubmit(event) {
  event.preventDefault();

  const submitBtn = document.getElementById('submitBtn');
  const btnText = submitBtn.querySelector('.btn-text');
  const btnLoader = document.getElementById('btnLoader');
  const errorMessage = document.getElementById('errorMessage');

  // Get form values
  const destination = document.getElementById('destination').value;
  const members = parseInt(document.getElementById('members').value);
  const days = parseInt(document.getElementById('days').value);
  const budgetPerPerson = parseInt(document.getElementById('budgetPerPerson').value);

  // Validation
  if (!destination || !members || !days || !budgetPerPerson) {
    showError('Please fill in all fields', errorMessage);
    return;
  }

  // Auth Guard
  if (!isLoggedIn()) {
    alert("Sir login for planning join us");
    window.location.href = 'login.html';
    return;
  }

  // Disable button and show loader
  submitBtn.disabled = true;
  btnText.style.display = 'none';
  btnLoader.style.display = 'flex';

  try {
    console.log('🚀 Submitting trip data...', { destination, members, days, budgetPerPerson });

    // Make API request (use authFetch so JWT token is sent)
    const response = await authFetch(`${API_BASE_URL}/trip/create`, {
      method: 'POST',
      body: JSON.stringify({
        destination,
        members,
        days,
        budgetPerPerson
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || `HTTP error! status: ${response.status}`);
    }

    if (!data.success) {
      throw new Error(data.message || 'Failed to create trip');
    }

    console.log('✅ Trip created successfully:', data.data);

    // Save trip data to localStorage
    localStorage.setItem('currentTrip', JSON.stringify(data.data));

    // Show success and redirect
    errorMessage.style.display = 'none';
    showSuccessMessage('Trip plan generated! Redirecting...');

    // Redirect after short delay
    setTimeout(() => {
      window.location.href = 'result.html';
    }, 1500);

  } catch (error) {
    console.error('❌ Error creating trip:', error);
    showError(error.message || 'Failed to create trip. Please try again.', errorMessage);

    // Re-enable button
    submitBtn.disabled = false;
    btnText.style.display = 'block';
    btnLoader.style.display = 'none';
  }
}

// ========== UPDATE BUDGET CALCULATOR ========== 
function updateCalculator() {
  const budget = parseFloat(document.getElementById('calcBudget').value) || 0;
  const people = parseFloat(document.getElementById('calcPeople').value) || 0;
  const days = parseFloat(document.getElementById('calcDays').value) || 0;

  const totalBudget = budget * people;
  const perDayTotal = days > 0 ? Math.round(totalBudget / days) : 0;
  const perPersonPerDay = days > 0 ? Math.round(budget / days) : 0;

  document.getElementById('totalBudget').textContent = `₹${totalBudget.toLocaleString('en-IN')}`;
  document.getElementById('perDayTotal').textContent = `₹${perDayTotal.toLocaleString('en-IN')}`;
  document.getElementById('perPersonPerDay').textContent = `₹${perPersonPerDay.toLocaleString('en-IN')}`;
}

// ========== RESULT PAGE INITIALIZATION ========== 
async function initResultPage() {
  console.log('📍 Result Page Loaded');

  // Check if a trip ID is provided in the URL (e.g. from My Trips page)
  const urlParams = new URLSearchParams(window.location.search);
  const tripId = urlParams.get('id');

  if (tripId) {
    // Fetch the specific trip from the API
    try {
      const res = await authFetch(`${API_BASE_URL}/trip/${tripId}`);
      const data = await res.json();

      if (!data.success || !data.data) {
        showErrorDisplay('Trip not found. It may have been deleted.');
        return;
      }

      const trip = data.data;
      console.log('📊 Trip Data Loaded from API:', trip);
      // Also update localStorage so expenses tab and other features work
      localStorage.setItem('currentTrip', JSON.stringify(trip));
      displayItinerary(trip);
      setupResultActions(trip);
    } catch (error) {
      console.error('❌ Error fetching trip:', error);
      showErrorDisplay('Error loading trip data. Please try again.');
    }
  } else {
    // Fallback: load from localStorage (used when redirecting after creating a new trip)
    const tripData = localStorage.getItem('currentTrip');

    if (!tripData) {
      showErrorDisplay('No trip data found. Please plan a trip first.');
      return;
    }

    try {
      const trip = JSON.parse(tripData);
      console.log('📊 Trip Data Loaded from localStorage:', trip);
      displayItinerary(trip);
      setupResultActions(trip);
    } catch (error) {
      console.error('❌ Error parsing trip data:', error);
      showErrorDisplay('Error loading trip data. Please try again.');
    }
  }
}

// ========== DISPLAY ITINERARY ========== 
function displayItinerary(trip) {
  // Hide loading, show content
  document.getElementById('loadingContainer').style.display = 'none';
  document.getElementById('resultContent').style.display = 'block';

  // Fill in trip header
  document.getElementById('destinationTitle').textContent = `${trip.destination} Trip`;
  document.getElementById('tripSubtitle').textContent =
    `${trip.members} people • ${trip.days} days • ₹${trip.budgetPerPerson.toLocaleString('en-IN')} per person`;

  // Initialize weather widget
  initWeather(trip.destination);

  // Fill summary cards
  document.getElementById('summaryMembers').textContent = `${trip.members} people`;
  document.getElementById('summaryDays').textContent = `${trip.days} days`;
  document.getElementById('summaryBudget').textContent = `₹${trip.totalBudget.toLocaleString('en-IN')}`;
  // Fill stay summary in cards
  document.getElementById('summaryStay').textContent = trip.stayOption.category;

  // Add Budget Status Badge
  const statusBadge = document.getElementById('budgetStatusBadge');
  if (statusBadge && trip.stayOption.budgetStatus) {
    statusBadge.textContent = trip.stayOption.budgetStatus;
    const colors = {
      'Budget Traveler': 'linear-gradient(135deg, #10b981, #34d399)',
      'Comfort Explorer': 'linear-gradient(135deg, #4f46e5, #818cf8)',
      'Luxury Voyager': 'linear-gradient(135deg, #f59e0b, #fbbf24)'
    };
    statusBadge.style.background = colors[trip.stayOption.budgetStatus] || '#4f46e5';
  }

  // Fill detailed stay recommendation section
  const bestAreasText = document.getElementById('bestAreasText');
  bestAreasText.innerHTML = trip.stayOption.bestAreas || `Stay near ${trip.destination} city center or major tourist hubs for the most convenient experience.`;

  // Helper to populate hotel lists
  const populateHotelList = (listId, hotels) => {
    const listElement = document.getElementById(listId);
    listElement.innerHTML = '';

    if (hotels && hotels.length > 0) {
      hotels.forEach(hotel => {
        const li = document.createElement('li');
        li.className = 'hotel-item';

        // Split by first colon if exists to bold title
        if (hotel.includes(':')) {
          const parts = hotel.split(':');
          li.innerHTML = `<strong>${parts[0]}</strong> ${parts[1]}`;
        } else {
          li.innerHTML = `<strong>${hotel}</strong>`;
        }
        listElement.appendChild(li);
      });
    } else {
      listElement.innerHTML = '<li class="empty-category">No specific hotels listed for this category.</li>';
    }
  };

  populateHotelList('budgetHotels', trip.stayOption.hotels.budget);
  populateHotelList('moderateHotels', trip.stayOption.hotels.moderate);
  populateHotelList('premiumHotels', trip.stayOption.hotels.premium);

  // Generate itinerary timeline
  const timeline = document.getElementById('itineraryTimeline');
  timeline.innerHTML = '';

  if (trip.itinerary && Array.isArray(trip.itinerary)) {
    trip.itinerary.forEach((dayPlan, dayIdx) => {
      const dayElement = createDayElement(dayPlan, trip, dayIdx);
      timeline.appendChild(dayElement);

      // Trigger weather for each activity in the day
      dayPlan.activities.forEach((activity, actIdx) => {
        initActivityWeather(activity.place, `weather-day${dayIdx}-act${actIdx}`);
      });
    });
  }

  // Calculate and display budget breakdown
  displayBudgetBreakdown(trip);
}

// ========== CREATE DAY ELEMENT ========== 
function createDayElement(dayPlan, trip, dayIdx) {
  const dayDiv = document.createElement('div');
  dayDiv.className = 'day-item';

  let dayTitle = `<h3>Day ${dayPlan.day}</h3>`;

  let activitiesHTML = '<div class="activities-list">';

  if (dayPlan.activities && Array.isArray(dayPlan.activities)) {
    dayPlan.activities.forEach((activity, actIdx) => {
      const isPitstop = activity.isPitstop || false;
      const transportClass = trip.stayOption.budgetStatus === 'Budget Traveler' ? 'economy' : (trip.stayOption.budgetStatus === 'Luxury Voyager' ? 'premium' : 'standard');

      activitiesHTML += `
        <div class="activity-item ${activity.isPitstop ? 'pitstop' : ''} ${activity.isDining ? 'dining' : ''}">
          <div class="activity-header">
            <div style="display: flex; align-items: center;">
              <span class="activity-place">${activity.place}</span>
              <div id="weather-day${dayIdx}-act${actIdx}" style="display:inline-block"></div>
            </div>
            <span class="activity-time">${activity.time}</span>
          </div>
          <div class="activity-description">${activity.description}</div>
          <div class="activity-transport ${transportClass}">
            ${activity.isDining ? '🥗' : (activity.isPitstop ? '🛣️' : '🚗')} ${activity.transportSuggestion.name} - ₹${activity.transportSuggestion.estimatedCost}
          </div>
        </div>
      `;
    });
  }

  activitiesHTML += '</div>';

  dayDiv.innerHTML = dayTitle + activitiesHTML;
  return dayDiv;
}

// ========== DISPLAY BUDGET BREAKDOWN ========== 
function displayBudgetBreakdown(trip) {
  const stayPerNight = trip.stayOption.estimatedPricePerNight;
  const stayTotalPerPerson = stayPerNight * trip.days;
  const stayGrandTotal = stayTotalPerPerson * trip.members;

  // The rest belongs to Food, Travel & Activities
  let miscTotalPerPerson = trip.budgetPerPerson - stayTotalPerPerson;
  if (miscTotalPerPerson < 0) miscTotalPerPerson = 0; // fallback if stay budget rounded up too much
  const miscGrandTotal = miscTotalPerPerson * trip.members;

  document.getElementById('stayPerPerson').textContent = `₹${stayTotalPerPerson.toLocaleString('en-IN')}`;
  document.getElementById('stayTotal').textContent = `₹${stayGrandTotal.toLocaleString('en-IN')}`;
  document.getElementById('foodPerPerson').textContent = `₹${miscTotalPerPerson.toLocaleString('en-IN')}`;
  document.getElementById('foodTotal').textContent = `₹${miscGrandTotal.toLocaleString('en-IN')}`;
  document.getElementById('totalPerPerson').textContent = `₹${trip.budgetPerPerson.toLocaleString('en-IN')}`;
  document.getElementById('totalAll').textContent = `₹${trip.totalBudget.toLocaleString('en-IN')}`;
}

// ========== SETUP RESULT ACTIONS ========== 
function setupResultActions(trip) {
  const downloadBtn = document.getElementById('downloadFullBtn');
  const shareBtn = document.getElementById('shareBtn');

  if (downloadBtn) {
    downloadBtn.addEventListener('click', () => downloadItinerary(trip));
  }

  if (shareBtn) {
    shareBtn.addEventListener('click', () => shareTrip(trip));
  }
}

// ========== DOWNLOAD ITINERARY (Simple Text Version) ========== 
function downloadItinerary(trip) {
  let textContent = `SAFARIO - TRIP ITINERARY\n`;
  textContent += `=====================================\n\n`;

  textContent += `DESTINATION: ${trip.destination}\n`;
  textContent += `Members: ${trip.members} people\n`;
  textContent += `Days: ${trip.days} days\n`;
  textContent += `Budget per Person: ₹${trip.budgetPerPerson}\n`;
  textContent += `Total Budget: ₹${trip.totalBudget}\n\n`;

  textContent += `STAY OPTION:\n`;
  textContent += `${trip.stayOption.category} - ₹${trip.stayOption.estimatedPricePerNight}/night\n`;
  textContent += `${trip.stayOption.description}\n\n`;

  textContent += `DAY-WISE ITINERARY:\n`;
  textContent += `-------------------------------------\n\n`;

  if (trip.itinerary && Array.isArray(trip.itinerary)) {
    trip.itinerary.forEach(day => {
      textContent += `Day ${day.day}:\n`;
      if (day.activities && Array.isArray(day.activities)) {
        day.activities.forEach(activity => {
          textContent += `  • ${activity.place} (${activity.time})\n`;
          textContent += `    ${activity.description}\n`;
          textContent += `    Transport: ${activity.transportSuggestion.name} - ₹${activity.transportSuggestion.estimatedCost}\n\n`;
        });
      }
    });
  }

  textContent += `\n=====================================\n`;
  textContent += `Generated by Safario\n`;
  textContent += `Smart Student Trip Planner\n`;

  // Create download
  const element = document.createElement('a');
  element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(textContent));
  element.setAttribute('download', `safario-${trip.destination.toLowerCase()}-itinerary.txt`);
  element.style.display = 'none';
  document.body.appendChild(element);
  element.click();
  document.body.removeChild(element);

  console.log('✅ Itinerary downloaded');
}

// ========== SHARE TRIP ========== 
function shareTrip(trip) {
  const shareText = `Check out my ${trip.days}-day ${trip.destination} trip planned on Safario! ${trip.members} people, ₹${trip.budgetPerPerson} per person. 🎯✈️`;

  // Try native share API if available
  if (navigator.share) {
    navigator.share({
      title: 'Safario Trip Plan',
      text: shareText,
      url: window.location.href
    }).catch(err => console.log('Share cancelled'));
  } else {
    // Fallback: Copy to clipboard
    navigator.clipboard.writeText(shareText).then(() => {
      alert('Trip details copied to clipboard! Share with your friends.');
    }).catch(err => {
      alert('Trip:\n' + shareText);
    });
  }
}

// ========== WEATHER API INTEGRATION (OPEN-METEO) ==========

async function initWeather(destination) {
  const weatherContainer = document.getElementById('weatherWidget');
  if (!weatherContainer) return;

  try {
    const weatherData = await fetchWeather({ city: destination });
    if (!weatherData) throw new Error('Weather data unavailable');

    renderWeather(weatherData);
  } catch (error) {
    console.error('Weather Error:', error);
    weatherContainer.innerHTML = `
      <div class="weather-error">
        <p>Could not load weather for ${destination}.</p>
      </div>
    `;
  }
}

async function fetchWeather(params) {
  let lat, lon, cityName;

  try {
    if (params.city) {
      // Geocoding step
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(params.city)}&count=1&language=en&format=json`;
      const geoRes = await fetch(geoUrl);
      const geoData = await geoRes.json();
      if (!geoData.results || geoData.results.length === 0) return null;
      lat = geoData.results[0].latitude;
      lon = geoData.results[0].longitude;
      cityName = geoData.results[0].name;
    } else {
      lat = params.lat;
      lon = params.lon;
      cityName = params.name || 'Your Location';
    }

    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&daily=temperature_2m_max,temperature_2m_min,weathercode&timezone=auto&forecast_days=3`;
    const response = await fetch(weatherUrl);
    const data = await response.json();

    // Normalize to match existing app expectations
    return {
      location: { name: cityName },
      current: {
        temp_c: data.current_weather.temperature,
        condition: { text: getWeatherFromCode(data.current_weather.weathercode) },
        weathercode: data.current_weather.weathercode,
        wind_kph: data.current_weather.windspeed,
        humidity: '--' // Open-Meteo current_weather doesn't give humidity by default
      },
      forecast: {
        forecastday: data.daily.time.map((date, i) => ({
          date: date,
          day: {
            maxtemp_c: data.daily.temperature_2m_max[i],
            mintemp_c: data.daily.temperature_2m_min[i],
            condition: { text: getWeatherFromCode(data.daily.weathercode[i]) }
          }
        }))
      }
    };
  } catch (e) {
    console.error('Weather Fetch Error:', e);
    return null;
  }
}

// Map WMO Weather Codes to descriptive text
function getWeatherFromCode(code) {
  const codes = {
    0: 'Sunny', 1: 'Mainly Clear', 2: 'Partly Cloudy', 3: 'Overcast',
    45: 'Fog', 48: 'Depositing Rime Fog',
    51: 'Light Drizzle', 53: 'Moderate Drizzle', 55: 'Dense Drizzle',
    61: 'Slight Rain', 63: 'Moderate Rain', 65: 'Heavy Rain',
    71: 'Slight Snow', 73: 'Moderate Snow', 75: 'Heavy Snow',
    80: 'Slight Rain Showers', 81: 'Moderate Rain Showers', 82: 'Violent Rain Showers',
    95: 'Thunderstorm', 96: 'Slight Hail Storm', 99: 'Heavy Hail Storm'
  };
  return codes[code] || 'Cloudy';
}

async function initHomeWeather() {
  const container = document.getElementById('homeWeatherWidget');
  if (!container) return;

  // Try Geolocation
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const data = await fetchWeather({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        if (data) renderLivingWeather(data);
      },
      async (err) => {
        // Fallback to New Delhi
        console.warn('Geolocation denied, using New Delhi');
        const data = await fetchWeather({ city: 'New Delhi' });
        if (data) renderLivingWeather(data);
      }
    );
  } else {
    // Fallback
    const data = await fetchWeather({ city: 'New Delhi' });
    if (data) renderLivingWeather(data);
  }
}

function renderLivingWeather(data) {
  const container = document.getElementById('homeWeatherWidget');
  if (!container) return;

  const current = data.current;
  const iconMarkup = getLivingIconMarkup(current.condition.text);

  // Set theme background for hero
  const heroOverlay = document.querySelector('.hero-overlay');
  if (heroOverlay) {
    const themeClass = getThemeClass(current.condition.text);
    heroOverlay.className = `hero-overlay ${themeClass}`;
  }

  container.innerHTML = `
    <div class="home-weather-card">
      <div class="home-weather-icon">
        ${iconMarkup}
      </div>
      <div class="home-weather-info">
        <div class="home-weather-temp">${Math.round(current.temp_c)}°</div>
        <div class="home-weather-desc">${current.condition.text}</div>
        <div class="home-weather-location">📍 ${data.location.name}</div>
      </div>
    </div>
  `;
}

function getLivingIconMarkup(condition) {
  const text = condition.toLowerCase();

  if (text.includes('sun') || text.includes('clear')) {
    let rays = '';
    for (let i = 0; i < 8; i++) rays += `<div class="sun-ray" style="transform: rotate(${i * 45}deg) translateX(35px)"></div>`;
    return `
      <div class="sun-container">
        <div class="wi-sun-extreme"></div>
        ${rays}
      </div>
    `;
  } else if (text.includes('rain') || text.includes('drizzle')) {
    let drops = '';
    for (let i = 0; i < 12; i++) drops += `<div class="rain-extreme" style="left: ${Math.random() * 100}%; animation-delay: ${Math.random() * 2}s; animation-duration: ${0.5 + Math.random()}s"></div>`;
    return `
      <div class="rain-container">
        <div class="cloud-extreme layer-1"></div>
        <div class="cloud-extreme layer-2"></div>
        ${drops}
      </div>
    `;
  } else {
    return `
      <div class="cloud-container">
        <div class="cloud-extreme layer-1" style="animation-duration: 25s"></div>
        <div class="cloud-extreme layer-2" style="animation-duration: 40s"></div>
        <div class="cloud-extreme layer-1" style="top: 20px; left: 30px; animation-duration: 30s"></div>
      </div>
    `;
  }
}

function getThemeClass(condition) {
  const text = condition.toLowerCase();
  const hour = new Date().getHours();

  if (hour < 6 || hour > 19) return 'theme-night';
  if (text.includes('sun') || text.includes('clear')) return 'theme-sunny';
  if (text.includes('rain') || text.includes('drizzle')) return 'theme-rainy';
  return 'theme-cloudy';
}

async function initActivityWeather(place, elementId) {
  const container = document.getElementById(elementId);
  if (!container) return;

  const cityName = place.startsWith('Pitstop:') ? place.replace('Pitstop:', '').trim() : place;

  try {
    const data = await fetchWeather({ city: cityName });
    if (data) renderCompactWeather(data, elementId);
  } catch (e) {
    console.error(`Activity weather error for ${cityName}:`, e);
  }
}

function renderCompactWeather(data, elementId) {
  const container = document.getElementById(elementId);
  const current = data.current;
  const iconHtml = getWeatherIconHtml(current.condition.text, true);

  container.innerHTML = `
    <div class="activity-weather-brief" title="${current.condition.text}">
      <div class="weather-icon-container">${iconHtml}</div>
      <span>${Math.round(current.temp_c)}°C</span>
    </div>
  `;
}

function renderWeather(data) {
  const container = document.getElementById('weatherWidget');
  const current = data.current;
  const forecast = data.forecast.forecastday;

  const iconHtml = getWeatherIconHtml(current.condition.text);

  container.innerHTML = `
    <div class="weather-header">
      <h2>🌍 Local Weather in ${data.location.name}</h2>
      <span class="weather-date">${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</span>
    </div>
    
    <div class="current-weather">
      <div class="weather-icon-container">
        ${iconHtml}
      </div>
      <div class="weather-main">
        <div class="weather-temp">${Math.round(current.temp_c)}°C</div>
        <div class="weather-desc">${current.condition.text}</div>
      </div>
      <div class="weather-details">
        <div class="detail-item">💧 Humidity: ${current.humidity}%</div>
        <div class="detail-item">🌬️ Wind: ${current.wind_kph} km/h</div>
      </div>
    </div>

    <div class="weather-forecast">
      ${forecast.map(day => `
        <div class="forecast-card">
          <div class="forecast-day">${new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' })}</div>
          <div class="forecast-icon">
            ${getWeatherIconHtml(day.day.condition.text, true)}
          </div>
          <div class="forecast-temp">
            ${Math.round(day.day.maxtemp_c)}° <span>${Math.round(day.day.mintemp_c)}°</span>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function getWeatherIconHtml(condition, isSmall = false) {
  const text = condition.toLowerCase();

  if (text.includes('sun') || text.includes('clear')) {
    return `<div class="wi-sun"></div>`;
  } else if (text.includes('rain') || text.includes('drizzle')) {
    return `
      <div class="wi-rain">
        <div class="wi-cloud cloud"></div>
        <div class="rain-drops">
          <div class="drop"></div>
          <div class="drop"></div>
          <div class="drop"></div>
        </div>
      </div>`;
  } else {
    return `<div class="wi-cloud"></div>`;
  }
}

// ========== UTILITY FUNCTIONS ========== 

/**
 * Show error message
 */
function showError(message, container) {
  if (container) {
    container.textContent = `❌ ${message}`;
    container.style.display = 'block';
  } else {
    alert(`Error: ${message}`);
  }
}

/**
 * Show success message
 */
function showSuccessMessage(message) {
  const msgDiv = document.createElement('div');
  msgDiv.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: linear-gradient(135deg, #FF7A59, #FFB703);
    color: white;
    padding: 15px 25px;
    border-radius: 10px;
    box-shadow: 0 4px 15px rgba(255, 122, 89, 0.3);
    z-index: 10000;
    font-weight: 600;
  `;
  msgDiv.textContent = `✅ ${message}`;
  document.body.appendChild(msgDiv);

  setTimeout(() => {
    msgDiv.remove();
  }, 3000);
}

/**
 * Show error on result page
 */
function showErrorDisplay(message) {
  document.getElementById('loadingContainer').style.display = 'none';
  document.getElementById('resultContent').style.display = 'none';

  const errorContainer = document.getElementById('errorContainer');
  if (errorContainer) {
    document.getElementById('errorText').textContent = message;
    errorContainer.style.display = 'block';
  }
}

// ========== SETUP SMOOTH SCROLL ========== 
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const href = this.getAttribute('href');
    if (href !== '#') {
      e.preventDefault();
      const target = document.querySelector(href);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }
  });
});

// ========== CONSOLE LOG ========== 
console.log(`
╔═══════════════════════════════════════════════╗
║     🎯 SAFARIO FRONTEND LOADED               ║
║     Smart Student Trip Planner                ║
║     API Base: ${API_BASE_URL.padEnd(35)}║
╚═══════════════════════════════════════════════╝
`);

// ========== AUTHENTICATION ==========
async function register() {
  const name = document.getElementById('userName').value;
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;

  try {
    const res = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });
    const data = await res.json();
    if (res.ok) {
      alert("Registered! Now logging you in...");
      login();
    } else {
      alert("Error: " + data.message);
    }
  } catch (e) {
    console.error(e);
  }
}

async function login() {
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;

  try {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (res.ok && data.token) {
      localStorage.setItem('token', data.token);
      if (data.name) localStorage.setItem('userName', data.name);
      alert("Logged in!");
      window.location.href = 'plan.html';
    } else {
      alert("Error: " + data.message);
    }
  } catch (e) {
    console.error(e);
  }
}

function getAuthHeaders() {
  const token = localStorage.getItem('safario_token');
  if (!token) {
    alert("You must be logged in!");
    window.location.href = 'login.html';
    throw new Error('No token');
  }
  return {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + token
  };
}

// ========== EXPENSES LOGIC ==========

window.switchTab = function (tabId) {
  if (tabId === 'itinerary') {
    document.getElementById('view-itinerary').style.display = 'block';
    document.getElementById('view-expenses').style.display = 'none';
    document.getElementById('tab-itinerary').className = 'btn btn-primary';
    document.getElementById('tab-expenses').className = 'btn btn-secondary';
  } else {
    document.getElementById('view-itinerary').style.display = 'none';
    document.getElementById('view-expenses').style.display = 'block';
    document.getElementById('tab-expenses').className = 'btn btn-primary';
    document.getElementById('tab-itinerary').className = 'btn btn-secondary';
    refreshExpensesData();
  }
};

async function refreshExpensesData() {
  const tripData = JSON.parse(localStorage.getItem('currentTrip'));
  if (!tripData) return;
  const tripId = tripData.tripId || tripData._id;

  try {
    const res = await fetch(`${API_BASE_URL}/expenses/${tripId}/balances`, { headers: getAuthHeaders() });
    const json = await res.json();

    if (json.success) {
      const membersList = document.getElementById('membersList');
      membersList.innerHTML = '';
      Object.keys(json.data.balances).forEach(userId => {
        const li = document.createElement('li');
        li.style.cssText = "background: #eef2ff; padding: 5px 15px; border-radius: 20px; font-size: 0.9em; font-weight: 500; color: #4f46e5;";
        li.textContent = json.data.balances[userId].name;
        membersList.appendChild(li);
      });

      const balancesList = document.getElementById('balancesList');
      balancesList.innerHTML = '';
      if (json.data.summary.length === 0) balancesList.innerHTML = '<li>🎉 All settled up!</li>';
      json.data.summary.forEach(sum => {
        const li = document.createElement('li');
        li.style.padding = '8px 0';
        li.style.borderBottom = '1px solid #eee';
        li.innerHTML = `<strong>${sum}</strong>`;
        balancesList.appendChild(li);
      });
    }

    const expRes = await fetch(`${API_BASE_URL}/expenses/${tripId}`, { headers: getAuthHeaders() });
    const expJson = await expRes.json();
    if (expJson.success) {
      const expensesList = document.getElementById('expensesList');
      expensesList.innerHTML = '';
      if (expJson.data.length === 0) expensesList.innerHTML = '<li>No expenses added yet.</li>';
      expJson.data.forEach(exp => {
        const li = document.createElement('li');
        li.style.padding = '10px 0';
        li.style.borderBottom = '1px solid #eee';
        li.innerHTML = `<div><strong>${exp.description}</strong> - ₹${exp.amount}</div><div style="font-size: 0.8em; color: gray;">Paid by ${exp.paidBy.name}</div>`;
        expensesList.appendChild(li);
      });
    }

  } catch (e) { console.error(e); }
}

window.addMember = async function () {
  const email = document.getElementById('newMemberEmail').value;
  if (!email) return alert("Enter email");
  const tripData = JSON.parse(localStorage.getItem('currentTrip'));
  const tripId = tripData.tripId || tripData._id;

  try {
    const res = await fetch(`${API_BASE_URL}/trip/${tripId}/members`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ email })
    });
    const json = await res.json();
    if (json.success || res.ok) {
      document.getElementById('newMemberEmail').value = '';
      refreshExpensesData();
    } else alert(json.message);
  } catch (e) { console.error(e); }
};

window.addExpense = async function () {
  const desc = document.getElementById('expenseDesc').value;
  const amt = document.getElementById('expenseAmt').value;
  if (!desc || !amt) return alert("Fill all fields");

  const tripData = JSON.parse(localStorage.getItem('currentTrip'));
  const tripId = tripData.tripId || tripData._id;

  try {
    const res = await fetch(`${API_BASE_URL}/expenses/add`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ tripId, description: desc, amount: Number(amt) })
    });
    const json = await res.json();
    if (json.success || res.ok) {
      document.getElementById('expenseDesc').value = '';
      document.getElementById('expenseAmt').value = '';
      refreshExpensesData();
    } else alert(json.message || json.error);
  } catch (e) { console.error(e); }
};


