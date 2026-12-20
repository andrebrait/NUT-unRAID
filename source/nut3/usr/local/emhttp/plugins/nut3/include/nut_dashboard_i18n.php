<?php
/* Localized strings used by the dashboard tile. */
function nut_dashboard_locale(): string {
    // Unraid provides the current locale on rendered pages; the display setting
    // is a fallback when that context is not present.
    $locale = $GLOBALS['locale'] ?? $_SESSION['locale'] ?? $GLOBALS['display']['locale'] ?? null;
    if (is_string($locale)) return $locale;
    $settings = @parse_ini_file('/boot/config/plugins/dynamix/dynamix.cfg', true) ?: [];
    return (string)($settings['display']['locale'] ?? '');
}

function nut_dashboard_catalog(string $locale): array {
    if (!preg_match('/^[a-z]{2}_[A-Z]{2}$/D', $locale)) return [];
    $file = __DIR__ . '/../lang/' . $locale . '.json';
    if (!is_file($file)) return [];
    $catalog = json_decode((string)file_get_contents($file), true);
    return is_array($catalog) ? $catalog : [];
}
