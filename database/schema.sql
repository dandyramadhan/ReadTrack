-- Active: 1766825860868@@127.0.0.1@3306@readtrack_db
CREATE DATABASE IF NOT EXISTS readtrack_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE readtrack_db;

CREATE TABLE users (
    id_pengguna INT AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE buku (
    id_buku INT AUTO_INCREMENT PRIMARY KEY,
    id_pengguna INT NOT NULL,
    judul VARCHAR(150) NOT NULL,
    penulis VARCHAR(100) NOT NULL,
    kategori VARCHAR(50) NOT NULL,
    jumlah_halaman INT NOT NULL,
    cover_buku VARCHAR(255) NULL,
    cover_theme VARCHAR(20) NOT NULL DEFAULT 'blue',
    status ENUM('Belum Dibaca','Sedang Dibaca','Selesai Dibaca') NOT NULL DEFAULT 'Belum Dibaca',
    terakhir_dibaca DATETIME NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_buku_user FOREIGN KEY (id_pengguna) REFERENCES users(id_pengguna) ON DELETE CASCADE
);

CREATE TABLE progress_membaca (
    id_progress INT AUTO_INCREMENT PRIMARY KEY,
    id_buku INT NOT NULL UNIQUE,
    halaman_terakhir INT NOT NULL DEFAULT 0,
    persentase DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    tanggal_mulai DATE NULL,
    tanggal_selesai DATE NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_progress_buku FOREIGN KEY (id_buku) REFERENCES buku(id_buku) ON DELETE CASCADE
);