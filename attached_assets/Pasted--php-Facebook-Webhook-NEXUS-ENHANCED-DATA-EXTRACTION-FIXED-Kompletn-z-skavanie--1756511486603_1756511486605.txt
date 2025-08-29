<?php
/**
 * Facebook Webhook → NEXUS - ENHANCED DATA EXTRACTION - FIXED
 * Kompletné získavanie všetkých dostupných údajov s opravenými API volaniami
 */

///////////////////// KONFIG /////////////////////
$verifyToken = 'Misko300mib@';
$allowedPageId = '103642906029873';

// Cesty k súborom
$outputDir = __DIR__ . '/webhook_output';
$logFile = $outputDir . '/webhook_debug.log';
$nexusUrlFile = $outputDir . '/nexus_url.txt';
$bypassFile = $outputDir . '/__ALLOW_UNVERIFIED__';

// Facebook API config
$appSecretPath = '/home/gigantomoda/facebookapi/config/app_secret.json';
$tokenFile = '/home/gigantomoda/facebookapi/config/page_tokens/page_token_103642906029873.json';
$apiKeysPath = '/home/gigantomoda/facebookapi/config/apikeys.json';

// Replit config
$replitUser = 'gigantomoda';
$replitProject = 'SitSelmoWx';
$fallbackUrl = 'https://4369e372-ac7e-49d1-8ce0-0263d6e6d54f-00-3udi2kggt6lrv.kirk.replit.dev/api/facebook/webhook';
$urlCacheTTL = 600;
//////////////////////////////////////////////////

//////////////////////////////////////////
// DEBUG ENDPOINTY
//////////////////////////////////////////

if (isset($_GET['show_nexus_url'])) {
    $currentUrl = getCachedUrl();
    $workingUrl = findWorkingNexusUrl();
    
    echo "<h3>NEXUS URL Status</h3>";
    echo "<strong>Cached URL:</strong> " . htmlspecialchars($currentUrl ?: 'None') . "<br>";
    echo "<strong>Working URL:</strong> " . htmlspecialchars($workingUrl) . "<br>";
    echo "<strong>Fallback URL:</strong> " . htmlspecialchars($fallbackUrl) . "<br>";
    echo "<strong>Cache TTL:</strong> {$urlCacheTTL}s<br>";
    echo "<strong>Bypass enabled:</strong> " . (file_exists($bypassFile) ? 'YES' : 'NO') . "<br>";
    echo "<hr><a href='?clear_cache'>Clear Cache</a> | <a href='?test_webhook'>Test</a> | <a href='?toggle_bypass'>Toggle Bypass</a>";
    exit;
}

if (isset($_GET['clear_cache'])) {
    @unlink($nexusUrlFile);
    echo "✅ Cache cleared. <a href='?show_nexus_url'>Status</a>";
    exit;
}

if (isset($_GET['toggle_bypass'])) {
    if (file_exists($bypassFile)) {
        @unlink($bypassFile);
        echo "✅ Bypass DISABLED. <a href='?show_nexus_url'>Status</a>";
    } else {
        file_put_contents($bypassFile, date('Y-m-d H:i:s'));
        echo "⚠️ Bypass ENABLED. <a href='?show_nexus_url'>Status</a>";
    }
    exit;
}

if (isset($_GET['test_webhook'])) {
    $testUrl = findWorkingNexusUrl();
    $testPayload = json_encode([
        'object' => 'page',
        'entry' => [[
            'id' => $allowedPageId,
            'time' => time(),
            'messaging' => [[
                'sender' => ['id' => 'TEST_USER'],
                'recipient' => ['id' => $allowedPageId],
                'timestamp' => time() * 1000,
                'message' => ['mid' => 'test_' . time(), 'text' => 'Test webhook']
            ]]
        ]]
    ]);
    
    $success = performSecureCurlRequest($testPayload, $testUrl, 1);
    echo ($success ? "✅" : "❌") . " Test result<br>";
    echo "<strong>URL:</strong> " . htmlspecialchars($testUrl) . "<br>";
    echo "<a href='?show_nexus_url'>Back</a>";
    exit;
}

