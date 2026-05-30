// history.js - Lets Book

let allHistory = [];
let currentFilter = 'all';

document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    loadHistory();
});

function checkAuth() {
    const user = localStorage.getItem('user');
    if (!user) {
        window.location.href = '/login';
    }
}

function formatTimeWithAMPM(timeString) {
    if (!timeString) return '--:--';
    const timePart = timeString.substring(0,5);
    const [hours, minutes] = timePart.split(':');
    let h = parseInt(hours);
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    h = h ? h : 12;
    return `${h}:${minutes} ${ampm}`;
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });
}

function calculateDuration(departure, arrival) {
    if (!departure || !arrival) return '--';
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
        return '--';
    }
}

async function loadHistory() {
    try {
        const response = await fetch('/api/my-bookings', {
            headers: {
                'Authorization': 'Bearer ' + localStorage.getItem('token')
            }
        });
        
        const bookings = await response.json();
        
        const now = new Date();
        
        // Filter ONLY completed bookings (arrival time passed)
        allHistory = bookings.filter(booking => {
            if (booking.booking_status === 'cancelled') return true;
            if (booking.booking_status !== 'confirmed') return false;
            
            let journeyDateStr = booking.journey_date;
            if (journeyDateStr.includes('T')) {
                journeyDateStr = journeyDateStr.split('T')[0];
            }
            const [year, month, day] = journeyDateStr.split('-');
            
            // Parse departure time
            const [depHours, depMinutes] = booking.departure_time.split(':');
            const departureDateTime = new Date(year, month - 1, parseInt(day), depHours, depMinutes, 0);
            
            // Parse arrival time (could be next day)
            const [arrHours, arrMinutes] = booking.arrival_time.split(':');
            let arrivalDateTime = new Date(year, month - 1, parseInt(day), arrHours, arrMinutes, 0);
            
            // If arrival time is less than departure time, it's next day
            if (arrivalDateTime < departureDateTime) {
                arrivalDateTime = new Date(year, month - 1, parseInt(day) + 1, arrHours, arrMinutes, 0);
            }
            
            console.log(`History check: arrival=${arrivalDateTime}, now=${now}, completed=${now > arrivalDateTime}`);
            
            // Show only if arrival time has passed
            return now > arrivalDateTime;
        });
        
        console.log('📦 History bookings:', allHistory);
        
        updateStats();
        displayHistory();
        
    } catch (error) {
        console.error('Error:', error);
        document.getElementById('historyList').innerHTML = 
            '<div class="no-history"><i class="fas fa-exclamation-circle"></i><p>Error loading history. Please try again.</p></div>';
    }
}

function updateStats() {
    const totalBookings = allHistory.length;
    const completedCount = allHistory.filter(b => b.booking_status === 'confirmed').length;
    const cancelledCount = allHistory.filter(b => b.booking_status === 'cancelled').length;
    const totalSpent = allHistory.reduce((sum, b) => sum + parseFloat(b.total_amount), 0);
    
    document.getElementById('totalBookings').textContent = totalBookings;
    document.getElementById('completedCount').textContent = completedCount;
    document.getElementById('cancelledCount').textContent = cancelledCount;
    document.getElementById('totalSpent').textContent = totalSpent.toLocaleString('en-IN');
}

function filterHistory(type) {
    currentFilter = type;
    
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    event.target.classList.add('active');
    
    displayHistory();
}

