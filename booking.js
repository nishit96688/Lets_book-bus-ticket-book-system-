// booking.js - Lets Book
let appliedOffer = null;
let discountedTotal = null;
let originalTotal = null;
let selectedSeats = [];
let busData = {};
let bookedSeats = [];
let selectedJourneyDate = null;

// Load bus data on page load
document.addEventListener('DOMContentLoaded', function() {
    // Add offer button listener
const applyBtn = document.getElementById('applyOfferBtn');
if (applyBtn) {
    applyBtn.addEventListener('click', applyOffer);
}
    console.log('Booking.js loaded');
    checkAuth();
    loadBusData();
    // Ensure selectedJourneyDate is never in the past
const today = new Date().toISOString().split('T')[0];
if (selectedJourneyDate && selectedJourneyDate < today) {
    showToast('Cannot book for past dates. Date changed to today.', 'warning');
    selectedJourneyDate = today;
    busData.departure_date = today;
    generateDateOptions(); // refresh date selector
}
});

// Check if user is logged in
function checkAuth() {
    const user = localStorage.getItem('user');
    if (!user) {
        window.location.href = '/login?redirect=' + encodeURIComponent(window.location.href);
    }
}

function loadBusData() {
    const urlParams = new URLSearchParams(window.location.search);
    const scheduleId = urlParams.get('scheduleId');
    const selectedDate = urlParams.get('date'); // Date from URL
    
    // ✅ Validation
    if (!scheduleId || scheduleId === 'null' || scheduleId === 'undefined' || scheduleId === '') {
        showToast('Invalid bus selection', 'error'); window.location.href='/';
        window.location.href = '/';
        return;
    }
    
    fetch(`/api/schedule/${scheduleId}`)
        .then(res => res.json())
        .then(data => {
            busData = data;
            
            // If date is passed in URL, use it
            if (selectedDate && selectedDate !== 'tomorrow') {
                busData.departure_date = selectedDate;
            } else if (selectedDate === 'tomorrow') {
                const tomorrow = new Date();
                tomorrow.setDate(tomorrow.getDate() + 1);
                busData.departure_date = tomorrow.toISOString().split('T')[0];
            } else {
                // Default to today
                busData.departure_date = new Date().toISOString().split('T')[0];
            }
            
            updateBusInfo();
            generateDateOptions();
            fetchBookedSeats();
        })
        .catch(error => {
            console.error('Error:', error);
            showToast('Failed to load bus details', 'error'); window.location.href='/';
            window.location.href = '/';
        });
}

function showDepartedMessageAndRedirect(busData) {
    const message = `
        <div class="departed-overlay">
            <div class="departed-card">
                <i class="fas fa-clock"></i>
                <h3>This Bus Has Departed</h3>
                <p>The ${busData.bus_name} (${busData.departure_time}) from ${busData.source} to ${busData.destination} has already left.</p>
                <p>Would you like to book for tomorrow?</p>
                <div class="departed-actions">
                    <button onclick="bookTomorrow()" class="btn-tomorrow">
                        <i class="fas fa-calendar-plus"></i> Book Tomorrow
                    </button>
                    <button onclick="goBackToSearch()" class="btn-back">
                        <i class="fas fa-search"></i> Search Again
                    </button>
                </div>
            </div>
        </div>
    `;
    
    // Add to body
    const overlay = document.createElement('div');
    overlay.innerHTML = message;
    document.body.appendChild(overlay);
    
    // Add styles
    const styles = document.createElement('style');
    styles.textContent = `
        .departed-overlay {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.7);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10000;
        }
        .departed-card {
            background: white;
            border-radius: 24px;
            padding: 40px;
            text-align: center;
            max-width: 400px;
            animation: slideUp 0.3s ease;
        }
        .departed-card i {
            font-size: 60px;
            color: #f59e0b;
            margin-bottom: 20px;
        }
        .departed-card h3 {
            font-size: 24px;
            color: #0f172a;
            margin-bottom: 12px;
        }
        .departed-card p {
            color: #64748b;
            margin-bottom: 24px;
        }
        .departed-actions {
            display: flex;
            gap: 12px;
        }
        .btn-tomorrow, .btn-back {
            flex: 1;
            padding: 12px;
            border: none;
            border-radius: 50px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.3s;
        }
        .btn-tomorrow {
            background: #2563eb;
            color: white;
        }
        .btn-back {
            background: #f1f5f9;
            color: #475569;
        }
        .btn-tomorrow:hover {
            background: #1d4ed8;
            transform: translateY(-2px);
        }
        .btn-back:hover {
            background: #e2e8f0;
        }
    `;
    document.head.appendChild(styles);
    
    window.bookTomorrow = function() {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowDate = tomorrow.toISOString().split('T')[0];
        window.location.href = `/book?scheduleId=${busData.schedule_id}&date=${tomorrowDate}`;
    };
    
    window.goBackToSearch = function() {
        window.location.href = '/';
    };
}