// Init
if (!is_dir($outputDir)) {
    @mkdir($outputDir, 0775, true);
}

//////////////////////////////////////////
// HELPER FUNCTIONS
//////////////////////////////////////////

function dbg(string $msg): void {
    global $logFile;
    @file_put_contents($logFile, "[" . date("Y-m-d H:i:s") . "] " . $msg . PHP_EOL, FILE_APPEND | LOCK_EX);
}

function getAppSecret(): string {
    global $appSecretPath;
    
    if (!file_exists($appSecretPath)) {
        return '';
    }
    
    $raw = @file_get_contents($appSecretPath);
    $data = json_decode($raw ?: '', true);
    
    return (string)($data['app_secret'] ?? trim($raw ?: ''));
}

function getAccessToken(): string {
    global $tokenFile;
    
    if (!file_exists($tokenFile)) {
        dbg("❌ Token file not found: {$tokenFile}");
        return '';
    }
    
    $raw = @file_get_contents($tokenFile);
    $data = json_decode($raw ?: '', true);
    
    $token = (string)($data['access_token'] ?? '');
    if ($token) {
        dbg("✅ Access token loaded (length: " . strlen($token) . ")");
    } else {
        dbg("❌ No access_token in file");
    }
    
    return $token;
}

function validSignature(string $raw, string $appSecret): bool {
    global $bypassFile;
    
    if (file_exists($bypassFile)) {
        dbg("🔐 Signature bypassed (test mode)");
        return true;
    }
    
    $sig256 = $_SERVER["HTTP_X_HUB_SIGNATURE_256"] ?? "";
    if ($sig256 && stripos($sig256, "sha256=") === 0) {
        $received = substr($sig256, 7);
        $calculated = hash_hmac("sha256", $raw, $appSecret);
        return hash_equals($received, $calculated);
    }
    
    $sig1 = $_SERVER["HTTP_X_HUB_SIGNATURE"] ?? "";
    if ($sig1 && stripos($sig1, "sha1=") === 0) {
        $received = substr($sig1, 5);
        $calculated = hash_hmac("sha1", $raw, $appSecret);
        return hash_equals($received, $calculated);
    }
    
    return false;
}

// Vytvorí appsecret_proof pre API volania
function createAppSecretProof(string $accessToken, string $appSecret): string {
    return hash_hmac('sha256', $accessToken, $appSecret);
}

// Získa detailné informácie o užívateľovi - OPRAVENÁ verzia s appsecret_proof
function getUserDetails(string $userId): array {
    $accessToken = getAccessToken();
    $appSecret = getAppSecret();
    
    if (!$accessToken || !$appSecret) {
        dbg("❌ Missing access token or app secret for user: {$userId}");
        return createUserFallback($userId);
    }
    
    try {
        // Vytvor appsecret_proof
        $appSecretProof = createAppSecretProof($accessToken, $appSecret);
        
        $url = "https://graph.facebook.com/v18.0/{$userId}?fields=first_name,last_name,profile_pic&access_token={$accessToken}&appsecret_proof={$appSecretProof}";
        
        dbg("🔍 API Call with appsecret_proof for: {$userId}");
        
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 8,
            CURLOPT_CONNECTTIMEOUT => 3,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_USERAGENT => 'FacebookWebhook/2.1'
        ]);
        
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error = curl_error($ch);
        curl_close($ch);
        
        if ($error) {
            dbg("❌ CURL error for user {$userId}: {$error}");
            return createUserFallback($userId);
        }
        
        if ($httpCode === 200 && $response) {
            $data = json_decode($response, true);
            
            if (isset($data['error'])) {
                $errorMsg = $data['error']['message'] ?? 'Unknown error';
                $errorCode = $data['error']['code'] ?? 'N/A';
                dbg("❌ FB API Error {$errorCode}: {$errorMsg} (User: {$userId})");
                return createUserFallback($userId);
                
            } else if (isset($data['first_name']) || isset($data['last_name'])) {
                // Úspešne získané dáta
                $fullName = trim(($data['first_name'] ?? '') . ' ' . ($data['last_name'] ?? ''));
                $data['name'] = $fullName ?: 'User ' . substr($userId, -4);
                $data['id'] = $userId;
                
                dbg("👤 SUCCESS: User details for {$userId}: {$data['name']}");
                return $data;
                
            } else {
                dbg("❌ Invalid API response structure for user {$userId}");
                return createUserFallback($userId);
            }
        } else {
            dbg("❌ API call failed: HTTP {$httpCode} for user {$userId}");
        }
        
    } catch (Exception $e) {
        dbg("❌ Exception in getUserDetails: " . $e->getMessage());
    }
    
    return createUserFallback($userId);
}

