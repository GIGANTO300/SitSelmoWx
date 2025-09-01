<?php
/**
 * Webhook v28 – Giganto Simplified
 * Odstránené všetky blokujúce kontroly
 * Zachytáva VŠETKY správy do DB aj CSV
 */

declare(strict_types=1);
error_reporting(E_ALL);
ini_set("display_errors","0");
ini_set("log_errors","1");
date_default_timezone_set("Europe/Bratislava");
mb_internal_encoding("UTF-8");

/* ====== KONFIG ====== */
$GRAPH_VER      = "v23.0";
$BASE_DIR       = __DIR__;
$OUT_DIR        = $BASE_DIR . "/webhook_output";
$LOG_FILE       = $BASE_DIR . "/webhook_debug.log";
$REQ_TAP        = $BASE_DIR . "/request_tap.log";
$VERIFY_TOKEN   = "giganto_webhook_2024";
$ALLOWED_PAGES  = ["103642906029873"];
$CONFIG_DIR     = "/home/gigantomoda/facebookapi/config";
$METRICS_FILE   = $BASE_DIR . "/metrics.json";

/* CSV */
if (!is_dir($OUT_DIR)) { @mkdir($OUT_DIR, 0775, true); }
$CSV = [
  "msg_in"   => $OUT_DIR . "/messages_in.csv",
  "msg_out"  => $OUT_DIR . "/messages_out.csv",
  "feed_c"   => $OUT_DIR . "/feed_comments.csv",
  "feed_r"   => $OUT_DIR . "/feed_reactions.csv",
  "feed_p"   => $OUT_DIR . "/feed_posts.csv",
  "people"   => $OUT_DIR . "/people.csv",
];

/* ====== Utils ====== */
function log_line(string $s): void { 
    global $LOG_FILE; 
    @file_put_contents($LOG_FILE, date("[H:i:s]")." ".$s.PHP_EOL, FILE_APPEND); 
}

function tap_request(): void {
    global $REQ_TAP;
    if (($_SERVER['REQUEST_METHOD']??'')==='POST') {
        $fh=@fopen($REQ_TAP,'a'); 
        if($fh){
            fwrite($fh,"---- ".date('c')." REMOTE=".($_SERVER['REMOTE_ADDR']??'')."\n");
            $raw = file_get_contents('php://input'); 
            fwrite($fh,"RAW=".$raw."\n"); 
            fclose($fh); 
            $GLOBALS['__RAW_BODY__']=$raw;
        }
    }
}

function ensure_csv_header(string $path, array $hdr): void {
    if (!file_exists($path) || filesize($path)===0) {
        $f=@fopen($path,"w");
        if($f){ 
            fputcsv($f,$hdr); 
            fclose($f); 
            @chmod($path,0664); 
        }
    }
}

function csv_append(string $path, array $row): void {
    $f=@fopen($path,"a");
    if($f){ 
        fputcsv($f,$row); 
        fclose($f); 
    }
}

/* Config/tokens */
function read_json_file(string $p): ?array { 
    if(!is_file($p)) return null; 
    $raw=@file_get_contents($p); 
    $j=json_decode($raw,true); 
    return is_array($j)?$j:null; 
}

function get_app_secret(): ?string {
    global $CONFIG_DIR;
    $s=read_json_file($CONFIG_DIR."/app_secret.json"); 
    if($s && !empty($s["app_secret"])) return $s["app_secret"];
    $aa=read_json_file($CONFIG_DIR."/app_access_token.json"); 
    if($aa && !empty($aa["app_access_token"])) {
        $parts=explode("|",$aa["app_access_token"],2); 
        if(count($parts)===2) return $parts[1];
    }
    return null;
}

function get_page_token(string $pageId): ?string {
    global $CONFIG_DIR; 
    $p=read_json_file($CONFIG_DIR."/page_tokens/page_token_".$pageId.".json");
    return ($p && !empty($p["access_token"])) ? $p["access_token"] : null;
}

