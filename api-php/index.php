<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, private');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');

function cookie_is_secure(): bool {
  return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https';
}
function jwt_secret(): string {
  static $secret = null;
  if (is_string($secret)) return $secret;
  $config = [];
  $file = __DIR__ . '/config.php';
  if (is_file($file)) { $loaded = require $file; if (is_array($loaded)) $config = $loaded; }
  $configured = trim((string)($config['jwt']['secret'] ?? ''));
  $secret = ($configured !== '' && !str_contains($configured, 'REPLACE_WITH'))
    ? $configured
    : (string)(getenv('MATHFORGE_JWT_SECRET') ?: '');
  return trim($secret);
}
function b64url_encode(string $value): string {
  return rtrim(strtr(base64_encode($value), '+/', '-_'), '=');
}
function b64url_decode(string $value): string|false {
  if ($value === '' || !preg_match('/^[A-Za-z0-9_-]+$/', $value)) return false;
  $decoded = base64_decode(strtr($value, '-_', '+/') . str_repeat('=', (4 - strlen($value) % 4) % 4), true);
  return $decoded === false ? false : $decoded;
}
function jwt_encode(array $claims): string {
  $secret = jwt_secret();
  if (strlen($secret) < 64 || str_contains($secret, 'REPLACE_WITH')) {
    respond(503, ['error'=>'JWT is not configured. Set MATHFORGE_JWT_SECRET to a private random value of at least 64 characters.']);
  }
  $header = b64url_encode(json_encode(['alg'=>'HS256','typ'=>'JWT'], JSON_UNESCAPED_SLASHES));
  $payload = b64url_encode(json_encode($claims, JSON_UNESCAPED_SLASHES));
  $input = $header . '.' . $payload;
  return $input . '.' . b64url_encode(hash_hmac('sha256', $input, jwt_secret(), true));
}
function jwt_decode(string $token, bool $allowExpired = false): ?array {
  if (strlen(jwt_secret()) < 64) return null;
  $parts = explode('.', $token);
  if (count($parts) !== 3) return null;
  [$encodedHeader, $encodedPayload, $encodedSignature] = $parts;
  $headerJson = b64url_decode($encodedHeader);
  $payloadJson = b64url_decode($encodedPayload);
  $signature = b64url_decode($encodedSignature);
  if ($headerJson === false || $payloadJson === false || $signature === false) return null;
  $header = json_decode($headerJson, true);
  $claims = json_decode($payloadJson, true);
  if (!is_array($header) || ($header['alg'] ?? '') !== 'HS256' || ($header['typ'] ?? '') !== 'JWT' || !is_array($claims)) return null;
  $input = $encodedHeader . '.' . $encodedPayload;
  $expected = hash_hmac('sha256', $input, jwt_secret(), true);
  if (!hash_equals($expected, $signature)) return null;
  $now = time();
  if (($claims['iss'] ?? '') !== 'https://mathforge.hexora.ir' || ($claims['aud'] ?? '') !== 'mathforge-web') return null;
  if (!isset($claims['sub'], $claims['iat'], $claims['exp']) || !is_numeric($claims['sub']) || (int)$claims['sub'] < 1) return null;
  if ((int)$claims['iat'] > $now + 60 || (isset($claims['nbf']) && (int)$claims['nbf'] > $now + 60)) return null;
  if (!$allowExpired && (int)$claims['exp'] <= $now) return null;
  if ((int)$claims['exp'] <= (int)$claims['iat']) return null;
  return $claims;
}
function set_auth_cookie(string $name, string $value, int $expires): void {
  $options = [
    'expires'=>$expires, 'path'=>'/', 'secure'=>cookie_is_secure(),
    'httponly'=>true, 'samesite'=>'Lax'
  ];
  if (!headers_sent()) {
    setcookie($name, $value, $options);
  }
  // PHP does not update $_COOKIE after setcookie(). Mirror the newly issued
  // value for the remainder of this request so current_user() can resolve it.
  if ($expires > time() && $value !== '') {
    $_COOKIE[$name] = $value;
  } else {
    unset($_COOKIE[$name]);
  }
}
function clear_auth_cookies(): void {
  foreach (['mathforge_access','mathforge_refresh'] as $name) {
    set_auth_cookie($name, '', time() - 3600);
  }
}
function create_access_token(int $userId, string $sessionHash): string {
  $q=db()->prepare('SELECT password_hash FROM users WHERE id=? AND is_active=1');
  $q->execute([$userId]);
  $passwordHash=$q->fetchColumn();
  if (!$passwordHash) respond(401, ['error'=>'Your account is no longer available. Please sign in again.']);
  $now = time();
  return jwt_encode(['iss'=>'https://mathforge.hexora.ir','aud'=>'mathforge-web','sub'=>$userId,'typ'=>'access','sid'=>$sessionHash,'pwd'=>hash('sha256',(string)$passwordHash),'iat'=>$now,'nbf'=>$now,'exp'=>$now+900]);
}
function create_refresh_token(int $userId, string $jti, int $expires): string {
  $now = time();
  return jwt_encode(['iss'=>'https://mathforge.hexora.ir','aud'=>'mathforge-web','sub'=>$userId,'typ'=>'refresh','jti'=>$jti,'iat'=>$now,'nbf'=>$now,'exp'=>$expires]);
}
function issue_auth_tokens(int $userId, bool $remember = true): void {
  $secret=jwt_secret();
  if (strlen($secret)<64 || str_contains($secret,'REPLACE_WITH')) {
    respond(503, ['error'=>'JWT is not configured. Set MATHFORGE_JWT_SECRET to a private random value of at least 64 characters.']);
  }
  $pdo = db();
  // Keep the revocation table bounded without touching user or learning data.
  $pdo->exec("DELETE FROM auth_refresh_tokens WHERE expires_at<UTC_TIMESTAMP() OR revoked_at<DATE_SUB(UTC_TIMESTAMP(), INTERVAL 30 DAY)");
  $ttl = $remember ? 2592000 : 43200;
  $expires = time() + $ttl;
  $jti = bin2hex(random_bytes(32));
  $q = $pdo->prepare('INSERT INTO auth_refresh_tokens (user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, UTC_TIMESTAMP())');
  $sessionHash = hash('sha256', $jti);
  $q->execute([$userId, $sessionHash, gmdate('Y-m-d H:i:s', $expires)]);
  set_auth_cookie('mathforge_access', create_access_token($userId, $sessionHash), time() + 900);
  set_auth_cookie('mathforge_refresh', create_refresh_token($userId, $jti, $expires), $expires);
}
function revoke_user_tokens(int $userId): void {
  $q = db()->prepare('UPDATE auth_refresh_tokens SET revoked_at=UTC_TIMESTAMP() WHERE user_id=? AND revoked_at IS NULL');
  $q->execute([$userId]);
}
function find_auth_user(int $userId): ?array {
  try {
    $q = db()->prepare('SELECT id, display_name, email, role, is_active, created_at, avatar_url, password_hash FROM users WHERE id = ?');
    $q->execute([$userId]);
  } catch (Throwable $e) {
    $q = db()->prepare('SELECT id, display_name, email, role, is_active, created_at, password_hash FROM users WHERE id = ?');
    $q->execute([$userId]);
  }
  $user = $q->fetch();
  if ($user && !array_key_exists('avatar_url', $user)) $user['avatar_url'] = null;
  return $user ?: null;
}
function auth_session_is_active(int $userId, string $sessionHash): bool {
  if (!preg_match('/^[a-f0-9]{64}$/', $sessionHash)) return false;
  $q = db()->prepare('SELECT id FROM auth_refresh_tokens WHERE user_id=? AND token_hash=? AND revoked_at IS NULL AND expires_at>UTC_TIMESTAMP() LIMIT 1');
  $q->execute([$userId, $sessionHash]);
  return (bool)$q->fetchColumn();
}
function refresh_access_from_cookie(): ?int {
  $token = (string)($_COOKIE['mathforge_refresh'] ?? '');
  if ($token === '') return null;
  $claims = jwt_decode($token);
  if (!$claims || ($claims['typ'] ?? '') !== 'refresh' || !isset($claims['jti']) || !preg_match('/^[a-f0-9]{64}$/', (string)$claims['jti'])) return null;
  $userId = (int)$claims['sub'];
  $sessionHash = hash('sha256', (string)$claims['jti']);
  // Refresh tokens stay stable for their lifetime. Rotating on every request
  // makes parallel auth-me/dashboard calls invalidate one another.
  $q = db()->prepare('SELECT id FROM auth_refresh_tokens WHERE user_id=? AND token_hash=? AND revoked_at IS NULL AND expires_at>UTC_TIMESTAMP() LIMIT 1');
  $q->execute([$userId, $sessionHash]);
  $sessionId = $q->fetchColumn();
  if (!$sessionId) return null;
  $touch = db()->prepare('UPDATE auth_refresh_tokens SET last_used_at=UTC_TIMESTAMP() WHERE id=? AND revoked_at IS NULL AND expires_at>UTC_TIMESTAMP()');
  $touch->execute([(int)$sessionId]);
  set_auth_cookie('mathforge_access', create_access_token($userId, $sessionHash), time() + 900);
  return $userId;
}
function current_user(): ?array {
  $claims = jwt_decode((string)($_COOKIE['mathforge_access'] ?? ''));
  $userId = null;
  if ($claims && ($claims['typ'] ?? '') === 'access') {
    $candidateId = (int)$claims['sub'];
    $sessionHash = (string)($claims['sid'] ?? '');
    if (auth_session_is_active($candidateId, $sessionHash)) $userId = $candidateId;
  }
  if (!$userId) {
    $claims = null;
    $userId = refresh_access_from_cookie();
  }
  if (!$userId) return null;
  $user = find_auth_user($userId);
  if (!$user || !(int)($user['is_active'] ?? 0)) {
    revoke_user_tokens($userId);
    clear_auth_cookies();
    return null;
  }
  if ($claims && ($claims['typ'] ?? '') === 'access') {
    $fingerprint=hash('sha256',(string)($user['password_hash']??''));
    if (!isset($claims['pwd']) || !hash_equals($fingerprint,(string)$claims['pwd'])) {
      revoke_user_tokens($userId);
      clear_auth_cookies();
      return null;
    }
  }
  unset($user['password_hash']);
  return $user;
}