// Pokus o získanie cez Page API (len pre verejných užívateľov)
function getPublicUserDetails(string $userId): array {
    $accessToken = getAccessToken();
    if (!$accessToken) {
        return createUserFallback($userId);
    }
    
    try {
        $url = "https://graph.facebook.com/v18.0/{$userId}?fields=name,picture&access_token={$accessToken}";
        
        dbg("🔍 Public API attempt for: {$userId}");
        
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 5,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_USERAGENT => 'FacebookPublic/1.0'
        ]);
        
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        
        if ($httpCode === 200 && $response) {
            $data = json_decode($response, true);
            
            if (!isset($data['error']) && isset($data['name'])) {
                dbg("👤 Public API success: {$data['name']} ({$userId})");
                $data['id'] = $userId;
                return $data;
            }
        }
        
        dbg("❌ Public API failed for {$userId} - HTTP {$httpCode}");
        
    } catch (Exception $e) {
        dbg("❌ Public API exception: " . $e->getMessage());
    }
    
    return createUserFallback($userId);
}

// Vytvorí fallback užívateľa s lepším názvom
function createUserFallback(string $userId): array {
    $shortId = substr($userId, -4);
    
    // Rozpoznaj typ užívateľa
    if (strlen($userId) > 15 && is_numeric($userId)) {
        $type = 'Messenger User';
    } else {
        $type = 'FB User';
    }
    
    return [
        'id' => $userId,
        'name' => $type . ' ' . $shortId,
        'first_name' => $type,
        'last_name' => $shortId,
        '_fallback' => true,
        '_type' => strtolower(str_replace(' ', '_', $type))
    ];
}

// Získa detaily o poste z Facebook API
function getPostDetails(string $postId): array {
    $accessToken = getAccessToken();
    if (!$accessToken) {
        return ['id' => $postId];
    }
    
    try {
        $url = "https://graph.facebook.com/v18.0/{$postId}?fields=message,story,created_time,updated_time,type,status_type,permalink_url,from{id,name,picture},attachments{media,url,description}&access_token={$accessToken}";
        
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 5,
            CURLOPT_SSL_VERIFYPEER => true
        ]);
        
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        
        if ($httpCode === 200 && $response) {
            $data = json_decode($response, true);
            if (!isset($data['error'])) {
                dbg("📄 Post details loaded: {$postId}");
                return $data;
            }
        }
        
    } catch (Exception $e) {
        dbg("❌ Post API error: " . $e->getMessage());
    }
    
    return ['id' => $postId];
}

