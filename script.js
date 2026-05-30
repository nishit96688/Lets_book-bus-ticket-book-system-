// ===== INTRO CONTROL =====
function handleIntro() {
    const intro = document.getElementById('introOverlay');
    
    // Check if intro already shown in this session
    const introShown = sessionStorage.getItem('introShown');
    
    if (!introShown) {
        // First time - show intro for 2 seconds then hide
        setTimeout(() => {
            if (intro) {
                intro.classList.add('hide');
                sessionStorage.setItem('introShown', 'true');
            }
        }, 2000);
    } else {
        // Already shown - hide immediately
        if (intro) {
            intro.classList.add('hide');
        }
    }
}

// ===== DOMContentLoaded =====
document.addEventListener('DOMContentLoaded', function() {
    // Handle intro first
    handleIntro();

    // Set default date
    setDefaultDate();
    
    // Check login status
    checkLoginStatus();
    
    // Load buses
    searchBuses();
    
    // Load offers
    loadOffers();
    
    // Setup event listeners
    setupEventListeners();
    
    // Check redirect after login
    checkRedirectAfterLogin();
});

// script.js - Lets Book

// Global variables
const API_URL = 'http://localhost:3000/api';

// ===== PROFILE FUNCTIONS =====
function toggleProfileMenu() {
    const menu = document.getElementById('profileMenu');
    if (menu) menu.classList.toggle('show');
}

// Close profile menu when clicking outside
document.addEventListener('click', function(event) {
    const profileContainer = document.getElementById('profileContainer');
    const profileMenu = document.getElementById('profileMenu');
    
    if (profileContainer && profileMenu && !profileContainer.contains(event.target)) {
        profileMenu.classList.remove('show');
    }
});

// ===== CHECK LOGIN STATUS =====
function checkLoginStatus() {
    const user = localStorage.getItem('user');
    const loginBtn = document.getElementById('loginBtn');
    const profileContainer = document.getElementById('profileContainer');
    
    if (user) {
        const userData = JSON.parse(user);
        loginBtn.style.display = 'none';
        profileContainer.style.display = 'inline-block';
        
        // Load profile picture
        const savedPic = localStorage.getItem('profilePicture');
        const headerImg = document.getElementById('headerProfileImage');
        const profileInitial = document.getElementById('profileInitial');
        
        if (savedPic && headerImg) {
            headerImg.src = savedPic;
            headerImg.style.display = 'block';
            profileInitial.style.display = 'none';
        } else {
            const initial = userData.full_name.charAt(0).toUpperCase();
            profileInitial.textContent = initial;
            profileInitial.style.display = 'flex';
            if (headerImg) headerImg.style.display = 'none';
        }
        
        document.getElementById('profileFullName').textContent = userData.full_name;
        document.getElementById('profileEmail').textContent = userData.email;
    } else {
        loginBtn.style.display = 'inline-block';
        profileContainer.style.display = 'none';
    }
}

// ===== LOGOUT FUNCTION =====
function logout() {
    fetch('/api/logout', { method: 'POST' })
        .then(() => {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            localStorage.removeItem('profilePicture');
            window.location.href = '/';
        })
        .catch(() => {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            localStorage.removeItem('profilePicture');
            window.location.href = '/';
        });
}

// ===== BOOKING FUNCTION =====
function handleBooking(busId, busName, price) {
    const user = localStorage.getItem('user');
    
    let scheduleId;
    
    if (busId == 1) scheduleId = 1;
    else if (busId == 2) scheduleId = 2;
    else if (busId == 3) scheduleId = 3;
    else if (busId == 4) scheduleId = 4;
    else scheduleId = busId;
    
    console.log('🔴 BOOKING CLICKED:', { busName, busId, scheduleId });
    
    if (!user) {
        sessionStorage.setItem('redirectAfterLogin', `/book?scheduleId=${scheduleId}`);
        window.location.href = '/login';
    } else {
        const userData = JSON.parse(user);
        if (userData.role !== 'user') {
            showToast('Operators cannot book tickets. Please login as passenger.', 'error');
            return;
        }
        window.location.href = `/book?scheduleId=${scheduleId}`;
    }
}

