-- Run once on an existing MathForge database. Do not run repeatedly.
ALTER TABLE users
  ADD COLUMN role ENUM('owner','admin','student') NOT NULL DEFAULT 'student',
  ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;


CREATE TABLE IF NOT EXISTS articles (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
 slug VARCHAR(150) NOT NULL,
 title VARCHAR(180) NOT NULL,
 summary VARCHAR(500) NOT NULL DEFAULT '',
 content MEDIUMTEXT NOT NULL,
 language ENUM('fa','en') NOT NULL DEFAULT 'fa',
 status ENUM('draft','published') NOT NULL DEFAULT 'draft',
 created_by BIGINT UNSIGNED NULL,
 published_at TIMESTAMP NULL DEFAULT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 PRIMARY KEY (id), UNIQUE KEY uq_articles_slug (slug), KEY idx_articles_status (status,published_at),
 CONSTRAINT fk_articles_author FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


INSERT INTO users (display_name,email,password_hash,role,is_active)
VALUES ('MathForge Owner','owner@mathforge.local','$2y$12$M4PXLKmn0H6eMFt/Ovlt8OWnWbFbi8V5e9tHiZhoUaAFEtJPl5R/2','owner',1)
ON DUPLICATE KEY UPDATE role='owner',is_active=1;
