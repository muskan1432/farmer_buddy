-- Smart Agro Marketplace - Corrected Database Schema

CREATE DATABASE IF NOT EXISTS smart_agro_db;
USE smart_agro_db;

-- ---------------------------------------------------------
-- FIX 1: DROP STATEMENTS
-- ---------------------------------------------------------
DROP PROCEDURE IF EXISTS assign_godown;
DROP PROCEDURE IF EXISTS release_godown;
DROP TRIGGER IF EXISTS after_status_log_insert;
DROP TRIGGER IF EXISTS godown_capacity_warning;
DROP TRIGGER IF EXISTS prevent_overorder;
DROP VIEW IF EXISTS view_monthly_revenue;
DROP VIEW IF EXISTS view_top_products;
DROP VIEW IF EXISTS view_sales_by_season;
DROP VIEW IF EXISTS view_order_status_breakdown;
DROP VIEW IF EXISTS view_avg_rating_per_farmer;
DROP VIEW IF EXISTS view_godown_occupancy;

-- Drop tables in order of dependency
DROP TABLE IF EXISTS godown_assignments;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS order_status_log;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS product;
DROP TABLE IF EXISTS godowns;
DROP TABLE IF EXISTS user;

-- ---------------------------------------------------------
-- TABLE DEFINITIONS
-- ---------------------------------------------------------

-- 1. User Table
CREATE TABLE user (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('farmer', 'consumer') NOT NULL,
    area VARCHAR(100),
    phone VARCHAR(15),
    language_pref ENUM('english', 'hindi', 'kannada') DEFAULT 'english',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Product Table
CREATE TABLE product (
    id INT AUTO_INCREMENT PRIMARY KEY,
    farmer_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    quantity INT NOT NULL,
    unit ENUM('kg', 'pc') NOT NULL,
    category VARCHAR(50),
    season ENUM('kharif', 'rabi', 'zaid', 'all'),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (farmer_id) REFERENCES user(id) ON DELETE CASCADE
);

-- 3. Orders Table
CREATE TABLE orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    consumer_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    status ENUM('Placed', 'Confirmed', 'Dispatched', 'Delivered', 'Cancelled') DEFAULT 'Placed',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (consumer_id) REFERENCES user(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES product(id) ON DELETE CASCADE
);

-- 4. Order Status Log Table
CREATE TABLE order_status_log (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    status ENUM('Placed', 'Confirmed', 'Dispatched', 'Delivered', 'Cancelled') NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

-- 5. Reviews Table
CREATE TABLE reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    consumer_id INT NOT NULL,
    rating INT CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (consumer_id) REFERENCES user(id) ON DELETE CASCADE
);

-- 6. Notifications Table
CREATE TABLE notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE
);

-- 7. Godowns Table
CREATE TABLE godowns (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    area VARCHAR(100) NOT NULL,
    total_capacity INT NOT NULL, -- in kg
    current_stock INT DEFAULT 0, -- in kg
    contact_person VARCHAR(100),
    contact_phone VARCHAR(15)
);

-- 8. Godown Assignments Table
CREATE TABLE godown_assignments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    godown_id INT NOT NULL,
    farmer_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity_stored INT NOT NULL,
    assigned_date DATE NOT NULL,
    FOREIGN KEY (godown_id) REFERENCES godowns(id) ON DELETE CASCADE,
    FOREIGN KEY (farmer_id) REFERENCES user(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES product(id) ON DELETE CASCADE
);

