-- DormSmart Database Schema
-- All tables created with proper constraints and indexes for production use

-- Classes table (for managing all classes/programs)
CREATE TABLE IF NOT EXISTS classes (
    id VARCHAR(36) PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    capacity INT DEFAULT 100,
    cycle VARCHAR(100),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_code (code),
    KEY idx_name (name),
    KEY idx_cycle (cycle),
    KEY idx_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Class Cycles table (for managing class/program groups)
CREATE TABLE IF NOT EXISTS class_cycles (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_cycle_name (name),
    KEY idx_cycle_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Specializations table (for managing specializations within a class cycle)
CREATE TABLE IF NOT EXISTS specializations (
    id VARCHAR(36) PRIMARY KEY,
    cycle_id VARCHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    years INT NOT NULL DEFAULT 3,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (cycle_id) REFERENCES class_cycles(id) ON DELETE CASCADE,
    KEY idx_spec_cycle (cycle_id),
    KEY idx_spec_name (name),
    KEY idx_spec_active (is_active),
    UNIQUE KEY unique_cycle_spec (cycle_id, name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    whatsapp_number VARCHAR(20),
    filiere VARCHAR(255),
    role ENUM('admin', 'student') NOT NULL DEFAULT 'student',
    status ENUM('active', 'inactive', 'rejected') NOT NULL DEFAULT 'active',
    validation_status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
    specialization_id VARCHAR(36),
    student_number VARCHAR(50) UNIQUE,
    dorm_id VARCHAR(36),
    room_number VARCHAR(50),
    photo_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (specialization_id) REFERENCES specializations(id) ON DELETE SET NULL,
    KEY idx_email (email),
    KEY idx_role (role),
    KEY idx_status (status),
    KEY idx_validation_status (validation_status),
    KEY idx_filiere (filiere),
    KEY idx_dorm_room (dorm_id, room_number),
    KEY idx_created (created_at),
    KEY idx_status_role (status, role),
    KEY idx_validation_role (validation_status, role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dorms table
CREATE TABLE IF NOT EXISTS dorms (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    number_of_rooms INT NOT NULL DEFAULT 0,
    satisfaction_rate INT DEFAULT 0,
    maintenance_score INT DEFAULT 0,
    image_url TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_dorm_name (name),
    KEY idx_dorm_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Maintenance Requests table
CREATE TABLE IF NOT EXISTS maintenance_requests (
    id VARCHAR(36) PRIMARY KEY,
    student_id VARCHAR(36) NOT NULL,
    dorm_name VARCHAR(255) NOT NULL,
    room_number VARCHAR(50) NOT NULL,
    description TEXT NOT NULL,
    status ENUM('submitted', 'in-progress', 'completed') DEFAULT 'submitted',
    priority ENUM('low', 'medium', 'high') DEFAULT 'medium',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    KEY idx_student_id (student_id),
    KEY idx_status (status),
    KEY idx_priority (priority),
    KEY idx_created (created_at),
    KEY idx_status_created (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    type VARCHAR(100) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    href VARCHAR(255),
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    KEY idx_user_id (user_id),
    KEY idx_is_read (is_read),
    KEY idx_created (created_at),
    KEY idx_user_read (user_id, is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Roommate Groups table
CREATE TABLE IF NOT EXISTS roommate_groups (
    id VARCHAR(36) PRIMARY KEY,
    dorm_id VARCHAR(36) NOT NULL,
    room_number VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (dorm_id) REFERENCES dorms(id) ON DELETE CASCADE,
    KEY idx_dorm_id (dorm_id),
    KEY idx_room (room_number),
    UNIQUE KEY unique_dorm_room (dorm_id, room_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Roommate Group Members junction table
CREATE TABLE IF NOT EXISTS roommate_group_members (
    group_id VARCHAR(36),
    user_id VARCHAR(36),
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (group_id, user_id),
    FOREIGN KEY (group_id) REFERENCES roommate_groups(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    KEY idx_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bills table
CREATE TABLE IF NOT EXISTS bills (
    id VARCHAR(36) PRIMARY KEY,
    group_id VARCHAR(36) NOT NULL,
    title VARCHAR(255) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    payer_id VARCHAR(36) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (group_id) REFERENCES roommate_groups(id) ON DELETE CASCADE,
    FOREIGN KEY (payer_id) REFERENCES users(id) ON DELETE CASCADE,
    KEY idx_group_id (group_id),
    KEY idx_payer_id (payer_id),
    KEY idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bill Participants table
CREATE TABLE IF NOT EXISTS bill_participants (
    id VARCHAR(36) PRIMARY KEY,
    bill_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    is_paid BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    KEY idx_bill_id (bill_id),
    KEY idx_user_id (user_id),
    KEY idx_is_paid (is_paid),
    UNIQUE KEY unique_bill_user (bill_id, user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Events table
CREATE TABLE IF NOT EXISTS events (
    id VARCHAR(36) PRIMARY KEY,
    group_id VARCHAR(36) NOT NULL,
    title VARCHAR(255) NOT NULL,
    date DATETIME NOT NULL,
    created_by VARCHAR(36) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (group_id) REFERENCES roommate_groups(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
    KEY idx_group_id (group_id),
    KEY idx_date (date),
    KEY idx_created_by (created_by)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Grocery Items table
CREATE TABLE IF NOT EXISTS grocery_items (
    id VARCHAR(36) PRIMARY KEY,
    group_id VARCHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    is_bought BOOLEAN DEFAULT FALSE,
    buyer_id VARCHAR(36),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (group_id) REFERENCES roommate_groups(id) ON DELETE CASCADE,
    FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE SET NULL,
    KEY idx_group_id (group_id),
    KEY idx_is_bought (is_bought),
    KEY idx_buyer_id (buyer_id),
    KEY idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO classes (id, code, name, description, capacity, cycle) VALUES
('class_prep1', 'PREP-1', '1ère Année Préparatoire', 'Première année de préparation', 100, 'Cycle 1: Classes Préparatoires'),
('class_prep2', 'PREP-2', '2ème Année Préparatoire', 'Deuxième année de préparation', 100, 'Cycle 1: Classes Préparatoires'),
('class_l2m', 'L2M', 'Licence en Maintenance Médicale (L2M)', 'Formation de niveau bac+3', 80, 'Cycle 2: Licence'),
('class_lgilh', 'LGILH', 'Licence en Génie Industriel et Logistique Hospitalière (LGILH)', 'Formation de niveau bac+3', 80, 'Cycle 2: Licence'),
('class_lides', 'LIDe-S', 'Licence en Informatique Décisionnelle et e-Santé (LIDe-S)', 'Formation de niveau bac+3', 80, 'Cycle 2: Licence'),
('class_lsg', 'LSG', 'Licence en Sciences de Gestion (LSG)', 'Formation de niveau bac+3', 80, 'Cycle 2: Licence'),
('class_ltech', 'LTech-Labo', 'Licence en Techniques de Laboratoires de Biologie Médicale (LTech-Labo)', 'Formation de niveau bac+3', 80, 'Cycle 2: Licence'),
('class_lip', 'LIP', 'Licence Infirmier Polyvalent (LIP)', 'Formation de niveau bac+3', 80, 'Cycle 2: Licence'),
('class_liar', 'LIAR', 'Licence Infirmier en Anesthésie et Réanimation (LIAR)', 'Formation de niveau bac+3', 80, 'Cycle 2: Licence'),
('class_l2ibo', 'L2IBO', 'Licence Infirmier en Instrumentalisation de Bloc Opératoire (L2IBO)', 'Formation de niveau bac+3', 80, 'Cycle 2: Licence'),
('class_lmms', 'LMMS', 'Licence en Management et Marketing Digital du Sport et Santé', 'Formation de niveau bac+3', 80, 'Cycle 2: Licence'),
('class_liedm', 'LIEDM', 'Licence en Ingénierie et fabrication des dispositifs médicaux', 'Formation de niveau bac+3', 80, 'Cycle 2: Licence'),
('class_mdmar', 'MDMAR', 'Master en dispositifs médicaux et affaires réglementaires', 'Formation de niveau bac+5', 60, 'Cycle 3: Master'),
('class_mmgb', 'MMGB', 'Master en Maintenance et Génie biomédical', 'Formation de niveau bac+5', 60, 'Cycle 3: Master'),
('class_memt', 'MEMT', 'Master en entreprenariat et Management Technologique', 'Formation de niveau bac+5', 60, 'Cycle 3: Master'),
('class_gb', 'GB', 'Génie Biomédical', 'Formation d\'ingénieur spécialisé', 70, 'Cycle 4: Ingénieur'),
('class_gdias', 'GDIAS', 'Génie digital et intelligence Artificielle en santé', 'Formation d\'ingénieur spécialisé', 70, 'Cycle 4: Ingénieur'),
('class_ib', 'IB', 'Ingénierie Biotechnologie', 'Formation d\'ingénieur spécialisé', 70, 'Cycle 4: Ingénieur')
ON DUPLICATE KEY UPDATE cycle=VALUES(cycle);
