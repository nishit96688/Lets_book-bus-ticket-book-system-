// dashboard.js - Operator Dashboard (Updated)

let currentOperatorId = null;
let operatorBuses = [];

document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    loadStats();
    loadSchedules();
    loadBookings();
    loadBuses();
});

function checkAuth() {
    const user = localStorage.getItem('user');
    if (!user) {
        window.location.href = '/login';
        return;
    }
    const userData = JSON.parse(user);
    if (userData.role !== 'operator') {
       showToast('Access denied. Operator only.', 'error'); window.location.href='/';
        window.location.href = '/';
        return;
    }
    currentOperatorId = userData.user_id;
}

function showTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`${tabName}Tab`).classList.add('active');
    event.target.classList.add('active');
}

async function loadStats() {
    try {
        const res = await fetch('/api/operator/stats', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
        const data = await res.json();
        document.getElementById('totalBuses').textContent = data.totalBuses || 0;
        document.getElementById('totalSchedules').textContent = data.totalSchedules || 0;
        document.getElementById('totalBookings').textContent = data.totalBookings || 0;
        document.getElementById('totalRevenue').textContent = '₹' + (data.totalRevenue || 0).toLocaleString();
    } catch (error) { console.error('Error loading stats:', error); }
}

async function loadSchedules() {
    try {
        const res = await fetch('/api/operator/schedules', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
        const schedules = await res.json();
        const tbody = document.getElementById('schedulesList');
        if (!schedules.length) { tbody.innerHTML = '<tr><td colspan="8">No schedules found</td></tr>'; return; }
        tbody.innerHTML = schedules.map(s => `
            <tr>
                <td>${s.bus_name}</td><td>${s.departure_date}</td><td>${s.departure_time}</td>
                <td>${s.arrival_date}</td><td>${s.arrival_time}</td><td>₹${s.price}</td>
                <td>${s.available_seats}</td>
                <td>
                    
                    <button class="action-btn delete-btn" onclick="deleteSchedule(${s.schedule_id})">Delete</button>
                </td>
            </tr>
        `).join('');
    } catch (error) { console.error('Error:', error); }
}

async function loadBookings() {
    try {
        const res = await fetch('/api/operator/bookings', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
        const bookings = await res.json();
        const container = document.getElementById('bookingsList');
        if (!bookings.length) { container.innerHTML = '<p>No bookings found</p>'; return; }
        container.innerHTML = bookings.map(b => `
            <div class="booking-item">
                <strong>${b.bus_name}</strong> | ${b.departure_date} | ${b.departure_time}<br>
                Passenger: ${b.passenger_name} | Seats: ${b.seat_numbers} | Total: ₹${b.total_amount}
            </div>
        `).join('');
    } catch (error) { console.error('Error:', error); }
}

async function loadBuses() {
    try {
        const res = await fetch('/api/operator/buses', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
        operatorBuses = await res.json();
        const tbody = document.getElementById('busesList');
        if (!operatorBuses.length) { tbody.innerHTML = '<tr><td colspan="8">No buses found. Add your first bus!</td></tr>'; return; }
        tbody.innerHTML = operatorBuses.map(b => `
            <tr>
                <td>${b.bus_id}</td><td>${b.bus_name}</td><td>${b.bus_type}</td>
                <td>${b.source}</td><td>${b.destination}</td><td>${b.departure_time}</td>
                <td>${b.arrival_time}</td><td>₹${b.price}</td>
                <td><button class="action-btn delete-btn" onclick="deleteBus(${b.bus_id})">Delete</button></td>
            </tr>
        `).join('');
    } catch (error) { console.error('Error:', error); }
}

// Add Bus Modal
function openAddBusModal() {
    const modalHtml = `
        <div class="modal-overlay" id="busModal">
            <div class="modal">
                <h3><i class="fas fa-bus"></i> Add New Bus</h3>
                <input type="text" id="bus_name" placeholder="Bus Name (e.g., City Express)" required>
                <input type="text" id="bus_type" placeholder="Bus Type (e.g., AC Sleeper)" required>
                <input type="text" id="source" placeholder="Source City" required>
                <input type="text" id="destination" placeholder="Destination City" required>
                <input type="time" id="departure_time" placeholder="Departure Time" required>
                <input type="time" id="arrival_time" placeholder="Arrival Time" required>
                <input type="number" id="price" placeholder="Ticket Price (₹)" required>
                <input type="number" id="total_seats" placeholder="Total Seats" required>
                <input type="text" id="amenities" placeholder="Amenities (WiFi, TV, etc.)">
                <div class="modal-buttons">
                    <button class="cancel-btn" onclick="closeModal('busModal')">Cancel</button>
                    <button class="save-btn" onclick="addBus()">Add Bus</button>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

async function addBus() {
    const busData = {
        bus_name: document.getElementById('bus_name').value,
        bus_type: document.getElementById('bus_type').value,
        source: document.getElementById('source').value,
        destination: document.getElementById('destination').value,
        departure_time: document.getElementById('departure_time').value,
        arrival_time: document.getElementById('arrival_time').value,
        price: parseFloat(document.getElementById('price').value),
        total_seats: parseInt(document.getElementById('total_seats').value),
        amenities: document.getElementById('amenities').value
    };
    
    try {
        const res = await fetch('/api/operator/buses', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + localStorage.getItem('token') },
            body: JSON.stringify(busData)
        });
        const data = await res.json();
        if (data.success) {
           showToast('Bus added successfully!', 'success');
            closeModal('busModal');
            loadBuses();
            loadStats();
        } else { showToast('Error: ' + data.error, 'error'); }
    } catch (error) { console.error('Error:', error); showToast('Failed to add bus', 'error'); }
}

async function deleteBus(busId) {
    showConfirm('Delete this bus? All schedules will also be removed.', async () => {
        const res = await fetch(`/api/operator/buses/${busId}`, { method: 'DELETE', headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
        const data = await res.json();
        if (data.success) {
            loadBuses();
            loadStats();
            loadSchedules();
            showToast('Bus deleted successfully', 'success');
        } else {
            showToast('Error: ' + data.error, 'error');
        }
    });
}

function openAddScheduleModal() {
    if (operatorBuses.length === 0) {showToast('Please add a bus first.', 'error'); return; }
    const busOptions = operatorBuses.map(b => `<option value="${b.bus_id}">${b.bus_name} (${b.source} → ${b.destination})</option>`).join('');
    const modalHtml = `
        <div class="modal-overlay" id="scheduleModal">
            <div class="modal">
                <h3><i class="fas fa-calendar-plus"></i> Add Schedule</h3>
                <select id="bus_id">${busOptions}</select>
                <input type="date" id="departure_date" required>
                <input type="time" id="departure_time" required>
                <input type="date" id="arrival_date" required>
                <input type="time" id="arrival_time" required>
                <input type="number" id="price" placeholder="Price (₹)" required>
                <input type="number" id="available_seats" placeholder="Available Seats" required>
                <div class="modal-buttons">
                    <button class="cancel-btn" onclick="closeModal('scheduleModal')">Cancel</button>
                    <button class="save-btn" onclick="addSchedule()">Add Schedule</button>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

async function addSchedule() {
    const scheduleData = {
        bus_id: parseInt(document.getElementById('bus_id').value),
        departure_date: document.getElementById('departure_date').value,
        departure_time: document.getElementById('departure_time').value,
        arrival_date: document.getElementById('arrival_date').value,
        arrival_time: document.getElementById('arrival_time').value,
        price: parseFloat(document.getElementById('price').value),
        available_seats: parseInt(document.getElementById('available_seats').value)
    };
    
    const res = await fetch('/api/operator/schedules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + localStorage.getItem('token') },
        body: JSON.stringify(scheduleData)
    });
    const data = await res.json();
    if (data.success) { showToast('Schedule added!', 'success'); closeModal('scheduleModal'); loadSchedules(); loadStats(); }
    else showToast('Error: ' + data.error, 'error');
}



// Helper to close modal (reuse existing closeModal if any, otherwise add)
if (typeof closeModal !== 'function') {
    window.closeModal = function(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) modal.remove();
    };
}

async function deleteSchedule(id) { 
    showConfirm('Delete this schedule?', async () => {
        try {
            const res = await fetch(`/api/operator/schedules/${id}`, { 
                method: 'DELETE', 
                headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } 
            });
            const data = await res.json();
            if (res.ok && data.success) {
                loadSchedules();
                loadStats();
                showToast('Schedule deleted successfully', 'success');
            } else {
                showToast(data.error || 'Failed to delete schedule', 'error');
            }
        } catch (error) {
            console.error('Delete error:', error);
            showToast('Network error. Could not delete schedule.', 'error');
        }
    });
}

function closeModal(modalId) { document.getElementById(modalId)?.remove(); }
function logout() { localStorage.clear(); window.location.href = '/login'; }