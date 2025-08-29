-- NEXUS Facebook Messages - Database Schema
-- Vytvor na svojom serveri (MySQL/MariaDB)

-- Vytvor databázu (ak neexistuje)
CREATE DATABASE IF NOT EXISTS gigantomoda_nexus 
CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE gigantomoda_nexus;

-- Tabuľka pre Facebook používateľov
CREATE TABLE IF NOT EXISTS facebook_users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id VARCHAR(50) UNIQUE NOT NULL COMMENT 'Facebook User ID',
    first_name VARCHAR(100) DEFAULT '' COMMENT 'Meno',
    last_name VARCHAR(100) DEFAULT '' COMMENT 'Priezvisko', 
    profile_pic TEXT COMMENT 'URL profilového obrázka',
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_user_id (user_id),
    INDEX idx_updated (last_updated)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Facebook používatelia - profily a info';

-- Tabuľka pre Facebook správy (Messenger)
CREATE TABLE IF NOT EXISTS facebook_messages (
    id INT PRIMARY KEY AUTO_INCREMENT,
    message_id VARCHAR(100) UNIQUE NOT NULL COMMENT 'Facebook Message ID',
    sender_id VARCHAR(50) NOT NULL COMMENT 'Odosielateľ (FB User ID)',
    recipient_id VARCHAR(50) NOT NULL COMMENT 'Príjemca (Page ID)',
    message_text TEXT DEFAULT '' COMMENT 'Text správy',
    timestamp BIGINT NOT NULL COMMENT 'Facebook timestamp',
    is_read BOOLEAN DEFAULT FALSE COMMENT 'Označené ako prečítané',
    replied_at TIMESTAMP NULL COMMENT 'Kedy bola odoslaná odpoveď',
    reply_text TEXT COMMENT 'Text odpovede',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_message_id (message_id),
    INDEX idx_sender_id (sender_id),
    INDEX idx_timestamp (timestamp),
    INDEX idx_is_read (is_read),
    INDEX idx_created_at (created_at),
    
    FOREIGN KEY (sender_id) REFERENCES facebook_users(user_id) 
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Facebook Messenger správy';

-- Tabuľka pre Facebook Feed eventy (posty, komentáre)
CREATE TABLE IF NOT EXISTS facebook_feed_events (
    id INT PRIMARY KEY AUTO_INCREMENT,
    event_type VARCHAR(50) NOT NULL COMMENT 'post, comment, reaction',
    post_id VARCHAR(100) NOT NULL COMMENT 'Facebook Post ID',
    parent_id VARCHAR(100) COMMENT 'Parent post ID (pre komentáre)',
    from_id VARCHAR(50) NOT NULL COMMENT 'Facebook User ID autora',
    from_name VARCHAR(200) DEFAULT '' COMMENT 'Meno autora',
    message TEXT DEFAULT '' COMMENT 'Obsah postu/komentára',
    created_time TIMESTAMP NULL COMMENT 'Čas vytvorenia na FB',
    verb VARCHAR(50) DEFAULT '' COMMENT 'add, edit, delete',
    processed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_event_type (event_type),
    INDEX idx_post_id (post_id),
    INDEX idx_from_id (from_id), 
    INDEX idx_created_time (created_time),
    INDEX idx_processed_at (processed_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Facebook Feed eventy - posty, komentáre, reakcie';

-- Tabuľka pre webhook logy (debugging)
CREATE TABLE IF NOT EXISTS webhook_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    event_type VARCHAR(50) NOT NULL COMMENT 'messaging, feed, other',
    payload_size INT DEFAULT 0 COMMENT 'Veľkosť payload v bytes',
    processed_count INT DEFAULT 0 COMMENT 'Počet spracovaných položiek',
    errors_count INT DEFAULT 0 COMMENT 'Počet chýb',
    processing_time_ms INT DEFAULT 0 COMMENT 'Čas spracovania v ms',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_event_type (event_type),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Webhook processing logs pre monitoring';

-- View pre nezodpovedané správy (pre NEXUS dashboard)
CREATE OR REPLACE VIEW unread_messages AS
SELECT 
    m.id,
    m.message_id,
    m.sender_id,
    u.first_name,
    u.last_name,
    u.profile_pic,
    m.message_text,
    m.timestamp,
    m.created_at
FROM facebook_messages m
LEFT JOIN facebook_users u ON m.sender_id = u.user_id
WHERE m.is_read = FALSE 
    AND m.replied_at IS NULL
ORDER BY m.created_at DESC;

-- View pre štatistiky (pre analytics)
CREATE OR REPLACE VIEW message_stats AS
SELECT 
    DATE(created_at) as date,
    COUNT(*) as total_messages,
    COUNT(CASE WHEN is_read = TRUE THEN 1 END) as read_messages,
    COUNT(CASE WHEN replied_at IS NOT NULL THEN 1 END) as replied_messages,
    COUNT(DISTINCT sender_id) as unique_senders
FROM facebook_messages
WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
GROUP BY DATE(created_at)
ORDER BY date DESC;

-- Vytvor používateľa pre NEXUS pripojenie (bezpečnosť)
CREATE USER IF NOT EXISTS 'nexus_app'@'localhost' IDENTIFIED BY 'bezpecne_heslo_2025';
CREATE USER IF NOT EXISTS 'nexus_app'@'%' IDENTIFIED BY 'bezpecne_heslo_2025';

-- Práva len na potrebné tabuľky
GRANT SELECT, INSERT, UPDATE ON gigantomoda_nexus.facebook_users TO 'nexus_app'@'localhost';
GRANT SELECT, INSERT, UPDATE ON gigantomoda_nexus.facebook_messages TO 'nexus_app'@'localhost';
GRANT SELECT ON gigantomoda_nexus.facebook_feed_events TO 'nexus_app'@'localhost';
GRANT SELECT ON gigantomoda_nexus.unread_messages TO 'nexus_app'@'localhost';
GRANT SELECT ON gigantomoda_nexus.message_stats TO 'nexus_app'@'localhost';

GRANT SELECT, INSERT, UPDATE ON gigantomoda_nexus.facebook_users TO 'nexus_app'@'%';
GRANT SELECT, INSERT, UPDATE ON gigantomoda_nexus.facebook_messages TO 'nexus_app'@'%';
GRANT SELECT ON gigantomoda_nexus.facebook_feed_events TO 'nexus_app'@'%';
GRANT SELECT ON gigantomoda_nexus.unread_messages TO 'nexus_app'@'%';  
GRANT SELECT ON gigantomoda_nexus.message_stats TO 'nexus_app'@'%';

FLUSH PRIVILEGES;

-- Test dáta (voliteľné - na overenie funkcionalite)
INSERT IGNORE INTO facebook_users (user_id, first_name, last_name) VALUES 
('test_user_123', 'Test', 'User'),
('demo_customer_456', 'Demo', 'Customer');

INSERT IGNORE INTO facebook_messages (message_id, sender_id, recipient_id, message_text, timestamp) VALUES
('test_msg_001', 'test_user_123', '103642906029873', 'Ahoj, máte dostupný tento produkt?', UNIX_TIMESTAMP()),
('test_msg_002', 'demo_customer_456', '103642906029873', 'Koľko stojí doprava?', UNIX_TIMESTAMP());

-- Zobraziť štatistiky
SELECT 'Databáza vytvorená úspešne!' as status;
SELECT COUNT(*) as total_users FROM facebook_users;
SELECT COUNT(*) as total_messages FROM facebook_messages;
SELECT COUNT(*) as unread_messages FROM unread_messages;