// Fetch already booked seats
function fetchBookedSeats() {
    if (!busData.schedule_id) return;
    
    fetch(`/api/booked-seats/${busData.schedule_id}`)
        .then(res => res.json())
        .then(data => {
            bookedSeats = data.seats || [];
            generateSeats();
        })
        .catch(error => {
            console.error('Error fetching booked seats:', error);
            bookedSeats = [];
            generateSeats();
        });
}

// Update bus info display
function updateBusInfo() {
    document.getElementById('busName').textContent = busData.bus_name || 'N/A';
    document.getElementById('busType').textContent = busData.bus_type || 'N/A';
    
    const depTime = busData.departure_time ? busData.departure_time.substring(0,5) : '--:--';
    const arrTime = busData.arrival_time ? busData.arrival_time.substring(0,5) : '--:--';
    
    document.getElementById('departureTime').textContent = depTime;
    document.getElementById('arrivalTime').textContent = arrTime;
    document.getElementById('source').textContent = busData.source || 'N/A';
    document.getElementById('destination').textContent = busData.destination || 'N/A';
    document.getElementById('farePerSeat').textContent = busData.price || '0';
    document.getElementById('duration').textContent = calculateDuration(busData.departure_time, busData.arrival_time);
}

// Calculate journey duration
function calculateDuration(departure, arrival) {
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

// Generate date options - Disable current date if bus already departed
function generateDateOptions() {
    const dateSelector = document.getElementById('dateSelector');
    if (!dateSelector) return;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const selectedDate = busData.departure_date ? new Date(busData.departure_date) : today;
    
    let html = '';
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    // Sirf 7 days dikhao (today + next 7 days)
    for (let i = 0; i <= 7; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() + i);
        
        const isPast = date < today;
        const isSelected = date.toDateString() === selectedDate.toDateString();
        const dateStr = formatDateForInput(date);
        
        html += `
            <div class="date-option ${isPast ? 'disabled' : ''} ${isSelected ? 'selected' : ''}" 
                 onclick="${!isPast ? `selectJourneyDate('${dateStr}', this)` : ''}"
                 data-date="${dateStr}">
                <div class="day">${days[date.getDay()]}</div>
                <div class="date-num">${date.getDate()}</div>
                <div class="month">${months[date.getMonth()]}</div>
                ${isPast ? '<span class="disabled-badge">Past</span>' : ''}
            </div>
        `;
    }
    
    dateSelector.innerHTML = html;
    selectedJourneyDate = formatDateForInput(selectedDate);
}