/* Text helpers */
function sanitize_text(?string $s, int $max=2000): string { 
    $s=$s??''; 
    $s=preg_replace('/\s+/u',' ',$s); 
    $s=trim($s); 
    if(mb_strlen($s)>$max) $s=mb_substr($s,0,$max); 
    return $s; 
}

/* ====== Metrics ====== */
class WebhookMetrics {
    private $file;
    public function __construct(string $file){ $this->file = $file; }
    public function increment(string $m): void {
        $metrics=@json_decode((string)@file_get_contents($this->file),true)?:[];
        $hour=date('Y-m-d H:00:00'); 
        if(!isset($metrics[$hour])) $metrics[$hour]=[];
        $metrics[$hour][$m]=($metrics[$hour][$m]??0)+1;
        @file_put_contents($this->file,json_encode($metrics,JSON_UNESCAPED_UNICODE),LOCK_EX);
    }
}
$metrics = new WebhookMetrics($METRICS_FILE);

/* ====== DB layer ====== */
class WebhookDB {
    private $pdo = null;
    private $configPath;
    
    public function __construct(string $configPath='/home/gigantomoda/facebookapi/config/db_webhook.json'){ 
        $this->configPath=$configPath; 
    }
    
    public function connect(): bool {
        if($this->pdo) return true;
        $cfg=json_decode(@file_get_contents($this->configPath),true);
        if(!$cfg) throw new RuntimeException("db config not found");
        
        $dsn=sprintf("%s:host=%s;port=%d;dbname=%s;charset=%s",
            $cfg['driver']??'mysql',
            $cfg['host']??'localhost',
            (int)($cfg['port']??3306),
            $cfg['database'],
            $cfg['charset']??'utf8mb4'
        );
        
        $opt=[ 
            PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC
        ];
        
        $this->pdo=new PDO($dsn,$cfg['username'],$cfg['password'],$opt);
        $this->pdo->exec("SET NAMES utf8mb4");
        $this->pdo->exec("SET time_zone = '+02:00'");
        return true;
    }
    
    private function p(): PDO { 
        if(!$this->pdo) throw new RuntimeException("no DB"); 
        return $this->pdo; 
    }
    
    public function in_msg(array $r): void { 
        try {
            $this->p()->prepare("INSERT INTO messages_in (event_time,page_id,sender_id,sender_name,sender_pic,sender_url,recipient_id,kind,mid,text,meta) VALUES (?,?,?,?,?,?,?,?,?,?,?)")->execute($r); 
        } catch(PDOException $e) {
            if($e->getCode() != 23000) throw $e; // Ignore duplicate entry
        }
    }
    
    public function feed_comment(array $r): void { 
        $this->p()->prepare("INSERT INTO feed_comments (event_time,page_id,post_id,comment_id,verb,from_id,from_name,message,parent_id) VALUES (?,?,?,?,?,?,?,?,?)")->execute($r); 
    }
    
    public function feed_reaction(array $r): void { 
        $this->p()->prepare("INSERT INTO feed_reactions (event_time,page_id,post_id,comment_id,verb,from_id,from_name,reaction_type,parent_id) VALUES (?,?,?,?,?,?,?,?,?)")->execute($r); 
    }
    
    public function feed_post(array $r): void { 
        $this->p()->prepare("INSERT INTO feed_posts (event_time,page_id,post_id,verb,item,message,from_id,from_name,attachments_json) VALUES (?,?,?,?,?,?,?,?,?)")->execute($r); 
    }
    
    public function upsert_person(array $r): void {
        $sql="INSERT INTO people (event_time,page_id,user_id,full_name,profile_pic,profile_url,source) VALUES (?,?,?,?,?,?,?)
              ON DUPLICATE KEY UPDATE full_name=VALUES(full_name), profile_pic=VALUES(profile_pic), profile_url=VALUES(profile_url)";
        $this->p()->prepare($sql)->execute($r);
    }
}

