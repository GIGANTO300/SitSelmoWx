<?php
declare(strict_types=1);

/**
 * Facebook Webhook - Kompletné riešenie s lokálnou databázou
 * - Spracováva Facebook events lokálne na serveri  
 * - Ukladá do vlastnej MySQL databázy
 * - Notifikuje NEXUS len ping-om
 * - Nezávisí od Replit URL!
 */

///////////////////// KONFIG /////////////////////
$verifyToken = 'Misko300mib@';
$appSecret = '2eeb77748671f9acfb83cb589467ea8b';
$allowedPageId = '103642906029873';

// Database config
$dbHost = 'localhost';
$dbUser = 'gigantomoda_nexus';  // nahraď svojím
$dbPass = 'tvoje_heslo_db';     // nahraď svojím
$dbName = 'gigantomoda_nexus';  // nahraď svojím

// Facebook API
$tokenFile = '/home/gigantomoda/facebookapi/config/page_tokens/page_token_103642906029873.json';
$pageAccessToken = '';

// Output
$outputDir = __DIR__ . '/webhook_output';
$logFile = $outputDir . '/webhook_debug.log';

// NEXUS notify URL (len ping, nie celé dáta)
$nexusNotifyUrl = 'https://nexus.tvoja-domena.sk/api/facebook/notify';  // zmeň na svoju doménu
//////////////////////////////////////////////////

// Init output dir
if (!is_dir($outputDir)) {
    @mkdir($outputDir, 0775, true);
}

// Load Facebook token
if (file_exists($tokenFile)) {
    $tokenData = json_decode(file_get_contents($tokenFile), true);
    $pageAccessToken = $tokenData['access_token'] ?? '';
}

// Database connection
function getDBConnection(): ?PDO {
    global $dbHost, $dbUser, $dbPass, $dbName;
    try {
        $dsn = "mysql:host={$dbHost};dbname={$dbName};charset=utf8mb4";
        return new PDO($dsn, $dbUser, $dbPass, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
        ]);
    } catch (Exception $e) {
        dbg("DB Error: " . $e->getMessage());
        return null;
    }
}

// Safe logging
function dbg(string $msg): void {
    global $logFile;
    @file_put_contents(
        $logFile, 
        "[" . date("Y-m-d H:i:s") . "] " . $msg . PHP_EOL, 
        FILE_APPEND | LOCK_EX
    );
}

// HMAC signature validation
function valid_signature(string $raw, string $appSecret): bool {
    $sig256 = $_SERVER["HTTP_X_HUB_SIGNATURE_256"] ?? "";
    if ($sig256 && stripos($sig256, "sha256=") === 0) {
        $hash = substr($sig256, 7);
        $calc = hash_hmac("sha256", $raw, $appSecret);
        return hash_equals($hash, $calc);
    }
    return false;
}

// Get user info from Facebook API
function getFacebookUserInfo(string $userId, string $token): array {
    if (empty($token)) return [];
    
    $url = "https://graph.facebook.com/v18.0/{$userId}?fields=first_name,last_name,profile_pic&access_token={$token}";
    
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 5);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, true);
    
    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    
    if ($httpCode === 200 && $response) {
        return json_decode($response, true) ?: [];
    }
    
    return [];
}

// Save Facebook user to database
function saveFacebookUser(PDO $pdo, string $userId, array $userInfo): void {
    $stmt = $pdo->prepare("
        INSERT INTO facebook_users (user_id, first_name, last_name, profile_pic, last_updated) 
        VALUES (?, ?, ?, ?, NOW()) 
        ON DUPLICATE KEY UPDATE 
            first_name = VALUES(first_name),
            last_name = VALUES(last_name), 
            profile_pic = VALUES(profile_pic),
            last_updated = NOW()
    ");
    
    $stmt->execute([
        $userId,
        $userInfo['first_name'] ?? '',
        $userInfo['last_name'] ?? '',
        $userInfo['profile_pic'] ?? ''
    ]);
}

// Save message to database
function saveMessage(PDO $pdo, array $messageData): bool {
    // Check if message already exists
    $stmt = $pdo->prepare("SELECT id FROM facebook_messages WHERE message_id = ?");
    $stmt->execute([$messageData['message_id']]);
    
    if ($stmt->fetch()) {
        dbg("Message already exists: " . $messageData['message_id']);
        return false; // already exists
    }
    
    // Insert new message
    $stmt = $pdo->prepare("
        INSERT INTO facebook_messages 
        (message_id, sender_id, recipient_id, message_text, timestamp, created_at)
        VALUES (?, ?, ?, ?, ?, NOW())
    ");
    
    return $stmt->execute([
        $messageData['message_id'],
        $messageData['sender_id'],
        $messageData['recipient_id'], 
        $messageData['message_text'],
        $messageData['timestamp']
    ]);
}

// Notify NEXUS about new messages
function notifyNEXUS(string $notifyUrl): void {
    if (empty($notifyUrl)) return;
    
    try {
        $ch = curl_init($notifyUrl);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode([
            'event' => 'new_facebook_messages',
            'timestamp' => time()
        ]));
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Content-Type: application/json',
            'User-Agent: FacebookWebhook/1.0'
        ]);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_TIMEOUT, 5);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, true);
        
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        
        if ($response === false) {
            dbg("NEXUS notify failed: CURL error");
        } else {
            dbg("NEXUS notified: HTTP $httpCode");
        }
    } catch (Exception $e) {
        dbg("NEXUS notify exception: " . $e->getMessage());
    }
}

