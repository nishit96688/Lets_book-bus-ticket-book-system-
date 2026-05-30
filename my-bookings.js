// my-bookings.js - Lets Book

let currentBooking = null;
let allBookings = [];

document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    loadBookings();
    
    // Auto-refresh every minute
    setInterval(() => {
        loadBookings();
    }, 60000);
});

function checkAuth() {
    const user = localStorage.getItem('user');
    if (!user) {
        window.location.href = '/login';
    }
}

// Time formatting (AM/PM)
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

// Check if cancellation is allowed
function canCancelBooking(journeyDate, departureTime) {
    const now = new Date();
    let dateStr = journeyDate;
    if (journeyDate.includes('T')) dateStr = journeyDate.split('T')[0];
    const [year, month, day] = dateStr.split('-');
    const [hours, minutes] = departureTime.split(':');
    const departureDateTime = new Date(year, month - 1, day, hours, minutes, 0);
    // Allow cancellation only if departure time is in future (even if less than 4 hours)
    return now < departureDateTime;
}

// Check if journey is completed
function isJourneyCompleted(journeyDate, arrivalTime) {
    const now = new Date();
    
    // ✅ Fix: Handle ISO date string
    let dateStr = journeyDate;
    if (journeyDate.includes('T')) {
        dateStr = journeyDate.split('T')[0];
    }
    
    const [year, month, day] = dateStr.split('-');
    const [hours, minutes] = arrivalTime.split(':');
    const arrivalDateTime = new Date(year, month - 1, day, hours, minutes, 0);
    return now > arrivalDateTime;
}

// Get journey status
function getJourneyStatus(journeyDate, departureTime, arrivalTime) {
    const now = new Date();
    
    // Fix: Handle ISO date string
    let dateStr = journeyDate;
    if (journeyDate.includes('T')) {
        dateStr = journeyDate.split('T')[0];
    }
    
    const [year, month, day] = dateStr.split('-');
    const [depHours, depMinutes] = departureTime.split(':');
    const [arrHours, arrMinutes] = arrivalTime.split(':');
    
    const departureDateTime = new Date(year, month - 1, day, depHours, depMinutes, 0);
    const arrivalDateTime = new Date(year, month - 1, day, arrHours, arrMinutes, 0);
    
    console.log('Journey Date:', journeyDate);
    console.log('Departure:', departureDateTime);
    console.log('Arrival:', arrivalDateTime);
    console.log('Now:', now);
    
    if (now < departureDateTime) {
        const minsLeft = Math.floor((departureDateTime - now) / 60000);
        const hoursLeft = Math.floor(minsLeft / 60);
        const minsLeftOnly = minsLeft % 60;
        return {
            status: 'upcoming',
            message: `Departs in ${hoursLeft}h ${minsLeftOnly}m`,
            canCancel: true,
            icon: 'fa-hourglass-half'
        };
    } else if (now >= departureDateTime && now < arrivalDateTime) {
        return {
            status: 'ongoing',
            message: '🎉 Happy Journey!',
            canCancel: false,
            icon: 'fa-smile'
        };
    } else {
        return {
            status: 'completed',
            message: '✅ Journey Completed',
            canCancel: false,
            moveToHistory: true,
            icon: 'fa-check-circle'
        };
    }
}

async function loadBookings() {
    try {
        const response = await fetch('/api/my-bookings', {
            headers: {
                'Authorization': 'Bearer ' + localStorage.getItem('token')
            }
        });
        
        let bookings = await response.json();

console.log('🔴 RAW BOOKINGS:', bookings);

// ✅ FIX: Convert ISO date to YYYY-MM-DD with timezone
bookings = bookings.map(booking => {
    let journeyDate = booking.journey_date;
    if (journeyDate && journeyDate.includes('T')) {
        const date = new Date(journeyDate);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        journeyDate = `${year}-${month}-${day}`;
    }
    return { ...booking, journey_date: journeyDate };
});

console.log('📦 FIXED BOOKINGS:', bookings);
        
        // Fetch payment details
        const bookingsWithPayment = await Promise.all(
            bookings.map(async (booking) => {
                const paymentRes = await fetch(`/api/payments/booking/${booking.booking_id}`, {
                    headers: {
                        'Authorization': 'Bearer ' + localStorage.getItem('token')
                    }
                });
                const payment = await paymentRes.json();
                return { ...booking, payment };
            })
        );
        
        allBookings = bookingsWithPayment;
        
        // Separate active and completed
        const activeBookings = [];
        const completedBookings = [];
        
        const now = new Date();
        
 bookingsWithPayment.forEach(booking => {
    const journeyDateStr = booking.journey_date;
    const [year, month, day] = journeyDateStr.split('-');
    
    // Parse departure time
    const [depHours, depMinutes] = booking.departure_time.split(':');
    const departureDateTime = new Date(year, month - 1, parseInt(day), depHours, depMinutes, 0);
    
    // Parse arrival time - could be next day
    const [arrHours, arrMinutes] = booking.arrival_time.split(':');
    let arrivalDateTime = new Date(year, month - 1, parseInt(day), arrHours, arrMinutes, 0);
    
    // If arrival time is less than departure time, it's next day
    if (arrivalDateTime < departureDateTime) {
        arrivalDateTime = new Date(year, month - 1, parseInt(day) + 1, arrHours, arrMinutes, 0);
    }
    
    const now = new Date();
    
    console.log(`Booking ${booking.booking_id}: departure=${departureDateTime}, arrival=${arrivalDateTime}, now=${now}`);
    console.log(`  now > arrivalDateTime = ${now > arrivalDateTime}`);
    
    if (booking.booking_status === 'cancelled') {
        completedBookings.push(booking);
    } else if (booking.booking_status === 'confirmed') {
        if (now > arrivalDateTime) {
            completedBookings.push(booking);
        } else {
            const journeyStatus = getJourneyStatus(journeyDateStr, booking.departure_time, booking.arrival_time);
            activeBookings.push({ ...booking, journeyStatus });
        }
    }
});
        
        // Save for history page
        sessionStorage.setItem('completedBookings', JSON.stringify(completedBookings));
        
        displayBookings(activeBookings);
        
    } catch (error) {
        console.error('Error:', error);
        document.getElementById('bookingsList').innerHTML = 
            '<div class="no-bookings"><i class="fas fa-exclamation-circle"></i><p>Error loading bookings. Please try again.</p></div>';
    }
}

