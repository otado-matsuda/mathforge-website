<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, private');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');

$isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
session_name('mathforge_session');
session_set_cookie_params(['lifetime'=>0,'path'=>'/','secure'=>$isHttps,'httponly'=>true,'samesite'=>'Lax']);
session_start();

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
  } catch (Throwable $e) {
    error_log('MathForge DB connection failed: '.$e->getMessage());
    respond(503, ['error'=>'Could not connect to the Learning Lab database. Check hosting database settings.']);
  }
  return $pdo;
}
function current_user(): ?array {
  if (empty($_SESSION['user_id'])) return null;
  $q = db()->prepare('SELECT id, display_name, email, created_at FROM users WHERE id = ?');
  $q->execute([(int)$_SESSION['user_id']]);
  $user = $q->fetch();
  if (!$user) unset($_SESSION['user_id']);
  return $user ?: null;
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
function handle_request(): void {
  $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
  $action = (string)($_GET['action'] ?? '');

  if ($method === 'GET' && $action === 'health') {
    db()->query('SELECT 1');
    respond(200, ['ok'=>true,'service'=>'MathForge Learning Lab API','database'=>'connected']);
  }

  if ($method === 'GET' && $action === 'dashboard') {
    $pdo = db();
    $lang = (($_GET['lang'] ?? 'en') === 'fa') ? 'fa' : 'en';
    $user = current_user();
    $count = (int)$pdo->query('SELECT COUNT(*) FROM questions WHERE is_active=1')->fetchColumn();
    if ($count < 1) respond(503, ['error'=>'No practice questions have been added yet.']);
    $offset = ((int)gmdate('z')) % $count;
    $q = $pdo->prepare('SELECT * FROM questions WHERE is_active=1 ORDER BY id LIMIT 1 OFFSET ?');
    $q->bindValue(1,$offset,PDO::PARAM_INT); $q->execute();
    $question = $q->fetch();
    $stats = ['attempts'=>0,'correct'=>0,'accuracy'=>0,'topics'=>[]];
    $recent = [];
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
    }
    respond(200,['user'=>$user,'question'=>public_question($question,$lang),'stats'=>$stats,'recent'=>$recent]);
  }

  if ($method !== 'POST') respond(405,['error'=>'Method not allowed.']);
  $body=request_data();

  if ($action === 'register') {
    $name=trim((string)($body['name']??'')); $email=strtolower(trim((string)($body['email']??''))); $password=(string)($body['password']??'');
    if (mb_strlen($name)<2 || mb_strlen($name)>70) respond(422,['error'=>'Name must contain 2 to 70 characters.']);
    if (!filter_var($email,FILTER_VALIDATE_EMAIL) || strlen($email)>190) respond(422,['error'=>'Enter a valid email address.']);
    if (strlen($password)<8 || strlen($password)>200) respond(422,['error'=>'Password must contain at least 8 characters.']);
    $pdo=db(); $q=$pdo->prepare('INSERT INTO users (display_name,email,password_hash) VALUES (?,?,?)');
    try { $q->execute([$name,$email,password_hash($password,PASSWORD_DEFAULT)]); }
    catch (PDOException $e) { if ($e->getCode()==='23000') respond(409,['error'=>'An account with this email already exists.']); throw $e; }
    session_regenerate_id(true); $_SESSION['user_id']=(int)$pdo->lastInsertId();
    respond(201,['user'=>current_user(),'message'=>'Your Learning Lab account is ready.']);
  }

  if ($action === 'login') {
    $email=strtolower(trim((string)($body['email']??''))); $password=(string)($body['password']??'');
    $q=db()->prepare('SELECT id,password_hash FROM users WHERE email=? LIMIT 1'); $q->execute([$email]); $record=$q->fetch();
    if (!$record || !password_verify($password,$record['password_hash'])) respond(401,['error'=>'Email or password is incorrect.']);
    session_regenerate_id(true); $_SESSION['user_id']=(int)$record['id'];
    respond(200,['user'=>current_user(),'message'=>'Welcome back.']);
  }

  if ($action === 'logout') {
    $_SESSION=[]; if (ini_get('session.use_cookies')) { $p=session_get_cookie_params(); setcookie(session_name(),'',time()-42000,$p['path'],'',$p['secure'],$p['httponly']); }
    session_destroy(); respond(200,['message'=>'You have signed out.']);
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
