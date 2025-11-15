<?php
/**
 * Authentication Helper Functions
 */

function base64url_encode($data) {
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64url_decode($data) {
    $remainder = strlen($data) % 4;
    if ($remainder) {
        $padlen = 4 - $remainder;
        $data .= str_repeat('=', $padlen);
    }
    return base64_decode(strtr($data, '-_', '+/'));
}

function generateJWT($user_id, $role) {
    if (empty($_ENV['JWT_SECRET'])) {
        // Do not silently default to a weak secret.
        error_log('JWT_SECRET is not set in environment; tokens will be insecure.');
    }
    $secret = $_ENV['JWT_SECRET'] ?? 'your-secret-key';
    $expiration = time() + intval($_ENV['JWT_EXPIRATION'] ?? 86400);

    $payload = [
        'user_id' => $user_id,
        'role' => $role,
        'exp' => $expiration,
        'iat' => time()
    ];

    $header = base64url_encode(json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
    $payload_encoded = base64url_encode(json_encode($payload));
    $signature = base64url_encode(hash_hmac('sha256', "$header.$payload_encoded", $secret, true));

    return "$header.$payload_encoded.$signature";
}

function verifyJWT($token) {
    $secret = $_ENV['JWT_SECRET'] ?? 'your-secret-key';
    
    $parts = explode('.', $token);
    if (count($parts) !== 3) {
        return null;
    }
    
    [$header, $payload, $signature] = $parts;
    
    $signature_verify = base64url_encode(hash_hmac('sha256', "$header.$payload", $secret, true));

    // Use hash_equals to mitigate timing attacks when comparing signatures
    if (!hash_equals($signature_verify, $signature)) {
        return null;
    }
    
    $decoded = json_decode(base64_decode($payload), true);
    
    if (!isset($decoded['exp']) || intval($decoded['exp']) < time()) {
        return null;
    }
    
    return $decoded;
}

function getAuthToken() {
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    
    if (preg_match('/Bearer\s+(.+)/', $header, $matches)) {
        return $matches[1];
    }
    
    return null;
}

function requireAuth() {
    $token = getAuthToken();
    
    if (!$token) {
        respondError('Unauthorized: Missing token', 401);
    }
    
    $decoded = verifyJWT($token);
    
    if (!$decoded) {
        respondError('Unauthorized: Invalid token', 401);
    }
    
    return $decoded;
}

function hashPassword($password) {
    return password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);
}

function verifyPassword($password, $hash) {
    return password_verify($password, $hash);
}