// Získa detaily o komentári
function getCommentDetails(string $commentId): array {
    $accessToken = getAccessToken();
    if (!$accessToken) {
        return ['id' => $commentId];
    }
    
    try {
        $url = "https://graph.facebook.com/v18.0/{$commentId}?fields=message,created_time,from{id,name,picture},attachment{media,url},parent{id,from}&access_token={$accessToken}";
        
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 5,
            CURLOPT_SSL_VERIFYPEER => true
        ]);
        
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        
        if ($httpCode === 200 && $response) {
            $data = json_decode($response, true);
            if (!isset($data['error'])) {
                dbg("💬 Comment details loaded: {$commentId}");
                return $data;
            }
        }
        
    } catch (Exception $e) {
        dbg("❌ Comment API error: " . $e->getMessage());
    }
    
    return ['id' => $commentId];
}

// Spracuje messenger udalosť a obohacuje o dáta
function processMessengerEvent(array $messageEvent): array {
    $enhanced = $messageEvent;
    
    // Získaj detaily o odosielateľovi
    if (isset($messageEvent['sender']['id'])) {
        $senderId = $messageEvent['sender']['id'];
        dbg("🔍 Processing messenger user: {$senderId}");
        
        $userDetails = getUserDetails($senderId);
        $enhanced['sender'] = array_merge($messageEvent['sender'], $userDetails);
        
        dbg("✅ Enhanced sender: " . ($userDetails['name'] ?? $senderId));
    }
    
    // Získaj detaily o príjemcovi (ak nie je stránka)
    if (isset($messageEvent['recipient']['id']) && $messageEvent['recipient']['id'] !== $GLOBALS['allowedPageId']) {
        $recipientId = $messageEvent['recipient']['id'];
        $recipientDetails = getUserDetails($recipientId);
        $enhanced['recipient'] = array_merge($messageEvent['recipient'], $recipientDetails);
    }
    
    // Spracuj rôzne typy správ
    if (isset($messageEvent['message'])) {
        $enhanced['event_type'] = 'message';
        
        // Pridaj info o prílohách
        if (isset($messageEvent['message']['attachments'])) {
            $enhanced['has_attachments'] = true;
            $enhanced['attachment_count'] = count($messageEvent['message']['attachments']);
            
            foreach ($messageEvent['message']['attachments'] as $i => $attachment) {
                if (isset($attachment['payload']['url'])) {
                    $enhanced['message']['attachments'][$i]['direct_url'] = $attachment['payload']['url'];
                }
            }
        }
    } elseif (isset($messageEvent['delivery'])) {
        $enhanced['event_type'] = 'delivery';
    } elseif (isset($messageEvent['read'])) {
        $enhanced['event_type'] = 'read';
    } elseif (isset($messageEvent['postback'])) {
        $enhanced['event_type'] = 'postback';
    } else {
        $enhanced['event_type'] = 'unknown';
    }
    
    return $enhanced;
}

// Spracuje feed udalosť (posty, komentáre, lajky)
function processFeedEvent(array $change): array {
    $enhanced = $change;
    $value = $change['value'] ?? [];
    
    // Získaj detaily o autorovi
    if (isset($value['from']['id'])) {
        $authorId = $value['from']['id'];
        dbg("🔍 Processing feed user: {$authorId}");
        
        $userDetails = getUserDetails($authorId);
        $enhanced['value']['from'] = array_merge($value['from'], $userDetails);
        
        dbg("✅ Enhanced author: " . ($userDetails['name'] ?? $authorId));
    }
    
    // Spracuj rôzne typy feed udalostí
    $item = $value['item'] ?? 'unknown';
    
    switch ($item) {
        case 'post':
        case 'status':
            if (isset($value['post_id'])) {
                $postDetails = getPostDetails($value['post_id']);
                $enhanced['value']['post_details'] = $postDetails;
            }
            break;
            
        case 'comment':
            if (isset($value['comment_id'])) {
                $commentDetails = getCommentDetails($value['comment_id']);
                $enhanced['value']['comment_details'] = $commentDetails;
            }
            if (isset($value['post_id'])) {
                $postDetails = getPostDetails($value['post_id']);
                $enhanced['value']['post_details'] = $postDetails;
            }
            break;
            
        case 'like':
        case 'reaction':
            if (isset($value['post_id'])) {
                $postDetails = getPostDetails($value['post_id']);
                $enhanced['value']['post_details'] = $postDetails;
            }
            if (isset($value['comment_id'])) {
                $commentDetails = getCommentDetails($value['comment_id']);
                $enhanced['value']['comment_details'] = $commentDetails;
            }
            break;
    }
    
    return $enhanced;
}