// ===== UPDATE BOOK BUTTONS =====
function updateBookButtons() {
    document.querySelectorAll('.book-btn').forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.stopPropagation();
            const busId = this.getAttribute('data-bus-id');
            const busName = this.getAttribute('data-bus-name') || 'Bus';
            const price = this.getAttribute('data-price') || 0;
            handleBooking(busId, busName, price);
        });
    });
}

// Book next day function
function bookNextDay(busId, busName, price) {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowDate = tomorrow.toISOString().split('T')[0];
    
    document.getElementById('travelDate').value = tomorrowDate;
    searchBuses();
    showToast('📅 Showing buses for tomorrow', 'info');
}


// ===== DOMContentLoaded =====
document.addEventLiPOST /api/logintener('DOMContentLoaded', function() {
    handleIntro();
    setDefaultDate();
    checkLoginStatus();
    searchBuses();
    loadOffers();
    setupEventListeners();
    checkRedirectAfterLogin();
});

// ===== HELPER FUNCTIONS =====
// PURANI setDefaultDate() KO HATAO AUR YEH LAGAO 👇
function setDefaultDate() {
    const today = new Date();
    const dateInput = document.getElementById('travelDate');
    if (dateInput) {
        dateInput.value = today.toISOString().split('T')[0];
    }
}

function setupEventListeners() {
    const searchBtn = document.getElementById('searchBtn');
    if (searchBtn) {
        searchBtn.addEventListener('click', searchBuses);
    }
    
    // Enter key search
    const fromInput = document.getElementById('from');
    const toInput = document.getElementById('to');
    if (fromInput && toInput) {
        fromInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') searchBuses(); });
        toInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') searchBuses(); });
    }
    
    updateBookButtons();
}

// Set route from popular links
function setRoute(from, to) {
    document.getElementById('from').value = from;
    document.getElementById('to').value = to;
    searchBuses();
}

// ===== API FUNCTIONS =====
async function searchBuses() {
    const from = document.getElementById('from')?.value || '';
    const to = document.getElementById('to')?.value || '';
    const date = document.getElementById('travelDate')?.value || getTodayDate();
    
    const routeInfo = document.getElementById('routeInfo');
    if (routeInfo) {
        if (from && to) {
            routeInfo.innerHTML = `<i class="fas fa-route"></i> ${from} → ${to} • ${formatDate(date)}`;
        } else {
            routeInfo.innerHTML = `<i class="fas fa-bus"></i> All Buses • ${formatDate(date)}`;
        }
    }
    
    const busList = document.getElementById('busList');
    if (busList) {
        busList.innerHTML = '<div class="loading-spinner"><i class="fas fa-spinner fa-spin"></i> Loading buses...</div>';
    }
    
    try {
        // ALWAYS use search API, even when from/to are empty
        let url;
        if (!from && !to) {
            // If no route selected, show all buses for that specific date
            url = `${API_URL}/buses/by-date?date=${date}`;
        } else {
            url = `${API_URL}/buses/search?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&date=${date}`;
        }
        
        const response = await fetch(url);
        const data = await response.json();
        
        if (!data || data.length === 0) {
            busList.innerHTML = `
                <div class="no-buses">
                    <i class="fas fa-bus"></i>
                    <p>No buses available for ${formatDate(date)}.</p>
                    <button onclick="searchNextDay()" class="next-day-btn">
                        <i class="fas fa-calendar-plus"></i> Check Next Day →
                    </button>
                </div>
            `;
            return;
        }
        
        displayBuses(data, date);
        
    } catch (error) {
        console.error('Error fetching buses:', error);
        busList.innerHTML = `
            <div class="no-buses">
                <i class="fas fa-exclamation-circle"></i>
                <p>Error loading buses. Please try again.</p>
            </div>
        `;
    }
}