// Format date for input (YYYY-MM-DD)
function formatDateForInput(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// Handle date selection
function selectJourneyDate(dateStr, element) {
    selectedJourneyDate = dateStr;
    
    document.querySelectorAll('.date-option').forEach(opt => {
        opt.classList.remove('selected');
    });
    element.classList.add('selected');
    
    busData.departure_date = dateStr;
    console.log('Journey date updated to:', dateStr);
}

// Generate seat layout
function generateSeats() {
    const seatGrid = document.getElementById('seatGrid');
    if (!seatGrid) return;
    
    seatGrid.innerHTML = '';
    const totalSeats = busData.total_seats || 40;
    
    for (let i = 1; i <= totalSeats; i++) {
        const seat = document.createElement('div');
        seat.className = 'seat';
        seat.textContent = i;
        seat.setAttribute('data-seat', i);
        
        if (bookedSeats && bookedSeats.includes(i.toString())) {
            seat.classList.add('booked');
        } else {
            seat.onclick = function() { toggleSeat(this); };
        }
        
        seatGrid.appendChild(seat);
    }
}

// Toggle seat selection
function toggleSeat(seatElement) {
    if (seatElement.classList.contains('booked')) return;
    
    const seatNumber = seatElement.textContent;
    
    if (seatElement.classList.contains('selected')) {
        seatElement.classList.remove('selected');
        selectedSeats = selectedSeats.filter(s => s != seatNumber);
    } else {
        seatElement.classList.add('selected');
        selectedSeats.push(seatNumber);
    }
    
    selectedSeats.sort((a, b) => a - b);
    updateSummary();
}

// Update booking summary
function updateSummary() {
    const seatCount = selectedSeats.length;
    const pricePerSeat = parseFloat(busData.price) || 0;
    originalTotal = seatCount * pricePerSeat;
    let total = originalTotal;
    
    // Apply discount if offer applied
    if (appliedOffer && discountedTotal !== null) {
        total = discountedTotal;
    }
    
    document.getElementById('totalFare').textContent = total;
    document.getElementById('totalAmount').textContent = total;
    
    const seatsBox = document.getElementById('selectedSeatsBox');
    const seatsList = document.getElementById('selectedSeatsList');
    const doneBtn = document.getElementById('doneBtn');
    
    if (seatCount > 0) {
        seatsBox.style.display = 'block';
        seatsList.innerHTML = selectedSeats.map(seat => 
            `<span class="seat-tag">${seat}</span>`
        ).join('');
        doneBtn.disabled = false;
        doneBtn.onclick = processBooking;
        console.log('✅ Button enabled, onclick attached');
    } else {
        seatsBox.style.display = 'none';
        doneBtn.disabled = true;
        doneBtn.onclick = null;
        // Reset offer when no seats selected
        appliedOffer = null;
        discountedTotal = null;
        const messageDiv = document.getElementById('offerMessage');
        if (messageDiv) messageDiv.innerHTML = '';
    }
}

// Apply offer function
async function applyOffer() {
    const offerCode = document.getElementById('offerCode').value.trim().toUpperCase();
    const messageDiv = document.getElementById('offerMessage');
    
    if (!offerCode) {
        messageDiv.innerHTML = '❌ Please enter an offer code';
        return;
    }
    
    if (selectedSeats.length === 0) {
        messageDiv.innerHTML = '❌ Please select seats first';
        return;
    }
    
    const seatCount = selectedSeats.length;
    const pricePerSeat = parseFloat(busData.price) || 0;
    const totalAmount = seatCount * pricePerSeat;
    
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    
    try {
        const response = await fetch('/api/validate-offer', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + localStorage.getItem('token')
            },
            body: JSON.stringify({
                offerCode: offerCode,
                totalAmount: totalAmount,
                userId: user.user_id
            })
        });
        
        const data = await response.json();
        
        if (data.valid) {
            appliedOffer = data;
            discountedTotal = data.final_amount;
            messageDiv.innerHTML = `✅ ${data.offer_title} applied! You saved ₹${data.discount_amount.toFixed(2)}`;
            messageDiv.style.color = '#065f46';
            updateSummary();
        } else {
            appliedOffer = null;
            discountedTotal = null;
            messageDiv.innerHTML = `❌ ${data.message}`;
            messageDiv.style.color = '#991b1b';
            updateSummary();
        }
    } catch (error) {
        console.error('Error:', error);
        messageDiv.innerHTML = '❌ Failed to apply offer. Please try again.';
    }
}

// Proceed to payment
function processBooking() {
    console.log('🔴 processBooking() CALLED'); // ✅ Debug line
    
    const passengerName = document.getElementById('passengerName').value;
    const passengerAge = document.getElementById('passengerAge').value;
    const passengerGender = document.getElementById('passengerGender').value;
    
    console.log('📝 Form values:', { passengerName, passengerAge, passengerGender });
    
    if (!passengerName || !passengerAge || !passengerGender) {
        showToast('Please fill all passenger details', 'error');
        return;
    }
    
    if (selectedSeats.length === 0) {
        showToast('Please select at least one seat', 'error');
        return;
    }
    
    const totalAmount = selectedSeats.length * parseFloat(busData.price);
    console.log('💰 Total Amount:', totalAmount);
    
    // Show payment modal
    showPaymentModal(totalAmount, passengerName, passengerAge, passengerGender);
}