function displayHistory() {
    const container = document.getElementById('historyList');
    
    let filteredHistory = allHistory;
    if (currentFilter === 'completed') {
        filteredHistory = allHistory.filter(b => b.booking_status === 'confirmed');
    } else if (currentFilter === 'cancelled') {
        filteredHistory = allHistory.filter(b => b.booking_status === 'cancelled');
    }
    
    if (filteredHistory.length === 0) {
        container.innerHTML = `
            <div class="no-history">
                <i class="fas fa-calendar-alt"></i>
                <p>No ${currentFilter === 'all' ? '' : currentFilter} bookings found.</p>
                <a href="/" class="home-btn" style="display: inline-flex;"><i class="fas fa-bus"></i> Book a Bus</a>
            </div>
        `;
        return;
    }
    
    let html = '';
    filteredHistory.forEach(booking => {
        const isCancelled = booking.booking_status === 'cancelled';
        const statusClass = isCancelled ? 'status-cancelled' : 'status-completed';
        const cardClass = isCancelled ? 'history-card cancelled' : 'history-card completed';
        const statusText = isCancelled ? 'CANCELLED' : 'COMPLETED';
        
        const depTime = formatTimeWithAMPM(booking.departure_time);
        const arrTime = formatTimeWithAMPM(booking.arrival_time);
        const journeyDate = formatDate(booking.journey_date);
        const bookingDate = formatDate(booking.booking_date);
        const duration = calculateDuration(booking.departure_time, booking.arrival_time);
        
        html += `
            <div class="${cardClass}" data-booking-id="${booking.booking_id}">
                <div class="card-header">
                    <div>
                        <h3>${booking.bus_name}</h3>
                        <div class="journey-date">
                            <i class="fas fa-calendar"></i> Journey: ${journeyDate}
                        </div>
                        <div class="journey-date">
                            <i class="fas fa-clock"></i> Booked on: ${bookingDate}
                        </div>
                    </div>
                    <span class="status-badge ${statusClass}">${statusText}</span>
                </div>
                
                <div class="booking-details">
                    <div class="detail-item">
                        <div class="label">From</div>
                        <div class="value">${booking.source}</div>
                        <div class="time-value"><i class="fas fa-clock"></i> ${depTime}</div>
                    </div>
                    <div class="detail-item">
                        <div class="label">To</div>
                        <div class="value">${booking.destination}</div>
                        <div class="time-value"><i class="fas fa-clock"></i> ${arrTime}</div>
                    </div>
                    <div class="detail-item">
                        <div class="label">Duration</div>
                        <div class="value">${duration}</div>
                    </div>
                    <div class="detail-item">
                        <div class="label">Seats</div>
                        <div class="value">${booking.seat_numbers}</div>
                    </div>
                </div>
                
                <div class="card-footer">
                    <div>
                        <div class="total-amount">₹${booking.total_amount}</div>
                        <div class="journey-date"><i class="fas fa-user"></i> ${booking.passenger_name}</div>
                    </div>
                    <button class="btn-view" onclick="viewTicket(${booking.booking_id})">
                        <i class="fas fa-eye"></i> View Ticket
                    </button>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

async function viewTicket(bookingId) {
    try {
        const response = await fetch('/api/my-bookings', {
            headers: {
                'Authorization': 'Bearer ' + localStorage.getItem('token')
            }
        });
        const bookings = await response.json();
        const booking = bookings.find(b => b.booking_id === bookingId);
        
        if (booking) {
            const paymentRes = await fetch(`/api/payments/booking/${bookingId}`, {
                headers: {
                    'Authorization': 'Bearer ' + localStorage.getItem('token')
                }
            });
            const payment = await paymentRes.json();
            generateTicketPDF({ ...booking, payment });
        }
    } catch (error) {
        console.error('Error:', error);
        showToast('Failed to load ticket details', 'error');
    }
}

function generateTicketPDF(booking) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    // Header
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
    
    doc.text(`Booking ID: ${booking.booking_id}`, 20, startY);
    if (booking.payment) {
        doc.text(`Transaction ID: ${booking.payment.transaction_id}`, 20, startY + 7);
    }
    doc.text(`Booked on: ${formatDate(booking.booking_date)}`, 150, startY);
    
    doc.setFillColor(240, 240, 240);
    doc.rect(20, startY + 15, 170, 35, 'F');
    
    doc.setFont('helvetica', 'bold');
    doc.text(booking.bus_name, 25, startY + 28);
    doc.setFont('helvetica', 'normal');
    doc.text(booking.bus_type, 25, startY + 38);
    
    doc.text(`From: ${booking.source}`, 25, startY + 48);
    doc.text(`To: ${booking.destination}`, 25, startY + 55);
    
    const journeyDate = formatDate(booking.journey_date);
    const depTime = formatTimeWithAMPM(booking.departure_time);
    const arrTime = formatTimeWithAMPM(booking.arrival_time);
    
    doc.text(`Journey: ${journeyDate}`, 120, startY + 48);
    doc.text(`${depTime} → ${arrTime}`, 120, startY + 55);
    
    doc.text(`Passenger: ${booking.passenger_name}`, 25, startY + 68);
    doc.text(`Seats: ${booking.seat_numbers}`, 120, startY + 68);
    doc.text(`Total: ₹${booking.total_amount}`, 150, startY + 75);
    
    doc.setFillColor(124, 58, 237);
    doc.rect(20, startY + 82, 170, 10, 'F');
    doc.setTextColor(255, 255, 255);
    doc.text(`Thank you for choosing Lets Book!`, 105, startY + 89, { align: 'center' });
    
    doc.save(`LetsBook_Ticket_${booking.booking_id}.pdf`);
}