// Vytvorí kompletný obohacený payload
function createEnhancedPayload(array $originalPayload): array {
    $enhanced = $originalPayload;
    
    dbg("🔍 Starting payload enhancement...");
    
    foreach ($enhanced['entry'] as $entryIndex => $entry) {
        if (isset($entry['messaging'])) {
            dbg("📱 Processing " . count($entry['messaging']) . " messaging events");
            foreach ($entry['messaging'] as $msgIndex => $messageEvent) {
                $enhanced['entry'][$entryIndex]['messaging'][$msgIndex] = processMessengerEvent($messageEvent);
            }
        }
        
        if (isset($entry['changes'])) {
            dbg("📄 Processing " . count($entry['changes']) . " feed changes");
            foreach ($entry['changes'] as $changeIndex => $change) {
                $enhanced['entry'][$entryIndex]['changes'][$changeIndex] = processFeedEvent($change);
            }
        }
    }
    
    // Pridaj metadata
    $enhanced['_enhanced'] = [
        'processed_at' => date('c'),
        'source' => 'gigantomoda-webhook',
        'version' => '2.1',
        'enhancements' => [
            'user_details' => true,
            'post_details' => true,
            'comment_details' => true,
            'attachment_urls' => true
        ]
    ];
    
    dbg("✅ Payload enhancement complete");
    
    return $enhanced;
}

function isAllowedNexusHost(string $url): bool {
    $parsed = parse_url($url);
    $host = strtolower($parsed['host'] ?? '');
    
    $allowedPatterns = [
        '~^.*\.repl\.co$~',
        '~^.*\.replit\.dev$~',
        '~^.*\.giganto-moda\.sk$~'
    ];
    
    foreach ($allowedPatterns as $pattern) {
        if (preg_match($pattern, $host)) {
            return true;
        }
    }
    
    return false;
}

function getCachedUrl(): ?string {
    global $nexusUrlFile, $urlCacheTTL;
    
    if (!file_exists($nexusUrlFile)) {
        return null;
    }
    
    if (time() - filemtime($nexusUrlFile) > $urlCacheTTL) {
        return null;
    }
    
    return trim(file_get_contents($nexusUrlFile) ?: '');
}

function quickHealthCheck(string $url): bool {
    if (!isAllowedNexusHost($url)) {
        return false;
    }
    
    try {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 3,
            CURLOPT_CONNECTTIMEOUT => 2,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_USERAGENT => 'WebhookHealth/1.0'
        ]);
        
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        
        return $httpCode >= 200 && $httpCode < 500;
        
    } catch (Exception $e) {
        return false;
    }
}

function findWorkingNexusUrl(): string {
    global $nexusUrlFile, $fallbackUrl, $replitUser, $replitProject;
    
    $cachedUrl = getCachedUrl();
    if ($cachedUrl && quickHealthCheck($cachedUrl)) {
        dbg("✅ Cached URL works: $cachedUrl");
        return $cachedUrl;
    }
    
    $candidates = [
        "https://{$replitProject}--{$replitUser}.repl.co/api/facebook/webhook",
        "https://{$replitProject}.{$replitUser}.repl.co/api/facebook/webhook",
        "https://{$replitUser}-{$replitProject}.repl.co/api/facebook/webhook"
    ];
    
    foreach ($candidates as $candidate) {
        if (quickHealthCheck($candidate)) {
            file_put_contents($nexusUrlFile, $candidate);
            dbg("🔍 Pattern match works: $candidate");
            return $candidate;
        }
    }
    
    if ($fallbackUrl && quickHealthCheck($fallbackUrl)) {
        file_put_contents($nexusUrlFile, $fallbackUrl);
        dbg("✅ Fallback works: $fallbackUrl");
        return $fallbackUrl;
    }
    
    dbg("❌ No working URL found, using fallback");
    return $fallbackUrl;
}