function openDatePicker() {
    const dateInput = document.getElementById('travelDate');
    if (dateInput) {
        dateInput.showPicker ? dateInput.showPicker() : dateInput.focus();
    }
}

function searchNextDay() {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowDate = tomorrow.toISOString().split('T')[0];
    
    document.getElementById('travelDate').value = tomorrowDate;
    searchBuses();
}

// PURANE displayBuses() KO HATAO AUR YEH NAYA LAGAO 👇

function displayBuses(buses, searchDate) {
    const busList = document.getElementById('busList');
    if (!busList) return;
    
    if (!buses || buses.length === 0) {
        busList.innerHTML = `
            <div class="no-buses">
                <i class="fas fa-bus"></i>
                <p>No buses available for ${formatDate(searchDate)}.</p>
                <button onclick="searchNextDay()" class="next-day-btn">
                    <i class="fas fa-calendar-plus"></i> Check Next Day →
                </button>
            </div>
        `;
        return;
    }
    
    let html = '';
    buses.forEach(bus => {
        const seatsAvailable = bus.seats_available || 30;
        const busId = bus.id;
        const depTime = bus.departure_time?.substring(0,5) || '--:--';
        const arrTime = bus.arrival_time?.substring(0,5) || '--:--';
        
        const canBook = bus.canBook;
        const isDeparted = bus.status === 'departed';
        
        html += `
            <div class="bus-item ${isDeparted ? 'departed-bus' : ''}" data-bus-id="${busId}">
                <div class="bus-card-inner">
                    <div class="bus-info-left">
                        <div class="bus-type-icon">
                            <i class="fas fa-bus"></i>
                        </div>
                        <div class="bus-details">
                            <h3>${bus.bus_name}</h3>
                            <div class="bus-meta">
                                <span><i class="fas fa-star"></i> ${bus.rating || 4.2}</span>
                                <span><i class="fas fa-chair"></i> ${seatsAvailable} seats</span>
                                <span><i class="fas fa-tag"></i> ${bus.bus_type}</span>
                            </div>
                            ${!isDeparted && bus.message ? `
                                <div class="status-badge available">
                                    <i class="fas fa-hourglass-half"></i> ${bus.message}
                                </div>
                            ` : ''}
                        </div>
                    </div>
                    
                    <div class="bus-timing">
                        <div class="time-block">
                            <div class="time">${depTime}</div>
                            <div class="city">${bus.source}</div>
                        </div>
                        <div class="duration">
                            <i class="fas fa-arrow-right"></i> ${calculateJourneyDuration(bus.departure_time, bus.arrival_time)}
                        </div>
                        <div class="time-block">
                            <div class="time">${arrTime}</div>
                            <div class="city">${bus.destination}</div>
                        </div>
                    </div>

                    <div class="bus-price-section">
                        <div class="bus-price">₹${bus.price} <small>+ taxes</small></div>
                        ${canBook ? `
                            <button class="book-btn" 
                                    data-bus-id="${busId}" 
                                    data-bus-name="${bus.bus_name}"
                                    data-price="${bus.price}">
                                <i class="fas fa-ticket-alt"></i> Book Now
                            </button>
                        ` : `
                            <button class="book-btn disabled-btn" disabled>
            <i class="fas fa-ban"></i> Not Available
        </button>
                        `}
                        <div class="seats-left">
                            <i class="fas fa-chair"></i> ${seatsAvailable} seats left
                        </div>
                        ${isDeparted ? `
                            <div class="departed-message">
                                <i class="fas fa-clock"></i> ⏰ This bus is already departed. Book for tomorrow →
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    });
    
    busList.innerHTML = html;
    updateBookButtons();
}

// Book next day with same route
// Book next day with same route - Directly open booking page
function bookNextDayWithRoute(source, destination, busId, busName, price) {
    const user = localStorage.getItem('user');
    
    // Check if user is logged in
    if (!user) {
        sessionStorage.setItem('redirectAfterLogin', `/book?scheduleId=${busId}&date=tomorrow`);
        window.location.href = '/login';
        return;
    }
    
    const userData = JSON.parse(user);
    if (userData.role !== 'user') {
        showToast('Operators cannot book tickets. Please login as passenger.', 'error');
        return;
    }
    
    // Calculate tomorrow's date
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowDate = tomorrow.toISOString().split('T')[0];
    
    // Open booking page with tomorrow's date
    window.location.href = `/book?scheduleId=${busId}&date=${tomorrowDate}`;
}

