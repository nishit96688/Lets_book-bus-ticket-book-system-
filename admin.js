// admin.js - Admin Panel (Complete with Modals)

let currentSection = 'dashboard';
let revenueChart, bookingsChart, monthlyChart;
let currentEditId = null;
let currentEditType = null;

document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    loadDashboard();
    loadUsers();
    loadBuses();
    loadSchedules();
    loadBookings();
    loadOffers();
});

function checkAuth() {
    const user = localStorage.getItem('user');
    if (!user) { window.location.href = '/login'; return; }
    const userData = JSON.parse(user);
    if (userData.role !== 'admin') { showToast('Access denied. Admin only.', 'error'); window.location.href='/'; window.location.href = '/'; return; }
}

function showSection(section) {
    currentSection = section;
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.menu-item').forEach(item => item.classList.remove('active'));
    document.getElementById(`${section}Section`).classList.add('active');
    event.target.closest('.menu-item').classList.add('active');
    document.getElementById('pageTitle').textContent = section.charAt(0).toUpperCase() + section.slice(1);
    
    if (section === 'dashboard') loadDashboard();
    else if (section === 'reports') loadReports();
    else if (section === 'settings') loadSettings();
}

async function loadDashboard() {
    try {
        const res = await fetch('/api/admin/stats', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
        const data = await res.json();
        document.getElementById('totalUsers').textContent = data.totalUsers || 0;
        document.getElementById('totalBuses').textContent = data.totalBuses || 0;
        document.getElementById('totalBookings').textContent = data.totalBookings || 0;
        document.getElementById('totalRevenue').textContent = '₹' + (data.totalRevenue || 0).toLocaleString();
        
        const bookingsRes = await fetch('/api/admin/bookings/recent', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
        const bookings = await bookingsRes.json();
        document.getElementById('recentBookings').innerHTML = bookings.map(b => `
            <tr><td>#${b.booking_id}</td><td>${b.passenger_name}</td><td>${b.bus_name}</td><td>₹${b.total_amount}</td><td><span class="status-badge status-active">${b.booking_status}</span></td></tr>
        `).join('');
        
        if (revenueChart) revenueChart.destroy();
        if (bookingsChart) bookingsChart.destroy();
        
        revenueChart = new Chart(document.getElementById('revenueChart'), { type: 'line', data: { labels: data.monthLabels || ['Jan','Feb','Mar','Apr'], datasets: [{ label: 'Revenue (₹)', data: data.monthRevenue || [0,0,0,0], borderColor: '#2563eb', tension: 0.3 }] } });
        bookingsChart = new Chart(document.getElementById('bookingsChart'), { type: 'bar', data: { labels: data.monthLabels || ['Jan','Feb','Mar','Apr'], datasets: [{ label: 'Bookings', data: data.monthBookings || [0,0,0,0], backgroundColor: '#10b981' }] } });
    } catch (error) { console.error('Error:', error); }
}

async function loadUsers() {
    const res = await fetch('/api/admin/users', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
    const users = await res.json();
    document.getElementById('usersList').innerHTML = users.map(u => `
        <tr>
            <td>${u.user_id}</td><td>${u.full_name}</td><td>${u.email}</td><td>${u.phone}</td><td>${u.role}</td>
            <td><span class="status-badge ${u.is_active ? 'status-active' : 'status-inactive'}">${u.is_active ? 'Active' : 'Blocked'}</span></td>
            <td>
                <button class="action-btn edit-btn" onclick="editUser(${u.user_id})">Edit</button>
                <button class="action-btn delete-btn" onclick="deleteUser(${u.user_id})">${u.is_active ? 'Block' : 'Unblock'}</button>
            </td>
        </tr>
    `).join('');
}

async function loadBuses() {
    const res = await fetch('/api/admin/buses', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
    const buses = await res.json();
    document.getElementById('busesList').innerHTML = buses.map(b => `
        <tr>
            <td>${b.bus_id}</td><td>${b.bus_name}</td><td>${b.bus_type}</td><td>${b.source} → ${b.destination}</td>
            <td>${b.operator_name || 'Unassigned'}</td><td>₹${b.price}</td>
            <td>
                <button class="action-btn edit-btn" onclick="editBus(${b.bus_id})">Edit</button>
                <button class="action-btn delete-btn" onclick="deleteBus(${b.bus_id})">Delete</button>
            </td>
        </tr>
    `).join('');
}

async function loadSchedules() {
    const res = await fetch('/api/admin/schedules', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
    const schedules = await res.json();
    document.getElementById('schedulesList').innerHTML = schedules.map(s => `
        <tr>
            <td>${s.schedule_id}</td><td>${s.bus_name}</td><td>${s.departure_date} ${s.departure_time}</td>
            <td>${s.arrival_date} ${s.arrival_time}</td><td>₹${s.price}</td><td>${s.available_seats}</td>
            <td>
                <button class="action-btn edit-btn" onclick="editSchedule(${s.schedule_id})">Edit</button>
                <button class="action-btn delete-btn" onclick="deleteSchedule(${s.schedule_id})">Delete</button>
            </td>
        </tr>
    `).join('');
}

async function loadBookings() {
    const res = await fetch('/api/admin/bookings', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
    const bookings = await res.json();
    
    // Get current time for comparison
    const now = new Date();
    
    let html = '';
    for (let b of bookings) {
        // Parse journey date and departure time
        let journeyDate = b.journey_date;
        if (journeyDate.includes('T')) journeyDate = journeyDate.split('T')[0];
        const [year, month, day] = journeyDate.split('-');
        const [depHours, depMinutes] = b.departure_time.split(':');
        const departureDateTime = new Date(year, month-1, day, depHours, depMinutes, 0);
        
        const isConfirmed = b.booking_status === 'confirmed';
        const isFuture = now < departureDateTime;
        const showCancel = isConfirmed && isFuture;
        
        html += `
            <tr>
                <td>${b.booking_id}</td>
                <td>${b.passenger_name}</td>
                <td>${b.bus_name}</td>
                <td>${b.journey_date}</td>
                <td>${b.seat_numbers}</td>
                <td>₹${b.total_amount}</td>
                <td><span class="status-badge ${b.booking_status === 'confirmed' ? 'status-active' : 'status-inactive'}">${b.booking_status}</span></td>
                <td>
                    <button class="action-btn view-btn" onclick="viewBooking(${b.booking_id})">View</button>
                    ${showCancel ? `<button class="action-btn delete-btn" onclick="cancelBooking(${b.booking_id})">Cancel</button>` : '<span style="color:#94a3b8;">—</span>'}
                </td>
            </tr>
        `;
    }
    document.getElementById('bookingsList').innerHTML = html;
}

async function loadOffers() {
    const res = await fetch('/api/admin/offers', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
    const offers = await res.json();
    document.getElementById('offersList').innerHTML = offers.map(o => `
        <tr>
            <td>${o.offer_id}</td><td>${o.offer_title}</td><td>${o.offer_code}</td><td>${o.discount_percentage}%</td>
            <td>${o.valid_until}</td><td><span class="status-badge ${o.is_active ? 'status-active' : 'status-inactive'}">${o.is_active ? 'Active' : 'Disabled'}</span></td>
            <td>
                <button class="action-btn edit-btn" onclick="editOffer(${o.offer_id})">Edit</button>
                <button class="action-btn delete-btn" onclick="deleteOffer(${o.offer_id})">${o.is_active ? 'Disable' : 'Enable'}</button>
            </td>
        </tr>
    `).join('');
}

async function loadReports() {
    const res = await fetch('/api/admin/reports', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
    const data = await res.json();
    document.getElementById('monthRevenue').textContent = '₹' + (data.monthRevenue || 0).toLocaleString();
    document.getElementById('monthBookings').textContent = data.monthBookings || 0;
    if (monthlyChart) monthlyChart.destroy();
    monthlyChart = new Chart(document.getElementById('monthlyChart'), { type: 'bar', data: { labels: data.labels || ['Week 1','Week 2','Week 3','Week 4'], datasets: [{ label: 'Revenue (₹)', data: data.weeklyRevenue || [0,0,0,0], backgroundColor: '#2563eb' }, { label: 'Bookings', data: data.weeklyBookings || [0,0,0,0], backgroundColor: '#10b981' }] } });
}

// ========== USER MODALS ==========
function openAddUserModal() {
    currentEditType = 'user';
    currentEditId = null;
    const modalHtml = `
        <div class="modal-overlay" id="actionModal">
            <div class="modal">
                <h3><i class="fas fa-user-plus"></i> Add New User</h3>
                <input type="text" id="full_name" placeholder="Full Name" required>
                <input type="email" id="email" placeholder="Email" required>
                <input type="tel" id="phone" placeholder="Phone" required>
                <input type="password" id="password" placeholder="Password" value="123456" required>
                <select id="role">
                    <option value="user">Passenger</option>
                    <option value="operator">Operator</option>
                    <option value="admin">Admin</option>
                </select>
                <div class="modal-buttons">
                    <button class="cancel-btn" onclick="closeModal()">Cancel</button>
                    <button class="save-btn" onclick="saveUser()">Save</button>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function editUser(id) {
    currentEditType = 'user';
    currentEditId = id;
    fetch(`/api/admin/users`, { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } })
        .then(res => res.json())
        .then(users => {
            const user = users.find(u => u.user_id == id);
            const modalHtml = `
                <div class="modal-overlay" id="actionModal">
                    <div class="modal">
                        <h3><i class="fas fa-user-edit"></i> Edit User</h3>
                        <input type="text" id="full_name" placeholder="Full Name" value="${user.full_name}" required>
                        <input type="email" id="email" placeholder="Email" value="${user.email}" disabled>
                        <input type="tel" id="phone" placeholder="Phone" value="${user.phone}" required>
                        <select id="role">
                            <option value="user" ${user.role === 'user' ? 'selected' : ''}>Passenger</option>
                            <option value="operator" ${user.role === 'operator' ? 'selected' : ''}>Operator</option>
                            <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Admin</option>
                        </select>
                        <div class="modal-buttons">
                            <button class="cancel-btn" onclick="closeModal()">Cancel</button>
                            <button class="save-btn" onclick="saveUser()">Update</button>
                        </div>
                    </div>
                </div>
            `;
            document.body.insertAdjacentHTML('beforeend', modalHtml);
        });
}

async function saveUser() {
    const data = {
        full_name: document.getElementById('full_name').value,
        phone: document.getElementById('phone').value,
        role: document.getElementById('role').value
    };
    if (!currentEditId) data.email = document.getElementById('email').value;
    if (!currentEditId) data.password = document.getElementById('password').value;
    
    const url = currentEditId ? `/api/admin/users/${currentEditId}` : '/api/admin/users';
    const method = currentEditId ? 'PUT' : 'POST';
    
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + localStorage.getItem('token') }, body: JSON.stringify(data) });
    if (res.ok) { closeModal(); loadUsers(); loadDashboard(); showToast('User updated!', 'success'); }
    else showToast('Error saving user', 'error');
}

// ========== BUS MODALS ==========
function openAddBusModal() {
    currentEditType = 'bus';
    currentEditId = null;
    // First fetch operators for dropdown
    fetch('/api/admin/users', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } })
        .then(res => res.json())
        .then(users => {
            const operators = users.filter(u => u.role === 'operator');
            const modalHtml = `
                <div class="modal-overlay" id="actionModal">
                    <div class="modal">
                        <h3><i class="fas fa-bus"></i> Add New Bus</h3>
                        <input type="text" id="bus_name" placeholder="Bus Name" required>
                        <input type="text" id="bus_type" placeholder="Bus Type (e.g., AC Sleeper)" required>
                        <input type="text" id="source" placeholder="Source City" required>
                        <input type="text" id="destination" placeholder="Destination City" required>
                        <input type="time" id="departure_time" required>
                        <input type="time" id="arrival_time" required>
                        <input type="number" id="price" placeholder="Price (₹)" required>
                        <input type="number" id="total_seats" placeholder="Total Seats" required>
                        <input type="text" id="amenities" placeholder="Amenities (WiFi, TV, etc.)">
                        <select id="operator_id"><option value="">Assign Operator (Optional)</option>${operators.map(o => `<option value="${o.user_id}">${o.full_name}</option>`).join('')}</select>
                        <div class="modal-buttons">
                            <button class="cancel-btn" onclick="closeModal()">Cancel</button>
                            <button class="save-btn" onclick="saveBus()">Save</button>
                        </div>
                    </div>
                </div>
            `;
            document.body.insertAdjacentHTML('beforeend', modalHtml);
        });
}

function editBus(id) {
    currentEditType = 'bus';
    currentEditId = id;
    Promise.all([
        fetch('/api/admin/buses', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } }).then(r => r.json()),
        fetch('/api/admin/users', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } }).then(r => r.json())
    ]).then(([buses, users]) => {
        const bus = buses.find(b => b.bus_id == id);
        const operators = users.filter(u => u.role === 'operator');
        const modalHtml = `
            <div class="modal-overlay" id="actionModal">
                <div class="modal">
                    <h3><i class="fas fa-bus"></i> Edit Bus</h3>
                    <input type="text" id="bus_name" value="${bus.bus_name}" required>
                    <input type="text" id="bus_type" value="${bus.bus_type}" required>
                    <input type="text" id="source" value="${bus.source}" required>
                    <input type="text" id="destination" value="${bus.destination}" required>
                    <input type="time" id="departure_time" value="${bus.departure_time}" required>
                    <input type="time" id="arrival_time" value="${bus.arrival_time}" required>
                    <input type="number" id="price" value="${bus.price}" required>
                    <input type="number" id="total_seats" value="${bus.total_seats}" required>
                    <input type="text" id="amenities" value="${bus.amenities || ''}">
                    <select id="operator_id"><option value="">Unassigned</option>${operators.map(o => `<option value="${o.user_id}" ${bus.operator_id == o.user_id ? 'selected' : ''}>${o.full_name}</option>`).join('')}</select>
                    <div class="modal-buttons">
                        <button class="cancel-btn" onclick="closeModal()">Cancel</button>
                        <button class="save-btn" onclick="saveBus()">Update</button>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHtml);
    });
}

async function saveBus() {
    const data = {
        bus_name: document.getElementById('bus_name').value,
        bus_type: document.getElementById('bus_type').value,
        source: document.getElementById('source').value,
        destination: document.getElementById('destination').value,
        departure_time: document.getElementById('departure_time').value,
        arrival_time: document.getElementById('arrival_time').value,
        price: parseFloat(document.getElementById('price').value),
        total_seats: parseInt(document.getElementById('total_seats').value),
        amenities: document.getElementById('amenities').value,
        operator_id: document.getElementById('operator_id').value || null
    };
    
    const url = currentEditId ? `/api/admin/buses/${currentEditId}` : '/api/admin/buses';
    const method = currentEditId ? 'PUT' : 'POST';
    
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + localStorage.getItem('token') }, body: JSON.stringify(data) });
    if (res.ok) { closeModal(); loadBuses(); loadDashboard(); showToast('Bus updated!', 'success'); }
    else showToast('Error saving bus', 'error');
}

// ========== SCHEDULE MODALS ==========
function openAddScheduleModal() {
    currentEditType = 'schedule';
    currentEditId = null;
    fetch('/api/admin/buses', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } })
        .then(res => res.json())
        .then(buses => {
            const modalHtml = `
                <div class="modal-overlay" id="actionModal">
                    <div class="modal">
                        <h3><i class="fas fa-calendar-plus"></i> Add Schedule</h3>
                        <select id="bus_id"><option value="">Select Bus</option>${buses.map(b => `<option value="${b.bus_id}">${b.bus_name} (${b.source}→${b.destination})</option>`).join('')}</select>
                        <input type="date" id="departure_date" required>
                        <input type="time" id="departure_time" required>
                        <input type="date" id="arrival_date" required>
                        <input type="time" id="arrival_time" required>
                        <input type="number" id="price" placeholder="Price (₹)" required>
                        <input type="number" id="available_seats" placeholder="Available Seats" required>
                        <div class="modal-buttons">
                            <button class="cancel-btn" onclick="closeModal()">Cancel</button>
                            <button class="save-btn" onclick="saveSchedule()">Save</button>
                        </div>
                    </div>
                </div>
            `;
            document.body.insertAdjacentHTML('beforeend', modalHtml);
        });
}