function performSecureCurlRequest(string $payload, string $url, int $attempt): bool {
    global $apiKeysPath;
    
    $nexusSecret = '';
    if (file_exists($apiKeysPath)) {
        $raw = @file_get_contents($apiKeysPath);
        $data = json_decode($raw ?: '', true);
        $nexusSecret = (string)($data['nexus_shared_secret'] ?? '');
    }
    
    $headers = [
        'Content-Type: application/json',
        'User-Agent: GigantomdaWebhook/3.0',
        'X-Forwarded-From: giganto-moda.sk',
        'X-Attempt: ' . $attempt,
        'X-Facebook-Webhook: true',
        'X-Source: gigantomoda-enhanced',
        'X-Enhanced: true'
    ];
    
    if ($nexusSecret) {
        $signature = hash_hmac('sha256', $payload, $nexusSecret);
        $headers[] = 'X-Giganto-Signature: sha256=' . $signature;
        dbg("🔐 Signed with shared secret");
    } else {
        dbg("📤 Sending without signature");
    }
    
    dbg("🚀 NEXUS attempt $attempt: " . parse_url($url, PHP_URL_HOST));
    
    try {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => $payload,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 15,
            CURLOPT_CONNECTTIMEOUT => 5,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_HTTP_VERSION => CURL_HTTP_VERSION_2TLS
        ]);
        
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error = curl_error($ch);
        curl_close($ch);
        
        if ($error) {
            dbg("❌ CURL Error: $error");
            return false;
        }
        
        if ($httpCode >= 200 && $httpCode < 300) {
            $shortResponse = substr($response ?: '', 0, 100);
            dbg("✅ NEXUS Success: HTTP $httpCode - $shortResponse");
            return true;
        } else {
            $shortResponse = substr($response ?: '', 0, 100);
            dbg("❌ NEXUS Error: HTTP $httpCode - $shortResponse");
            return false;
        }
        
    } catch (Exception $e) {
        dbg("❌ NEXUS Exception: " . $e->getMessage());
        return false;
    }
}

function forwardToNexus(string $payload): bool {
    $maxRetries = 2;
    
    for ($attempt = 1; $attempt <= $maxRetries; $attempt++) {
        $nexusUrl = findWorkingNexusUrl();
        
        if (performSecureCurlRequest($payload, $nexusUrl, $attempt)) {
            return true;
        }
        
        if ($attempt < $maxRetries) {
            dbg("🔄 Retry with fresh URL...");
            @unlink($GLOBALS['nexusUrlFile']);
            sleep(1);
        }
    }
    
    return false;
}

function saveEnhancedBackup(string $enhancedData): void {
    global $outputDir;
    
    try {
        $backupFile = $outputDir . '/enhanced_backup.json';
        $entry = [
            'timestamp' => date('c'),
            'data' => json_decode($enhancedData, true)
        ];
        
        $existing = [];
        if (file_exists($backupFile)) {
            $existing = json_decode(file_get_contents($backupFile) ?: '[]', true) ?: [];
        }
        
        $existing[] = $entry;
        
        // Keep only last 100 entries
        if (count($existing) > 100) {
            $existing = array_slice($existing, -100);
        }
        
        file_put_contents($backupFile, json_encode($existing, JSON_PRETTY_PRINT));
        dbg("💾 Enhanced backup saved");
        
    } catch (Exception $e) {
        dbg("Backup error: " . $e->getMessage());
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
    
    dbg("📋 GET Verification: mode={$mode}, token=" . substr($token, 0, 10) . "...");
    
    if ($mode === 'subscribe' && hash_equals($token, $verifyToken)) {
        dbg("✅ Facebook verification SUCCESS");
        echo $challenge;
        exit;
    }
    
    dbg("❌ Verification FAILED");
    http_response_code(403);
    exit("Invalid verify token or mode.");
}

// Only POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    exit("Method Not Allowed");
}