//////////////////////////////////////////
// MAIN WEBHOOK LOGIC
//////////////////////////////////////////

// GET: Facebook verification
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $mode = $_GET['hub_mode'] ?? $_GET['hub.mode'] ?? '';
    $token = $_GET['hub_verify_token'] ?? $_GET['hub.verify_token'] ?? '';
    $challenge = $_GET['hub_challenge'] ?? $_GET['hub.challenge'] ?? '';
    
    if ($mode === 'subscribe' && hash_equals($token, $verifyToken)) {
        echo $challenge;
        exit;
    }
    
    http_response_code(403);
    exit("Invalid verify token or mode.");
}

// POST: Process Facebook events
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    dbg("Method not allowed: " . $_SERVER['REQUEST_METHOD']);
    exit("Method Not Allowed");
}

$raw = file_get_contents('php://input');
dbg("=== NEW FACEBOOK EVENT ===");
dbg("Payload length: " . strlen($raw));

// Validate signature (CRITICAL for security!)
if (!valid_signature($raw, $appSecret)) {
    dbg("INVALID SIGNATURE - BLOCKED");
    http_response_code(403);
    exit("Forbidden");
}

// Parse JSON
$payload = json_decode($raw, true);
if (!is_array($payload)) {
    dbg("JSON decode failed");
    http_response_code(400);
    exit("Bad Request");
}

// Get database connection
$pdo = getDBConnection();
if (!$pdo) {
    dbg("Database connection failed");
    http_response_code(500);
    exit("Database Error");
}

$newMessagesCount = 0;
$entries = $payload['entry'] ?? [];

foreach ($entries as $entry) {
    $entryPageId = (string)($entry['id'] ?? '');
    
    if ($allowedPageId && $entryPageId !== $allowedPageId) {
        dbg("Skipped page {$entryPageId} (not allowed)");
        continue;
    }
    
    // Process MESSAGING events (Facebook Messenger)
    if (isset($entry['messaging']) && is_array($entry['messaging'])) {
        foreach ($entry['messaging'] as $msg) {
            $senderId = (string)($msg['sender']['id'] ?? 'unknown');
            $recipientId = (string)($msg['recipient']['id'] ?? 'unknown');
            $timestamp = (int)($msg['timestamp'] ?? time());
            $messageId = (string)($msg['message']['mid'] ?? '');
            
            $text = '';
            if (isset($msg['message']['text'])) {
                $text = (string)$msg['message']['text'];
            } elseif (isset($msg['postback']['title'])) {
                $text = '[POSTBACK] ' . (string)$msg['postback']['title'];
            }
            
            if (empty($messageId)) {
                $messageId = 'msg_' . $timestamp . '_' . substr(md5($senderId . $text), 0, 8);
            }
            
            dbg("📱 MESSENGER: {$senderId} -> {$recipientId}: " . substr($text, 0, 100));
            
            // Get user info from Facebook API
            $userInfo = getFacebookUserInfo($senderId, $pageAccessToken);
            if (!empty($userInfo)) {
                saveFacebookUser($pdo, $senderId, $userInfo);
            }
            
            // Save message
            $messageData = [
                'message_id' => $messageId,
                'sender_id' => $senderId,
                'recipient_id' => $recipientId,
                'message_text' => $text,
                'timestamp' => $timestamp
            ];
            
            if (saveMessage($pdo, $messageData)) {
                $newMessagesCount++;
                dbg("✅ Message saved: {$messageId}");
            }
        }
    }
    
    // Process FEED events (Posts, Comments)
    if (isset($entry['changes']) && is_array($entry['changes'])) {
        foreach ($entry['changes'] as $change) {
            $val = $change['value'] ?? [];
            if (!is_array($val)) $val = [];
            
            $postType = (string)($val['item'] ?? 'unknown');
            $postId = (string)($val['post_id'] ?? ($val['comment_id'] ?? 'unknown'));
            $message = (string)($val['message'] ?? ($val['post'] ?? ''));
            $fromName = (string)($val['from']['name'] ?? 'Unknown');
            $fromId = (string)($val['from']['id'] ?? 'Unknown');
            
            dbg("📝 FEED: {$postType} from {$fromName}: " . substr($message, 0, 100));
            
            // Save feed events to separate table if needed
            // For now just log them
        }
    }
}

// Notify NEXUS if we have new messages
if ($newMessagesCount > 0) {
    dbg("🚀 Notifying NEXUS about {$newMessagesCount} new messages");
    notifyNEXUS($nexusNotifyUrl);
}

dbg("✅ EVENT PROCESSED - {$newMessagesCount} new messages");
http_response_code(200);
echo 'EVENT_PROCESSED';
?>