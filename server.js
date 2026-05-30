const express = require('express');
const mysql = require('mysql2');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const jwt = require('jsonwebtoken');
const session = require('express-session');

const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(__dirname));

// Session configuration
app.use(session({
    secret: 'letsbook-secret-key-2024',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 }
}));

// Database Connection
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'lets_book',
    port: 3306
});

db.connect((err) => {
    if (err) {
        console.error('❌ Database connection failed:', err);
        return;
    }
    console.log('✅ Connected to MySQL Database (lets_book)');
});

// JWT Secret Key
const JWT_SECRET = 'letsbook-secret-key-2024';

// ===== AUTHENTICATION ROUTES =====

// Login
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    
    const sql = "SELECT * FROM users WHERE email = ? AND password = ?";
    db.query(sql, [email, password], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        
        if (results.length === 0) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }
        
        const user = results[0];
        
        const token = jwt.sign(
            { user_id: user.user_id, email: user.email, role: user.role },
            JWT_SECRET,
            { expiresIn: '24h' }
        );
        
        req.session.user = {
            user_id: user.user_id,
            full_name: user.full_name,
            email: user.email,
            role: user.role
        };
        
        res.json({
            message: 'Login successful',
            token,
            user: {
                user_id: user.user_id,
                full_name: user.full_name,
                email: user.email,
                role: user.role
            }
        });
    });
});

// Register
app.post('/api/register', (req, res) => {
    const { full_name, email, phone, password, role } = req.body;
    
    const checkSql = "SELECT * FROM users WHERE email = ?";
    db.query(checkSql, [email], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        
        if (results.length > 0) {
            return res.status(400).json({ error: 'Email already registered' });
        }
        
        const insertSql = "INSERT INTO users (full_name, email, phone, password, role) VALUES (?, ?, ?, ?, ?)";
        db.query(insertSql, [full_name, email, phone, password, role || 'user'], (err, result) => {
            if (err) return res.status(500).json({ error: err.message });
            
            res.status(201).json({ 
                message: 'Registration successful',
                user_id: result.insertId 
            });
        });
    });
});

// Logout
app.post('/api/logout', (req, res) => {
    req.session.destroy();
    res.json({ message: 'Logout successful' });
});

// Get current user
app.get('/api/me', (req, res) => {
    if (req.session.user) {
        res.json(req.session.user);
    } else {
        res.status(401).json({ error: 'Not logged in' });
    }
});

// Middleware
const requireLogin = (req, res, next) => {
    if (req.session.user) {
        next();
    } else {
        res.status(401).json({ error: 'Please login first' });
    }
};

// ===== BUS ROUTES =====

