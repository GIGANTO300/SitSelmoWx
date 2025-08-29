<?php
$verifyToken = 'Misko300mib@';
$outputDir = __DIR__ . '/webhook_output';
$logFile = $outputDir . '/webhook_debug.log';
$allowedPageId = '103642906029873';

// Verifikácia webhooku (PÔVODNÁ LOGIKA)
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if ($_GET['hub_verify_token'] === $verifyToken) {
        echo $_GET['hub_challenge'];
        exit;
    } else {
        http_response_code(403);
        exit("Neplatný token.");
    }
}

// Inicializácia adresára
if (!file_exists($outputDir)) {
    mkdir($outputDir, 0777, true);
}

// Spracovanie POST požiadavky (PÔVODNÁ LOGIKA)
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    file_put_contents($logFile, "\n=== " . date('Y-m-d H:i:s') . " ===\n", FILE_APPEND);
    file_put_contents($logFile, "Prijatá POST požiadavka.\n", FILE_APPEND);

    $input = file_get_contents('php://input');
    file_put_contents($logFile, "RAW INPUT: $input\n", FILE_APPEND);

    $eventData = json_decode($input, true);
    if ($eventData === null) {
        file_put_contents($logFile, "Chyba: JSON decode zlyhalo.\n", FILE_APPEND);
        http_response_code(400);
        exit;
    }

    if (isset($eventData['entry']) && is_array($eventData['entry'])) {
        foreach ($eventData['entry'] as $entry) {
            if (isset($entry['id']) && $entry['id'] === $allowedPageId) {
                file_put_contents($logFile, "Spracovávam udalosť pre stránku: {$entry['id']}\n", FILE_APPEND);
                
                // SPRACOVANIE MESSENGER SPRÁV (pre live commerce)
                if (isset($entry['messaging'])) {
                    foreach ($entry['messaging'] as $messageEvent) {
                        $senderId = $messageEvent['sender']['id'] ?? 'unknown';
                        $recipientId = $messageEvent['recipient']['id'] ?? 'unknown';
                        $message = $messageEvent['message']['text'] ?? '';
                        $timestamp = $messageEvent['timestamp'] ?? time();
                        $messageId = $messageEvent['message']['mid'] ?? '';
                        
                        file_put_contents($logFile, "📱 MESSENGER: Od $senderId: '$message'\n", FILE_APPEND);
                        
                        // Ulož do CSV (ako pôvodne)
                        $csvFile = $outputDir . '/messenger_events.csv';
                        if (!file_exists($csvFile)) {
                            $fp = fopen($csvFile, 'w');
                            fputcsv($fp, ['Event Time', 'Sender ID', 'Recipient ID', 'Message', 'Message ID', 'Timestamp']);
                            fclose($fp);
                        }
                        
                        $fp = fopen($csvFile, 'a');
                        if ($fp) {
                            fputcsv($fp, [
                                date('Y-m-d H:i:s'),
                                $senderId,
                                $recipientId,
                                $message,
                                $messageId,
                                $timestamp
                            ]);
                            fclose($fp);
                        }
                    }
                }
                
                // SPRACOVANIE FEED EVENTS (komentáre, posty - pôvodná logika)
                if (isset($entry['changes'])) {
                    foreach ($entry['changes'] as $change) {
                        $eventTime = date('Y-m-d H:i:s');
                        $postType = $change['value']['item'] ?? 'unknown';
                        $postId = $change['value']['post_id'] ?? 'unknown';
                        $createdTime = isset($change['value']['created_time']) ? date('Y-m-d H:i:s', $change['value']['created_time']) : 'unknown';
                        $message = $change['value']['message'] ?? '';
                        $fromName = $change['value']['from']['name'] ?? 'Unknown';
                        $fromId = $change['value']['from']['id'] ?? 'Unknown';
                        
                        file_put_contents($logFile, "📝 FEED EVENT: $postType od $fromName: '$message'\n", FILE_APPEND);
                        
                        // Pôvodná CSV logika (zachované)
                        $profileUrl = "https://facebook.com/{$fromId}";
                        $profilePictureUrl = "https://graph.facebook.com/{$fromId}/picture?type=large";
                        
                        $feedCsvFile = $outputDir . '/feed_events.csv';
                        if (!file_exists($feedCsvFile)) {
                            $fp = fopen($feedCsvFile, 'w');
                            fputcsv($fp, ['Event Time', 'Post Type', 'Post ID', 'Created Time', 'Message', 'From Name', 'From ID', 'Profile URL', 'Profile Picture URL']);
                            fclose($fp);
                        }
                        
                        $fp = fopen($feedCsvFile, 'a');
                        if ($fp) {
                            fputcsv($fp, [
                                $eventTime, $postType, $postId, $createdTime, $message, $fromName, $fromId, $profileUrl, $profilePictureUrl
                            ]);
                            fclose($fp);
                        }
                    }
                }
            }
        }
    }

    // 🚀 NEXUS INTEGRÁCIA (bez signature verifikácie)
    try {
        $nexusWebhookUrl = 'https://4369e372-ac7e-49d1-8ce0-0263d6e6d54f-00-3udi2kggt6lrv.kirk.replit.dev/api/facebook/webhook';
        
        $ch = curl_init($nexusWebhookUrl);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, $input);
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Content-Type: application/json',
            'User-Agent: FacebookWebhook/1.0'
        ]);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_TIMEOUT, 10);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
        curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
        
        $nexusResponse = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        
        if (curl_error($ch)) {
            file_put_contents($logFile, "🔴 NEXUS CURL chyba: " . curl_error($ch) . "\n", FILE_APPEND);
        } else {
            file_put_contents($logFile, "🟢 NEXUS webhook: HTTP $httpCode - $nexusResponse\n", FILE_APPEND);
        }
        
        curl_close($ch);
    } catch (Exception $e) {
        file_put_contents($logFile, "🔴 NEXUS webhook exception: " . $e->getMessage() . "\n", FILE_APPEND);
    }

    file_put_contents($logFile, "✅ EVENT_PROCESSED\n", FILE_APPEND);
    echo 'EVENT_PROCESSED';
    exit;
}

file_put_contents($logFile, "❌ Neznáma požiadavka: " . $_SERVER['REQUEST_METHOD'] . "\n", FILE_APPEND);
http_response_code(400);
?>