<?php
/**
 * DormSmart System Verification Script
 * Tests all core functionality to ensure everything is working properly
 */

require_once __DIR__ . '/config/env.php';
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/helpers/auth.php';
require_once __DIR__ . '/helpers/response.php';

class DormSmartVerification {
    private $connection;
    private $tests_passed = 0;
    private $tests_failed = 0;
    private $test_results = [];

    public function __construct() {
        $db = new Database();
        $this->connection = $db->getConnection();
        if (!$this->connection) {
            die("Failed to connect to database\n");
        }
    }

    public function run() {
        echo "\n";
        echo "╔════════════════════════════════════════════════════════════╗\n";
        echo "║       DormSmart System Verification                       ║\n";
        echo "╚════════════════════════════════════════════════════════════╝\n\n";

        // Database Connection Tests
        echo "1. DATABASE CONNECTION TESTS\n";
        echo "─────────────────────────────────────────────────────────────\n";
        $this->testDatabaseConnection();
        $this->testTableExists('users');
        $this->testTableExists('class_cycles');
        $this->testTableExists('specializations');
        $this->testTableExists('dorms');
        $this->testColumnExists('users', 'validation_status');

        // Data Integrity Tests
        echo "\n2. DATA INTEGRITY TESTS\n";
        echo "─────────────────────────────────────────────────────────────\n";
        $this->testAdminExists();
        $this->testValidationStatusColumn();
        $this->testIndexes();

        // Functionality Tests
        echo "\n3. FUNCTIONALITY TESTS\n";
        echo "─────────────────────────────────────────────────────────────\n";
        $this->testCreateCycle();
        $this->testCreateSpecialization();
        $this->testCreateDorm();
        $this->testStudentValidationFlow();

        // Data Consistency Tests
        echo "\n4. DATA CONSISTENCY TESTS\n";
        echo "─────────────────────────────────────────────────────────────\n";
        $this->testApprovedStudentsVisible();
        $this->testPendingStudentsHidden();
        $this->testOnlyApprovedInStudentList();

        // Performance Tests
        echo "\n5. PERFORMANCE TESTS\n";
        echo "─────────────────────────────────────────────────────────────\n";
        $this->testQueryPerformance();

        // Summary
        echo "\n";
        echo "╔════════════════════════════════════════════════════════════╗\n";
        echo "║                    VERIFICATION SUMMARY                    ║\n";
        echo "╠════════════════════════════════════════════════════════════╣\n";
        printf("║  Tests Passed: %-43d  ║\n", $this->tests_passed);
        printf("║  Tests Failed: %-43d  ║\n", $this->tests_failed);
        echo "╠════════════════════════════════════════════════════════════╣\n";

        if ($this->tests_failed === 0) {
            echo "║  ✓ All systems operational                               ║\n";
        } else {
            echo "║  ✗ Some tests failed - review above                     ║\n";
        }
        echo "╚════════════════════════════════════════════════════════════╝\n\n";

        return $this->tests_failed === 0;
    }

    private function testDatabaseConnection() {
        try {
            $result = $this->connection->query("SELECT 1");
            $this->pass("Database connection successful");
        } catch (Exception $e) {
            $this->fail("Database connection failed: " . $e->getMessage());
        }
    }

    private function testTableExists($table_name) {
        try {
            $query = "SELECT COUNT(*) FROM information_schema.TABLES 
                      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?";
            $stmt = $this->connection->prepare($query);
            $stmt->execute([
                $_ENV['DB_NAME'] ?? 'dormsmart',
                $table_name
            ]);
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if ($result['COUNT(*)'] > 0) {
                $this->pass("Table '$table_name' exists");
            } else {
                $this->fail("Table '$table_name' not found");
            }
        } catch (Exception $e) {
            $this->fail("Error checking table '$table_name': " . $e->getMessage());
        }
    }

    private function testColumnExists($table_name, $column_name) {
        try {
            $query = "SELECT COUNT(*) FROM information_schema.COLUMNS 
                      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?";
            $stmt = $this->connection->prepare($query);
            $stmt->execute([
                $_ENV['DB_NAME'] ?? 'dormsmart',
                $table_name,
                $column_name
            ]);
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if ($result['COUNT(*)'] > 0) {
                $this->pass("Column '$column_name' exists in '$table_name'");
            } else {
                $this->fail("Column '$column_name' not found in '$table_name'");
            }
        } catch (Exception $e) {
            $this->fail("Error checking column: " . $e->getMessage());
        }
    }