/* ====== Health / Monitor ====== */
if (isset($_GET['health']) || isset($_GET['monitor'])) {
    $stats=['status'=>'ok','timestamp'=>date('c')];
    header('Content-Type: application/json; charset=utf-8'); 
    echo json_encode($stats,JSON_UNESCAPED_UNICODE); 
    exit;
}

/* ====== GET VERIFY ====== */
if (($_SERVER["REQUEST_METHOD"]??"")==="GET") {
    $mode=$_GET["hub_mode"] ?? $_GET["hub.mode"] ?? null; 
    $token=$_GET["hub_verify_token"] ?? $_GET["hub.verify_token"] ?? null; 
    $chall=$_GET["hub_challenge"] ?? $_GET["hub.challenge"] ?? null;
    
    if ($mode==="subscribe" && $token===$VERIFY_TOKEN && !empty($chall)) { 
        log_line("VERIFY OK challenge=$chall"); 
        header("HTTP/1.1 200 OK"); 
        echo $chall; 
        exit; 
    }
    
    log_line("VERIFY FAIL mode=$mode token=$token"); 
    header("HTTP/1.1 403 Forbidden"); 
    echo "Forbidden"; 
    exit;
}

/* ====== POST - HLAVNÉ SPRACOVANIE ====== */
tap_request();

$raw=$GLOBALS['__RAW_BODY__'] ?? file_get_contents("php://input");
$data=json_decode($raw,true); 

if(!is_array($data) || !isset($data['object'],$data['entry'])) { 
    header("HTTP/1.1 200 OK"); 
    echo "ignored"; 
    exit; 
}

$metrics->increment('webhook_received');

// Pripoj DB
$db = null;
try { 
    $db = new WebhookDB(); 
    $db->connect(); 
} catch(Throwable $e){ 
    log_line("DB_FAIL: ".$e->getMessage()); 
}

// CSV headers
ensure_csv_header($CSV["msg_in"], ["event_time","page_id","sender_id","recipient_id","kind","mid","text","meta"]);
ensure_csv_header($CSV["feed_c"], ["event_time","page_id","post_id","comment_id","verb","from_id","from_name","message","parent_id"]);
ensure_csv_header($CSV["feed_r"], ["event_time","page_id","post_id","comment_id","verb","from_id","from_name","reaction_type","parent_id"]);
ensure_csv_header($CSV["feed_p"], ["event_time","page_id","post_id","verb","item","message","from_id","from_name","attachments_json"]);
ensure_csv_header($CSV["people"], ["event_time","page_id","user_id","full_name","profile_pic","profile_url","source"]);

$object=$data["object"]??""; 
if($object!=="page"){ 
    log_line("OBJECT=$object (not page)"); 
    header("HTTP/1.1 200 OK"); 
    echo "ok"; 
    exit;
}

$entries=$data["entry"]??[]; 
if(!is_array($entries)) $entries=[];

