<?php
/**
 * Response Helper Functions
 */

function respond($data, $code = 200) {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'success' => true,
        'data' => $data
    ]);
    exit;
}

function respondSuccess($message, $data = null, $code = 200) {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'success' => true,
        'message' => $message,
        'data' => $data
    ]);
    exit;
}

function respondError($message, $code = 400, $details = null) {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'success' => false,
        'error' => [
            'code' => $code,
            'message' => $message,
            'details' => $details
        ]
    ]);
    exit;
}

function getJsonBody() {
    $json = file_get_contents('php://input');
    return json_decode($json, true) ?? [];
}

function validate($data, $rules) {
    $errors = [];
    
    foreach ($rules as $field => $rule) {
        if ($rule === 'required' && (empty($data[$field]) || !isset($data[$field]))) {
            $errors[$field] = "$field is required";
        }
    }
    
    return $errors;
}

function json_response($code, $message, $data = null) {
    http_response_code($code);
    $response = [
        'success' => $code >= 200 && $code < 300,
        'message' => $message
    ];
    if ($data !== null) {
        $response['data'] = $data;
    }
    echo json_encode($response);
    exit;
}