// Get payload
$rawPayload = file_get_contents('php://input') ?: '';
$payloadSize = strlen($rawPayload);

dbg("=====================================");
dbg("🔥 ENHANCED WEBHOOK v2.1 - GIGANTOMODA → NEXUS");
dbg("📦 Payload: {$payloadSize} bytes");
dbg("🌐 IP: " . ($_SERVER['REMOTE_ADDR'] ?? 'unknown'));

// Signature validation
$appSecret = getAppSecret();
if (!validSignature($rawPayload, $appSecret)) {
    dbg("❌ SIGNATURE validation FAILED");
    http_response_code(401);
    exit("Unauthorized");
}

dbg("✅ Signature validated");

// Parse JSON
$payload = json_decode($rawPayload, true);
if (!is_array($payload)) {
    dbg("❌ JSON decode failed");
    http_response_code(400);
    exit("Bad Request");
}

// Check our page
$hasOurPage = false;
foreach ($payload['entry'] ?? [] as $entry) {
    if (($entry['id'] ?? '') === $allowedPageId) {
        $hasOurPage = true;
        dbg("✅ Found GIGANTOMODA page: {$entry['id']}");
        break;
    }
}

if (!$hasOurPage) {
    dbg("⚠️ No events for our page - ignored");
    http_response_code(200);
    echo 'EVENT_IGNORED';
    exit;
}

// ENHANCED PROCESSING - Obohacuj payload o kompletné dáta
dbg("🔍 Starting enhanced processing...");
$enhancedPayload = createEnhancedPayload($payload);
$enhancedJson = json_encode($enhancedPayload, JSON_PRETTY_PRINT);

dbg("✨ Enhancement complete - payload size: " . strlen($enhancedJson) . " bytes (was: {$payloadSize})");

// Log čo sme obohacovali
foreach ($enhancedPayload['entry'] ?? [] as $entry) {
    if (isset($entry['messaging'])) {
        foreach ($entry['messaging'] as $msg) {
            $type = $msg['event_type'] ?? 'unknown';
            $senderName = $msg['sender']['name'] ?? $msg['sender']['id'] ?? 'unknown';
            $text = $msg['message']['text'] ?? '[no text]';
            $fallback = isset($msg['sender']['_fallback']) ? ' (fallback)' : '';
            dbg("💬 ENHANCED Messenger - {$type} from {$senderName}{$fallback}: " . substr($text, 0, 50));
        }
    }
    
    if (isset($entry['changes'])) {
        foreach ($entry['changes'] as $change) {
            $item = $change['value']['item'] ?? 'unknown';
            $authorName = $change['value']['from']['name'] ?? $change['value']['from']['id'] ?? 'unknown';
            $message = $change['value']['message'] ?? $change['value']['comment_details']['message'] ?? '';
            $fallback = isset($change['value']['from']['_fallback']) ? ' (fallback)' : '';
            dbg("📄 ENHANCED Feed - {$item} by {$authorName}{$fallback}: " . substr($message, 0, 50));
        }
    }
}

// Forward enhanced payload to NEXUS
$forwardSuccess = forwardToNexus($enhancedJson);

if ($forwardSuccess) {
    dbg("🎉 SUCCESS - Enhanced data forwarded to NEXUS");
    http_response_code(200);
    echo 'EVENT_PROCESSED';
} else {
    dbg("⚠️ NEXUS failed - saving enhanced backup");
    saveEnhancedBackup($enhancedJson);
    
    http_response_code(200);
    echo 'EVENT_PROCESSED_BACKUP';
}

dbg("✅ Enhanced processing complete");
dbg("=====================================");
?>