function respond(int $status, array $data): never {
  http_response_code($status);
  echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}
function request_data(): array {
  $raw = file_get_contents('php://input');
  if ($raw === false || strlen($raw) > 16384) respond(413, ['error'=>'Request is too large.']);
  $data = json_decode($raw ?: '{}', true);
  if (!is_array($data)) respond(400, ['error'=>'Invalid JSON request.']);
  return $data;
}
function db(): PDO {
  static $pdo = null;
  if ($pdo instanceof PDO) return $pdo;
  $config = [];
  $file = __DIR__ . '/config.php';
  if (is_file($file)) { $loaded = require $file; if (is_array($loaded)) $config = $loaded; }
  $v = $config['db'] ?? [];
  $host = (string)($v['host'] ?? getenv('MATHFORGE_DB_HOST') ?: '');
  $port = (int)($v['port'] ?? getenv('MATHFORGE_DB_PORT') ?: 3306);
  $name = (string)($v['name'] ?? getenv('MATHFORGE_DB_NAME') ?: '');
  $user = (string)($v['user'] ?? getenv('MATHFORGE_DB_USER') ?: '');
  $pass = (string)($v['password'] ?? getenv('MATHFORGE_DB_PASSWORD') ?: '');
  if (!$host || !$name || !$user || !$pass || $name === 'YOUR_DATABASE_NAME') respond(503, ['error'=>'The Learning Lab database is not configured yet.']);
  try {
    $pdo = new PDO("mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4", $user, $pass, [
      PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,
      PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,
      PDO::ATTR_EMULATE_PREPARES=>false,
    ]);
    // Keep MySQL timestamps and UTC_DATE() comparisons consistent across hosts.
    $pdo->exec("SET time_zone = '+00:00'");
  } catch (Throwable $e) {
    error_log('MathForge DB connection failed: '.$e->getMessage());
    respond(503, ['error'=>'Could not connect to the Learning Lab database. Check hosting database settings.']);
  }
  try {
    $column=$pdo->query("SHOW COLUMNS FROM users LIKE 'avatar_url'")->fetch();
    if (!$column) $pdo->exec('ALTER TABLE users ADD COLUMN avatar_url VARCHAR(500) NULL');
  } catch (Throwable $e) {
    error_log('MathForge profile column migration: '.$e->getMessage());
  }
  // Refresh-token records are revocable JWT metadata, not PHP sessions.
  $pdo->exec("CREATE TABLE IF NOT EXISTS auth_refresh_tokens (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at DATETIME NOT NULL,
    last_used_at DATETIME NULL,
    revoked_at DATETIME NULL,
    UNIQUE KEY uq_auth_refresh_token_hash (token_hash),
    KEY idx_auth_refresh_user (user_id, revoked_at),
    KEY idx_auth_refresh_expiry (expires_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  return $pdo;
}
function require_admin(): array {
  $user = require_user();
  if (!in_array($user['role'] ?? 'student', ['owner','admin'], true) || !(int)($user['is_active'] ?? 1)) respond(403, ['error'=>'Administrator access is required.']);
  return $user;
}
function require_user(): array {
  $user = current_user();
  if (!$user) respond(401, ['error'=>'Please sign in to use your Learning Lab.']);
  return $user;
}
function public_question(array $q, string $lang): array {
  $prompt = $lang === 'fa' && !empty($q['prompt_fa']) ? $q['prompt_fa'] : $q['prompt'];
  $optionsJson = $lang === 'fa' && !empty($q['options_fa']) ? $q['options_fa'] : $q['options_json'];
  return ['id'=>(int)$q['id'],'topic'=>$q['topic'],'level'=>$q['level'],'prompt'=>$prompt,'options'=>json_decode($optionsJson,true) ?: []];
}

function seeded_number(string $seed, int $min, int $max): int {
  $span=$max-$min+1;
  return $min + (hexdec(substr(hash('sha256',$seed),0,7)) % $span);
}
function daily_question_row(PDO $pdo, array $item): array {
  // A MySQL advisory lock prevents two first-time dashboard requests from
  // inserting the same generated question concurrently; no schema change needed.
  $lockName = hash('sha256', 'mathforge-daily-question:' . $item['prompt']);
  $lock = $pdo->prepare('SELECT GET_LOCK(?, 5)');
  $lock->execute([$lockName]);
  if ((int)$lock->fetchColumn() !== 1) {
    throw new RuntimeException('Could not acquire the daily-question creation lock.');
  }
  try {
    $find=$pdo->prepare('SELECT * FROM questions WHERE prompt=? LIMIT 1');
    $find->execute([$item['prompt']]);
    $row=$find->fetch();
    if (!$row) {
      $insert=$pdo->prepare('INSERT INTO questions (topic,level,prompt,prompt_fa,options_json,options_fa,answer_key,explanation,explanation_fa,is_active) VALUES (?,?,?,?,?,?,?,?,?,1)');
      $insert->execute([$item['topic'],$item['level'],$item['prompt'],$item['prompt_fa'],json_encode($item['options'],JSON_UNESCAPED_UNICODE),json_encode($item['options_fa'],JSON_UNESCAPED_UNICODE),$item['answer_key'],$item['explanation'],$item['explanation_fa']]);
      $id=(int)$pdo->lastInsertId();
      $find=$pdo->prepare('SELECT * FROM questions WHERE id=?'); $find->execute([$id]); $row=$find->fetch();
    }
    if (!$row) throw new RuntimeException('Generated daily question could not be loaded.');
    return $row;
  } finally {
    $release=$pdo->prepare('SELECT RELEASE_LOCK(?)');
    $release->execute([$lockName]);
  }
}
function build_daily_questions(PDO $pdo, string $lang): array {
  $day=gmdate('Y-m-d');
  $seed=hash('sha256','mathforge-daily-'.$day);
  $x=seeded_number($seed.'a',2,9); $a=seeded_number($seed.'b',2,5); $b=seeded_number($seed.'c',1,9); $c=$a*$x+$b;
  $m=seeded_number($seed.'d',2,6); $offset=seeded_number($seed.'e',1,8); $input=seeded_number($seed.'f',2,7); $fx=$m*$input+$offset;
  $base=2*seeded_number($seed.'g',3,8); $height=2*seeded_number($seed.'h',2,7); $area=(int)($base*$height/2);
  $coef=seeded_number($seed.'i',2,5); $linear=seeded_number($seed.'j',1,8); $at=seeded_number($seed.'k',2,6); $derivative=2*$coef*$at+$linear;
  $first=seeded_number($seed.'l',1,6); $difference=seeded_number($seed.'m',2,5); $term=seeded_number($seed.'n',5,9); $sequence=$first+($term-1)*$difference;
  $specs=[
    ['Algebra','starter',"Solve for x: {$a}x + {$b} = {$c}.","معادلهٔ {$a}x + {$b} = {$c} را حل کنید.",$x,[$x+1,$x-1,$x+2],"Subtract {$b}, then divide by {$a}.","ابتدا {$b} را کم و سپس دو طرف را بر {$a} تقسیم می‌کنیم."],
    ['Functions','intermediate',"If f(x) = {$m}x + {$offset}, what is f({$input})?","اگر f(x) = {$m}x + {$offset} باشد، مقدار f({$input}) چیست؟",$fx,[$fx+1,$fx-1,$m*$input-$offset],"Substitute {$input}: {$m} × {$input} + {$offset} = {$fx}.","به‌جای x عدد {$input} قرار می‌دهیم؛ پاسخ {$fx} است."],
    ['Geometry','starter',"Find the area of a triangle with base {$base} and height {$height}.","مساحت مثلثی با قاعدهٔ {$base} و ارتفاع {$height} را بیابید.",$area,[$base*$height,$area+$base,$area+$height],"Area = (base × height) ÷ 2 = {$area}.","مساحت مثلث برابر نصف حاصل‌ضرب قاعده در ارتفاع است؛ پاسخ {$area} است."],
    ['Calculus','advanced',"For f(x) = {$coef}x² + {$linear}x, find f'({$at}).","اگر f(x) = {$coef}x² + {$linear}x باشد، مقدار مشتق در x={$at} را بیابید.",$derivative,[$coef*$at+$linear,$derivative+2,$derivative-2],"Differentiate to get 2({$coef})x + {$linear}; at x={$at}, the value is {$derivative}.","مشتق برابر ۲×{$coef}×x + {$linear} است؛ با قرار دادن x={$at}، پاسخ {$derivative} می‌شود."],
    ['Sequences','intermediate',"An arithmetic sequence starts at {$first} with common difference {$difference}. Find term {$term}.","دنباله‌ای حسابی با جملهٔ اول {$first} و اختلاف مشترک {$difference} داریم. جملهٔ {$term}ام را بیابید.",$sequence,[$sequence+$difference,$sequence-$difference,$first+$term*$difference],"Use aₙ = a₁ + (n−1)d = {$first} + ({$term}−1)×{$difference} = {$sequence}.","از رابطهٔ جملهٔ عمومی دنبالهٔ حسابی استفاده می‌کنیم؛ پاسخ {$sequence} است."],
  ];
  $rows=[];
  foreach($specs as $index=>$spec){
    [$topic,$level,$prompt,$promptFa,$answer,$wrong,$explanation,$explanationFa]=$spec;
    $values=array_values(array_unique(array_map('strval',[$answer,...$wrong])));
    $candidate=$answer+3;
    while(count($values)<4){$v=(string)$candidate++;if(!in_array($v,$values,true))$values[]=$v;}
    usort($values,static fn($left,$right)=>strcmp(hash('sha256',$day.'-'.$index.'-'.$left),hash('sha256',$day.'-'.$index.'-'.$right)));
    $keys=['A','B','C','D'];$options=[];$optionsFa=[];$answerKey='A';
    foreach($keys as $i=>$key){$options[$key]=$values[$i];$optionsFa[$key]=$values[$i];if((string)$answer===$values[$i])$answerKey=$key;}
    $row=daily_question_row($pdo,['topic'=>$topic,'level'=>$level,'prompt'=>$prompt,'prompt_fa'=>$promptFa,'options'=>$options,'options_fa'=>$optionsFa,'answer_key'=>$answerKey,'explanation'=>$explanation,'explanation_fa'=>$explanationFa]);
    $rows[]=public_question($row,$lang);
  }
  return $rows;
}

function handle_request(): void {
  $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
  $action = (string)($_GET['action'] ?? '');
  if ($method === 'POST') {
    $origin = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
    $host = strtolower((string)($_SERVER['HTTP_HOST'] ?? ''));
    $originHost = $origin !== '' ? strtolower((string)parse_url($origin, PHP_URL_HOST)) : '';
    if ($origin !== '' && ($originHost === '' || $originHost !== preg_replace('/:\\d+$/', '', $host))) {
      respond(403, ['error'=>'Cross-origin requests are not allowed.']);
    }
    if (strtolower((string)($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '')) === 'cross-site') {
      respond(403, ['error'=>'Cross-origin requests are not allowed.']);
    }
  }

  if ($method === 'GET' && $action === 'health') {
    db()->query('SELECT 1');
    respond(200, ['ok'=>true,'service'=>'MathForge Learning Lab API','database'=>'connected']);
  }

  // Stateless access-token check; an expired access JWT is renewed from the refresh cookie.
  if ($method === 'GET' && $action === 'auth-me') {
    respond(200, ['user'=>current_user()]);
  }

  if ($method === 'GET' && $action === 'dashboard') {
    $pdo = db();
    $lang = (($_GET['lang'] ?? 'en') === 'fa') ? 'fa' : 'en';
    $user = current_user();
    $dailyQuestions=build_daily_questions($pdo,$lang);
    $question=$dailyQuestions[0] ?? null;
    $stats = ['attempts'=>0,'correct'=>0,'accuracy'=>0,'topics'=>[]];
    $recent = [];
    $dailyResults = [];
    if ($user) {
      $q=$pdo->prepare('SELECT COUNT(*) attempts, COALESCE(SUM(is_correct),0) correct FROM learning_attempts WHERE user_id=?');
      $q->execute([(int)$user['id']]); $totals=$q->fetch();
      $stats['attempts']=(int)$totals['attempts']; $stats['correct']=(int)$totals['correct'];
      $stats['accuracy']=$stats['attempts'] ? (int)round($stats['correct']*100/$stats['attempts']) : 0;
      $q=$pdo->prepare('SELECT q.topic, COUNT(a.id) attempts, COALESCE(SUM(a.is_correct),0) correct FROM learning_attempts a JOIN questions q ON q.id=a.question_id WHERE a.user_id=? GROUP BY q.topic ORDER BY attempts DESC');
      $q->execute([(int)$user['id']]);
      $stats['topics']=array_map(static fn($r)=>['topic'=>$r['topic'],'attempts'=>(int)$r['attempts'],'accuracy'=>(int)round((int)$r['correct']*100/max(1,(int)$r['attempts']) )],$q->fetchAll());
      $q=$pdo->prepare('SELECT q.topic,q.prompt,q.prompt_fa,a.selected_answer,a.is_correct,a.created_at FROM learning_attempts a JOIN questions q ON q.id=a.question_id WHERE a.user_id=? ORDER BY a.created_at DESC LIMIT 8');
      $q->execute([(int)$user['id']]); $recent=$q->fetchAll();
      $questionIds=array_map(static fn($item)=>(int)$item['id'],$dailyQuestions);
      if ($questionIds) {
        $marks=implode(',',array_fill(0,count($questionIds),'?'));
        $sql="SELECT a.question_id,a.selected_answer,a.is_correct,q.answer_key,q.explanation,q.explanation_fa FROM learning_attempts a JOIN questions q ON q.id=a.question_id WHERE a.user_id=? AND a.created_at>=UTC_DATE() AND a.created_at<UTC_DATE()+INTERVAL 1 DAY AND a.question_id IN ($marks) ORDER BY a.created_at DESC";
        $q=$pdo->prepare($sql);
        $q->execute(array_merge([(int)$user['id']],$questionIds));
        foreach($q->fetchAll() as $result) {
          $key=(string)$result['question_id'];
          if (isset($dailyResults[$key])) continue;
          $dailyResults[$key]=[
            'selected_answer'=>$result['selected_answer'],
            'correct'=>(bool)$result['is_correct'],
            'correct_answer'=>$result['answer_key'],
            'explanation'=>($lang==='fa' && !empty($result['explanation_fa']))?$result['explanation_fa']:$result['explanation']
          ];
        }
      }
    }
    respond(200,['user'=>$user,'question'=>$question,'daily_questions'=>$dailyQuestions,'daily_date'=>gmdate('Y-m-d'),'daily_results'=>$dailyResults,'stats'=>$stats,'recent'=>$recent]);
  }


  if ($method === 'GET' && $action === 'articles') {
    $q=db()->query("SELECT id,slug,title,summary,content,language,created_at FROM articles WHERE status='published' ORDER BY published_at DESC, id DESC");
    respond(200,['articles'=>$q->fetchAll()]);
  }

  if ($method === 'GET' && in_array($action, ['admin-overview','admin-users','admin-articles'], true)) {
    $actor=require_admin(); $pdo=db();
    if ($action === 'admin-overview') {
      $counts=[
        'users'=>(int)$pdo->query('SELECT COUNT(*) FROM users')->fetchColumn(),
        'active_users'=>(int)$pdo->query('SELECT COUNT(*) FROM users WHERE is_active=1')->fetchColumn(),
        'articles'=>(int)$pdo->query('SELECT COUNT(*) FROM articles')->fetchColumn(),
        'published_articles'=>(int)$pdo->query("SELECT COUNT(*) FROM articles WHERE status='published'")->fetchColumn(),
        'attempts'=>(int)$pdo->query('SELECT COUNT(*) FROM learning_attempts')->fetchColumn()
      ];
      $quality=$pdo->query('SELECT COUNT(*) total, COALESCE(SUM(is_correct),0) correct FROM learning_attempts')->fetch();
      $counts['accuracy']=(int)round(((int)$quality['correct'])*100/max(1,(int)$quality['total']));
      $counts['daily_active_users']=(int)$pdo->query('SELECT COUNT(DISTINCT user_id) FROM learning_attempts WHERE created_at >= UTC_DATE() AND created_at < UTC_DATE() + INTERVAL 1 DAY')->fetchColumn();
      $counts['average_student_accuracy']=(int)$pdo->query('SELECT COALESCE(AVG(user_accuracy),0) FROM (SELECT user_id, AVG(is_correct)*100 user_accuracy FROM learning_attempts GROUP BY user_id) learner_scores')->fetchColumn();
      $days = (int)($_GET['days'] ?? 7);
      if (!in_array($days, [7, 30], true)) $days = 7;
      $activity = [];
      $start = new DateTimeImmutable('today', new DateTimeZone('UTC'));
      for ($i = $days - 1; $i >= 0; $i--) {
        $day = $start->modify("-{$i} days")->format('Y-m-d');
        $activity[$day] = ['date'=>$day,'users'=>0,'active_users'=>0,'attempts'=>0];
      }
      $from = array_key_first($activity);
      $q = $pdo->prepare('SELECT DATE(created_at) day, COUNT(*) total FROM users WHERE created_at >= ? GROUP BY DATE(created_at)');
      $q->execute([$from]);
      foreach ($q->fetchAll() as $row) if (isset($activity[$row['day']])) $activity[$row['day']]['users'] = (int)$row['total'];
      $q = $pdo->prepare('SELECT DATE(created_at) day, COUNT(*) total FROM learning_attempts WHERE created_at >= ? GROUP BY DATE(created_at)');
      $q->execute([$from]);
      foreach ($q->fetchAll() as $row) if (isset($activity[$row['day']])) $activity[$row['day']]['attempts'] = (int)$row['total'];
      $q = $pdo->prepare('SELECT DATE(created_at) day, COUNT(DISTINCT user_id) total FROM learning_attempts WHERE created_at >= ? GROUP BY DATE(created_at)');
      $q->execute([$from]);
      foreach ($q->fetchAll() as $row) if (isset($activity[$row['day']])) $activity[$row['day']]['active_users'] = (int)$row['total'];
      $q = $pdo->query("SELECT a.id,a.created_at,a.selected_answer,a.is_correct,u.display_name,u.email,q.topic,q.prompt,q.prompt_fa FROM learning_attempts a JOIN users u ON u.id=a.user_id JOIN questions q ON q.id=a.question_id ORDER BY a.created_at DESC LIMIT 12");
      $recentActivity=$q->fetchAll();
      foreach ($recentActivity as &$item) { $item['id']=(int)$item['id']; $item['is_correct']=(int)$item['is_correct']; }
      unset($item);

      $roles = $pdo->query("SELECT role, COUNT(*) total FROM users GROUP BY role")->fetchAll();
      $articleStatus = $pdo->query("SELECT status, COUNT(*) total FROM articles GROUP BY status")->fetchAll();
      respond(200,['counts'=>$counts,'actor'=>$actor,'days'=>$days,'activity'=>array_values($activity),'roles'=>$roles,'article_status'=>$articleStatus,'recent_activity'=>$recentActivity]);
    }
    if ($action === 'admin-users') {
      $q=$pdo->query('SELECT id,display_name,email,role,is_active,created_at FROM users ORDER BY created_at DESC LIMIT 500');
      respond(200,['users'=>$q->fetchAll()]);
    }
    $q=$pdo->query('SELECT id,slug,title,summary,content,language,status,created_at,updated_at FROM articles ORDER BY updated_at DESC,id DESC LIMIT 300');
    respond(200,['articles'=>$q->fetchAll()]);
  }

  if ($method === 'POST' && $action === 'profile-avatar-upload') {
    $user=require_user();
    if (!isset($_FILES['avatar']) || !is_array($_FILES['avatar'])) {
      $contentLength=(int)($_SERVER['CONTENT_LENGTH']??0);
      $postLimit=ini_get('post_max_size') ?: 'unknown';
      if ($contentLength>0) respond(413,['error'=>'The server rejected the upload before PHP received the file. The request may exceed the hosting post_max_size limit ('.$postLimit.').']);
      respond(422,['error'=>'No image file reached the server. Please choose the image again and retry.']);
    }
    $file=$_FILES['avatar'];
    $uploadError=(int)($file['error']??UPLOAD_ERR_NO_FILE);
    if ($uploadError!==UPLOAD_ERR_OK) {
      $messages=[UPLOAD_ERR_INI_SIZE=>'The image exceeds the hosting upload_max_filesize limit ('.(ini_get('upload_max_filesize')?:'unknown').').',UPLOAD_ERR_FORM_SIZE=>'The image exceeds the form upload limit.',UPLOAD_ERR_PARTIAL=>'The image was only partially uploaded. Please retry.',UPLOAD_ERR_NO_FILE=>'No image file was selected.',UPLOAD_ERR_NO_TMP_DIR=>'The hosting server has no temporary upload directory configured.',UPLOAD_ERR_CANT_WRITE=>'The hosting server could not write the temporary upload file.',UPLOAD_ERR_EXTENSION=>'A server extension stopped the image upload.'];
      respond(422,['error'=>$messages[$uploadError]??'The server could not receive this image (upload error '.$uploadError.').']);
    }
    if ((int)($file['size']??0)<1 || (int)$file['size']>4*1024*1024) respond(413,['error'=>'Image must be 4 MB or smaller.']);
    if (!is_uploaded_file($file['tmp_name']??'')) respond(400,['error'=>'Invalid uploaded file.']);
    $image=@getimagesize($file['tmp_name']);
    $mime=$image['mime']??'';
    $extensions=['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp','image/gif'=>'gif'];
    if (!$image || !isset($extensions[$mime])) respond(415,['error'=>'Only JPG, PNG, WEBP and GIF images are supported.']);
    $directory=dirname(__DIR__).'/uploads/avatars';
    if (!is_dir($directory) && !mkdir($directory,0755,true) && !is_dir($directory)) respond(500,['error'=>'Could not create the avatar storage directory. Check write permissions for /uploads/avatars.']);
    if (!is_writable($directory)) respond(500,['error'=>'The avatar storage directory exists but is not writable by PHP. Check hosting folder permissions for /uploads/avatars.']);
    $filename=bin2hex(random_bytes(18)).'.'.$extensions[$mime];
    $destination=$directory.'/'.$filename;
    if (!move_uploaded_file($file['tmp_name'],$destination)) respond(500,['error'=>'PHP received the image but could not move it into /uploads/avatars. Check hosting disk space and folder permissions.']);
    $base=rtrim(dirname(dirname($_SERVER['SCRIPT_NAME']??'/api-php/index.php')),'/');
    $avatarUrl=$base.'/uploads/avatars/'.$filename;
    try {
      $q=db()->prepare('UPDATE users SET avatar_url=? WHERE id=?');
      $q->execute([$avatarUrl,(int)$user['id']]);
    } catch(Throwable $e) {
      @unlink($destination);
      respond(500,['error'=>'Profile image storage is not available.']);
    }
    $old=(string)($user['avatar_url']??'');
    if (strpos($old,'/uploads/avatars/')!==false) {
      $oldPath=dirname(__DIR__).'/uploads/avatars/'.basename(parse_url($old,PHP_URL_PATH)?:'');
      if (is_file($oldPath)) @unlink($oldPath);
    }
    respond(200,['user'=>current_user(),'message'=>'Profile picture updated.']);
  }

  if ($method !== 'POST') respond(405,['error'=>'Method not allowed.']);
  $body=request_data();




  if ($action === 'profile-update') {
    $user=require_user();
    $name=trim((string)($body['display_name']??''));
    if (mb_strlen($name)<2 || mb_strlen($name)>70) respond(422,['error'=>'Display name must contain 2 to 70 characters.']);
    try {
      if (array_key_exists('avatar_url',$body)) {
        $avatar=trim((string)$body['avatar_url']);
        if ($avatar!=='' && (!filter_var($avatar,FILTER_VALIDATE_URL) || !in_array(strtolower((string)parse_url($avatar,PHP_URL_SCHEME)),['http','https'],true) || strlen($avatar)>500)) respond(422,['error'=>'Enter a valid image URL.']);
        $q=db()->prepare('UPDATE users SET display_name=?,avatar_url=? WHERE id=?');
        $q->execute([$name,$avatar!==''?$avatar:null,(int)$user['id']]);
      } else {
        // A name-only save must never erase the avatar uploaded separately.
        $q=db()->prepare('UPDATE users SET display_name=? WHERE id=?');
        $q->execute([$name,(int)$user['id']]);
      }
    } catch (Throwable $e) {
      error_log('MathForge profile update failed: '.$e->getMessage());
      respond(500,['error'=>'Could not save your profile changes.']);
    }
    respond(200,['user'=>current_user(),'message'=>'Profile updated.']);
  }

  if ($action === 'change-password') {
    $user=require_user();
    $current=(string)($body['current_password']??''); $next=(string)($body['new_password']??'');
    if (strlen($next)<12 || strlen($next)>200) respond(422,['error'=>'New password must contain at least 12 characters.']);
    $q=db()->prepare('SELECT password_hash FROM users WHERE id=?'); $q->execute([(int)$user['id']]); $hash=$q->fetchColumn();
    if (!$hash || !password_verify($current,(string)$hash)) respond(403,['error'=>'Current password is incorrect.']);
    $q=db()->prepare('UPDATE users SET password_hash=? WHERE id=?'); $q->execute([password_hash($next,PASSWORD_DEFAULT),(int)$user['id']]);
    revoke_user_tokens((int)$user['id']);
    issue_auth_tokens((int)$user['id'], true);
    respond(200,['message'=>'Password changed successfully.']);
  }

  if ($action === 'admin-user-update') {
    $actor=require_admin();
    $id=filter_var($body['user_id']??null,FILTER_VALIDATE_INT);
    if (!$id || $id === (int)$actor['id']) respond(422,['error'=>'This account cannot be changed from this screen.']);
    $pdo=db(); $q=$pdo->prepare('SELECT id,role FROM users WHERE id=?'); $q->execute([$id]); $target=$q->fetch();
    if (!$target) respond(404,['error'=>'User not found.']);
    if ($target['role']==='owner') respond(403,['error'=>'The owner account is protected.']);
    $active=null;
    if (array_key_exists('is_active',$body)) {
      $rawActive=$body['is_active'];
      if (!in_array($rawActive,[true,false,0,1,'0','1'],true)) respond(422,['error'=>'Invalid account status.']);
      $active=(int)(bool)$rawActive;
    }
    $role=null;
    if (array_key_exists('role',$body)) {
      if ($actor['role']!=='owner') respond(403,['error'=>'Only the owner can change administrator roles.']);
      $role=(string)$body['role'];
      if (!in_array($role,['student','admin'],true)) respond(422,['error'=>'Invalid user role.']);
    }
    // Validate every requested field and permission before changing any data.
    $pdo->beginTransaction();
    try {
      if ($active !== null) {
        $q=$pdo->prepare('UPDATE users SET is_active=? WHERE id=?');
        $q->execute([$active,$id]);
      }
      if ($role !== null) {
        $q=$pdo->prepare('UPDATE users SET role=? WHERE id=?');
        $q->execute([$role,$id]);
      }
      $pdo->commit();
    } catch (Throwable $e) {
      if ($pdo->inTransaction()) $pdo->rollBack();
      throw $e;
    }
    respond(200,['message'=>'User updated.']);
  }

  if ($action === 'admin-article-save') {
    $actor=require_admin();
    $id=filter_var($body['id']??null,FILTER_VALIDATE_INT) ?: null;
    $slug=strtolower(trim((string)($body['slug']??'')));
    $title=trim((string)($body['title']??'')); $summary=trim((string)($body['summary']??''));
    $content=trim((string)($body['content']??'')); $language=(string)($body['language']??'fa');
    $status=(string)($body['status']??'draft');
    if (!preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/',$slug) || strlen($slug)>150) respond(422,['error'=>'Slug must use lowercase English letters, numbers and hyphens.']);
    if (mb_strlen($title)<3 || mb_strlen($title)>180 || mb_strlen($summary)>500 || mb_strlen($content)<20 || mb_strlen($content)>50000) respond(422,['error'=>'Check title, summary and article content lengths.']);
    if (!in_array($language,['fa','en'],true) || !in_array($status,['draft','published'],true)) respond(422,['error'=>'Invalid language or publication status.']);
    if ($id) {
      $q=db()->prepare("UPDATE articles SET slug=?,title=?,summary=?,content=?,language=?,status=?,published_at=IF(?='published',COALESCE(published_at,NOW()),published_at),updated_at=NOW() WHERE id=?");
      try { $q->execute([$slug,$title,$summary,$content,$language,$status,$status,$id]); }
      catch(PDOException $e) { if($e->getCode()==='23000') respond(409,['error'=>'This article slug is already in use.']); throw $e; }
      $check=db()->prepare('SELECT id FROM articles WHERE id=?'); $check->execute([$id]); if (!$check->fetchColumn()) respond(404,['error'=>'Article not found.']);
    } else {
      try { $q=db()->prepare("INSERT INTO articles (slug,title,summary,content,language,status,created_by,published_at) VALUES (?,?,?,?,?,?,?,IF(?='published',NOW(),NULL))"); $q->execute([$slug,$title,$summary,$content,$language,$status,(int)$actor['id'],$status]); }
      catch(PDOException $e) { if($e->getCode()==='23000') respond(409,['error'=>'This article slug is already in use.']); throw $e; }
    }
    respond(200,['message'=>'Article saved.']);
  }

  if ($action === 'admin-article-delete') {
    require_admin(); $id=filter_var($body['id']??null,FILTER_VALIDATE_INT);
    if (!$id) respond(422,['error'=>'Invalid article id.']);
    $q=db()->prepare('DELETE FROM articles WHERE id=?'); $q->execute([$id]);
    if (!$q->rowCount()) respond(404,['error'=>'Article not found.']);
    respond(200,['message'=>'Article deleted.']);
  }

  if ($action === 'register') {
    $name=trim((string)($body['name']??'')); $email=strtolower(trim((string)($body['email']??''))); $password=(string)($body['password']??'');
    if (mb_strlen($name)<2 || mb_strlen($name)>70) respond(422,['error'=>'Name must contain 2 to 70 characters.']);
    if (!filter_var($email,FILTER_VALIDATE_EMAIL) || strlen($email)>190) respond(422,['error'=>'Enter a valid email address.']);
    if (strlen($password)<8 || strlen($password)>200) respond(422,['error'=>'Password must contain at least 8 characters.']);
    // Validate auth configuration before creating the account, avoiding an
    // orphaned registration when token issuance cannot complete.
    $secret=jwt_secret();
    if (strlen($secret)<64 || str_contains($secret,'REPLACE_WITH')) {
      respond(503,['error'=>'Account sign-in is temporarily unavailable. Please contact the site administrator.']);
    }
    $pdo=db(); $q=$pdo->prepare('INSERT INTO users (display_name,email,password_hash) VALUES (?,?,?)');
    try { $q->execute([$name,$email,password_hash($password,PASSWORD_DEFAULT)]); }
    catch (PDOException $e) { if ($e->getCode()==='23000') respond(409,['error'=>'An account with this email already exists.']); throw $e; }
    $newUserId=(int)$pdo->lastInsertId();
    issue_auth_tokens($newUserId, true);
    respond(201,['user'=>current_user(),'message'=>'Your Learning Lab account is ready.']);
  }

  if ($action === 'login') {
    $email=strtolower(trim((string)($body['email']??''))); $password=(string)($body['password']??'');
    $q=db()->prepare('SELECT id,password_hash,is_active FROM users WHERE email=? LIMIT 1'); $q->execute([$email]); $record=$q->fetch();
    if (!$record || !password_verify($password,$record['password_hash'])) respond(401,['error'=>'Email or password is incorrect.']);
    if (!(int)$record['is_active']) respond(403,['error'=>'This account has been disabled.']);
    issue_auth_tokens((int)$record['id'], !empty($body['remember_me']));
    respond(200,['user'=>current_user(),'message'=>'Welcome back.']);
  }

  if ($action === 'logout') {
    $sessionHashes = [];
    $refreshClaims=jwt_decode((string)($_COOKIE['mathforge_refresh']??''));
    if ($refreshClaims && ($refreshClaims['typ']??'')==='refresh' && isset($refreshClaims['jti'])) {
      $sessionHashes[] = [(int)$refreshClaims['sub'], hash('sha256',(string)$refreshClaims['jti'])];
    }
    $accessClaims=jwt_decode((string)($_COOKIE['mathforge_access']??''));
    if ($accessClaims && ($accessClaims['typ']??'')==='access' && isset($accessClaims['sid'])) {
      $sessionHashes[] = [(int)$accessClaims['sub'], (string)$accessClaims['sid']];
    }
    foreach ($sessionHashes as [$userId,$sessionHash]) {
      if (preg_match('/^[a-f0-9]{64}$/', $sessionHash)) {
        $q=db()->prepare('UPDATE auth_refresh_tokens SET revoked_at=UTC_TIMESTAMP() WHERE user_id=? AND token_hash=? AND revoked_at IS NULL');
        $q->execute([$userId,$sessionHash]);
      }
    }
    clear_auth_cookies();
    respond(200,['message'=>'You have signed out.']);
  }

  if ($action === 'attempt') {
    $user=require_user(); $id=filter_var($body['question_id']??null,FILTER_VALIDATE_INT); $answer=strtoupper(trim((string)($body['answer']??'')));
    if (!$id || !in_array($answer,['A','B','C','D'],true)) respond(422,['error'=>'Choose one of the available answers.']);
    $pdo=db(); $q=$pdo->prepare('SELECT answer_key,explanation,explanation_fa,topic FROM questions WHERE id=? AND is_active=1'); $q->execute([$id]); $question=$q->fetch();
    if (!$question) respond(404,['error'=>'This question is no longer available.']);
    $correct=hash_equals((string)$question['answer_key'],$answer);
    $q=$pdo->prepare('INSERT INTO learning_attempts (user_id,question_id,selected_answer,is_correct) VALUES (?,?,?,?)');
    $q->execute([(int)$user['id'],$id,$answer,$correct?1:0]);
    $explanation = (($body['lang'] ?? 'en') === 'fa' && !empty($question['explanation_fa'])) ? $question['explanation_fa'] : $question['explanation'];
    respond(200,['correct'=>$correct,'correct_answer'=>$question['answer_key'],'explanation'=>$explanation,'topic'=>$question['topic'],'message'=>$correct?'Correct. Keep going!':'Review the explanation and keep practicing.']);
  }
  respond(404,['error'=>'Unknown API action.']);
}
try { handle_request(); }
catch (Throwable $e) { error_log('MathForge Learning Lab API error: '.$e->getMessage()); respond(500,['error'=>'Something went wrong. Please try again later.']); }