-- 9. Cart Table
CREATE TABLE IF NOT EXISTS cart (
    id INT AUTO_INCREMENT PRIMARY KEY,
    consumer_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (consumer_id) REFERENCES user(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES product(id) ON DELETE CASCADE,
    UNIQUE KEY unique_cart_item (consumer_id, product_id)
);

-- ---------------------------------------------------------
-- STORED PROCEDURES
-- ---------------------------------------------------------

DELIMITER //

-- Procedure: Assign Godown
CREATE PROCEDURE assign_godown(IN p_farmer_id INT, IN p_product_id INT, IN p_quantity INT)
BEGIN
    DECLARE v_farmer_area VARCHAR(100);
    DECLARE v_godown_id INT;
    DECLARE v_godown_name VARCHAR(100);
    
    -- Find farmer's area
    SELECT area INTO v_farmer_area FROM user WHERE id = p_farmer_id;
    
    -- Find a godown in same area with enough capacity
    SELECT id, name INTO v_godown_id, v_godown_name 
    FROM godowns 
    WHERE area = v_farmer_area AND (total_capacity - current_stock) >= p_quantity 
    LIMIT 1;
    
    IF v_godown_id IS NOT NULL THEN
        -- Insert assignment
        INSERT INTO godown_assignments (godown_id, farmer_id, product_id, quantity_stored, assigned_date)
        VALUES (v_godown_id, p_farmer_id, p_product_id, p_quantity, CURDATE());
        
        -- Update godown stock
        UPDATE godowns SET current_stock = current_stock + p_quantity WHERE id = v_godown_id;
        
        SELECT CONCAT('Success: Assigned to ', v_godown_name) AS result;
    ELSE
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Error: No godown available in your area with sufficient capacity';
    END IF;
END //

-- Procedure: Release Godown
CREATE PROCEDURE release_godown(IN p_assignment_id INT)
BEGIN
    DECLARE v_godown_id INT;
    DECLARE v_quantity INT;
    
    SELECT godown_id, quantity_stored INTO v_godown_id, v_quantity 
    FROM godown_assignments WHERE id = p_assignment_id;
    
    IF v_godown_id IS NOT NULL THEN
        -- Delete assignment
        DELETE FROM godown_assignments WHERE id = p_assignment_id;
        
        -- Update godown stock
        UPDATE godowns SET current_stock = current_stock - v_quantity WHERE id = v_godown_id;
        
        SELECT 'Success: Assignment released' AS result;
    ELSE
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Error: Assignment not found';
    END IF;
END //

DELIMITER ;

-- ---------------------------------------------------------
-- TRIGGERS
-- ---------------------------------------------------------

DELIMITER //

-- FIX 4: Trigger After Status Log Insert
CREATE TRIGGER after_status_log_insert
AFTER INSERT ON order_status_log
FOR EACH ROW
BEGIN
    DECLARE v_consumer_id INT;
    DECLARE v_farmer_id INT;
    DECLARE v_product_id INT;
    
    -- Corrected query and variable mapping
    SELECT consumer_id, product_id INTO v_consumer_id, v_product_id FROM orders WHERE id = NEW.order_id;
    SELECT farmer_id INTO v_farmer_id FROM product WHERE id = v_product_id;
    
    -- Notify consumer
    INSERT INTO notifications (user_id, message)
    VALUES (v_consumer_id, CONCAT('Your order #', NEW.order_id, ' status updated to ', NEW.status));
    
    -- Notify farmer
    INSERT INTO notifications (user_id, message)
    VALUES (v_farmer_id, CONCAT('Order #', NEW.order_id, ' status updated to ', NEW.status));
END //

-- Trigger: Godown Capacity Warning
CREATE TRIGGER godown_capacity_warning
AFTER UPDATE ON godowns
FOR EACH ROW
BEGIN
    IF NEW.current_stock / NEW.total_capacity > 0.85 THEN
        -- Notify all farmers assigned to this godown
        INSERT INTO notifications (user_id, message)
        SELECT DISTINCT farmer_id, CONCAT('Warning: Godown ', NEW.name, ' is at over 85% capacity.')
        FROM godown_assignments
        WHERE godown_id = NEW.id;
    END IF;
END //

-- Trigger: Prevent Overorder
CREATE TRIGGER prevent_overorder
BEFORE INSERT ON orders
FOR EACH ROW
BEGIN
    DECLARE v_available_qty INT;
    SELECT quantity INTO v_available_qty FROM product WHERE id = NEW.product_id;
    
    IF v_available_qty < NEW.quantity THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Error: Insufficient product quantity available';
    END IF;
END //

DELIMITER ;

-- ---------------------------------------------------------
-- VIEWS FOR ANALYTICS (FIX 2 & 3)
-- ---------------------------------------------------------

-- View: Monthly Revenue per Farmer
CREATE OR REPLACE VIEW view_monthly_revenue AS
SELECT 
    p.farmer_id, 
    DATE_FORMAT(o.created_at, '%Y-%m') AS month,
    SUM(o.quantity * p.price) AS revenue
FROM orders o
JOIN product p ON o.product_id = p.id
WHERE o.status = 'Delivered'
GROUP BY p.farmer_id, month;

-- FIX 2: Top 5 Products (Fixed Ambiguity)
CREATE OR REPLACE VIEW view_top_products AS
SELECT 
    p.id AS product_id, 
    p.name, 
    SUM(o.quantity) AS total_sold
FROM orders o
JOIN product p ON o.product_id = p.id
GROUP BY p.id, p.name
ORDER BY total_sold DESC
LIMIT 5;

-- View: Sales by Season
CREATE OR REPLACE VIEW view_sales_by_season AS
SELECT 
    p.season, 
    COUNT(o.id) AS total_orders, 
    SUM(o.quantity * p.price) AS total_sales
FROM orders o
JOIN product p ON o.product_id = p.id
GROUP BY p.season;

-- View: Order Status Breakdown
CREATE OR REPLACE VIEW view_order_status_breakdown AS
SELECT 
    status, 
    COUNT(id) AS count
FROM orders
GROUP BY status;

-- View: Average Rating per Farmer
CREATE OR REPLACE VIEW view_avg_rating_per_farmer AS
SELECT 
    p.farmer_id, 
    AVG(r.rating) AS avg_rating
FROM reviews r
JOIN orders o ON r.order_id = o.id
JOIN product p ON o.product_id = p.id
GROUP BY p.farmer_id;

-- View: Godown Occupancy Report
CREATE OR REPLACE VIEW view_godown_occupancy AS
SELECT 
    id, 
    name, 
    area, 
    total_capacity, 
    current_stock, 
    (current_stock / total_capacity * 100) AS occupancy_percentage
FROM godowns;

-- ---------------------------------------------------------
-- SAMPLE DATA
-- ---------------------------------------------------------

-- Farmers (Areas: Mysuru, Bengaluru, Hubli)
INSERT INTO user (name, email, password, role, area, phone) VALUES
('Rajesh Kumar', 'rajesh@farmer.com', '$2b$10$abcdefghijklmnopqrstuv', 'farmer', 'Mysuru', '9876543210'),
('Suresh Patil', 'suresh@farmer.com', '$2b$10$abcdefghijklmnopqrstuv', 'farmer', 'Bengaluru', '9876543211'),
('Basappa Gowda', 'basappa@farmer.com', '$2b$10$abcdefghijklmnopqrstuv', 'farmer', 'Hubli', '9876543212');

-- Consumers
INSERT INTO user (name, email, password, role, area, phone) VALUES
('Amit Sharma', 'amit@consumer.com', '$2b$10$abcdefghijklmnopqrstuv', 'consumer', 'Bengaluru', '9123456780'),
('Priya Singh', 'priya@consumer.com', '$2b$10$abcdefghijklmnopqrstuv', 'consumer', 'Mysuru', '9123456781'),
('Kiran Reddy', 'kiran@consumer.com', '$2b$10$abcdefghijklmnopqrstuv', 'consumer', 'Hubli', '9123456782');

-- Products
INSERT INTO product (farmer_id, name, price, quantity, unit, category, season) VALUES
(1, 'Organic Wheat', 45.00, 1000, 'kg', 'Grains', 'rabi'),
(1, 'Mysore Sandal Soap Oil', 1200.00, 50, 'kg', 'Essential Oils', 'all'),
(2, 'Organic Bananas', 60.00, 200, 'kg', 'Fruits', 'zaid'),
(3, 'Chilli Powder', 150.00, 100, 'kg', 'Spices', 'kharif'),
(3, 'Raw Cotton', 80.00, 5000, 'kg', 'Commercial', 'kharif');

-- Godowns
INSERT INTO godowns (name, area, total_capacity, current_stock, contact_person, contact_phone) VALUES
('Mysuru Agri Warehouse', 'Mysuru', 10000, 500, 'Nagesh', '9988776655'),
('Bengaluru North Cold Storage', 'Bengaluru', 20000, 1000, 'Rahul', '9988776644');

-- Orders
INSERT INTO orders (consumer_id, product_id, quantity, status) VALUES
(4, 1, 10, 'Placed'),
(5, 2, 2, 'Confirmed'),
(6, 4, 5, 'Dispatched'),
(4, 3, 20, 'Delivered');

-- Status Logs
INSERT INTO order_status_log (order_id, status) VALUES
(1, 'Placed'),
(2, 'Placed'), (2, 'Confirmed'),
(3, 'Placed'), (3, 'Confirmed'), (3, 'Dispatched'),
(4, 'Placed'), (4, 'Confirmed'), (4, 'Dispatched'), (4, 'Delivered');

-- Notifications
INSERT INTO notifications (user_id, message) VALUES
(4, 'Welcome to Smart Agro Marketplace!'),
(1, 'New order #1 placed for Organic Wheat.');