// Payment Modal
let selectedPaymentMethod = null;

function showPaymentModal(totalAmount, passengerName, passengerAge, passengerGender) {
    const modalHtml = `
        <div class="modal-overlay" id="paymentModal">
            <div class="modal-container">
                <div class="modal-header">
                    <h3><i class="fas fa-credit-card"></i> Select Payment Method</h3>
                    <button class="modal-close" onclick="closePaymentModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="payment-amount">
                        <span>Total Amount:</span>
                        <strong>₹${totalAmount}</strong>
                    </div>
                    
                    <div class="payment-option" onclick="showCashModal('${totalAmount}', '${passengerName}', ${passengerAge}, '${passengerGender}')">
    <i class="fas fa-money-bill-wave"></i>
    <div>
        <h4>Cash</h4>
        <p>Pay at boarding</p>
    </div>
    <span class="soon-badge">Pay at Boarding</span>
</div>
                        
                       <div class="payment-option" onclick="showUPIModal('${totalAmount}', '${passengerName}', ${passengerAge}, '${passengerGender}')">
    <i class="fas fa-mobile-alt"></i>
    <div>
        <h4>UPI</h4>
        <p>Google Pay, PhonePe, etc.</p>
    </div>
    
</div>

<div class="payment-option" onclick="showCardModal('${totalAmount}', '${passengerName}', ${passengerAge}, '${passengerGender}')">
    <i class="fas fa-credit-card"></i>
    <div>
        <h4>Credit/Debit Card</h4>
        <p>Visa, Mastercard, RuPay</p>
    </div>
    
</div>
                        
                        <div class="payment-option" onclick="showComingSoon('Net Banking')">
                            <i class="fas fa-university"></i>
                            <div>
                                <h4>Net Banking</h4>
                                <p>All major banks</p>
                            </div>
                            <span class="soon-badge">Coming Soon</span>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn-cancel" onclick="closePaymentModal()">Cancel</button>
                    <button class="btn-pay" id="payNowBtn" onclick="processPayment('${passengerName}', ${passengerAge}, '${passengerGender}', ${totalAmount})" disabled>Pay Now</button>
                </div>
            </div>
        </div>
    `;
    
    // Add modal to body
    const modalDiv = document.createElement('div');
    modalDiv.innerHTML = modalHtml;
    document.body.appendChild(modalDiv);
    
    // Add styles for modal
    addModalStyles();
}

function selectPaymentMethod(method) {
    selectedPaymentMethod = method;
    
    document.querySelectorAll('.payment-option').forEach(opt => {
        opt.classList.remove('selected');
        const check = opt.querySelector('.payment-check');
        if (check) check.textContent = '○';
    });
    
    const selectedOpt = document.querySelector(`.payment-option:has(i.fa-money-bill-wave)`);
    if (selectedOpt && method === 'cash') {
        selectedOpt.classList.add('selected');
        const check = selectedOpt.querySelector('.payment-check');
        if (check) check.textContent = '●';
    }
    
    document.getElementById('payNowBtn').disabled = false;
}