// Calculate journey duration
function calculateJourneyDuration(departure, arrival) {
    if (!departure || !arrival) return '6h 30m';
    try {
        const dep = departure.split(':');
        const arr = arrival.split(':');
        let depMinutes = parseInt(dep[0]) * 60 + parseInt(dep[1]);
        let arrMinutes = parseInt(arr[0]) * 60 + parseInt(arr[1]);
        if (arrMinutes < depMinutes) arrMinutes += 24 * 60;
        let diff = arrMinutes - depMinutes;
        let hours = Math.floor(diff / 60);
        let minutes = diff % 60;
        return `${hours}h ${minutes}m`;
    } catch (e) {
        return '6h 30m';
    }
}

// Search next day
function searchNextDay() {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    document.getElementById('travelDate').value = tomorrow.toISOString().split('T')[0];
    searchBuses();
}

// Display static buses (fallback)
function displayStaticBuses() {
    const buses = [
        { id: 1, bus_name: 'VRL Travels', bus_type: 'AC Sleeper', departure_time: '22:30', arrival_time: '05:00', price: 899, seats_available: 30, source: 'Mumbai', destination: 'Pune', rating: 4.5 },
        { id: 2, bus_name: 'Neeta Travels', bus_type: 'AC Seater', departure_time: '23:45', arrival_time: '05:30', price: 699, seats_available: 30, source: 'Cuttack', destination: 'Bhubaneswar', rating: 4.2 },
        { id: 3, bus_name: 'Rajdhani Express', bus_type: 'AC Sleeper', departure_time: '21:00', arrival_time: '03:15', price: 1099, seats_available: 30, source: 'Berhampur', destination: 'Bhubaneswar', rating: 4.7 },
        { id: 4, bus_name: 'Shrinath Travels', bus_type: 'Non-AC Sleeper', departure_time: '20:15', arrival_time: '03:15', price: 499, seats_available: 30, source: 'Rourkela', destination: 'Sambalpur', rating: 4.0 }
    ];
    const searchDate = document.getElementById('travelDate')?.value || getTomorrowDate();
    displayBuses(buses, searchDate);
}

async function loadOffers() {
    try {
        const response = await fetch(`${API_URL}/offers`);
        if (response.ok) {
            const offers = await response.json();
            displayOffers(offers);
        } else {
            displayStaticOffers();
        }
    } catch (error) {
        displayStaticOffers();
    }
}

function displayOffers(offers) {
    const offersGrid = document.getElementById('offersGrid');
    if (!offersGrid) return;
    
    if (!offers || offers.length === 0) {
        displayStaticOffers();
        return;
    }
    
    let html = '';
    offers.forEach(offer => {
        html += `
            <div class="offer-card">
                <div class="offer-icon"><i class="fas fa-tag"></i></div>
                <h3>${offer.offer_title}</h3>
                <p>${offer.offer_description}</p>
                <span class="offer-code">${offer.offer_code}</span>
            </div>
        `;
    });
    offersGrid.innerHTML = html;
}

function displayStaticOffers() {
    const offersGrid = document.getElementById('offersGrid');
    if (!offersGrid) return;
    
    offersGrid.innerHTML = `
        <div class="offer-card">
            <div class="offer-icon"><i class="fas fa-gift"></i></div>
            <h3>First Booking</h3>
            <p>20% off on first bus booking</p>
            <span class="offer-code">FIRST20</span>
        </div>
        <div class="offer-card">
            <div class="offer-icon"><i class="fas fa-users"></i></div>
            <h3>Group Travel</h3>
            <p>30% off for 5+ passengers</p>
            <span class="offer-code">GROUP30</span>
        </div>
        <div class="offer-card">
            <div class="offer-icon"><i class="fas fa-credit-card"></i></div>
            <h3>HDFC Special</h3>
            <p>15% cashback with HDFC</p>
            <span class="offer-code">HDFC15</span>
        </div>
        <div class="offer-card">
            <div class="offer-icon"><i class="fas fa-exchange-alt"></i></div>
            <h3>Round Trip</h3>
            <p>25% off on return</p>
            <span class="offer-code">ROUND25</span>
        </div>
    `;
}

