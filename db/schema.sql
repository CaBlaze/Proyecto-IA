-- Crea la base de datos y la tabla de puntuaciones
CREATE DATABASE IF NOT EXISTS space_invaders CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE space_invaders;

CREATE TABLE IF NOT EXISTS high_scores (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  score INT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;