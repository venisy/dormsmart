<?php
/**
 * API Constants
 */

define('USER_ROLES', [
    'admin' => 'admin',
    'student' => 'student'
]);

define('USER_STATUSES', [
    'active' => 'active',
    'pending' => 'pending',
    'inactive' => 'inactive'
]);

define('MAINTENANCE_STATUSES', [
    'submitted' => 'submitted',
    'in-progress' => 'in-progress',
    'completed' => 'completed'
]);

define('MAINTENANCE_PRIORITIES', [
    'low' => 'low',
    'medium' => 'medium',
    'high' => 'high'
]);

define('NOTIFICATION_TYPES', [
    'new_student' => 'new_student',
    'maintenance_request' => 'maintenance_request',
    'dorm_choice' => 'dorm_choice',
    'bill_payment' => 'bill_payment',
    'event_reminder' => 'event_reminder'
]);
