-- MathForge Learning Lab — MySQL 8+
SET NAMES utf8mb4;
SET time_zone = '+00:00';

CREATE TABLE IF NOT EXISTS users (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
 display_name VARCHAR(70) NOT NULL,
 email VARCHAR(190) NOT NULL,
 password_hash VARCHAR(255) NOT NULL,
 avatar_url VARCHAR(500) NULL,
 role ENUM('owner','admin','student') NOT NULL DEFAULT 'student',
 is_active TINYINT(1) NOT NULL DEFAULT 1,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY (id), UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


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

CREATE TABLE IF NOT EXISTS questions (
 id INT UNSIGNED NOT NULL AUTO_INCREMENT,
 topic VARCHAR(80) NOT NULL,
 level ENUM('starter','intermediate','advanced') NOT NULL DEFAULT 'intermediate',
 prompt TEXT NOT NULL,
 prompt_fa TEXT NULL,
 options_json JSON NOT NULL,
 options_fa JSON NULL,
 answer_key CHAR(1) NOT NULL,
 explanation TEXT NOT NULL,
 explanation_fa TEXT NULL,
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

INSERT INTO questions (id,topic,level,prompt,prompt_fa,options_json,options_fa,answer_key,explanation,explanation_fa) VALUES
(1,'Algebra','starter','If 3x - 5 = 16, what is x?','اگر ۳x - ۵ = ۱۶ باشد، مقدار x کدام است؟','{"A":"5","B":"7","C":"9","D":"11"}','{"A":"۵","B":"۷","C":"۹","D":"۱۱"}','B','Add 5 to both sides: 3x = 21. Divide by 3 to get x = 7.','ابتدا ۵ را به دو طرف اضافه می‌کنیم: ۳x = ۲۱. سپس دو طرف را بر ۳ تقسیم می‌کنیم؛ پس x = ۷ است.'),
(2,'Functions','intermediate','For f(x) = x² - 4, what are the zeros of the function?','ریشه‌های تابع f(x) = x² - ۴ کدام‌اند؟','{"A":"-4 and 4","B":"0 and 4","C":"-2 and 2","D":"-2 only"}','{"A":"۴ و ۴-","B":"۰ و ۴","C":"۲ و ۲-","D":"فقط ۲-"}','C','Set x² - 4 = 0. Factor: (x - 2)(x + 2) = 0, so x = -2 or x = 2.','تابع را صفر قرار می‌دهیم: x² - ۴ = ۰. با تجزیه داریم (x - ۲)(x + ۲) = ۰؛ بنابراین x برابر ۲ یا ۲- است.'),
(3,'Geometry','starter','A triangle has base 10 cm and height 6 cm. What is its area?','مساحت مثلثی با قاعدهٔ ۱۰ و ارتفاع ۶ سانتی‌متر چقدر است؟','{"A":"16 cm²","B":"30 cm²","C":"60 cm²","D":"80 cm²"}','{"A":"۱۶ سانتی‌متر مربع","B":"۳۰ سانتی‌متر مربع","C":"۶۰ سانتی‌متر مربع","D":"۸۰ سانتی‌متر مربع"}','B','Area = (base × height) / 2 = 30 cm².','مساحت مثلث برابر نصف حاصل‌ضرب قاعده در ارتفاع است: (۱۰ × ۶) ÷ ۲ = ۳۰ سانتی‌متر مربع.'),
(4,'Calculus','advanced','What is the derivative of f(x) = 4x³ - 2x?','مشتق تابع f(x) = ۴x³ - ۲x کدام است؟','{"A":"12x² - 2","B":"4x² - 2","C":"12x³ - 2","D":"x⁴ - x²"}','{"A":"۱۲x² - ۲","B":"۴x² - ۲","C":"۱۲x³ - ۲","D":"x⁴ - x²"}','A','Apply the power rule: the derivative is 12x² - 2.','با استفاده از قاعدهٔ توان، مشتق ۴x³ برابر ۱۲x² و مشتق ۲x برابر ۲- است؛ پس پاسخ ۱۲x² - ۲ خواهد بود.'),
(5,'Algebra','intermediate','Which values solve x² - 5x + 6 = 0?','کدام مقادیر معادلهٔ x² - ۵x + ۶ = ۰ را حل می‌کنند؟','{"A":"1 and 6","B":"-2 and -3","C":"2 and 3","D":"0 and 5"}','{"A":"۱ و ۶","B":"۲- و ۳-","C":"۲ و ۳","D":"۰ و ۵"}','C','Factor: (x - 2)(x - 3) = 0.','با تجزیه داریم (x - ۲)(x - ۳) = ۰؛ بنابراین ریشه‌ها ۲ و ۳ هستند.'),
(6,'Functions','starter','If f(x) = 2x + 1, what is f(4)?','اگر f(x) = ۲x + ۱ باشد، مقدار f(۴) چیست؟','{"A":"7","B":"8","C":"9","D":"10"}','{"A":"۷","B":"۸","C":"۹","D":"۱۰"}','C','Substitute x = 4: f(4) = 2(4) + 1 = 9.','به‌جای x عدد ۴ قرار می‌دهیم: f(۴) = ۲×۴ + ۱ = ۹.'),
(7,'Geometry','intermediate','A circle has radius 3. What is its circumference?','محیط دایره‌ای با شعاع ۳ واحد چقدر است؟','{"A":"3π","B":"6π","C":"9π","D":"12π"}','{"A":"۳π","B":"۶π","C":"۹π","D":"۱۲π"}','B','Circumference = 2πr = 6π.','محیط دایره از رابطهٔ ۲πr به دست می‌آید؛ بنابراین محیط برابر ۶π است.'),
(8,'Calculus','intermediate','What is the slope of the tangent to y = x² at x = 3?','شیب خط مماس بر نمودار y = x² در x = ۳ چقدر است؟','{"A":"3","B":"6","C":"9","D":"12"}','{"A":"۳","B":"۶","C":"۹","D":"۱۲"}','B','The derivative is 2x. At x = 3, the slope is 6.','مشتق تابع ۲x است. با قرار دادن x = ۳، شیب مماس برابر ۶ می‌شود.'),
(9,'Algebra','starter','Simplify: 2(3x + 4) - x.','عبارت ۲(۳x + ۴) - x را ساده کنید.','{"A":"5x + 8","B":"6x + 8","C":"5x + 4","D":"7x + 8"}','{"A":"۵x + ۸","B":"۶x + ۸","C":"۵x + ۴","D":"۷x + ۸"}','A','Distribute: 6x + 8 - x = 5x + 8.','عدد ۲ را در پرانتز پخش می‌کنیم: ۶x + ۸ - x؛ پس عبارت برابر ۵x + ۸ است.'),
(10,'Functions','advanced','What is the domain of f(x) = 1/(x - 2)?','دامنهٔ تابع f(x) = ۱/(x - ۲) کدام است؟','{"A":"All real numbers","B":"x > 2","C":"x < 2","D":"All real numbers except 2"}','{"A":"تمام اعداد حقیقی","B":"x > ۲","C":"x < ۲","D":"تمام اعداد حقیقی به‌جز ۲"}','D','The denominator cannot equal zero, so x ≠ 2.','مخرج کسر نباید صفر شود؛ بنابراین x نمی‌تواند برابر ۲ باشد.'),
(11,'Geometry','advanced','A right triangle has legs 5 and 12. What is its hypotenuse?','وتر مثلث قائم‌الزاویه‌ای با ضلع‌های قائم ۵ و ۱۲ چقدر است؟','{"A":"11","B":"12","C":"13","D":"17"}','{"A":"۱۱","B":"۱۲","C":"۱۳","D":"۱۷"}','C','By the Pythagorean theorem, c² = 25 + 144 = 169, so c = 13.','طبق قضیهٔ فیثاغورس، مربع وتر برابر ۵² + ۱۲² = ۱۶۹ است؛ بنابراین وتر ۱۳ خواهد بود.'),
(12,'Calculus','starter','What is the derivative of the constant function f(x) = 8?','مشتق تابع ثابت f(x) = ۸ چیست؟','{"A":"0","B":"1","C":"8","D":"x"}','{"A":"۰","B":"۱","C":"۸","D":"x"}','A','The derivative of any constant is zero.','مشتق هر تابع ثابت برابر صفر است.')
ON DUPLICATE KEY UPDATE topic=VALUES(topic),level=VALUES(level),prompt=VALUES(prompt),prompt_fa=VALUES(prompt_fa),options_json=VALUES(options_json),options_fa=VALUES(options_fa),answer_key=VALUES(answer_key),explanation=VALUES(explanation),explanation_fa=VALUES(explanation_fa),is_active=1;

-- Initial owner account. Change this password immediately after first sign-in.
INSERT INTO users (display_name,email,password_hash,role,is_active)
VALUES ('MathForge Owner','owner@mathforge.local','$2y$12$M4PXLKmn0H6eMFt/Ovlt8OWnWbFbi8V5e9tHiZhoUaAFEtJPl5R/2','owner',1)
ON DUPLICATE KEY UPDATE role='owner',is_active=1;