foreach($entries as $entry){
    $pageId=(string)($entry["id"]??"unknown"); 
    
    // Kontrola page ID
    if(!in_array($pageId,$ALLOWED_PAGES,true)){ 
        log_line("IGNORED page_id=$pageId"); 
        continue; 
    }
    
    $metrics->increment('page_'.$pageId);
    $evtISO=date('c');

    // MESSAGING - SPRÁVY
    if(!empty($entry["messaging"]) && is_array($entry["messaging"])){
        foreach($entry["messaging"] as $e){
            $sender=(string)($e["sender"]["id"]??""); 
            $rcpt=(string)($e["recipient"]["id"]??"");
            
            // Normálne správy
            if(!empty($e["message"])){
                $mid=(string)($e["message"]["mid"]??""); 
                $text=sanitize_text($e["message"]["text"]??""); 
                $echo=!empty($e["message"]["is_echo"]); 
                $kind=$echo?"ECHO":"MESSAGE";
                
                log_line("MSG IN $kind FROM:$sender TO:$rcpt MID:$mid TEXT:\"".mb_substr($text,0,140)."\"");
                
                // Ulož do CSV
                csv_append($CSV["msg_in"], [$evtISO,$pageId,$sender,$rcpt,$kind,$mid,$text,""]);
                
                // Ulož do DB
                if($db){ 
                    try{
                        $sender_name = "";
                        $sender_pic = "";
                        $sender_url = "";
                        
                        if($sender && $sender !== $pageId){
                            $sender_url = "https://facebook.com/".$sender;
                            $sender_pic = "https://graph.facebook.com/".$sender."/picture?type=large";
                            
                            // Pokús sa získať meno z API
                            $pt = get_page_token($pageId);
                            $sec = get_app_secret();
                            if($pt && $sec){
                                $prof_url = "https://graph.facebook.com/{$GRAPH_VER}/".$sender."?fields=first_name,last_name,profile_pic&access_token=".$pt;
                                $ch = curl_init($prof_url);
                                curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
                                curl_setopt($ch, CURLOPT_TIMEOUT, 5);
                                $resp = curl_exec($ch);
                                $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
                                curl_close($ch);
                                
                                if($code === 200){
                                    $prof = json_decode($resp, true);
                                    if($prof){
                                        $sender_name = trim(($prof["first_name"] ?? "") . " " . ($prof["last_name"] ?? ""));
                                        if(!empty($prof["profile_pic"])) $sender_pic = $prof["profile_pic"];
                                    }
                                }
                            }
                        }
                        
                        $db->in_msg([$evtISO,$pageId,$sender,$sender_name,$sender_pic,$sender_url,$rcpt,$kind,$mid,$text,null]); 
                        
                        // Ulož osobu
                        if($sender && $sender !== $pageId){
                            csv_append($CSV["people"], [$evtISO,$pageId,$sender,$sender_name,$sender_pic,$sender_url,"messaging"]);
                            $db->upsert_person([$evtISO,$pageId,$sender,$sender_name,$sender_pic,$sender_url,"messaging"]);
                        }
                        
                    } catch(Throwable $e){ 
                        log_line("DB_MSG_ERR: ".$e->getMessage()); 
                    } 
                }
                
                $metrics->increment('msg_in');
            }
            
            // Postback
            if(!empty($e["postback"])){
                $payload=sanitize_text($e["postback"]["payload"]??"",500);
                log_line("MSG IN POSTBACK FROM:$sender TO:$rcpt payload=$payload");
                csv_append($CSV["msg_in"], [$evtISO,$pageId,$sender,$rcpt,"POSTBACK","",$payload,""]);
                if($db){ 
                    try{ 
                        $db->in_msg([$evtISO,$pageId,$sender,"","","",$rcpt,"POSTBACK","",$payload,null]); 
                    } catch(Throwable $e){} 
                }
                $metrics->increment('msg_postback');
            }
        }
    }

    // FEED - komentáre, reakcie, posty
    if(!empty($entry["changes"]) && is_array($entry["changes"])){
        foreach($entry["changes"] as $ch){
            if(($ch["field"]??"")!=="feed") continue;
            
            $v=$ch["value"]??[]; 
            if(!is_array($v)) continue;
            
            $item=(string)($v["item"]??""); 
            $verb=(string)($v["verb"]??"");
            $postId=(string)($v["post_id"]??($v["post"]["id"]??""));
            $cid=(string)($v["comment_id"]??""); 
            $msg=sanitize_text($v["message"]??"");
            $from_id=(string)($v["from"]["id"]??""); 
            $from_nm=sanitize_text($v["from"]["name"]??"",400);
            $parent=(string)($v["parent_id"]??""); 
            $react=(string)($v["reaction_type"]??"");

            // Komentáre
            if($item==="comment" || $item==="live_comment"){
                log_line("FEED COMMENT $verb post=$postId cid=$cid from=\"$from_nm\" msg=\"".mb_substr($msg,0,140)."\"");
                csv_append($CSV["feed_c"], [$evtISO,$pageId,$postId,$cid,$verb,$from_id,$from_nm,$msg,$parent]);
                if($db){ 
                    try{ 
                        $db->feed_comment([$evtISO,$pageId,$postId,$cid,$verb,$from_id,$from_nm,$msg,$parent]); 
                    } catch(Throwable $e){ 
                        log_line("DB_FEED_C_ERR: ".$e->getMessage()); 
                    } 
                }
                $metrics->increment('feed_comment');
                
                // Ulož osobu
                if($from_id){
                    $purl="https://facebook.com/".$from_id;
                    $pic="https://graph.facebook.com/".$from_id."/picture?type=large";
                    csv_append($CSV["people"], [$evtISO,$pageId,$from_id,$from_nm,$pic,$purl,"feed"]);
                    if($db){ 
                        try{ 
                            $db->upsert_person([$evtISO,$pageId,$from_id,$from_nm,$pic,$purl,"feed"]); 
                        } catch(Throwable $e){} 
                    }
                }
            }
            
            // Reakcie
            elseif($item==="reaction"){
                log_line("FEED REACTION $verb post=$postId cid=$cid from=\"$from_nm\" type=$react");
                csv_append($CSV["feed_r"], [$evtISO,$pageId,$postId,$cid,$verb,$from_id,$from_nm,$react,$parent]);
                if($db){ 
                    try{ 
                        $db->feed_reaction([$evtISO,$pageId,$postId,$cid,$verb,$from_id,$from_nm,$react,$parent]); 
                    } catch(Throwable $e){ 
                        log_line("DB_FEED_R_ERR: ".$e->getMessage()); 
                    } 
                }
                $metrics->increment('feed_reaction');
            }
            
            // Posty
            else {
                $attachments=$v["attachments"]["data"]??[];
                $att_json=json_encode($attachments,JSON_UNESCAPED_UNICODE);
                log_line("FEED POST $item $verb post=$postId from=\"$from_nm\"");
                csv_append($CSV["feed_p"], [$evtISO,$pageId,$postId,$verb,$item,$msg,$from_id,$from_nm,$att_json]);
                if($db){ 
                    try{ 
                        $db->feed_post([$evtISO,$pageId,$postId,$verb,$item,$msg,$from_id,$from_nm,$att_json]); 
                    } catch(Throwable $e){ 
                        log_line("DB_FEED_P_ERR: ".$e->getMessage()); 
                    } 
                }
                $metrics->increment('feed_post');
            }
        }
    }
}