function displayBookings(bookings) {
    const container = document.getElementById('bookingsList');
    
    if (!bookings || bookings.length === 0) {
        container.innerHTML = `
            <div class="no-bookings">
                <i class="fas fa-calendar-alt"></i>
                <p>No active bookings found.</p>
                <a href="/" class="home-btn" style="display: inline-flex;"><i class="fas fa-bus"></i> Book a Bus</a>
            </div>
        `;
        return;
    }
    
    let html = '';
    bookings.forEach(booking => {
        const statusClass = booking.booking_status === 'confirmed' ? 'status-confirmed' : 'status-cancelled';
        const depTime = formatTimeWithAMPM(booking.departure_time);
        const arrTime = formatTimeWithAMPM(booking.arrival_time);
        
        const journeyDate = new Date(booking.journey_date).toLocaleDateString('en-IN', {
            day: 'numeric', month: 'short', year: 'numeric'
        });
        
        const bookingDate = new Date(booking.booking_date).toLocaleDateString('en-IN', {
            day: 'numeric', month: 'short', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });
        
        const canCancel = canCancelBooking(booking.journey_date, booking.departure_time);
        const journeyStatus = booking.journeyStatus || getJourneyStatus(booking.journey_date, booking.departure_time, booking.arrival_time);
        
        html += `
            <div class="booking-card" data-booking-id="${booking.booking_id}">
                <div class="booking-header">
                    <div>
                        <h3>${booking.bus_name}</h3>
                        <div class="booking-id"><i class="fas fa-hashtag"></i> Booking ID: ${booking.booking_id}</div>
                        <div class="booking-id"><i class="fas fa-calendar-check"></i> Booked on: ${bookingDate}</div>
                        ${booking.payment?.transaction_id ? 
                            `<div class="booking-id"><i class="fas fa-receipt"></i> TXN: ${booking.payment.transaction_id}</div>` : ''}
                    </div>
                    <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 8px;">
                        <span class="status-badge ${statusClass}">
                            ${booking.booking_status.toUpperCase()}
                        </span>
                        <span class="journey-status status-${journeyStatus.status}">
                            <i class="fas ${journeyStatus.icon}"></i> ${journeyStatus.message}
                        </span>
                    </div>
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
                        <div class="label">Journey Date</div>
                        <div class="value">${journeyDate}</div>
                    </div>
                    <div class="detail-item">
                        <div class="label">Seats</div>
                        <div class="value">${booking.seat_numbers}</div>
                    </div>
                </div>
                
                <div class="booking-footer">
                    <div>
                        <div class="total-amount">₹${booking.total_amount}</div>
                        <div class="payment-info"><i class="fas fa-credit-card"></i> Paid via: ${booking.payment?.payment_method || 'cash'}</div>
                    </div>
                    <div class="action-buttons">
                        <button class="btn btn-view" onclick="viewTicket(${booking.booking_id})">
                            <i class="fas fa-eye"></i> View Ticket
                        </button>
                        ${booking.booking_status === 'confirmed' && canCancel ? 
                            `<button class="btn btn-cancel" onclick="showCancelModal(${booking.booking_id})">
                                <i class="fas fa-trash-alt"></i> Cancel Booking
                             </button>` : 
                            (booking.booking_status === 'confirmed' && !canCancel ?
                                `<button class="btn btn-cancel" disabled style="opacity: 0.5; cursor: not-allowed;">
                                    <i class="fas fa-ban"></i> Cannot Cancel
                                 </button>` : ''
                            )
                        }
                    </div>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// View ticket PDF
async function viewTicket(bookingId) {
    try {
        const response = await fetch('/api/my-bookings');
        const bookings = await response.json();
        const booking = bookings.find(b => b.booking_id === bookingId);
        
        if (booking) {
            const paymentRes = await fetch(`/api/payments/booking/${bookingId}`);
            const payment = await paymentRes.json();
            generateTicketPDF({ ...booking, payment });
        }
    } catch (error) {
        console.error('Error:', error);
       showToast('Failed to load ticket details', 'error');
    }
}

// Generate PDF ticket
function generateTicketPDF(booking) {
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
    
    doc.text(`Booking ID: ${booking.booking_id}`, 20, startY);
    if (booking.payment) {
        doc.text(`Transaction ID: ${booking.payment.transaction_id}`, 20, startY + 7);
    }
    doc.text(`Booked on: ${new Date(booking.booking_date).toLocaleDateString()}`, 150, startY);
    
    doc.setFillColor(240, 240, 240);
    doc.rect(20, startY + 15, 170, 35, 'F');
    
    doc.setFont('helvetica', 'bold');
    doc.text(booking.bus_name, 25, startY + 28);
    doc.setFont('helvetica', 'normal');
    doc.text(booking.bus_type, 25, startY + 38);
    
    doc.text(`From: ${booking.source}`, 25, startY + 48);
    doc.text(`To: ${booking.destination}`, 25, startY + 55);
    
    const journeyDate = new Date(booking.journey_date).toLocaleDateString();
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

// Cancel modal functions
function showCancelModal(bookingId) {
    const booking = allBookings?.find(b => b.booking_id === bookingId);
    if (!booking) return;

    // Calculate refund amount based on time
    const journeyDateStr = booking.journey_date;
    const [year, month, day] = journeyDateStr.split('-');
    const [depHours, depMinutes] = booking.departure_time.split(':');
    const departureDateTime = new Date(year, month - 1, day, depHours, depMinutes, 0);
    const now = new Date();

    let refundAmount = 0;
    let refundMessage = '';

    if (now < departureDateTime) {
        const hoursLeft = (departureDateTime - now) / (1000 * 60 * 60);
        if (hoursLeft >= 4) {
            refundAmount = booking.total_amount;
            refundMessage = `✅ You will get 100% refund (₹${refundAmount}).`;
        } else if (hoursLeft > 0) {
            refundAmount = booking.total_amount * 0.5;
            refundMessage = `⚠️ Cancellation within 4 hours of departure. You will get 50% refund (₹${refundAmount}).`;
        } else {
            refundMessage = '❌ Cannot cancel after departure time.';
           showToast(refundMessage, 'error');
            return;
        }
    } else {
        showToast('❌ Cannot cancel after departure time.', 'error');
        return;
    }

    currentBooking = bookingId;
    showModal(refundAmount, refundMessage);
}

function showModal(refundAmount, refundMessage) {
    const modalHtml = `
        <div class="modal-overlay" id="cancelModal">
            <div class="modal-container">
                <div class="modal-icon">⚠️</div>
                <h3>Cancel Booking?</h3>
                <p>${refundMessage}</p>
                <p style="font-size: 12px; color: #64748b;">This action cannot be undone.</p>
                <div class="modal-actions">
                    <button class="modal-btn modal-btn-cancel" onclick="closeCancelModal()">No, Keep</button>
                    <button class="modal-btn modal-btn-confirm" onclick="confirmCancel()">Yes, Cancel</button>
                </div>
            </div>
        </div>
    `;
    const modalDiv = document.createElement('div');
    modalDiv.innerHTML = modalHtml;
    document.body.appendChild(modalDiv);
}

function closeCancelModal() {
    const modal = document.getElementById('cancelModal');
    if (modal) modal.remove();
    currentBooking = null;
}

async function confirmCancel() {
    if (!currentBooking) return;
    
    // Double-check
    const booking = allBookings?.find(b => b.booking_id === currentBooking);
    if (booking && !canCancelBooking(booking.journey_date, booking.departure_time)) {
       showToast('❌ Cannot cancel after departure time', 'error');
        closeCancelModal();
        return;
    }
    
    try {
        const response = await fetch(`/api/bookings/${currentBooking}/cancel`, {
            method: 'PUT',
            headers: {
                'Authorization': 'Bearer ' + localStorage.getItem('token')
            }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showToast('✅ Booking cancelled successfully', 'success');
            closeCancelModal();
            loadBookings();
        } else {
            showToast('Error: ' + data.error, 'error');
        }
    } catch (error) {
        console.error('Error:', error);
       showToast('Failed to cancel booking', 'error');
    }
}