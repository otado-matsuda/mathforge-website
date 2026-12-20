<?php
/**
 * Copy this file to config.php on the server.
 * Replace the password with the database password from your hosting panel.
 * Keep config.php private; it is excluded from Git.
 */
return [
  'db' => [
    'host' => 'mysql8010.site4now.net',
    'port' => 3306,
    'name' => 'db_ad21e1_mathforge',
    'user' => 'ad21e1_mathforge',
    'password' => 'REPLACE_WITH_YOUR_DATABASE_PASSWORD',
  ],
  'jwt' => [
    // Set this on the host to a private random 64+ character secret.
    // Example generator: bin2hex(random_bytes(32))
    'secret' => 'REPLACE_WITH_64_CHAR_RANDOM_SECRET',
  ],
];
