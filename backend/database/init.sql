-- Initialize DormSmart Database
-- This script ensures the database is properly created and initialized

-- Create database if not exists
CREATE DATABASE IF NOT EXISTS `dormsmart` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `dormsmart`;

-- Source the main schema
SOURCE schema.sql;