function editSchedule(id) {
    currentEditType = 'schedule';
    currentEditId = id;
    Promise.all([
        fetch('/api/admin/schedules', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } }).then(r => r.json()),
        fetch('/api/admin/buses', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } }).then(r => r.json())
    ]).then(([schedules, buses]) => {
        const schedule = schedules.find(s => s.schedule_id == id);
        const modalHtml = `
            <div class="modal-overlay" id="actionModal">
                <div class="modal">
                    <h3><i class="fas fa-calendar-edit"></i> Edit Schedule</h3>
                    <select id="bus_id"><option value="">Select Bus</option>${buses.map(b => `<option value="${b.bus_id}" ${schedule.bus_id == b.bus_id ? 'selected' : ''}>${b.bus_name} (${b.source}→${b.destination})</option>`).join('')}</select>
                    <input type="date" id="departure_date" value="${schedule.departure_date}" required>
                    <input type="time" id="departure_time" value="${schedule.departure_time}" required>
                    <input type="date" id="arrival_date" value="${schedule.arrival_date}" required>
                    <input type="time" id="arrival_time" value="${schedule.arrival_time}" required>
                    <input type="number" id="price" value="${schedule.price}" required>
                    <input type="number" id="available_seats" value="${schedule.available_seats}" required>
                    <div class="modal-buttons">
                        <button class="cancel-btn" onclick="closeModal()">Cancel</button>
                        <button class="save-btn" onclick="saveSchedule()">Update</button>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHtml);
    });
}

async function saveSchedule() {
    const data = {
        bus_id: parseInt(document.getElementById('bus_id').value),
        departure_date: document.getElementById('departure_date').value,
        departure_time: document.getElementById('departure_time').value,
        arrival_date: document.getElementById('arrival_date').value,
        arrival_time: document.getElementById('arrival_time').value,
        price: parseFloat(document.getElementById('price').value),
        available_seats: parseInt(document.getElementById('available_seats').value)
    };
    
    const url = currentEditId ? `/api/admin/schedules/${currentEditId}` : '/api/admin/schedules';
    const method = currentEditId ? 'PUT' : 'POST';
    
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + localStorage.getItem('token') }, body: JSON.stringify(data) });
    if (res.ok) { closeModal(); loadSchedules(); loadDashboard(); showToast('Schedule updated!', 'success'); }
    else showToast('Error saving schedule', 'error');
}

// ========== OFFER MODALS ==========
function openAddOfferModal() {
    currentEditType = 'offer';
    currentEditId = null;
    const modalHtml = `
        <div class="modal-overlay" id="actionModal">
            <div class="modal">
                <h3><i class="fas fa-tag"></i> Add New Offer</h3>
                <input type="text" id="offer_title" placeholder="Offer Title" required>
                <input type="text" id="offer_description" placeholder="Description" required>
                <input type="text" id="offer_code" placeholder="Offer Code (e.g., SPECIAL20)" required>
                <input type="number" id="discount_percentage" placeholder="Discount Percentage" required>
                <input type="date" id="valid_from" required>
                <input type="date" id="valid_until" required>
                <div class="modal-buttons">
                    <button class="cancel-btn" onclick="closeModal()">Cancel</button>
                    <button class="save-btn" onclick="saveOffer()">Save</button>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function editOffer(id) {
    currentEditType = 'offer';
    currentEditId = id;
    fetch('/api/admin/offers', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } })
        .then(res => res.json())
        .then(offers => {
            const offer = offers.find(o => o.offer_id == id);
            const modalHtml = `
                <div class="modal-overlay" id="actionModal">
                    <div class="modal">
                        <h3><i class="fas fa-tag"></i> Edit Offer</h3>
                        <input type="text" id="offer_title" value="${offer.offer_title}" required>
                        <input type="text" id="offer_description" value="${offer.offer_description}" required>
                        <input type="text" id="offer_code" value="${offer.offer_code}" required>
                        <input type="number" id="discount_percentage" value="${offer.discount_percentage}" required>
                        <input type="date" id="valid_from" value="${offer.valid_from}" required>
                        <input type="date" id="valid_until" value="${offer.valid_until}" required>
                        <div class="modal-buttons">
                            <button class="cancel-btn" onclick="closeModal()">Cancel</button>
                            <button class="save-btn" onclick="saveOffer()">Update</button>
                        </div>
                    </div>
                </div>
            `;
            document.body.insertAdjacentHTML('beforeend', modalHtml);
        });
}

