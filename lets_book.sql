-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: May 03, 2026 at 08:04 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `lets_book`
--

-- --------------------------------------------------------

--
-- Table structure for table `bookings`
--

CREATE TABLE `bookings` (
  `booking_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `schedule_id` int(11) NOT NULL,
  `journey_date` date NOT NULL,
  `seat_numbers` varchar(100) NOT NULL,
  `total_amount` decimal(10,2) NOT NULL,
  `booking_status` enum('confirmed','cancelled','pending') DEFAULT 'confirmed',
  `payment_status` enum('paid','unpaid','refunded') DEFAULT 'paid',
  `passenger_name` varchar(100) NOT NULL,
  `passenger_age` int(11) NOT NULL,
  `passenger_gender` enum('male','female','other') NOT NULL,
  `booking_date` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `bookings`
--

INSERT INTO `bookings` (`booking_id`, `user_id`, `schedule_id`, `journey_date`, `seat_numbers`, `total_amount`, `booking_status`, `payment_status`, `passenger_name`, `passenger_age`, `passenger_gender`, `booking_date`) VALUES
(17, 4, 780, '2026-05-02', '4', 1099.00, 'confirmed', 'paid', 'Nishit', 9, 'male', '2026-05-02 11:42:54'),
(18, 4, 783, '2026-05-03', '2', 699.00, 'confirmed', 'paid', 'Nishit', 56, 'male', '2026-05-03 06:11:56'),
(19, 4, 783, '2026-05-03', '3', 699.00, 'cancelled', 'refunded', 'Nishit', 33, 'male', '2026-05-03 06:12:23');

-- --------------------------------------------------------

--
-- Table structure for table `buses`
--

CREATE TABLE `buses` (
  `bus_id` int(11) NOT NULL,
  `bus_name` varchar(100) NOT NULL,
  `bus_type` varchar(50) NOT NULL,
  `source` varchar(100) NOT NULL,
  `destination` varchar(100) NOT NULL,
  `departure_time` time NOT NULL,
  `arrival_time` time NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `total_seats` int(11) DEFAULT 40,
  `rating` decimal(3,2) DEFAULT 4.20,
  `amenities` text DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `operator_id` int(11) DEFAULT NULL,
  `created_by` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `buses`
--

INSERT INTO `buses` (`bus_id`, `bus_name`, `bus_type`, `source`, `destination`, `departure_time`, `arrival_time`, `price`, `total_seats`, `rating`, `amenities`, `is_active`, `operator_id`, `created_by`) VALUES
(1, 'City Express', 'AC Sleeper', 'Mumbai', 'Pune', '22:30:00', '05:00:00', 899.00, 40, 4.50, 'WiFi,Charging Point,Water Bottle', 1, 3, NULL),
(2, 'Green Line', 'AC Seater', 'Delhi', 'Jaipur', '07:00:00', '12:30:00', 599.00, 50, 4.20, 'Charging Point,TV', 1, 3, NULL),
(3, 'Royal Travels', 'Non-AC Sleeper', 'Bangalore', 'Chennai', '21:00:00', '04:30:00', 699.00, 35, 4.00, 'Water Bottle,Fan', 1, 5, NULL),
(4, 'Star Express', 'AC Sleeper', 'Kolkata', 'Bhubaneswar', '20:30:00', '06:00:00', 1099.00, 45, 4.70, 'WiFi,Charging Point,Snacks,TV', 1, 5, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `bus_schedules`
--

CREATE TABLE `bus_schedules` (
  `schedule_id` int(11) NOT NULL,
  `bus_id` int(11) NOT NULL,
  `departure_date` date NOT NULL,
  `departure_time` time NOT NULL,
  `arrival_date` date NOT NULL,
  `arrival_time` time NOT NULL,
  `available_seats` int(11) NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `status` enum('active','cancelled') DEFAULT 'active',
  `operator_id` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `bus_schedules`
--

INSERT INTO `bus_schedules` (`schedule_id`, `bus_id`, `departure_date`, `departure_time`, `arrival_date`, `arrival_time`, `available_seats`, `price`, `status`, `operator_id`) VALUES
(777, 1, '2026-05-02', '22:30:00', '2026-05-03', '05:00:00', 40, 899.00, 'active', NULL),
(778, 2, '2026-05-02', '07:00:00', '2026-05-02', '12:30:00', 50, 599.00, 'active', NULL),
(779, 3, '2026-05-02', '21:00:00', '2026-05-03', '04:30:00', 35, 699.00, 'active', NULL),
(780, 4, '2026-05-02', '20:30:00', '2026-05-03', '06:00:00', 44, 1099.00, 'active', NULL),
(781, 1, '2026-05-03', '22:30:00', '2026-05-04', '05:00:00', 40, 899.00, 'active', NULL),
(782, 2, '2026-05-03', '07:00:00', '2026-05-03', '12:30:00', 50, 599.00, 'active', NULL),
(783, 3, '2026-05-03', '21:00:00', '2026-05-04', '04:30:00', 34, 699.00, 'active', NULL),
(784, 4, '2026-05-03', '20:30:00', '2026-05-04', '06:00:00', 45, 1099.00, 'active', NULL),
(785, 1, '2026-05-04', '22:30:00', '2026-05-05', '05:00:00', 40, 899.00, 'active', NULL),
(786, 2, '2026-05-04', '07:00:00', '2026-05-04', '12:30:00', 50, 599.00, 'active', NULL),
(787, 3, '2026-05-04', '21:00:00', '2026-05-05', '04:30:00', 35, 699.00, 'active', NULL),
(788, 4, '2026-05-04', '20:30:00', '2026-05-05', '06:00:00', 45, 1099.00, 'active', NULL),
(789, 1, '2026-05-05', '22:30:00', '2026-05-06', '05:00:00', 40, 899.00, 'active', NULL),
(790, 2, '2026-05-05', '07:00:00', '2026-05-05', '12:30:00', 50, 599.00, 'active', NULL),
(791, 3, '2026-05-05', '21:00:00', '2026-05-06', '04:30:00', 35, 699.00, 'active', NULL),
(792, 4, '2026-05-05', '20:30:00', '2026-05-06', '06:00:00', 45, 1099.00, 'active', NULL),
(793, 1, '2026-05-06', '22:30:00', '2026-05-07', '05:00:00', 40, 899.00, 'active', NULL),
(794, 2, '2026-05-06', '07:00:00', '2026-05-06', '12:30:00', 50, 599.00, 'active', NULL),
(795, 3, '2026-05-06', '21:00:00', '2026-05-07', '04:30:00', 35, 699.00, 'active', NULL),
(796, 4, '2026-05-06', '20:30:00', '2026-05-07', '06:00:00', 45, 1099.00, 'active', NULL),
(797, 1, '2026-05-07', '22:30:00', '2026-05-08', '05:00:00', 40, 899.00, 'active', NULL),
(798, 2, '2026-05-07', '07:00:00', '2026-05-07', '12:30:00', 50, 599.00, 'active', NULL),
(799, 3, '2026-05-07', '21:00:00', '2026-05-08', '04:30:00', 35, 699.00, 'active', NULL),
(800, 4, '2026-05-07', '20:30:00', '2026-05-08', '06:00:00', 45, 1099.00, 'active', NULL),
(801, 1, '2026-05-08', '22:30:00', '2026-05-09', '05:00:00', 40, 899.00, 'active', NULL),
(802, 2, '2026-05-08', '07:00:00', '2026-05-08', '12:30:00', 50, 599.00, 'active', NULL),
(803, 3, '2026-05-08', '21:00:00', '2026-05-09', '04:30:00', 35, 699.00, 'active', NULL),
(804, 4, '2026-05-08', '20:30:00', '2026-05-09', '06:00:00', 45, 1099.00, 'active', NULL),
(805, 1, '2026-05-09', '22:30:00', '2026-05-10', '05:00:00', 40, 899.00, 'active', NULL),
(806, 2, '2026-05-09', '07:00:00', '2026-05-09', '12:30:00', 50, 599.00, 'active', NULL),
(807, 3, '2026-05-09', '21:00:00', '2026-05-10', '04:30:00', 35, 699.00, 'active', NULL),
(808, 4, '2026-05-09', '20:30:00', '2026-05-10', '06:00:00', 45, 1099.00, 'active', NULL),
(809, 1, '2026-05-10', '22:30:00', '2026-05-11', '05:00:00', 40, 899.00, 'active', NULL),
(810, 2, '2026-05-10', '07:00:00', '2026-05-10', '12:30:00', 50, 599.00, 'active', NULL),
(811, 3, '2026-05-10', '21:00:00', '2026-05-11', '04:30:00', 35, 699.00, 'active', NULL),
(812, 4, '2026-05-10', '20:30:00', '2026-05-11', '06:00:00', 45, 1099.00, 'active', NULL),
(813, 1, '2026-05-11', '22:30:00', '2026-05-12', '05:00:00', 40, 899.00, 'active', NULL),
(814, 2, '2026-05-11', '07:00:00', '2026-05-11', '12:30:00', 50, 599.00, 'active', NULL),
(815, 3, '2026-05-11', '21:00:00', '2026-05-12', '04:30:00', 35, 699.00, 'active', NULL),
(816, 4, '2026-05-11', '20:30:00', '2026-05-12', '06:00:00', 45, 1099.00, 'active', NULL),
(817, 1, '2026-05-12', '22:30:00', '2026-05-13', '05:00:00', 40, 899.00, 'active', NULL),
(818, 2, '2026-05-12', '07:00:00', '2026-05-12', '12:30:00', 50, 599.00, 'active', NULL),
(819, 3, '2026-05-12', '21:00:00', '2026-05-13', '04:30:00', 35, 699.00, 'active', NULL),
(820, 4, '2026-05-12', '20:30:00', '2026-05-13', '06:00:00', 45, 1099.00, 'active', NULL),
(821, 1, '2026-05-13', '22:30:00', '2026-05-14', '05:00:00', 40, 899.00, 'active', NULL),
(822, 2, '2026-05-13', '07:00:00', '2026-05-13', '12:30:00', 50, 599.00, 'active', NULL),
(823, 3, '2026-05-13', '21:00:00', '2026-05-14', '04:30:00', 35, 699.00, 'active', NULL),
(824, 4, '2026-05-13', '20:30:00', '2026-05-14', '06:00:00', 45, 1099.00, 'active', NULL),
(825, 1, '2026-05-14', '22:30:00', '2026-05-15', '05:00:00', 40, 899.00, 'active', NULL),
(826, 2, '2026-05-14', '07:00:00', '2026-05-14', '12:30:00', 50, 599.00, 'active', NULL),
(827, 3, '2026-05-14', '21:00:00', '2026-05-15', '04:30:00', 35, 699.00, 'active', NULL),
(828, 4, '2026-05-14', '20:30:00', '2026-05-15', '06:00:00', 45, 1099.00, 'active', NULL),
(829, 1, '2026-05-15', '22:30:00', '2026-05-16', '05:00:00', 40, 899.00, 'active', NULL),
(830, 2, '2026-05-15', '07:00:00', '2026-05-15', '12:30:00', 50, 599.00, 'active', NULL),
(831, 3, '2026-05-15', '21:00:00', '2026-05-16', '04:30:00', 35, 699.00, 'active', NULL),
(832, 4, '2026-05-15', '20:30:00', '2026-05-16', '06:00:00', 45, 1099.00, 'active', NULL),
(833, 1, '2026-05-16', '22:30:00', '2026-05-17', '05:00:00', 40, 899.00, 'active', NULL),
(834, 2, '2026-05-16', '07:00:00', '2026-05-16', '12:30:00', 50, 599.00, 'active', NULL),
(835, 3, '2026-05-16', '21:00:00', '2026-05-17', '04:30:00', 35, 699.00, 'active', NULL),
(836, 4, '2026-05-16', '20:30:00', '2026-05-17', '06:00:00', 45, 1099.00, 'active', NULL),
(837, 1, '2026-05-17', '22:30:00', '2026-05-18', '05:00:00', 40, 899.00, 'active', NULL),
(838, 2, '2026-05-17', '07:00:00', '2026-05-17', '12:30:00', 50, 599.00, 'active', NULL),
(839, 3, '2026-05-17', '21:00:00', '2026-05-18', '04:30:00', 35, 699.00, 'active', NULL),
(840, 4, '2026-05-17', '20:30:00', '2026-05-18', '06:00:00', 45, 1099.00, 'active', NULL),
(841, 1, '2026-05-18', '22:30:00', '2026-05-19', '05:00:00', 40, 899.00, 'active', NULL),
(842, 2, '2026-05-18', '07:00:00', '2026-05-18', '12:30:00', 50, 599.00, 'active', NULL),
(843, 3, '2026-05-18', '21:00:00', '2026-05-19', '04:30:00', 35, 699.00, 'active', NULL),
(844, 4, '2026-05-18', '20:30:00', '2026-05-19', '06:00:00', 45, 1099.00, 'active', NULL),
(845, 1, '2026-05-19', '22:30:00', '2026-05-20', '05:00:00', 40, 899.00, 'active', NULL),
(846, 2, '2026-05-19', '07:00:00', '2026-05-19', '12:30:00', 50, 599.00, 'active', NULL),
(847, 3, '2026-05-19', '21:00:00', '2026-05-20', '04:30:00', 35, 699.00, 'active', NULL),
(848, 4, '2026-05-19', '20:30:00', '2026-05-20', '06:00:00', 45, 1099.00, 'active', NULL),
(849, 1, '2026-05-20', '22:30:00', '2026-05-21', '05:00:00', 40, 899.00, 'active', NULL),
(850, 2, '2026-05-20', '07:00:00', '2026-05-20', '12:30:00', 50, 599.00, 'active', NULL),
(851, 3, '2026-05-20', '21:00:00', '2026-05-21', '04:30:00', 35, 699.00, 'active', NULL),
(852, 4, '2026-05-20', '20:30:00', '2026-05-21', '06:00:00', 45, 1099.00, 'active', NULL),
(853, 1, '2026-05-21', '22:30:00', '2026-05-22', '05:00:00', 40, 899.00, 'active', NULL),
(854, 2, '2026-05-21', '07:00:00', '2026-05-21', '12:30:00', 50, 599.00, 'active', NULL),
(855, 3, '2026-05-21', '21:00:00', '2026-05-22', '04:30:00', 35, 699.00, 'active', NULL),
(856, 4, '2026-05-21', '20:30:00', '2026-05-22', '06:00:00', 45, 1099.00, 'active', NULL),
(857, 1, '2026-05-22', '22:30:00', '2026-05-23', '05:00:00', 40, 899.00, 'active', NULL),
(858, 2, '2026-05-22', '07:00:00', '2026-05-22', '12:30:00', 50, 599.00, 'active', NULL),
(859, 3, '2026-05-22', '21:00:00', '2026-05-23', '04:30:00', 35, 699.00, 'active', NULL),
(860, 4, '2026-05-22', '20:30:00', '2026-05-23', '06:00:00', 45, 1099.00, 'active', NULL),
(861, 1, '2026-05-23', '22:30:00', '2026-05-24', '05:00:00', 40, 899.00, 'active', NULL),
(862, 2, '2026-05-23', '07:00:00', '2026-05-23', '12:30:00', 50, 599.00, 'active', NULL),
(863, 3, '2026-05-23', '21:00:00', '2026-05-24', '04:30:00', 35, 699.00, 'active', NULL),
(864, 4, '2026-05-23', '20:30:00', '2026-05-24', '06:00:00', 45, 1099.00, 'active', NULL),
(865, 1, '2026-05-24', '22:30:00', '2026-05-25', '05:00:00', 40, 899.00, 'active', NULL),
(866, 2, '2026-05-24', '07:00:00', '2026-05-24', '12:30:00', 50, 599.00, 'active', NULL),
(867, 3, '2026-05-24', '21:00:00', '2026-05-25', '04:30:00', 35, 699.00, 'active', NULL),
(868, 4, '2026-05-24', '20:30:00', '2026-05-25', '06:00:00', 45, 1099.00, 'active', NULL),
(869, 1, '2026-05-25', '22:30:00', '2026-05-26', '05:00:00', 40, 899.00, 'active', NULL),
(870, 2, '2026-05-25', '07:00:00', '2026-05-25', '12:30:00', 50, 599.00, 'active', NULL),
(871, 3, '2026-05-25', '21:00:00', '2026-05-26', '04:30:00', 35, 699.00, 'active', NULL),
(872, 4, '2026-05-25', '20:30:00', '2026-05-26', '06:00:00', 45, 1099.00, 'active', NULL),
(873, 1, '2026-05-26', '22:30:00', '2026-05-27', '05:00:00', 40, 899.00, 'active', NULL),
(874, 2, '2026-05-26', '07:00:00', '2026-05-26', '12:30:00', 50, 599.00, 'active', NULL),
(875, 3, '2026-05-26', '21:00:00', '2026-05-27', '04:30:00', 35, 699.00, 'active', NULL),
(876, 4, '2026-05-26', '20:30:00', '2026-05-27', '06:00:00', 45, 1099.00, 'active', NULL),
(877, 1, '2026-05-27', '22:30:00', '2026-05-28', '05:00:00', 40, 899.00, 'active', NULL),
(878, 2, '2026-05-27', '07:00:00', '2026-05-27', '12:30:00', 50, 599.00, 'active', NULL),
(879, 3, '2026-05-27', '21:00:00', '2026-05-28', '04:30:00', 35, 699.00, 'active', NULL),
(880, 4, '2026-05-27', '20:30:00', '2026-05-28', '06:00:00', 45, 1099.00, 'active', NULL),
(881, 1, '2026-05-28', '22:30:00', '2026-05-29', '05:00:00', 40, 899.00, 'active', NULL),
(882, 2, '2026-05-28', '07:00:00', '2026-05-28', '12:30:00', 50, 599.00, 'active', NULL),
(883, 3, '2026-05-28', '21:00:00', '2026-05-29', '04:30:00', 35, 699.00, 'active', NULL),
(884, 4, '2026-05-28', '20:30:00', '2026-05-29', '06:00:00', 45, 1099.00, 'active', NULL),
(885, 1, '2026-05-29', '22:30:00', '2026-05-30', '05:00:00', 40, 899.00, 'active', NULL),
(886, 2, '2026-05-29', '07:00:00', '2026-05-29', '12:30:00', 50, 599.00, 'active', NULL),
(887, 3, '2026-05-29', '21:00:00', '2026-05-30', '04:30:00', 35, 699.00, 'active', NULL),
(888, 4, '2026-05-29', '20:30:00', '2026-05-30', '06:00:00', 45, 1099.00, 'active', NULL),
(889, 1, '2026-05-30', '22:30:00', '2026-05-31', '05:00:00', 40, 899.00, 'active', NULL),
(890, 2, '2026-05-30', '07:00:00', '2026-05-30', '12:30:00', 50, 599.00, 'active', NULL),
(891, 3, '2026-05-30', '21:00:00', '2026-05-31', '04:30:00', 35, 699.00, 'active', NULL),
(892, 4, '2026-05-30', '20:30:00', '2026-05-31', '06:00:00', 45, 1099.00, 'active', NULL),
(893, 1, '2026-05-31', '22:30:00', '2026-06-01', '05:00:00', 40, 899.00, 'active', NULL),
(894, 2, '2026-05-31', '07:00:00', '2026-05-31', '12:30:00', 50, 599.00, 'active', NULL),
(895, 3, '2026-05-31', '21:00:00', '2026-06-01', '04:30:00', 35, 699.00, 'active', NULL),
(896, 4, '2026-05-31', '20:30:00', '2026-06-01', '06:00:00', 45, 1099.00, 'active', NULL),
(897, 1, '2026-06-01', '22:30:00', '2026-06-02', '05:00:00', 40, 899.00, 'active', NULL),
(898, 2, '2026-06-01', '07:00:00', '2026-06-01', '12:30:00', 50, 599.00, 'active', NULL),
(899, 3, '2026-06-01', '21:00:00', '2026-06-02', '04:30:00', 35, 699.00, 'active', NULL),
(900, 4, '2026-06-01', '20:30:00', '2026-06-02', '06:00:00', 45, 1099.00, 'active', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `offers`
--

CREATE TABLE `offers` (
  `offer_id` int(11) NOT NULL,
  `offer_title` varchar(100) NOT NULL,
  `offer_description` text NOT NULL,
  `offer_code` varchar(50) NOT NULL,
  `discount_percentage` int(11) NOT NULL,
  `valid_from` date NOT NULL,
  `valid_until` date NOT NULL,
  `is_active` tinyint(4) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `offers`
--

INSERT INTO `offers` (`offer_id`, `offer_title`, `offer_description`, `offer_code`, `discount_percentage`, `valid_from`, `valid_until`, `is_active`) VALUES
(1, 'First Booking', '20% off on your first bus booking', 'FIRST20', 20, '2026-03-21', '2026-05-30', 1),
(2, 'Group Travel', '30% off for 5+ passengers', 'GROUP30', 30, '2026-03-21', '2026-05-30', 1),
(3, 'Weekend Special', '15% off on weekend bookings', 'WEEKEND15', 15, '2026-03-21', '2026-05-30', 1);

-- --------------------------------------------------------

--
-- Table structure for table `password_resets`
--

CREATE TABLE `password_resets` (
  `id` int(11) NOT NULL,
  `phone` varchar(15) NOT NULL,
  `otp` varchar(6) NOT NULL,
  `expires_at` datetime NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `password_resets`
--

INSERT INTO `password_resets` (`id`, `phone`, `otp`, `expires_at`, `created_at`) VALUES
(9, '9668835830', '163215', '2026-05-03 23:41:56', '2026-05-03 18:01:56');

-- --------------------------------------------------------

--
-- Table structure for table `payments`
--

CREATE TABLE `payments` (
  `payment_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `booking_id` int(11) NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `payment_method` enum('card','upi','netbanking','wallet','cash') NOT NULL,
  `transaction_id` varchar(100) NOT NULL,
  `payment_status` enum('pending','success','failed','refunded') DEFAULT 'success',
  `payment_date` timestamp NOT NULL DEFAULT current_timestamp(),
  `refund_amount` decimal(10,2) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `payments`
--

INSERT INTO `payments` (`payment_id`, `user_id`, `booking_id`, `amount`, `payment_method`, `transaction_id`, `payment_status`, `payment_date`, `refund_amount`) VALUES
(17, 4, 17, 1099.00, 'cash', 'TXN1777722174039OTPZ8915F', 'success', '2026-05-02 11:42:54', NULL),
(18, 4, 18, 699.00, 'cash', 'TXN17777887166848DMD7TWVC', 'success', '2026-05-03 06:11:56', NULL),
(19, 4, 19, 699.00, 'cash', 'TXN17777887431402ANTGA56V', 'refunded', '2026-05-03 06:12:23', 699.00);

-- --------------------------------------------------------

--
-- Table structure for table `settings`
--

CREATE TABLE `settings` (
  `id` int(11) NOT NULL,
  `setting_key` varchar(100) NOT NULL,
  `setting_value` text NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `settings`
--

INSERT INTO `settings` (`id`, `setting_key`, `setting_value`) VALUES
(1, 'site_name', 'Lets Book'),
(2, 'contact_email', 'support@letsbook.com'),
(3, 'contact_phone', '9668835830'),
(4, 'cancellation_free_hours', '4');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `user_id` int(11) NOT NULL,
  `full_name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `phone` varchar(15) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('user','operator','admin') DEFAULT 'user',
  `profile_picture` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `is_active` tinyint(4) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`user_id`, `full_name`, `email`, `phone`, `password`, `role`, `profile_picture`, `created_at`, `is_active`) VALUES
(3, 'Bus Operator', 'operator@example.com', '9876543211', '123456', 'operator', NULL, '2026-03-21 06:55:57', 1),
(4, 'Nishit Pattnaik', 'nishitpattnaik8577@gmail.com', '9668835830', '123456', 'user', NULL, '2026-03-21 17:56:35', 1),
(5, 'Nishit Pattnaik', 'busop@gmail.com', '9668835830', '123456', 'operator', NULL, '2026-04-04 02:32:17', 1),
(6, 'Super Admin', 'admin@letsbook.com', '9999999999', 'admin123', 'admin', NULL, '2026-04-04 06:24:50', 1),
(7, 'alexworg', 'alexworg@gmail.com', '9668835830', '123456', 'user', NULL, '2026-05-02 13:23:12', 1);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `bookings`
--
ALTER TABLE `bookings`
  ADD PRIMARY KEY (`booking_id`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `schedule_id` (`schedule_id`);

--
-- Indexes for table `buses`
--
ALTER TABLE `buses`
  ADD PRIMARY KEY (`bus_id`),
  ADD KEY `operator_id` (`operator_id`);

--
-- Indexes for table `bus_schedules`
--
ALTER TABLE `bus_schedules`
  ADD PRIMARY KEY (`schedule_id`),
  ADD KEY `bus_id` (`bus_id`);

--
-- Indexes for table `offers`
--
ALTER TABLE `offers`
  ADD PRIMARY KEY (`offer_id`),
  ADD UNIQUE KEY `offer_code` (`offer_code`);

--
-- Indexes for table `password_resets`
--
ALTER TABLE `password_resets`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `payments`
--
ALTER TABLE `payments`
  ADD PRIMARY KEY (`payment_id`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `booking_id` (`booking_id`);

--
-- Indexes for table `settings`
--
ALTER TABLE `settings`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `setting_key` (`setting_key`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`user_id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `bookings`
--
ALTER TABLE `bookings`
  MODIFY `booking_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=20;

--
-- AUTO_INCREMENT for table `buses`
--
ALTER TABLE `buses`
  MODIFY `bus_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `bus_schedules`
--
ALTER TABLE `bus_schedules`
  MODIFY `schedule_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=901;

--
-- AUTO_INCREMENT for table `offers`
--
ALTER TABLE `offers`
  MODIFY `offer_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `password_resets`
--
ALTER TABLE `password_resets`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT for table `payments`
--
ALTER TABLE `payments`
  MODIFY `payment_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=20;

--
-- AUTO_INCREMENT for table `settings`
--
ALTER TABLE `settings`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `user_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `bookings`
--
ALTER TABLE `bookings`
  ADD CONSTRAINT `bookings_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`),
  ADD CONSTRAINT `bookings_ibfk_2` FOREIGN KEY (`schedule_id`) REFERENCES `bus_schedules` (`schedule_id`);

--
-- Constraints for table `buses`
--
ALTER TABLE `buses`
  ADD CONSTRAINT `buses_ibfk_1` FOREIGN KEY (`operator_id`) REFERENCES `users` (`user_id`);

--
-- Constraints for table `bus_schedules`
--
ALTER TABLE `bus_schedules`
  ADD CONSTRAINT `bus_schedules_ibfk_1` FOREIGN KEY (`bus_id`) REFERENCES `buses` (`bus_id`);

--
-- Constraints for table `payments`
--
ALTER TABLE `payments`
  ADD CONSTRAINT `payments_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`),
  ADD CONSTRAINT `payments_ibfk_2` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`booking_id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
