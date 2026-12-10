<?php
// Minimal mail sender: SMTP (AUTH LOGIN over TLS) when configured, PHP mail() otherwise.
declare(strict_types=1);

function kw_header_safe(string $s): string {
    return trim(preg_replace('/[\r\n]+/', ' ', $s) ?? '');
}

function kw_encode_header(string $s): string {
    return preg_match('/[^\x20-\x7E]/', $s) ? '=?UTF-8?B?' . base64_encode($s) . '?=' : $s;
}

function kw_send_mail(array $cfg, string $to, string $subject, string $body, string $replyTo, string $replyName): bool {
    $subject = kw_encode_header(kw_header_safe($subject));
    $from = kw_header_safe($cfg['from']);
    $fromName = kw_encode_header(kw_header_safe($cfg['from_name']));
    $replyTo = filter_var($replyTo, FILTER_VALIDATE_EMAIL) ? $replyTo : $from;
    $replyName = kw_encode_header(kw_header_safe($replyName));

    $headers = [
        'From' => "{$fromName} <{$from}>",
        'Reply-To' => "{$replyName} <{$replyTo}>",
        'MIME-Version' => '1.0',
        'Content-Type' => 'text/plain; charset=UTF-8',
        'Content-Transfer-Encoding' => '8bit',
        'X-Mailer' => 'KlassicWheels-Web',
    ];
    $body = str_replace(["\r\n", "\r"], "\n", $body);

    $smtp = $cfg['smtp'] ?? [];
    if (!empty($smtp['host'])) {
        return kw_smtp($smtp, $from, $to, $subject, $headers, $body);
    }
    $h = '';
    foreach ($headers as $k => $v) $h .= "$k: $v\r\n";
    return @mail($to, $subject, $body, $h, '-f' . $from);
}

function kw_smtp(array $s, string $from, string $to, string $subject, array $headers, string $body): bool {
    $host = ($s['secure'] ?? 'ssl') === 'ssl' ? 'ssl://' . $s['host'] : $s['host'];
    $fp = @stream_socket_client($host . ':' . (int) $s['port'], $errno, $err, 15);
    if (!$fp) { error_log("kw smtp connect: $err"); return false; }
    stream_set_timeout($fp, 15);
    $read = static function () use ($fp): string {
        $out = '';
        while (($line = fgets($fp, 515)) !== false) { $out .= $line; if (isset($line[3]) && $line[3] === ' ') break; }
        return $out;
    };
    $cmd = static function (string $c, array $ok) use ($fp, $read): bool {
        if ($c !== '') fwrite($fp, $c . "\r\n");
        $r = $read();
        if (!in_array((int) substr($r, 0, 3), $ok, true)) { error_log('kw smtp: ' . trim($r)); return false; }
        return true;
    };
    $ehlo = 'EHLO ' . (gethostname() ?: 'localhost');
    $ok = $cmd('', [220]) && $cmd($ehlo, [250]);
    if ($ok && ($s['secure'] ?? '') === 'tls') {
        $ok = $cmd('STARTTLS', [220]) && stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT) && $cmd($ehlo, [250]);
    }
    $ok = $ok && $cmd('AUTH LOGIN', [334]) && $cmd(base64_encode($s['user']), [334]) && $cmd(base64_encode($s['pass']), [235])
        && $cmd("MAIL FROM:<$from>", [250]) && $cmd("RCPT TO:<$to>", [250, 251]) && $cmd('DATA', [354]);
    if ($ok) {
        $msg = "To: <$to>\r\nSubject: $subject\r\nDate: " . date('r') . "\r\n";
        foreach ($headers as $k => $v) $msg .= "$k: $v\r\n";
        $data = preg_replace('/^\./m', '..', str_replace("\n", "\r\n", $body));
        $ok = $cmd($msg . "\r\n" . $data . "\r\n.", [250]);
    }
    @fwrite($fp, "QUIT\r\n");
    fclose($fp);
    return $ok;
}