async function saveOffer() {
    const data = {
        offer_title: document.getElementById('offer_title').value,
        offer_description: document.getElementById('offer_description').value,
        offer_code: document.getElementById('offer_code').value,
        discount_percentage: parseInt(document.getElementById('discount_percentage').value),
        valid_from: document.getElementById('valid_from').value,
        valid_until: document.getElementById('valid_until').value
    };
    
    const url = currentEditId ? `/api/admin/offers/${currentEditId}` : '/api/admin/offers';
    const method = currentEditId ? 'PUT' : 'POST';
    
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + localStorage.getItem('token') }, body: JSON.stringify(data) });
    if (res.ok) { closeModal(); loadOffers(); showToast('Offer updated!', 'success'); }
    else showToast('Error saving offer', 'error');
}

// ========== CRUD ACTIONS ==========
function deleteUser(id) { 
    showConfirm('Block this user?', async () => {
        await fetch(`/api/admin/users/${id}/toggle`, { method: 'PUT', headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
        loadUsers();
        loadDashboard();
        showToast('User status updated', 'success');
    });
}

function deleteBus(id) { 
    showConfirm('Delete this bus?', async () => {
        await fetch(`/api/admin/buses/${id}`, { method: 'DELETE', headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
        loadBuses();
        loadDashboard();
        showToast('Bus deleted', 'success');
    });
}

function deleteSchedule(id) { 
    showConfirm('Delete this schedule?', async () => {
        await fetch(`/api/admin/schedules/${id}`, { method: 'DELETE', headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
        loadSchedules();
        showToast('Schedule deleted', 'success');
    });
}

function deleteOffer(id) { fetch(`/api/admin/offers/${id}/toggle`, { method: 'PUT', headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } }).then(() => loadOffers()); }
function viewBooking(id) { showToast('Booking ID: ' + id, 'info'); }

function cancelBooking(id) { 
    showConfirm('Cancel this booking?', async () => {
        await fetch(`/api/admin/bookings/${id}/cancel`, { method: 'PUT', headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
        loadBookings();
        loadDashboard();
        showToast('Booking cancelled', 'success');
    });
}

function exportReport() { showToast('CSV export coming soon', 'info'); }
function closeModal() { document.getElementById('actionModal')?.remove(); }
function logout() { localStorage.clear(); window.location.href = '/login'; }

// Load settings when settings section is shown
async function loadSettings() {
    try {
        const res = await fetch('/api/admin/settings', {
            headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }
        });
        const settings = await res.json();
        document.getElementById('siteName').value = settings.site_name || 'Lets Book';
        document.getElementById('contactEmail').value = settings.contact_email || 'support@letsbook.com';
        document.getElementById('contactPhone').value = settings.contact_phone || '1800-123-4567';
        document.getElementById('cancelHours').value = settings.cancellation_free_hours || '4';
    } catch (error) {
        console.error('Error loading settings:', error);
    }
}

// Save settings
async function saveSettings() {
    const settings = {
        site_name: document.getElementById('siteName').value,
        contact_email: document.getElementById('contactEmail').value,
        contact_phone: document.getElementById('contactPhone').value,
        cancellation_free_hours: document.getElementById('cancelHours').value
    };
    
    try {
        const res = await fetch('/api/admin/settings', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + localStorage.getItem('token')
            },
            body: JSON.stringify(settings)
        });
        const data = await res.json();
        if (data.success) {
           showToast('Settings saved!', 'success');
        } else {
            showToast('Error: ' + (data.error || 'Failed to save'), 'error');
        }
    } catch (error) {
        console.error('Error:', error);
       showToast('Network error', 'error');
    }
}