function showComingSoon(service) {
    // Show a nice modal instead of alert
    const comingSoonHtml = `
        <div class="coming-soon-overlay" id="comingSoonModal">
            <div class="coming-soon-card">
                <i class="fas fa-tools"></i>
                <h3>Coming Soon!</h3>
                <p>${service} payment option is under development.</p>
                <p>Please use <strong>Cash</strong> payment method for now.</p>
                <button onclick="closeComingSoon()" class="coming-soon-btn">OK, Got it</button>
            </div>
        </div>
    `;
    
    const modalDiv = document.createElement('div');
    modalDiv.innerHTML = comingSoonHtml;
    document.body.appendChild(modalDiv);
    
    // Add styles
    const style = document.createElement('style');
    style.textContent = `
        .coming-soon-overlay {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10001;
            animation: fadeIn 0.3s ease;
        }
        .coming-soon-card {
            background: white;
            border-radius: 24px;
            padding: 40px;
            text-align: center;
            max-width: 350px;
            animation: slideUp 0.3s ease;
        }
        .coming-soon-card i {
            font-size: 60px;
            color: #f59e0b;
            margin-bottom: 20px;
        }
        .coming-soon-card h3 {
            font-size: 24px;
            font-weight: 700;
            color: #0f172a;
            margin-bottom: 12px;
        }
        .coming-soon-card p {
            color: #64748b;
            margin-bottom: 12px;
        }
        .coming-soon-btn {
            background: linear-gradient(135deg, #2563eb, #1e40af);
            color: white;
            border: none;
            padding: 12px 24px;
            border-radius: 50px;
            font-weight: 600;
            cursor: pointer;
            margin-top: 20px;
            transition: all 0.3s;
        }
        .coming-soon-btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 20px rgba(37,99,235,0.3);
        }
    `;
    document.head.appendChild(style);
}

function closeComingSoon() {
    const modal = document.getElementById('comingSoonModal');
    if (modal) modal.remove();
}

function addModalStyles() {
    if (document.getElementById('modal-styles')) return;
    
    const styles = `
        <style id="modal-styles">
            .modal-overlay {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0,0,0,0.5);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 10000;
                animation: fadeIn 0.3s ease;
            }
            .modal-container {
                background: white;
                border-radius: 24px;
                width: 90%;
                max-width: 450px;
                animation: slideUp 0.3s ease;
                overflow: hidden;
            }
            .modal-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 20px 24px;
                border-bottom: 1px solid #e2e8f0;
                background: #f8fafc;
            }
            .modal-header h3 {
                font-size: 18px;
                font-weight: 700;
                color: #0f172a;
            }
            .modal-close {
                background: none;
                border: none;
                font-size: 24px;
                cursor: pointer;
                color: #94a3b8;
            }
            .modal-body {
                padding: 24px;
            }
            .payment-amount {
                text-align: center;
                padding: 16px;
                background: #f1f5f9;
                border-radius: 16px;
                margin-bottom: 24px;
            }
            .payment-amount span {
                font-size: 14px;
                color: #64748b;
            }
            .payment-amount strong {
                font-size: 24px;
                font-weight: 800;
                color: #2563eb;
                margin-left: 8px;
            }
            .payment-options {
                display: flex;
                flex-direction: column;
                gap: 12px;
            }
            .payment-option {
                display: flex;
                align-items: center;
                gap: 15px;
                padding: 16px;
                border: 2px solid #e2e8f0;
                border-radius: 16px;
                cursor: pointer;
                transition: all 0.3s;
            }
            .payment-option:hover {
                border-color: #2563eb;
                background: #eff6ff;
            }
            .payment-option.selected {
                border-color: #2563eb;
                background: #eff6ff;
            }
            .payment-option i {
                font-size: 28px;
                color: #2563eb;
            }
            .payment-option h4 {
                font-size: 16px;
                font-weight: 700;
                color: #0f172a;
                margin-bottom: 2px;
            }
            .payment-option p {
                font-size: 12px;
                color: #64748b;
            }
            .payment-option div {
                flex: 1;
            }
            .payment-check {
                font-size: 20px;
                color: #2563eb;
            }
            .soon-badge {
                background: #fef3c7;
                color: #d97706;
                padding: 4px 12px;
                border-radius: 30px;
                font-size: 11px;
                font-weight: 600;
            }
            .modal-footer {
                display: flex;
                gap: 12px;
                padding: 20px 24px;
                border-top: 1px solid #e2e8f0;
            }
            .btn-cancel, .btn-pay {
                flex: 1;
                padding: 14px;
                border: none;
                border-radius: 50px;
                font-weight: 600;
                cursor: pointer;
                transition: all 0.3s;
            }
            .btn-cancel {
                background: #f1f5f9;
                color: #475569;
            }
            .btn-pay {
                background: linear-gradient(135deg, #2563eb, #1e40af);
                color: white;
            }
            .btn-pay:hover:not(:disabled) {
                transform: translateY(-2px);
                box-shadow: 0 8px 20px rgba(37,99,235,0.3);
            }
            .btn-pay:disabled {
                opacity: 0.5;
                cursor: not-allowed;
            }
            @keyframes fadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
            }
            @keyframes slideUp {
                from { transform: translateY(30px); opacity: 0; }
                to { transform: translateY(0); opacity: 1; }
            }
        </style>
    `;
    document.head.insertAdjacentHTML('beforeend', styles);
}


