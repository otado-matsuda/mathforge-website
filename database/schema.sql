-- MathForge Learning Lab — MySQL 8+
SET NAMES utf8mb4;
SET time_zone = '+00:00';

CREATE TABLE IF NOT EXISTS users (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
 display_name VARCHAR(70) NOT NULL,
 email VARCHAR(190) NOT NULL,
 password_hash VARCHAR(255) NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY (id), UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS questions (
 id INT UNSIGNED NOT NULL AUTO_INCREMENT,
 topic VARCHAR(80) NOT NULL,
 level ENUM('starter','intermediate','advanced') NOT NULL DEFAULT 'intermediate',
 prompt TEXT NOT NULL,
 options_json JSON NOT NULL,
 answer_key CHAR(1) NOT NULL,
 explanation TEXT NOT NULL,
 is_active TINYINT(1) NOT NULL DEFAULT 1,
 PRIMARY KEY (id), KEY idx_questions_active (is_active,id), KEY idx_questions_topic (topic)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS learning_attempts (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
 user_id BIGINT UNSIGNED NOT NULL,
 question_id INT UNSIGNED NOT NULL,
 selected_answer CHAR(1) NOT NULL,
 is_correct TINYINT(1) NOT NULL DEFAULT 0,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY (id), KEY idx_attempts_user_date (user_id,created_at), KEY idx_attempts_question (question_id),
 CONSTRAINT fk_attempts_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
 CONSTRAINT fk_attempts_question FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO questions (id,topic,level,prompt,options_json,answer_key,explanation) VALUES
(1,'Algebra','starter','If 3x - 5 = 16, what is x?','{"A":"5","B":"7","C":"9","D":"11"}','B','Add 5 to both sides: 3x = 21. Divide by 3 to get x = 7.'),
(2,'Functions','intermediate','For f(x) = x² - 4, what are the zeros of the function?','{"A":"-4 and 4","B":"0 and 4","C":"-2 and 2","D":"-2 only"}','C','Set x² - 4 = 0. Factor: (x - 2)(x + 2) = 0, so x = -2 or x = 2.'),
(3,'Geometry','starter','A triangle has base 10 cm and height 6 cm. What is its area?','{"A":"16 cm²","B":"30 cm²","C":"60 cm²","D":"80 cm²"}','B','Area = (base × height) / 2 = 30 cm².'),
(4,'Calculus','advanced','What is the derivative of f(x) = 4x³ - 2x?','{"A":"12x² - 2","B":"4x² - 2","C":"12x³ - 2","D":"x⁴ - x²"}','A','Apply the power rule: the derivative is 12x² - 2.'),
(5,'Algebra','intermediate','Which values solve x² - 5x + 6 = 0?','{"A":"1 and 6","B":"-2 and -3","C":"2 and 3","D":"0 and 5"}','C','Factor: (x - 2)(x - 3) = 0.'),
(6,'Functions','starter','If f(x) = 2x + 1, what is f(4)?','{"A":"7","B":"8","C":"9","D":"10"}','C','Substitute x = 4: f(4) = 2(4) + 1 = 9.'),
(7,'Geometry','intermediate','A circle has radius 3. What is its circumference?','{"A":"3π","B":"6π","C":"9π","D":"12π"}','B','Circumference = 2πr = 6π.'),
(8,'Calculus','intermediate','What is the slope of the tangent to y = x² at x = 3?','{"A":"3","B":"6","C":"9","D":"12"}','B','The derivative is 2x. At x = 3, the slope is 6.'),
(9,'Algebra','starter','Simplify: 2(3x + 4) - x.','{"A":"5x + 8","B":"6x + 8","C":"5x + 4","D":"7x + 8"}','A','Distribute: 6x + 8 - x = 5x + 8.'),
(10,'Functions','advanced','What is the domain of f(x) = 1/(x - 2)?','{"A":"All real numbers","B":"x > 2","C":"x < 2","D":"All real numbers except 2"}','D','The denominator cannot equal zero, so x ≠ 2.'),
(11,'Geometry','advanced','A right triangle has legs 5 and 12. What is its hypotenuse?','{"A":"11","B":"12","C":"13","D":"17"}','C','By the Pythagorean theorem, c² = 25 + 144 = 169, so c = 13.'),
(12,'Calculus','starter','What is the derivative of the constant function f(x) = 8?','{"A":"0","B":"1","C":"8","D":"x"}','A','The derivative of any constant is zero.')
ON DUPLICATE KEY UPDATE topic=VALUES(topic),level=VALUES(level),prompt=VALUES(prompt),options_json=VALUES(options_json),answer_key=VALUES(answer_key),explanation=VALUES(explanation),is_active=1;
