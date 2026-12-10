<?php
// Enquiry form settings. Edit these for the live server.
return [
    // Where enquiries are delivered (careers enquiries go to 'careers').
    'to'       => 'info@klassicwheels.com',
    'careers'  => 'career@klassicwheels.com',
    // Sender address. Must be on the site's own domain so SPF/DMARC pass.
    'from'     => 'website@klassicwheels.com',
    'from_name'=> 'Klassic Wheels website',

    // Optional SMTP (recommended on shared hosting). Leave host empty to use PHP mail().
    'smtp' => [
        'host'     => '',          // e.g. 'smtp.zoho.in' or your cPanel mail host
        'port'     => 465,         // 465 = implicit TLS, 587 = STARTTLS
        'user'     => '',
        'pass'     => '',
        'secure'   => 'ssl',       // 'ssl' or 'tls'
    ],

    // Anti-spam
    'min_seconds'     => 3,     // forms submitted faster than this are bots
    'max_per_hour'    => 5,     // per IP
    // Every enquiry is also appended here (outside of public reach; see storage/.htaccess)
    'log_file'        => __DIR__ . '/storage/enquiries.csv',
    'rate_file'       => __DIR__ . '/storage/rate.json',
];