function closePaymentModal() {
    const modal = document.getElementById('paymentModal');
    if (modal) modal.remove();
}

async function processPayment(passengerName, passengerAge, passengerGender, totalAmount) {
      if (!selectedPaymentMethod) {
        showToast('Please select a payment method', 'error');
        return;
    }
    
    const payBtn = document.getElementById('payNowBtn');
    payBtn.textContent = 'Processing...';
    payBtn.disabled = true;
    
    const seatCount = selectedSeats.length;
    const pricePerSeat = parseFloat(busData.price) || 0;
    const originalAmount = seatCount * pricePerSeat;
    
    const requestData = {
        schedule_id: busData.schedule_id,
        journey_date: selectedJourneyDate,
        seat_numbers: selectedSeats.join(','),
        total_amount: totalAmount,  // This is already discounted if offer applied
        original_amount: originalAmount,
        discount_amount: appliedOffer ? appliedOffer.discount_amount : 0,
        offer_code: appliedOffer ? appliedOffer.offer_code : null,
        passenger_name: passengerName,
        passenger_age: parseInt(passengerAge),
        passenger_gender: passengerGender,
        payment_method: 'cash'
    };
    
    try {
        const response = await fetch('/api/bookings/create', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + localStorage.getItem('token')
            },
            body: JSON.stringify(requestData)
        });
        
        const data = await response.json();
        
        if (response.ok && data.success) {
            closePaymentModal();
          showToast(`✅ Booking Confirmed! ${busData.bus_name} | Seats: ${selectedSeats.join(',')} | ₹${totalAmount}`, 'success');
            
            generatePDFTicket({
                ...busData,
                seats: selectedSeats,
                total: totalAmount,
                passenger: passengerName,
                booking_id: data.booking_id,
                transaction_id: data.transaction_id,
                journey_date: selectedJourneyDate
            });
            
            setTimeout(() => {
                window.location.href = '/my-bookings';
            }, 2000);
        } else {
            showToast('Error: ' + (data.error || 'Booking failed'), 'error');
            payBtn.textContent = 'Pay Now';
            payBtn.disabled = false;
        }
    } catch (error) {
        console.error('Error:', error);
       showToast('Network error. Please try again.', 'error');
        payBtn.textContent = 'Pay Now';
        payBtn.disabled = false;
    }
}

// ===== NEW DUMMY PAYMENT FUNCTIONS =====

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.remove();
}

function showCashModal(totalAmount, passengerName, passengerAge, passengerGender) {
    const modalHtml = `
        <div class="modal-overlay" id="cashModal">
            <div class="modal-container" style="max-width: 400px;">
                <div class="modal-header">
                    <h3><i class="fas fa-money-bill-wave"></i> Cash Payment</h3>
                    <button class="modal-close" onclick="closeModal('cashModal')">&times;</button>
                </div>
                <div class="modal-body" style="padding: 20px;">
                    <p>You have selected <strong>Cash</strong> as payment method.</p>
                    <p>Please pay the exact amount at the time of boarding.</p>
                    <div class="payment-amount" style="margin-top:20px;">
                        <span>Total Amount:</span>
                        <strong>₹${totalAmount}</strong>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn-cancel" onclick="closeModal('cashModal')">Cancel</button>
                    <button class="btn-pay" onclick="processDummyPayment('cash', '${passengerName}', ${passengerAge}, '${passengerGender}', ${totalAmount})">Confirm Booking</button>
                </div>
            </div>
        </div>
    `;
    const modalDiv = document.createElement('div');
    modalDiv.innerHTML = modalHtml;
    document.body.appendChild(modalDiv);
}

