<?php
/**
 * Redirect for Facebook page webhook messages
 * All page webhook events should go to index.php
 */

// Simply include the main webhook handler
require_once __DIR__ . '/index.php';
?>