// API: Get all active buses for default display
app.get('/api/buses/all', (req, res) => {
    const today = new Date().toISOString().split('T')[0];
    const currentTime = new Date();
    const currentHour = currentTime.getHours();
    const currentMinute = currentTime.getMinutes();
    const currentMinutes = currentHour * 60 + currentMinute;
    
    // Get all upcoming schedules (today + next 7 days)
    const sql = `
        SELECT 
            bs.schedule_id as id,
            b.bus_name,
            b.bus_type,
            bs.departure_time,
            bs.arrival_time,
            bs.price,
            bs.available_seats as seats_available,
            b.source,
            b.destination,
            bs.departure_date,
            b.rating,
            b.amenities
        FROM bus_schedules bs
        JOIN buses b ON bs.bus_id = b.bus_id
        WHERE bs.departure_date >= ?
        AND bs.status = 'active'
        ORDER BY bs.departure_date, bs.departure_time
        LIMIT 20
    `;
    
    db.query(sql, [today], (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: err.message });
        }
        
        // Add status for each bus
        const busesWithStatus = results.map(bus => {
            const [depHours, depMinutes] = bus.departure_time.split(':');
            const depMinutesTotal = parseInt(depHours) * 60 + parseInt(depMinutes);
            const isToday = bus.departure_date === today;
            
            let status = 'available';
            let message = '';
            let canBook = true;
            
            if (isToday && depMinutesTotal <= currentMinutes) {
                status = 'departed';
                message = '⏰ This bus already departed. Book for tomorrow →';
                canBook = false;
            } else if (isToday) {
                const minsLeft = depMinutesTotal - currentMinutes;
                const hoursLeft = Math.floor(minsLeft / 60);
                const minsLeftOnly = minsLeft % 60;
                status = 'available';
                message = `🚌 Departs in ${hoursLeft}h ${minsLeftOnly}m`;
                canBook = true;
            } else {
                const dateObj = new Date(bus.departure_date);
                status = 'future';
                message = `📅 Available for ${dateObj.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;
                canBook = true;
            }
            
            return { ...bus, status, message, canBook };
        });
        
        res.json(busesWithStatus);
    });
});

// Search buses by route and date - FIXED
app.get('/api/buses/search', (req, res) => {
    const { from, to, date } = req.query;
    const currentTime = new Date();
    const searchDate = new Date(date);
    
    // Validate date - agar invalid date hai toh empty response
    if (isNaN(searchDate.getTime())) {
        return res.json([]);
    }
    
    const isToday = searchDate.toDateString() === currentTime.toDateString();
    const currentHour = currentTime.getHours();
    const currentMinute = currentTime.getMinutes();
    const currentMinutes = currentHour * 60 + currentMinute;
    
    const sql = `
        SELECT 
            bs.schedule_id as id,
            b.bus_name,
            b.bus_type,
            bs.departure_time,
            bs.arrival_time,
            bs.price,
            bs.available_seats as seats_available,
            b.source,
            b.destination,
            bs.departure_date,
            b.rating,
            b.amenities
        FROM bus_schedules bs
        JOIN buses b ON bs.bus_id = b.bus_id
        WHERE b.source = ? AND b.destination = ? 
        AND bs.departure_date = ?
        AND bs.status = 'active'
        ORDER BY bs.departure_time
    `;
    
    db.query(sql, [from, to, date], (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: err.message });
        }
        
        // Validate each result ki date valid hai ya nahi
        const validResults = results.filter(bus => {
            const busDate = new Date(bus.departure_date);
            return !isNaN(busDate.getTime()); // Sirf valid dates rakho
        });
        
        // Add status for each bus
        const busesWithStatus = validResults.map(bus => {
            const [depHours, depMinutes] = bus.departure_time.split(':');
            const depMinutesTotal = parseInt(depHours) * 60 + parseInt(depMinutes);
            
            let status = 'available';
            let message = '';
            let canBook = true;
            
            if (isToday && depMinutesTotal <= currentMinutes) {
                status = 'departed';
                message = '⏰ This bus has already departed';
                canBook = false;
            } else if (isToday) {
                const minsLeft = depMinutesTotal - currentMinutes;
                const hoursLeft = Math.floor(minsLeft / 60);
                const minsLeftOnly = minsLeft % 60;
                status = 'available';
                message = `🚌 Departs in ${hoursLeft}h ${minsLeftOnly}m`;
                canBook = true;
            } else {
                status = 'available';
                message = `📅 Available`;
                canBook = true;
            }
            
            return { ...bus, status, message, canBook };
        });
        
        res.json(busesWithStatus);
    });
});



// Get schedule details
app.get('/api/schedule/:id', (req, res) => {
    const scheduleId = req.params.id;
    
    const sql = `
        SELECT 
            bs.*,
            b.bus_name,
            b.bus_type,
            b.source,
            b.destination,
            b.total_seats,
            b.rating,
            b.amenities
        FROM bus_schedules bs
        JOIN buses b ON bs.bus_id = b.bus_id
        WHERE bs.schedule_id = ?
    `;
    
    db.query(sql, [scheduleId], (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: err.message });
        }
        
        if (results.length === 0) {
            return res.status(404).json({ error: 'Schedule not found' });
        }
        
        res.json(results[0]);
    });
});

// Get booked seats
app.get('/api/booked-seats/:scheduleId', (req, res) => {
    const scheduleId = req.params.scheduleId;
    
    const sql = "SELECT seat_numbers FROM bookings WHERE schedule_id = ? AND booking_status = 'confirmed'";
    
    db.query(sql, [scheduleId], (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: err.message });
        }
        
        const bookedSeats = [];
        results.forEach(row => {
            if (row.seat_numbers) {
                const seats = row.seat_numbers.split(',');
                bookedSeats.push(...seats);
            }
        });
        
        res.json({ seats: bookedSeats, count: bookedSeats.length });
    });
});

// ===== BOOKING ROUTES =====

// Create booking
app.post('/api/bookings/create', requireLogin, (req, res) => {
    const { 
        schedule_id, journey_date, seat_numbers, total_amount,
        passenger_name, passenger_age, passenger_gender, payment_method 
    } = req.body;
    
    const userId = req.session.user.user_id;
    
    const checkSeatsSql = "SELECT available_seats FROM bus_schedules WHERE schedule_id = ?";
    // Validate journey date is not in the past
const today = new Date().toISOString().split('T')[0];
if (journey_date < today) {
    return res.status(400).json({ error: 'Cannot book for past dates' });
}
    db.query(checkSeatsSql, [schedule_id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        
        if (results.length === 0) {
            return res.status(404).json({ error: 'Schedule not found' });
        }
        
        const seatCount = seat_numbers.split(',').length;
        
        if (results[0].available_seats < seatCount) {
            return res.status(400).json({ error: 'Not enough seats available' });
        }
        
        const insertBookingSql = `INSERT INTO bookings 
            (user_id, schedule_id, journey_date, seat_numbers, total_amount, 
             booking_status, payment_status, passenger_name, passenger_age, passenger_gender) 
            VALUES (?, ?, ?, ?, ?, 'confirmed', 'paid', ?, ?, ?)`;
        
        db.query(insertBookingSql, [
            userId, schedule_id, journey_date, seat_numbers, total_amount,
            passenger_name, passenger_age, passenger_gender
        ], (err, bookingResult) => {
            if (err) return res.status(500).json({ error: err.message });
            
            const bookingId = bookingResult.insertId;
            const transactionId = 'TXN' + Date.now() + Math.random().toString(36).substr(2, 9).toUpperCase();
            
            const insertPaymentSql = `INSERT INTO payments 
                (user_id, booking_id, amount, payment_method, transaction_id, payment_status) 
                VALUES (?, ?, ?, ?, ?, 'success')`;
            
            db.query(insertPaymentSql, [userId, bookingId, total_amount, payment_method, transactionId], (err) => {
                if (err) return res.status(500).json({ error: err.message });
                
                const updateSeatsSql = `UPDATE bus_schedules 
                    SET available_seats = available_seats - ? 
                    WHERE schedule_id = ?`;
                
                db.query(updateSeatsSql, [seatCount, schedule_id], (err) => {
                    if (err) return res.status(500).json({ error: err.message });
                    
                    res.json({
                        success: true,
                        message: 'Booking confirmed',
                        booking_id: bookingId,
                        transaction_id: transactionId
                    });
                });
            });
        });
    });
});

// Get user's bookings
// Get user's bookings
app.get('/api/my-bookings', requireLogin, (req, res) => {
    const userId = req.session.user.user_id;
    
    const sql = `
        SELECT 
            b.booking_id, 
            DATE_FORMAT(b.journey_date, '%Y-%m-%d') as journey_date,
            b.seat_numbers, 
            b.total_amount,
            b.booking_status, 
            b.payment_status, 
            DATE_FORMAT(b.booking_date, '%Y-%m-%d %H:%i:%s') as booking_date,
            b.passenger_name, 
            b.passenger_age, 
            b.passenger_gender,
            bs.departure_time, 
            bs.arrival_time,
            bus.bus_name, 
            bus.bus_type, 
            bus.source, 
            bus.destination
        FROM bookings b
        JOIN bus_schedules bs ON b.schedule_id = bs.schedule_id
        JOIN buses bus ON bs.bus_id = bus.bus_id
        WHERE b.user_id = ?
        ORDER BY b.booking_date DESC
    `;
    
    db.query(sql, [userId], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// Cancel booking - FINAL FIX (uses booking.journey_date
// ===== CANCEL BOOKING (FIXED) =====
app.put('/api/bookings/:id/cancel', requireLogin, (req, res) => {
    const bookingId = req.params.id;
    const userId = req.session.user.user_id;

    const getSql = `
        SELECT b.*, bs.departure_time, bs.schedule_id
        FROM bookings b
        JOIN bus_schedules bs ON b.schedule_id = bs.schedule_id
        WHERE b.booking_id = ? AND b.user_id = ?
    `;
    db.query(getSql, [bookingId, userId], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) return res.status(404).json({ error: 'Booking not found' });

        const booking = results[0];
        const seatCount = booking.seat_numbers.split(',').length;

        // ----- FIXED DATE PARSING (No duplicate declarations) -----
        let journeyDate = booking.journey_date;
        let year, month, day;   // <-- Only declare once

        if (journeyDate instanceof Date) {
            year = journeyDate.getFullYear();
            month = journeyDate.getMonth() + 1;
            day = journeyDate.getDate();
        } else if (typeof journeyDate === 'string') {
            const parts = journeyDate.split('T')[0].split('-');
            year = parseInt(parts[0]);
            month = parseInt(parts[1]);
            day = parseInt(parts[2]);
        } else {
            return res.status(500).json({ error: 'Invalid journey date format' });
        }

        const [hour, minute] = booking.departure_time.split(':');
        const departureDateTime = new Date(year, month - 1, day, parseInt(hour), parseInt(minute), 0);
        const now = new Date();

        console.log('=== CANCEL DEBUG (FIXED) ===');
        console.log('Journey date (raw):', booking.journey_date);
        console.log('Parsed date:', `${year}-${month}-${day}`);
        console.log('Departure time:', booking.departure_time);
        console.log('Departure DateTime:', departureDateTime.toString());
        console.log('Now:', now.toString());
        console.log('Now < Departure?', now < departureDateTime);

        if (now >= departureDateTime) {
            return res.status(400).json({ error: 'Cannot cancel after departure time' });
        }

        const hoursLeft = (departureDateTime - now) / (1000 * 60 * 60);
        let refundAmount, refundPercent;
        if (hoursLeft >= 4) {
            refundAmount = booking.total_amount;
            refundPercent = 100;
        } else if (hoursLeft > 0) {
            refundAmount = booking.total_amount * 0.5;
            refundPercent = 50;
        } else {
            refundAmount = 0;
            refundPercent = 0;
        }

        const updateBookingSql = "UPDATE bookings SET booking_status = 'cancelled', payment_status = ? WHERE booking_id = ?";
        db.query(updateBookingSql, ['refunded', bookingId], (err) => {
            if (err) return res.status(500).json({ error: err.message });
            const updatePaymentSql = "UPDATE payments SET payment_status = ?, refund_amount = ? WHERE booking_id = ?";
            db.query(updatePaymentSql, ['refunded', refundAmount, bookingId], (err) => {
                if (err) return res.status(500).json({ error: err.message });
                const restoreSeatsSql = "UPDATE bus_schedules SET available_seats = available_seats + ? WHERE schedule_id = ?";
                db.query(restoreSeatsSql, [seatCount, booking.schedule_id], (err) => {
                    if (err) return res.status(500).json({ error: err.message });
                    res.json({ success: true, refund_amount: refundAmount, refund_percentage: refundPercent });
                });
            });
        });
    });
});

// Get payment details
app.get('/api/payments/booking/:bookingId', requireLogin, (req, res) => {
    const sql = "SELECT * FROM payments WHERE booking_id = ?";
    db.query(sql, [req.params.bookingId], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results[0] || {});
    });
});

// ===== OFFER ROUTES =====

app.get('/api/offers', (req, res) => {
    const sql = "SELECT * FROM offers WHERE valid_until >= CURDATE()";
    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// ===== PROFILE ROUTES =====

app.get('/api/profile', requireLogin, (req, res) => {
    const sql = "SELECT user_id, full_name, email, phone, role, created_at FROM users WHERE user_id = ?";
    db.query(sql, [req.session.user.user_id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results[0]);
    });
});

app.put('/api/profile/update', requireLogin, (req, res) => {
    const { full_name, phone, current_password, new_password } = req.body;
    const userId = req.session.user.user_id;
    
    if (current_password && new_password) {
        const checkSql = "SELECT password FROM users WHERE user_id = ?";
        db.query(checkSql, [userId], (err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            
            if (results[0].password !== current_password) {
                return res.status(401).json({ error: 'Current password is incorrect' });
            }
            
            const updateSql = "UPDATE users SET full_name = ?, phone = ?, password = ? WHERE user_id = ?";
            db.query(updateSql, [full_name, phone, new_password, userId], (err) => {
                if (err) return res.status(500).json({ error: err.message });
                res.json({ message: 'Profile updated successfully' });
            });
        });
    } else {
        const updateSql = "UPDATE users SET full_name = ?, phone = ? WHERE user_id = ?";
        db.query(updateSql, [full_name, phone, userId], (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: 'Profile updated successfully' });
        });
    }
});

// ===== HTML ROUTES =====
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'login.html'));
});

app.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, 'register.html'));
});

app.get('/book', requireLogin, (req, res) => {
    if (req.session.user.role !== 'user') {
        return res.status(403).send('Only passengers can book tickets');
    }
    res.sendFile(path.join(__dirname, 'booking.html'));
});

app.get('/my-bookings', requireLogin, (req, res) => {
    res.sendFile(path.join(__dirname, 'my-bookings.html'));
});

app.get('/profile', requireLogin, (req, res) => {
    res.sendFile(path.join(__dirname, 'profile.html'));
});

app.get('/history', requireLogin, (req, res) => {
    res.sendFile(path.join(__dirname, 'history.html'));
});

// Operator Dashboard Route
app.get('/dashboard', requireLogin, (req, res) => {
    if (req.session.user.role !== 'operator') {
        return res.status(403).send('Access denied. Operator only.');
    }
    res.sendFile(path.join(__dirname, 'dashboard.html'));
});

// Admin Panel Route
app.get('/admin', requireLogin, (req, res) => {
    if (req.session.user.role !== 'admin') {
        return res.status(403).send('Access denied. Admin only.');
    }
    res.sendFile(path.join(__dirname, 'admin.html'));
});

// Get all buses for a specific date (when no route selected)
app.get('/api/buses/by-date', (req, res) => {
    const { date } = req.query;
    const currentTime = new Date();
    const searchDate = new Date(date);
    
    // Validate date
    if (isNaN(searchDate.getTime())) {
        return res.json([]);
    }
    
    const isToday = searchDate.toDateString() === currentTime.toDateString();
    const currentHour = currentTime.getHours();
    const currentMinute = currentTime.getMinutes();
    const currentMinutes = currentHour * 60 + currentMinute;
    
    const sql = `
        SELECT 
            bs.schedule_id as id,
            b.bus_name,
            b.bus_type,
            bs.departure_time,
            bs.arrival_time,
            bs.price,
            bs.available_seats as seats_available,
            b.source,
            b.destination,
            bs.departure_date,
            b.rating,
            b.amenities
        FROM bus_schedules bs
        JOIN buses b ON bs.bus_id = b.bus_id
        WHERE bs.departure_date = ?
        AND bs.status = 'active'
        ORDER BY bs.departure_time
    `;
    
    db.query(sql, [date], (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: err.message });
        }
        
        // Filter valid dates
        const validResults = results.filter(bus => {
            const busDate = new Date(bus.departure_date);
            return !isNaN(busDate.getTime());
        });
        
        // Add status for each bus
        const busesWithStatus = validResults.map(bus => {
            const [depHours, depMinutes] = bus.departure_time.split(':');
            const depMinutesTotal = parseInt(depHours) * 60 + parseInt(depMinutes);
            
            let status = 'available';
            let message = '';
            let canBook = true;
            
            if (isToday && depMinutesTotal <= currentMinutes) {
                status = 'departed';
                message = '⏰ This bus has already departed';
                canBook = false;
            } else if (isToday) {
                const minsLeft = depMinutesTotal - currentMinutes;
                const hoursLeft = Math.floor(minsLeft / 60);
                const minsLeftOnly = minsLeft % 60;
                status = 'available';
                message = `🚌 Departs in ${hoursLeft}h ${minsLeftOnly}m`;
                canBook = true;
            } else {
                status = 'available';
                message = `📅 Available for ${formatDateForDisplay(bus.departure_date)}`;
                canBook = true;
            }
            
            return { ...bus, status, message, canBook };
        });
        
        res.json(busesWithStatus);
    });
});

// Helper function for date formatting
function formatDateForDisplay(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

// Validate offer code
app.post('/api/validate-offer', requireLogin, (req, res) => {
    const { offerCode, totalAmount, userId } = req.body;
    
    const sql = `
        SELECT * FROM offers 
        WHERE offer_code = ? 
        AND valid_from <= CURDATE() 
        AND valid_until >= CURDATE()
    `;
    
    db.query(sql, [offerCode], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        
        if (results.length === 0) {
            return res.json({ valid: false, message: 'Invalid or expired offer code' });
        }
        
        const offer = results[0];
        
        // Check if user has already used FIRST20 offer
        if (offer.offer_code === 'FIRST20') {
            const checkSql = "SELECT COUNT(*) as count FROM bookings WHERE user_id = ?";
            db.query(checkSql, [userId], (err, countResult) => {
                if (err) return res.status(500).json({ error: err.message });
                
                if (countResult[0].count > 0) {
                    return res.json({ valid: false, message: 'First booking offer is only for new users' });
                }
                
                const discountAmount = (totalAmount * offer.discount_percentage) / 100;
                const finalAmount = totalAmount - discountAmount;
                
                res.json({
                    valid: true,
                    discount_percentage: offer.discount_percentage,
                    discount_amount: discountAmount,
                    final_amount: finalAmount,
                    offer_title: offer.offer_title,
                    offer_code: offer.offer_code
                });
            });
        } else {
            const discountAmount = (totalAmount * offer.discount_percentage) / 100;
            const finalAmount = totalAmount - discountAmount;
            
            res.json({
                valid: true,
                discount_percentage: offer.discount_percentage,
                discount_amount: discountAmount,
                final_amount: finalAmount,
                offer_title: offer.offer_title,
                offer_code: offer.offer_code
            });
        }
    });
});
// ===== OPERATOR DASHBOARD APIs =====

// Get operator stats (only for operator's buses)
app.get('/api/operator/stats', requireLogin, (req, res) => {
    if (req.session.user.role !== 'operator') return res.status(403).json({ error: 'Access denied' });
    const operatorId = req.session.user.user_id;
    
    const sqlBuses = "SELECT COUNT(*) as total FROM buses WHERE operator_id = ? AND is_active = 1";
    const sqlSchedules = `SELECT COUNT(*) as total FROM bus_schedules bs 
                          JOIN buses b ON bs.bus_id = b.bus_id 
                          WHERE b.operator_id = ? AND bs.status = 'active'`;
    const sqlBookings = `SELECT COUNT(*) as total, SUM(bk.total_amount) as revenue 
                         FROM bookings bk 
                         JOIN bus_schedules bs ON bk.schedule_id = bs.schedule_id 
                         JOIN buses b ON bs.bus_id = b.bus_id 
                         WHERE b.operator_id = ? AND bk.booking_status = 'confirmed'`;
    
    db.query(sqlBuses, [operatorId], (err, busRes) => {
        if (err) return res.status(500).json({ error: err.message });
        db.query(sqlSchedules, [operatorId], (err, schRes) => {
            if (err) return res.status(500).json({ error: err.message });
            db.query(sqlBookings, [operatorId], (err, bookRes) => {
                if (err) return res.status(500).json({ error: err.message });
                res.json({ 
                    totalBuses: busRes[0].total, 
                    totalSchedules: schRes[0].total, 
                    totalBookings: bookRes[0].total || 0, 
                    totalRevenue: bookRes[0].revenue || 0 
                });
            });
        });
    });
});

// Get operator's buses
app.get('/api/operator/buses', requireLogin, (req, res) => {
    if (req.session.user.role !== 'operator') return res.status(403).json({ error: 'Access denied' });
    const operatorId = req.session.user.user_id;
    
    const sql = "SELECT * FROM buses WHERE operator_id = ? AND is_active = 1";
    db.query(sql, [operatorId], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// Add new bus (assign to current operator)
app.post('/api/operator/buses', requireLogin, (req, res) => {
    if (req.session.user.role !== 'operator') return res.status(403).json({ error: 'Access denied' });
    const operatorId = req.session.user.user_id;
    const { bus_name, bus_type, source, destination, departure_time, arrival_time, price, total_seats, amenities } = req.body;
    
    const sql = `INSERT INTO buses (bus_name, bus_type, source, destination, departure_time, arrival_time, price, total_seats, amenities, operator_id, is_active) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`;
    db.query(sql, [bus_name, bus_type, source, destination, departure_time, arrival_time, price, total_seats, amenities, operatorId], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, bus_id: result.insertId, message: 'Bus added successfully' });
    });
});

// Delete bus (only if owned by operator)
app.delete('/api/operator/buses/:id', requireLogin, (req, res) => {
    if (req.session.user.role !== 'operator') return res.status(403).json({ error: 'Access denied' });
    const operatorId = req.session.user.user_id;
    const busId = req.params.id;
    
    const checkSql = "SELECT * FROM buses WHERE bus_id = ? AND operator_id = ?";
    db.query(checkSql, [busId, operatorId], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) return res.status(403).json({ error: 'Unauthorized' });
        
        // First, cancel all active schedules for this bus
        const cancelSchedulesSql = "UPDATE bus_schedules SET status = 'cancelled' WHERE bus_id = ? AND status = 'active'";
        db.query(cancelSchedulesSql, [busId], (err) => {
            if (err) return res.status(500).json({ error: err.message });
            
            // Then deactivate the bus
            const updateBusSql = "UPDATE buses SET is_active = 0 WHERE bus_id = ?";
            db.query(updateBusSql, [busId], (err) => {
                if (err) return res.status(500).json({ error: err.message });
                res.json({ success: true, message: 'Bus and its schedules cancelled successfully' });
            });
        });
    });
});

// Get operator's schedules (only for their buses)
app.get('/api/operator/schedules', requireLogin, (req, res) => {
    if (req.session.user.role !== 'operator') return res.status(403).json({ error: 'Access denied' });
    const operatorId = req.session.user.user_id;
    
    const sql = `SELECT bs.*, b.bus_name 
                 FROM bus_schedules bs 
                 JOIN buses b ON bs.bus_id = b.bus_id 
                 WHERE b.operator_id = ? AND bs.status = 'active' 
                 ORDER BY bs.departure_date DESC`;
    db.query(sql, [operatorId], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// Add schedule (only for operator's own bus)
app.post('/api/operator/schedules', requireLogin, (req, res) => {
    if (req.session.user.role !== 'operator') return res.status(403).json({ error: 'Access denied' });
    const operatorId = req.session.user.user_id;
    const { bus_id, departure_date, departure_time, arrival_date, arrival_time, price, available_seats } = req.body;
    
    // Verify bus belongs to operator
    const checkSql = "SELECT * FROM buses WHERE bus_id = ? AND operator_id = ?";
    db.query(checkSql, [bus_id, operatorId], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) return res.status(403).json({ error: 'Unauthorized: This bus does not belong to you' });
        
        const sql = `INSERT INTO bus_schedules (bus_id, departure_date, departure_time, arrival_date, arrival_time, price, available_seats, status) 
                     VALUES (?, ?, ?, ?, ?, ?, ?, 'active')`;
        db.query(sql, [bus_id, departure_date, departure_time, arrival_date, arrival_time, price, available_seats], (err, result) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, schedule_id: result.insertId, message: 'Schedule added successfully' });
        });
    });
});

// Update schedule
app.put('/api/operator/schedules/:id', requireLogin, (req, res) => {
    if (req.session.user.role !== 'operator') return res.status(403).json({ error: 'Access denied' });
    const operatorId = req.session.user.user_id;
    const scheduleId = req.params.id;
    const { departure_date, departure_time, arrival_date, arrival_time, price, available_seats } = req.body;
    
    // Verify schedule belongs to operator's bus
    const checkSql = `SELECT bs.* FROM bus_schedules bs 
                      JOIN buses b ON bs.bus_id = b.bus_id 
                      WHERE bs.schedule_id = ? AND b.operator_id = ?`;
    db.query(checkSql, [scheduleId, operatorId], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) return res.status(403).json({ error: 'Unauthorized' });
        
        const sql = `UPDATE bus_schedules 
                     SET departure_date = ?, departure_time = ?, arrival_date = ?, arrival_time = ?, price = ?, available_seats = ? 
                     WHERE schedule_id = ?`;
        db.query(sql, [departure_date, departure_time, arrival_date, arrival_time, price, available_seats, scheduleId], (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, message: 'Schedule updated successfully' });
        });
    });
});

// Delete schedule
app.delete('/api/operator/schedules/:id', requireLogin, (req, res) => {
    if (req.session.user.role !== 'operator') return res.status(403).json({ error: 'Access denied' });
    const operatorId = req.session.user.user_id;
    const scheduleId = req.params.id;
    
    // Verify schedule belongs to operator's bus
    const checkSql = `SELECT bs.* FROM bus_schedules bs 
                      JOIN buses b ON bs.bus_id = b.bus_id 
                      WHERE bs.schedule_id = ? AND b.operator_id = ?`;
    db.query(checkSql, [scheduleId, operatorId], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) return res.status(403).json({ error: 'Unauthorized' });
        
        // HARD DELETE: remove the schedule row completely
        const deleteSql = "DELETE FROM bus_schedules WHERE schedule_id = ?";
        db.query(deleteSql, [scheduleId], (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, message: 'Schedule permanently deleted' });
        });
    });
});

// Get operator's bookings (only for their buses)
app.get('/api/operator/bookings', requireLogin, (req, res) => {
    if (req.session.user.role !== 'operator') return res.status(403).json({ error: 'Access denied' });
    const operatorId = req.session.user.user_id;
    
    const sql = `SELECT bk.*, bs.departure_time, bs.departure_date, bus.bus_name 
                 FROM bookings bk 
                 JOIN bus_schedules bs ON bk.schedule_id = bs.schedule_id 
                 JOIN buses bus ON bs.bus_id = bus.bus_id 
                 WHERE bus.operator_id = ? 
                 ORDER BY bk.booking_date DESC`;
    db.query(sql, [operatorId], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// ===== ADMIN PANEL APIs (REAL DATA) =====

// Admin middleware
const requireAdmin = (req, res, next) => {
    if (req.session.user && req.session.user.role === 'admin') next();
    else res.status(403).json({ error: 'Admin access required' });
};

// Get admin stats with real data
app.get('/api/admin/stats', requireAdmin, (req, res) => {
    const queries = {
        users: "SELECT COUNT(*) as total FROM users",
        buses: "SELECT COUNT(*) as total FROM buses WHERE is_active=1",
        bookings: "SELECT COUNT(*) as total, COALESCE(SUM(total_amount), 0) as revenue FROM bookings WHERE booking_status='confirmed'"
    };
    
    db.query(queries.users, (err, userRes) => {
        if (err) return res.status(500).json({ error: err.message });
        db.query(queries.buses, (err, busRes) => {
            if (err) return res.status(500).json({ error: err.message });
            db.query(queries.bookings, (err, bookRes) => {
                if (err) return res.status(500).json({ error: err.message });
                
                // Get monthly data for charts
                const monthSql = `SELECT DATE_FORMAT(booking_date, '%Y-%m') as month, COUNT(*) as count, SUM(total_amount) as revenue 
                                 FROM bookings WHERE booking_status='confirmed' 
                                 GROUP BY DATE_FORMAT(booking_date, '%Y-%m') 
                                 ORDER BY month DESC LIMIT 6`;
                db.query(monthSql, (err, monthData) => {
                    if (err) return res.status(500).json({ error: err.message });
                    
                    const months = monthData.reverse().map(m => {
                        const [year, month] = m.month.split('-');
                        return `${month}/${year}`;
                    });
                    const revenues = monthData.reverse().map(m => m.revenue || 0);
                    const bookingsCount = monthData.reverse().map(m => m.count || 0);
                    
                    res.json({ 
                        totalUsers: userRes[0].total, 
                        totalBuses: busRes[0].total, 
                        totalBookings: bookRes[0].total, 
                        totalRevenue: bookRes[0].revenue || 0,
                        monthLabels: months.length ? months : ['Jan', 'Feb', 'Mar', 'Apr'],
                        monthRevenue: revenues.length ? revenues : [0, 0, 0, 0],
                        monthBookings: bookingsCount.length ? bookingsCount : [0, 0, 0, 0]
                    });
                });
            });
        });
    });
});

// Get all users
app.get('/api/admin/users', requireAdmin, (req, res) => {
    db.query("SELECT user_id, full_name, email, phone, role, COALESCE(is_active, 1) as is_active, created_at FROM users", (err, results) => { 
        if(err) return res.status(500).json({error: err.message}); 
        res.json(results); 
    });
});

// Toggle user status (Block/Unblock)
app.put('/api/admin/users/:id/toggle', requireAdmin, (req, res) => {
    db.query("UPDATE users SET is_active = NOT is_active WHERE user_id = ?", [req.params.id], (err) => { 
        if(err) return res.status(500).json({error: err.message}); 
        res.json({ success: true }); 
    });
});

// Add new user
app.post('/api/admin/users', requireAdmin, (req, res) => {
    const { full_name, email, phone, password, role } = req.body;
    db.query("INSERT INTO users (full_name, email, phone, password, role, is_active) VALUES (?, ?, ?, ?, ?, 1)", 
        [full_name, email, phone, password, role], (err, result) => {
        if(err) return res.status(500).json({ error: err.message });
        res.json({ success: true, user_id: result.insertId });
    });
});

// Update user
app.put('/api/admin/users/:id', requireAdmin, (req, res) => {
    const { full_name, phone, role } = req.body;
    db.query("UPDATE users SET full_name = ?, phone = ?, role = ? WHERE user_id = ?", 
        [full_name, phone, role, req.params.id], (err) => {
        if(err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

// Get all buses with operator info
app.get('/api/admin/buses', requireAdmin, (req, res) => {
    const sql = `SELECT b.*, u.full_name as operator_name FROM buses b LEFT JOIN users u ON b.operator_id = u.user_id WHERE b.is_active=1`;
    db.query(sql, (err, results) => { 
        if(err) return res.status(500).json({error: err.message}); 
        res.json(results); 
    });
});

// Add new bus
app.post('/api/admin/buses', requireAdmin, (req, res) => {
    const { bus_name, bus_type, source, destination, departure_time, arrival_time, price, total_seats, amenities, operator_id } = req.body;
    const sql = `INSERT INTO buses (bus_name, bus_type, source, destination, departure_time, arrival_time, price, total_seats, amenities, operator_id, is_active) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`;
    db.query(sql, [bus_name, bus_type, source, destination, departure_time, arrival_time, price, total_seats, amenities, operator_id || null], (err, result) => {
        if(err) return res.status(500).json({ error: err.message });
        res.json({ success: true, bus_id: result.insertId });
    });
});

// Update bus
app.put('/api/admin/buses/:id', requireAdmin, (req, res) => {
    const { bus_name, bus_type, source, destination, departure_time, arrival_time, price, total_seats, amenities, operator_id } = req.body;
    const sql = `UPDATE buses SET bus_name=?, bus_type=?, source=?, destination=?, departure_time=?, arrival_time=?, price=?, total_seats=?, amenities=?, operator_id=? WHERE bus_id=?`;
    db.query(sql, [bus_name, bus_type, source, destination, departure_time, arrival_time, price, total_seats, amenities, operator_id || null, req.params.id], (err) => {
        if(err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

// Delete bus (soft delete)
app.delete('/api/admin/buses/:id', requireAdmin, (req, res) => {
    db.query("UPDATE buses SET is_active = 0 WHERE bus_id = ?", [req.params.id], (err) => { 
        if(err) return res.status(500).json({error: err.message}); 
        res.json({ success: true }); 
    });
});

// Get all schedules
app.get('/api/admin/schedules', requireAdmin, (req, res) => {
    const sql = `SELECT bs.*, b.bus_name FROM bus_schedules bs JOIN buses b ON bs.bus_id = b.bus_id WHERE bs.status='active' ORDER BY bs.departure_date DESC`;
    db.query(sql, (err, results) => { 
        if(err) return res.status(500).json({error: err.message}); 
        res.json(results); 
    });
});

// Add schedule
app.post('/api/admin/schedules', requireAdmin, (req, res) => {
    const { bus_id, departure_date, departure_time, arrival_date, arrival_time, price, available_seats } = req.body;
    const sql = `INSERT INTO bus_schedules (bus_id, departure_date, departure_time, arrival_date, arrival_time, price, available_seats, status) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, 'active')`;
    db.query(sql, [bus_id, departure_date, departure_time, arrival_date, arrival_time, price, available_seats], (err, result) => {
        if(err) return res.status(500).json({ error: err.message });
        res.json({ success: true, schedule_id: result.insertId });
    });
});

// Update schedule
app.put('/api/admin/schedules/:id', requireAdmin, (req, res) => {
    const { departure_date, departure_time, arrival_date, arrival_time, price, available_seats } = req.body;
    const sql = `UPDATE bus_schedules SET departure_date=?, departure_time=?, arrival_date=?, arrival_time=?, price=?, available_seats=? WHERE schedule_id=?`;
    db.query(sql, [departure_date, departure_time, arrival_date, arrival_time, price, available_seats, req.params.id], (err) => {
        if(err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

// Delete schedule
app.delete('/api/admin/schedules/:id', requireAdmin, (req, res) => {
    db.query("UPDATE bus_schedules SET status='cancelled' WHERE schedule_id = ?", [req.params.id], (err) => { 
        if(err) return res.status(500).json({error: err.message}); 
        res.json({ success: true }); 
    });
});

// Get all bookings
app.get('/api/admin/bookings', requireAdmin, (req, res) => {
    const sql = `SELECT b.*, bus.bus_name, bs.departure_time, bs.arrival_time 
                 FROM bookings b 
                 JOIN bus_schedules bs ON b.schedule_id = bs.schedule_id 
                 JOIN buses bus ON bs.bus_id = bus.bus_id 
                 ORDER BY b.booking_date DESC`;
    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// Get recent bookings
app.get('/api/admin/bookings/recent', requireAdmin, (req, res) => {
    const sql = `SELECT b.booking_id, b.passenger_name, b.total_amount, b.booking_status, bus.bus_name 
                 FROM bookings b 
                 JOIN bus_schedules bs ON b.schedule_id = bs.schedule_id 
                 JOIN buses bus ON bs.bus_id = bus.bus_id 
                 ORDER BY b.booking_date DESC LIMIT 10`;
    db.query(sql, (err, results) => { 
        if(err) return res.status(500).json({error: err.message}); 
        res.json(results); 
    });
});

// Cancel booking (admin)
app.put('/api/admin/bookings/:id/cancel', requireAdmin, (req, res) => {
    const bookingId = req.params.id;
    
    // Fetch booking with schedule details
    const getSql = `
        SELECT b.*, bs.departure_time, bs.departure_date, bs.schedule_id 
        FROM bookings b 
        JOIN bus_schedules bs ON b.schedule_id = bs.schedule_id 
        WHERE b.booking_id = ?
    `;
    db.query(getSql, [bookingId], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) return res.status(404).json({ error: 'Booking not found' });
        
        const booking = results[0];
        const seatCount = booking.seat_numbers.split(',').length;
        
        // Calculate hours before departure
        let journeyDate = booking.journey_date;
        if (journeyDate.includes('T')) journeyDate = journeyDate.split('T')[0];
        const [year, month, day] = journeyDate.split('-');
        const [depHours, depMinutes] = booking.departure_time.split(':');
        const departureDateTime = new Date(year, month-1, day, depHours, depMinutes, 0);
        const now = new Date();
        
        let refundPercentage = 0;
        let refundAmount = 0;
        let paymentStatus = 'refunded';
        
        if (now < departureDateTime) {
            const hoursLeft = (departureDateTime - now) / (1000 * 60 * 60);
            if (hoursLeft >= 4) {
                refundPercentage = 100;
                refundAmount = booking.total_amount;
                paymentStatus = 'refunded';
            } else if (hoursLeft > 0) {
                refundPercentage = 50;
                refundAmount = booking.total_amount * 0.5;
                paymentStatus = 'partial_refund';
            } else {
                refundPercentage = 0;
                refundAmount = 0;
                paymentStatus = 'no_refund';
            }
        } else {
            return res.status(400).json({ error: 'Cannot cancel after departure time' });
        }
        
        // Update booking
        const updateBookingSql = "UPDATE bookings SET booking_status = 'cancelled', payment_status = ? WHERE booking_id = ?";
        db.query(updateBookingSql, [paymentStatus, bookingId], (err) => {
            if (err) return res.status(500).json({ error: err.message });
            
            // Update payment record
            const updatePaymentSql = "UPDATE payments SET payment_status = ?, refund_amount = ? WHERE booking_id = ?";
            db.query(updatePaymentSql, [paymentStatus, refundAmount, bookingId], (err) => {
                if (err) return res.status(500).json({ error: err.message });
                
                // Restore seats
                const restoreSeatsSql = "UPDATE bus_schedules SET available_seats = available_seats + ? WHERE schedule_id = ?";
                db.query(restoreSeatsSql, [seatCount, booking.schedule_id], (err) => {
                    if (err) return res.status(500).json({ error: err.message });
                    res.json({ success: true, message: 'Booking cancelled', refund_amount: refundAmount });
                });
            });
        });
    });
});

// Get all offers
app.get('/api/admin/offers', requireAdmin, (req, res) => {
    db.query("SELECT * FROM offers", (err, results) => { 
        if(err) return res.status(500).json({error: err.message}); 
        res.json(results); 
    });
});

// Add offer
app.post('/api/admin/offers', requireAdmin, (req, res) => {
    const { offer_title, offer_description, offer_code, discount_percentage, valid_from, valid_until } = req.body;
    const sql = `INSERT INTO offers (offer_title, offer_description, offer_code, discount_percentage, valid_from, valid_until, is_active) 
                 VALUES (?, ?, ?, ?, ?, ?, 1)`;
    db.query(sql, [offer_title, offer_description, offer_code, discount_percentage, valid_from, valid_until], (err, result) => {
        if(err) return res.status(500).json({ error: err.message });
        res.json({ success: true, offer_id: result.insertId });
    });
});

// Update offer
app.put('/api/admin/offers/:id', requireAdmin, (req, res) => {
    const { offer_title, offer_description, offer_code, discount_percentage, valid_from, valid_until } = req.body;
    const sql = `UPDATE offers SET offer_title=?, offer_description=?, offer_code=?, discount_percentage=?, valid_from=?, valid_until=? WHERE offer_id=?`;
    db.query(sql, [offer_title, offer_description, offer_code, discount_percentage, valid_from, valid_until, req.params.id], (err) => {
        if(err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

// Toggle offer status
app.put('/api/admin/offers/:id/toggle', requireAdmin, (req, res) => {
    db.query("UPDATE offers SET is_active = NOT is_active WHERE offer_id = ?", [req.params.id], (err) => { 
        if(err) return res.status(500).json({error: err.message}); 
        res.json({ success: true }); 
    });
});

// Get reports data (real)
app.get('/api/admin/reports', requireAdmin, (req, res) => {
    const thisMonth = new Date().toISOString().slice(0,7);
    const monthSql = `SELECT SUM(total_amount) as revenue, COUNT(*) as bookings 
                      FROM bookings WHERE booking_status='confirmed' 
                      AND DATE_FORMAT(booking_date, '%Y-%m') = ?`;
    db.query(monthSql, [thisMonth], (err, results) => {
        if(err) return res.status(500).json({error: err.message});
        
        // Weekly data for current month
        const weekSql = `SELECT WEEK(booking_date) as week, SUM(total_amount) as revenue, COUNT(*) as bookings 
                         FROM bookings WHERE booking_status='confirmed' 
                         AND DATE_FORMAT(booking_date, '%Y-%m') = ?
                         GROUP BY WEEK(booking_date)`;
        db.query(weekSql, [thisMonth], (err, weekData) => {
            if(err) return res.status(500).json({error: err.message});
            
            const weeks = weekData.map(w => `Week ${w.week}`);
            const revenues = weekData.map(w => w.revenue || 0);
            const bookings = weekData.map(w => w.bookings || 0);
            
            res.json({ 
                monthRevenue: results[0].revenue || 0, 
                monthBookings: results[0].bookings || 0,
                labels: weeks.length ? weeks : ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
                weeklyRevenue: revenues.length ? revenues : [0, 0, 0, 0],
                weeklyBookings: bookings.length ? bookings : [0, 0, 0, 0]
            });
        });
    });
});

// Get all settings
app.get('/api/admin/settings', requireAdmin, (req, res) => {
    const sql = "SELECT setting_key, setting_value FROM settings";
    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        const settings = {};
        results.forEach(row => {
            settings[row.setting_key] = row.setting_value;
        });
        res.json(settings);
    });
});

// Update settings
app.post('/api/admin/settings', requireAdmin, (req, res) => {
    const updates = req.body; // e.g., { site_name: 'New Name', contact_email: 'new@email.com' }
    const keys = Object.keys(updates);
    if (keys.length === 0) return res.status(400).json({ error: 'No settings to update' });
    
    // Use multiple queries or a single transaction
    let completed = 0;
    let hasError = false;
    keys.forEach(key => {
        const sql = "INSERT INTO settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?";
        db.query(sql, [key, updates[key], updates[key]], (err) => {
            if (err) hasError = true;
            completed++;
            if (completed === keys.length) {
                if (hasError) res.status(500).json({ error: 'Failed to update some settings' });
                else res.json({ success: true, message: 'Settings saved' });
            }
        });
    });
});

// ========== FORGOT PASSWORD (Phone + OTP) ==========
const crypto = require('crypto');

// Generate 6-digit OTP
function generateOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

// Send OTP (mock - console.log only)
function sendSMS(phone, otp) {
    console.log(`📱 SMS to ${phone}: Your Lets Book OTP for password reset is ${otp}. Valid for 10 minutes.`);
    // In production, integrate Twilio or any SMS gateway here
}

// Step 1: Send OTP
app.post('/api/forgot-password/send-otp', (req, res) => {
    const { phone } = req.body;
    if (!phone || phone.length < 10) {
        return res.status(400).json({ error: 'Valid phone number required' });
    }

    // Check if user exists and role is NOT admin
    const checkUserSql = "SELECT user_id, role FROM users WHERE phone = ?";
    db.query(checkUserSql, [phone], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) {
            return res.status(404).json({ error: 'Phone number not registered' });
        }
        const user = results[0];
        if (user.role === 'admin') {
            return res.status(403).json({ error: 'Password reset not available for admin accounts' });
        }

        // Generate OTP and expiry (10 minutes)
        const otp = generateOTP();
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

        // Delete any existing OTP for this phone
        const deleteOldSql = "DELETE FROM password_resets WHERE phone = ?";
        db.query(deleteOldSql, [phone], (err) => {
            if (err) return res.status(500).json({ error: err.message });

            // Insert new OTP
            const insertSql = "INSERT INTO password_resets (phone, otp, expires_at) VALUES (?, ?, ?)";
            db.query(insertSql, [phone, otp, expiresAt], (err) => {
                if (err) return res.status(500).json({ error: err.message });

                // Send OTP via SMS (mock)
                sendSMS(phone, otp);

                res.json({ success: true, message: 'OTP sent to your registered phone number', otp: otp });
            });
        });
    });
});

// Step 2: Verify OTP
app.post('/api/forgot-password/verify-otp', (req, res) => {
    const { phone, otp } = req.body;
    if (!phone || !otp) {
        return res.status(400).json({ error: 'Phone and OTP required' });
    }

    const sql = "SELECT * FROM password_resets WHERE phone = ? AND otp = ? AND expires_at > NOW()";
    db.query(sql, [phone, otp], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) {
            return res.status(400).json({ error: 'Invalid or expired OTP' });
        }

        // Store verification in session (temporary)
        req.session.resetPhone = phone;
        req.session.resetVerified = true;

        res.json({ success: true, message: 'OTP verified. You can now reset your password.' });
    });
});

// Step 3: Reset password after verification
app.post('/api/forgot-password/reset', (req, res) => {
    const { new_password, confirm_password } = req.body;
    
    if (!req.session.resetVerified || !req.session.resetPhone) {
        return res.status(401).json({ error: 'Unauthorized. Please verify OTP first.' });
    }

    if (new_password !== confirm_password) {
        return res.status(400).json({ error: 'Passwords do not match' });
    }
    if (new_password.length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const phone = req.session.resetPhone;
    const updateSql = "UPDATE users SET password = ? WHERE phone = ?";
    db.query(updateSql, [new_password, phone], (err) => {
        if (err) return res.status(500).json({ error: err.message });

        // Delete used OTP records
        const deleteSql = "DELETE FROM password_resets WHERE phone = ?";
        db.query(deleteSql, [phone]);

        // Clear session
        req.session.resetVerified = null;
        req.session.resetPhone = null;

        res.json({ success: true, message: 'Password reset successful. Please login.' });
    });
});

app.get('/forgot-password', (req, res) => {
    res.sendFile(path.join(__dirname, 'forgot-password.html'));
});

// Start server
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`✅ Server running on http://localhost:${PORT}`);
    console.log(`📁 Database: lets_book`);
});