function showUPIModal(totalAmount, passengerName, passengerAge, passengerGender) {
    const modalHtml = `
        <div class="modal-overlay" id="upiModal">
            <div class="modal-container" style="max-width: 400px;">
                <div class="modal-header">
                    <h3><i class="fas fa-mobile-alt"></i> UPI Payment</h3>
                    <button class="modal-close" onclick="closeModal('upiModal')">&times;</button>
                </div>
                <div class="modal-body" style="padding: 20px;">
                    <p>Enter your UPI ID to complete payment</p>
                    <div class="form-group">
                        <label>UPI ID</label>
                        <input type="text" id="upiId" placeholder="e.g., 9668835830@abl" class="form-control" style="width:100%; padding:12px; border-radius:12px; border:1px solid #e2e8f0;">
                        <small style="color:#64748b;">Example: 9668835830@abl, user@okhdfcbank</small>
                    </div>
                    <div class="payment-amount" style="margin-top:20px;">
                        <span>Total Amount:</span>
                        <strong>₹${totalAmount}</strong>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn-cancel" onclick="closeModal('upiModal')">Cancel</button>
                    <button class="btn-pay" onclick="processDummyPayment('upi', '${passengerName}', ${passengerAge}, '${passengerGender}', ${totalAmount})">Proceed to Pay</button>
                </div>
            </div>
        </div>
    `;
    const modalDiv = document.createElement('div');
    modalDiv.innerHTML = modalHtml;
    document.body.appendChild(modalDiv);
}

function showCardModal(totalAmount, passengerName, passengerAge, passengerGender) {
    const modalHtml = `
        <div class="modal-overlay" id="cardModal">
            <div class="modal-container" style="max-width: 450px;">
                <div class="modal-header">
                    <h3><i class="fas fa-credit-card"></i> Card Payment</h3>
                    <button class="modal-close" onclick="closeModal('cardModal')">&times;</button>
                </div>
                <div class="modal-body" style="padding: 20px;">
                    <p>Enter last 4 digits of your card</p>
                    <div class="card-design" style="background: linear-gradient(135deg, #1e293b, #0f172a); border-radius: 16px; padding: 20px; color: white; margin-bottom: 20px;">
                        <div style="display: flex; justify-content: space-between;">
                            <i class="fab fa-cc-visa" style="font-size: 32px;"></i>
                            <span>**** **** **** <span style="background: #f59e0b; padding: 2px 6px; border-radius: 6px;">1234</span></span>
                        </div>
                        <div style="margin-top: 20px; font-size: 14px;">Valid Thru: 12/28</div>
                    </div>
                    <div class="form-group">
                        <label>Last 4 digits of your card</label>
                        <input type="text" id="last4Digits" maxlength="4" pattern="[0-9]{4}" placeholder="e.g., 1234" class="form-control" style="width:100%; padding:12px; border-radius:12px; border:1px solid #e2e8f0; text-align: center; font-size: 18px; letter-spacing: 2px;">
                        <small style="color:#64748b;">Enter the last 4 digits shown on your card (e.g., 1234)</small>
                    </div>
                    <div class="payment-amount" style="margin-top:20px;">
                        <span>Total Amount:</span>
                        <strong>₹${totalAmount}</strong>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn-cancel" onclick="closeModal('cardModal')">Cancel</button>
                    <button class="btn-pay" onclick="processDummyPayment('card', '${passengerName}', ${passengerAge}, '${passengerGender}', ${totalAmount})">Pay Now</button>
                </div>
            </div>
        </div>
    `;
    const modalDiv = document.createElement('div');
    modalDiv.innerHTML = modalHtml;
    document.body.appendChild(modalDiv);
}