// ===== UTILITY FUNCTIONS =====
function getTomorrowDate() {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
}

function getTodayDate() {
    const today = new Date();
    return today.toISOString().split('T')[0];
}

// Helper: Get next available date with buses
function getNextDateWithBuses(from, to, currentDate) {
    const nextDate = new Date(currentDate);
    nextDate.setDate(nextDate.getDate() + 1);
    return nextDate.toISOString().split('T')[0];
}

function formatDate(dateString) {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('en-IN', options);
}

function checkRedirectAfterLogin() {
    const redirectUrl = sessionStorage.getItem('redirectAfterLogin');
    if (redirectUrl) {
        sessionStorage.removeItem('redirectAfterLogin');
        window.location.href = redirectUrl;
    }
}

// ===== INTRO CONTROL =====
function handleIntro() {
    const intro = document.getElementById('introOverlay');
    const introShown = sessionStorage.getItem('introShown');
    
    if (!introShown) {
        setTimeout(() => {
            if (intro) {
                intro.classList.add('hide');
                sessionStorage.setItem('introShown', 'true');
            }
        }, 2000);
    } else {
        if (intro) intro.classList.add('hide');
    }
}

function displayStaticBuses() {
    const today = new Date();
    const currentHour = today.getHours();
    const currentMinute = today.getMinutes();
    const currentMinutes = currentHour * 60 + currentMinute;
    
    const buses = [
        { id: 1, bus_name: 'City Express', bus_type: 'AC Sleeper', departure_time: '22:30', arrival_time: '05:00', 
          price: 899, seats_available: 40, source: 'Mumbai', destination: 'Pune', rating: 4.5 },
        { id: 2, bus_name: 'Green Line', bus_type: 'AC Seater', departure_time: '07:00', arrival_time: '12:30', 
          price: 599, seats_available: 50, source: 'Delhi', destination: 'Jaipur', rating: 4.2 },
        { id: 3, bus_name: 'Royal Travels', bus_type: 'Non-AC Sleeper', departure_time: '21:00', arrival_time: '04:30', 
          price: 699, seats_available: 35, source: 'Bangalore', destination: 'Chennai', rating: 4.0 },
        { id: 4, bus_name: 'Star Express', bus_type: 'AC Sleeper', departure_time: '20:30', arrival_time: '06:00', 
          price: 1099, seats_available: 45, source: 'Kolkata', destination: 'Bhubaneswar', rating: 4.7 }
    ];
    
    // Add status for each static bus
    const busesWithStatus = buses.map(bus => {
        const [depHours, depMinutes] = bus.departure_time.split(':');
        const depMinutesTotal = parseInt(depHours) * 60 + parseInt(depMinutes);
        const isToday = true; // For static, assume today
        
        let status = 'available';
        let message = '';
        let canBook = true;
        
        if (depMinutesTotal <= currentMinutes) {
            status = 'departed';
            message = 'This bus already departed. Book for tomorrow →';
            canBook = false;
        } else {
            const minsLeft = depMinutesTotal - currentMinutes;
            const hoursLeft = Math.floor(minsLeft / 60);
            const minsLeftOnly = minsLeft % 60;
            status = 'available';
            message = `Departs in ${hoursLeft}h ${minsLeftOnly}m`;
            canBook = true;
        }
        
        return { ...bus, status, message, canBook };
    });
    
    const searchDate = document.getElementById('travelDate')?.value || getTomorrowDate();
    displayBuses(busesWithStatus, searchDate);
}