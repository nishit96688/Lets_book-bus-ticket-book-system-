🚍 Lets Book – Complete Bus Ticket Booking System
A full‑stack college project for MCA – Built with Node.js, Express, MySQL, and Vanilla JavaScript.

https://img.shields.io/badge/Node.js-18.x-green?logo=node.js
https://img.shields.io/badge/Express.js-4.x-lightgrey?logo=express
https://img.shields.io/badge/MySQL-8.x-blue?logo=mysql
https://img.shields.io/badge/JavaScript-ES6-yellow?logo=javascript
https://img.shields.io/badge/License-Educational-purple



📖 Table of Contents

Project Overview
Key Features
Tech Stack
Project Structure
Installation & Setup
Default Login Credentials
API Endpoints (Selected)
Database Schema
Screenshots
Testing Flow
Future Enhancements
Author & College Info



📌 Project Overview
Lets Book is a multi‑role bus ticket booking platform developed as an MCA college project.
It simulates a real‑world travel portal with three user roles – Passenger, Operator, and Admin – offering a complete workflow from bus search to PDF ticket generation, cancellation, refund calculation, and role‑based dashboards.



Aspect	Details

Project Type	Full‑stack web application
Frontend	HTML5, CSS3, Vanilla JavaScript
Backend	Node.js + Express.js
Database	MySQL (via mysql2 driver)
Authentication	JWT + Express‑session
PDF Generation	jsPDF
Charts	Chart.js
Icons & Fonts	Font Awesome 6, Google Fonts (Inter)




✨ Key Features

👤 Passenger (End User)
🔍 Search buses by source, destination & date
🪑 Interactive seat selection with live availability
🏷️ Apply offer/coupon codes (e.g., FIRST20, GROUP30)
💳 Multiple payment options – Cash (fully functional), UPI/Card (UI ready)
📄 Instant PDF ticket download after successful booking
📋 My Bookings – View all upcoming trips
🕒 Ticket History – View completed & cancelled journeys
❌ Cancel booking with automatic refund calculation (100% / 50% based on time left)
👤 Profile management – Update name, phone, change password
🔐 Forgot password – OTP‑based reset (simulated SMS)



👨‍✈️ Bus Operator

📊 Operator Dashboard with real‑time stats
🚌 Manage buses – Add / delete own buses
📅 Manage schedules – Add / delete trips
📋 View bookings made on own buses


🛡️ Administrator

🖥️ Full Admin Panel with sidebar navigation
👥 User management – Add, edit, block/unblock
🚍 Bus management – Add, edit, delete any bus
📆 Schedule management – Add, edit, delete any schedule
🎟️ Booking management – View all bookings, cancel any
🎁 Offer management – Create, edit, enable/disable coupons
📈 Reports & Analytics – Monthly revenue & booking charts, CSV export (placeholder)
⚙️ System Settings – Site name, contact email/phone, cancellation free hours



🧰 General System

🎨 Modern, responsive UI – Gradients, shadows, smooth animations
🔔 Animated toast notifications (top‑right corner)
⚠️ Custom confirmation modals – No browser alert/confirm
📄 PDF ticket generation with all journey & payment details
🔐 JWT + session‑based authentication
📱 Mobile‑friendly design



🛠️ Tech Stack

Layer	Technology
Frontend	HTML5, CSS3, JavaScript (ES6)
Backend	Node.js, Express.js
Database	MySQL (XAMPP / localhost)
Libraries	Chart.js, jsPDF, Font Awesome 6
Auth	jsonwebtoken, express-session
Password	Plain text (college project – use bcrypt in production)



📁 Project Structure
text
lets-book/
├── 📄 index.html                 # Homepage (bus search)
├── 📄 login.html / register.html
├── 📄 booking.html               # Seat selection & checkout
├── 📄 my-bookings.html           # Active bookings
├── 📄 history.html               # Completed/cancelled bookings
├── 📄 profile.html               # Profile settings
├── 📄 dashboard.html             # Operator dashboard
├── 📄 admin.html                 # Admin panel
├── 📄 about.html, blog.html, careers.html, faq.html, help-center.html, etc.
├── 📜 common.js                  # Toast & confirmation modal (shared)
├── 📜 script.js                  # Homepage logic
├── 📜 admin.js / dashboard.js / booking.js / my-bookings.js / history.js / profile.js
├── 🎨 style.css                  # Global styles
├── 🖥️ server.js                  # Main backend (Node.js)
├── 📦 package.json / package-lock.json
├── 🗄️ lets_book.sql              # Database dump with sample data
└── 📘 README.md                  # This file



🚀 Installation & Setup

1. Prerequisites
Node.js (v14 or higher)

MySQL (or XAMPP / WAMP)