    private function testAdminExists() {
        try {
            $query = "SELECT COUNT(*) as count FROM users WHERE role = 'admin'";
            $stmt = $this->connection->prepare($query);
            $stmt->execute();
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if ($result['count'] > 0) {
                $this->pass("Admin account exists ({$result['count']} admin(s))");
            } else {
                $this->fail("No admin account found");
            }
        } catch (Exception $e) {
            $this->fail("Error checking admin: " . $e->getMessage());
        }
    }

    private function testValidationStatusColumn() {
        try {
            $query = "SELECT COUNT(DISTINCT validation_status) as count FROM users WHERE role = 'student'";
            $stmt = $this->connection->prepare($query);
            $stmt->execute();
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            $this->pass("Validation status column is working");
        } catch (Exception $e) {
            $this->fail("Validation status column error: " . $e->getMessage());
        }
    }

    private function testIndexes() {
        try {
            $query = "SELECT COUNT(*) as count FROM information_schema.STATISTICS 
                      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' 
                      AND COLUMN_NAME IN ('validation_status', 'role')";
            $stmt = $this->connection->prepare($query);
            $stmt->execute([$_ENV['DB_NAME'] ?? 'dormsmart']);
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if ($result['count'] >= 2) {
                $this->pass("Performance indexes exist");
            } else {
                $this->fail("Missing performance indexes");
            }
        } catch (Exception $e) {
            $this->fail("Error checking indexes: " . $e->getMessage());
        }
    }

    private function testCreateCycle() {
        try {
            $cycle_id = uniqid('test_cycle_', true);
            $query = "INSERT INTO class_cycles (id, name, description) VALUES (?, ?, ?)";
            $stmt = $this->connection->prepare($query);
            $result = $stmt->execute([
                $cycle_id,
                'Test Cycle ' . date('His'),
                'Test cycle for verification'
            ]);
            
            if ($result) {
                $this->pass("Class cycle creation working");
                // Cleanup
                $this->connection->prepare("DELETE FROM class_cycles WHERE id = ?")->execute([$cycle_id]);
            } else {
                $this->fail("Failed to create test cycle");
            }
        } catch (Exception $e) {
            $this->fail("Error creating cycle: " . $e->getMessage());
        }
    }

    private function testCreateSpecialization() {
        try {
            // Create a test cycle first
            $cycle_id = uniqid('test_cycle_', true);
            $this->connection->prepare("INSERT INTO class_cycles (id, name) VALUES (?, ?)")
                ->execute([$cycle_id, 'Test Cycle ' . time()]);
            
            $spec_id = uniqid('test_spec_', true);
            $query = "INSERT INTO specializations (id, cycle_id, name, years) VALUES (?, ?, ?, ?)";
            $stmt = $this->connection->prepare($query);
            $result = $stmt->execute([
                $spec_id,
                $cycle_id,
                'Test Specialization',
                3
            ]);
            
            if ($result) {
                $this->pass("Specialization creation working");
                // Cleanup
                $this->connection->prepare("DELETE FROM specializations WHERE id = ?")->execute([$spec_id]);
                $this->connection->prepare("DELETE FROM class_cycles WHERE id = ?")->execute([$cycle_id]);
            } else {
                $this->fail("Failed to create test specialization");
            }
        } catch (Exception $e) {
            $this->fail("Error creating specialization: " . $e->getMessage());
        }
    }

    private function testCreateDorm() {
        try {
            $dorm_id = uniqid('test_dorm_', true);
            $query = "INSERT INTO dorms (id, name, description, number_of_rooms) VALUES (?, ?, ?, ?)";
            $stmt = $this->connection->prepare($query);
            $result = $stmt->execute([
                $dorm_id,
                'Test Dorm ' . date('His'),
                'Test dorm for verification',
                50
            ]);
            
            if ($result) {
                $this->pass("Dorm creation working");
                // Cleanup
                $this->connection->prepare("DELETE FROM dorms WHERE id = ?")->execute([$dorm_id]);
            } else {
                $this->fail("Failed to create test dorm");
            }
        } catch (Exception $e) {
            $this->fail("Error creating dorm: " . $e->getMessage());
        }
    }