async function processDummyPayment(method, passengerName, passengerAge, passengerGender, totalAmount) {
    // Validation for UPI
    if (method === 'upi') {
        const upiId = document.getElementById('upiId')?.value.trim();
        if (!upiId) {
            showToast('Please enter your UPI ID', 'error');
            return;
        }
        if (!upiId.includes('@')) {
           showToast('Please enter a valid UPI ID(e.g., username@bank)', 'error');
            return;
        }
    }
    
    // Validation for Card
    if (method === 'card') {
        const last4 = document.getElementById('last4Digits')?.value.trim();
        if (!last4 || !/^\d{4}$/.test(last4)) {
         showToast('Please enter valid last 4 digits', 'error');
            return;
        }
    }
    
    // Show loading on button
    const btn = event.target;
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
    btn.disabled = true;
    
    // Simulate 2 second loading
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Call actual booking API
    const seatCount = selectedSeats.length;
    const pricePerSeat = parseFloat(busData.price) || 0;
    const originalAmount = seatCount * pricePerSeat;
    
    const requestData = {
        schedule_id: busData.schedule_id,
        journey_date: selectedJourneyDate,
        seat_numbers: selectedSeats.join(','),
        total_amount: totalAmount,
        original_amount: originalAmount,
        discount_amount: appliedOffer ? appliedOffer.discount_amount : 0,
        offer_code: appliedOffer ? appliedOffer.offer_code : null,
        passenger_name: passengerName,
        passenger_age: parseInt(passengerAge),
        passenger_gender: passengerGender,
        payment_method: method
    };
    
    try {
        const response = await fetch('/api/bookings/create', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + localStorage.getItem('token')
            },
            body: JSON.stringify(requestData)
        });
        
        const data = await response.json();
        
        if (response.ok && data.success) {
            closeModal('upiModal');
            closeModal('cardModal');
            closePaymentModal();
            
           showToast(`✅ Payment Successful! ${busData.bus_name} | Seats: ${selectedSeats.join(',')} | ₹${totalAmount}`, 'success');
            
            generatePDFTicket({
                ...busData,
                seats: selectedSeats,
                total: totalAmount,
                passenger: passengerName,
                booking_id: data.booking_id,
                transaction_id: data.transaction_id,
                journey_date: selectedJourneyDate
            });
            
            setTimeout(() => {
                window.location.href = '/my-bookings';
            }, 2000);
        } else {
           showToast('Error: ' + (data.error || 'Booking failed'), 'error');
            btn.innerHTML = originalText;
            btn.disabled = false;
        }
    } catch (error) {
        console.error('Error:', error);
       showToast('Network error. Please try again.', 'error');
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

// Generate PDF Ticket
function generatePDFTicket(data) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    doc.setFillColor(37, 99, 235);
    doc.rect(0, 0, 210, 40, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text('Lets Book', 105, 25, { align: 'center' });
    
    doc.setFontSize(10);
    doc.text('Travel Smart, Travel Safe', 105, 35, { align: 'center' });
    
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(16);
    doc.text('BUS TICKET', 105, 55, { align: 'center' });
    
    doc.setFontSize(10);
    const startY = 70;
    
    doc.text(`Booking ID: ${data.booking_id}`, 20, startY);
    doc.text(`Transaction ID: ${data.transaction_id}`, 20, startY + 7);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 150, startY);
    
    doc.setFillColor(240, 240, 240);
    doc.rect(20, startY + 15, 170, 35, 'F');
    
    doc.setFont('helvetica', 'bold');
    doc.text(data.bus_name, 25, startY + 28);
    doc.setFont('helvetica', 'normal');
    doc.text(data.bus_type, 25, startY + 38);
    
    doc.text(`From: ${data.source}`, 25, startY + 48);
    doc.text(`To: ${data.destination}`, 25, startY + 55);
    
    const journeyDate = new Date(data.journey_date).toLocaleDateString();
    doc.text(`Journey Date: ${journeyDate}`, 120, startY + 48);
    doc.text(`Seats: ${data.seats.join(', ')}`, 120, startY + 55);
    
    doc.text(`Passenger: ${data.passenger}`, 25, startY + 68);
    doc.text(`Total: ₹${data.total}`, 150, startY + 68);
    
    doc.setFillColor(124, 58, 237);
    doc.rect(20, startY + 78, 170, 12, 'F');
    doc.setTextColor(255, 255, 255);
    doc.text(`Thank you for choosing Lets Book!`, 105, startY + 86, { align: 'center' });
    
    doc.save(`LetsBook_Ticket_${data.booking_id}.pdf`);
}