Git (optional)
2. Clone or Download
bash
git clone 
cd lets-book

3. Install Dependencies
bash

npm install
4. Set Up Database
Open phpMyAdmin or MySQL CLI.


Create a new database:

sql
CREATE DATABASE lets_book;
Import the provided SQL file:

sql
USE lets_book;
SOURCE /path/to/lets_book.sql;
(Or use phpMyAdmin import → choose lets_book.sql)

5. Configure Database Connection
Edit server.js – update credentials if needed:

js
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'lets_book',
    port: 3306
});
6. Start the Server
bash
npm start
Server runs at http://localhost:3000 🚀



🔐 Default Login Credentials
Role	Email	Password
Admin	admin@letsbook.com	admin123
Operator	operator@example.com	123456
Passenger	nishitpattnaik8577@gmail.com	123456
You can also register new users from /register.



🔌 API Endpoints (Selected)
Method	Endpoint	Description
POST	/api/login	User login (JWT + session)
POST	/api/register	New user registration
GET	/api/buses/search	Search buses by route & date
GET	/api/buses/by-date	All buses for a specific date
GET	/api/schedule/:id	Get schedule details
GET	/api/booked-seats/:scheduleId	Fetch already booked seats
POST	/api/bookings/create	Create a new booking
PUT	/api/bookings/:id/cancel	Cancel booking (refund calculation)
GET	/api/my-bookings	Get user's bookings
GET	/api/profile	Get user profile
PUT	/api/profile/update	Update profile / change password
POST	/api/validate-offer	Apply offer code
Admin	/api/admin/*	Full CRUD for admin
Operator	/api/operator/*	Operator‑specific operations
POST	/api/forgot-password/send-otp	Send OTP for password reset
See server.js for the complete list of endpoints.



🗄️ Database Schema
The database lets_book contains the following main tables:

Table	Description
users	Stores user info (role, name, email, phone)
buses	Bus master data (name, type, route, price)
bus_schedules	Daily schedules (date, time, seat avail.)
bookings	Passenger bookings (seats, amount, status)
payments	Payment records & refunds
offers	Coupon codes & discounts
password_resets	OTP storage for forgot password
settings	System configuration (site name, contact)
Refer to lets_book.sql for the complete schema and sample data.



📸 Screenshots
Add actual screenshots to a screenshots/ folder and update the paths.

Homepage	Bus Search Results
https://screenshots/home.png	https://screenshots/search.png

Seat Selection	Booking Summary
https://screenshots/seats.png	https://screenshots/summary.png

Admin Dashboard	Operator Dashboard
https://screenshots/admin.png	https://screenshots/operator.png

My Bookings	PDF Ticket
https://screenshots/bookings.png	https://screenshots/pdf.png



🧪 Testing Flow
Passenger Flow
Register / Login as passenger
Search buses (e.g., Mumbai → Pune, tomorrow)
Select seats from interactive layout
Apply an offer code (e.g., FIRST20)
Proceed to payment (choose Cash)
Confirm booking → PDF auto‑downloads
Go to My Bookings to see active trip
Cancel the booking (if within time) → refund amount shown


Operator Flow
Login as operator (operator@example.com / 123456)
View dashboard stats
Add a new bus (e.g., "City Express")
Add a schedule for that bus
View bookings made on your buses



Admin Flow
Login as admin (admin@letsbook.com / admin123)
Manage users (add, edit, block)
Manage buses & schedules
Create a new offer (e.g., WEEKEND15)
View reports with charts
Update system settings



🚀 Future Enhancements (Possible Extensions)

🔌 Real payment gateway integration (Razorpay / Stripe)
📧 Email notifications via Nodemailer
🗺️ Live bus tracking using Google Maps API
🪑 Custom seat layout for each bus
📱 Mobile app (React Native / Flutter)
📊 Advanced analytics with export to Excel
🔒 Password hashing using bcrypt
🌐 Multi‑language support



👨‍💻 Author & College Info

Name: [Your Full Name]
Course: MCA (Master of Computer Applications)
College: [Your College Name]
Year: 2026
Project Guide: [Guide’s Name] (optional)



📄 License

This project is developed for educational purposes only as part of an MCA college submission.
It is not intended for commercial use without proper security hardening and licensing.



🙏 Acknowledgements

Font Awesome – Icons
Google Fonts – Inter typeface
Chart.js – Beautiful charts
jsPDF – PDF generation
MySQL Community – Open‑source database



📞 Support
For any queries regarding this project, please contact:

📧 your.email@example.com
📱 +91 XXXXXXXXXX



⭐ If you like this project, don't forget to give it a star! ⭐
Thank you for reviewing the Lets Book project! 🚀🎉

This response is AI-generated, for reference only.