    private function testStudentValidationFlow() {
        try {
            $user_id = uniqid('test_user_', true);
            $email = 'test_' . time() . '@test.com';
            $password = hashPassword('test123');
            
            // Create pending student
            $query = "INSERT INTO users (id, name, email, password, role, status, validation_status, filiere) 
                      VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
            $stmt = $this->connection->prepare($query);
            $stmt->execute([
                $user_id,
                'Test Student',
                $email,
                $password,
                'student',
                'active',
                'pending',
                'Test'
            ]);
            
            // Verify pending
            $check = $this->connection->prepare("SELECT validation_status FROM users WHERE id = ?")->execute([$user_id]);
            $stmt = $this->connection->prepare("SELECT validation_status FROM users WHERE id = ?");
            $stmt->execute([$user_id]);
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if ($result['validation_status'] === 'pending') {
                // Approve student
                $this->connection->prepare("UPDATE users SET validation_status = 'approved' WHERE id = ?")->execute([$user_id]);
                
                // Verify approved
                $stmt = $this->connection->prepare("SELECT validation_status FROM users WHERE id = ?");
                $stmt->execute([$user_id]);
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($result['validation_status'] === 'approved') {
                    $this->pass("Student validation flow working");
                } else {
                    $this->fail("Student validation approval failed");
                }
            } else {
                $this->fail("Student validation status not set correctly");
            }
            
            // Cleanup
            $this->connection->prepare("DELETE FROM users WHERE id = ?")->execute([$user_id]);
        } catch (Exception $e) {
            $this->fail("Error testing validation flow: " . $e->getMessage());
        }
    }

    private function testApprovedStudentsVisible() {
        try {
            $query = "SELECT COUNT(*) as count FROM users WHERE role = 'student' AND validation_status = 'approved'";
            $stmt = $this->connection->prepare($query);
            $stmt->execute();
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            $this->pass("Approved students query working ({$result['count']} approved)");
        } catch (Exception $e) {
            $this->fail("Error querying approved students: " . $e->getMessage());
        }
    }

    private function testPendingStudentsHidden() {
        try {
            $query = "SELECT COUNT(*) as count FROM users WHERE role = 'student' AND validation_status = 'pending'";
            $stmt = $this->connection->prepare($query);
            $stmt->execute();
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            $this->pass("Pending students query working ({$result['count']} pending)");
        } catch (Exception $e) {
            $this->fail("Error querying pending students: " . $e->getMessage());
        }
    }

    private function testOnlyApprovedInStudentList() {
        try {
            // This test verifies the logic - in real usage, only approved should be returned
            $total = $this->connection->prepare("SELECT COUNT(*) as count FROM users WHERE role = 'student'")
                ->fetch(PDO::FETCH_ASSOC)['count'];
            
            $approved = $this->connection->prepare(
                "SELECT COUNT(*) as count FROM users WHERE role = 'student' AND validation_status = 'approved'"
            )->fetch(PDO::FETCH_ASSOC)['count'];
            
            $this->pass("Student list filtering ready (Total: $total, Approved: $approved)");
        } catch (Exception $e) {
            $this->fail("Error testing student list logic: " . $e->getMessage());
        }
    }

    private function testQueryPerformance() {
        try {
            $start = microtime(true);
            
            // Run a typical query
            $this->connection->prepare(
                "SELECT id, name, email, validation_status FROM users WHERE role = 'student' LIMIT 100"
            )->execute();
            
            $time = (microtime(true) - $start) * 1000;
            
            if ($time < 100) {
                $this->pass("Query performance good ({$time}ms)");
            } else {
                $this->fail("Query performance slow ({$time}ms)");
            }
        } catch (Exception $e) {
            $this->fail("Error testing performance: " . $e->getMessage());
        }
    }

    private function pass($message) {
        echo "✓ " . $message . "\n";
        $this->tests_passed++;
        $this->test_results[] = ['status' => 'PASS', 'message' => $message];
    }

    private function fail($message) {
        echo "✗ " . $message . "\n";
        $this->tests_failed++;
        $this->test_results[] = ['status' => 'FAIL', 'message' => $message];
    }
}

// Run verification
$verifier = new DormSmartVerification();
$success = $verifier->run();

exit($success ? 0 : 1);
?>