/* ====== FORWARD TO NEXUS NODE.JS WEBHOOK ====== */
// Forward data to Node.js webhook for processing
try {
    $nexus_webhook_url = "https://" . ($_SERVER['HTTP_HOST'] ?? 'localhost') . ":5000/api/facebook/webhook";
    log_line("NEXUS_FORWARD: Sending to " . $nexus_webhook_url);
    
    $headers = array_merge($_SERVER, [
        'HTTP_CONTENT_TYPE' => 'application/json',
        'HTTP_X_HUB_SIGNATURE_256' => $_SERVER['HTTP_X_HUB_SIGNATURE_256'] ?? '',
    ]);
    
    $ch = curl_init($nexus_webhook_url);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $raw);
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Content-Type: application/json',
        'X-Hub-Signature-256: ' . ($_SERVER['HTTP_X_HUB_SIGNATURE_256'] ?? '')
    ]);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 10);
    curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 5);
    
    $response = curl_exec($ch);
    $http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    
    if ($http_code === 200) {
        log_line("NEXUS_FORWARD: OK");
    } else {
        log_line("NEXUS_FORWARD: HTTP_$http_code response=$response");
    }
} catch(Throwable $e) {
    log_line("NEXUS_FORWARD_ERROR: " . $e->getMessage());
}

header("HTTP/1.1 200 OK"); 
echo "ok"; 
exit;