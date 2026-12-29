# Local static server using Windows PowerShell/.NET; no Python or Node required.
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path $PSScriptRoot).Path.TrimEnd('\') + '\'
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add('http://127.0.0.1:8080/')
try {
    $listener.Start()
    Write-Host 'Daraeiban is running at http://127.0.0.1:8080/' -ForegroundColor Green
    Write-Host 'Keep this window open. Press Ctrl+C to stop.'
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        try {
            $relative = [Uri]::UnescapeDataString($context.Request.Url.AbsolutePath.TrimStart('/'))
            if ([string]::IsNullOrWhiteSpace($relative)) { $relative = 'index.html' }
            $relative = $relative.Replace('/', '\')
            $file = [IO.Path]::GetFullPath((Join-Path $root $relative))
            if (-not $file.StartsWith($root, [StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path -LiteralPath $file -PathType Leaf)) {
                $context.Response.StatusCode = 404
                $bytes = [Text.Encoding]::UTF8.GetBytes('404 - Not Found')
                $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
            } else {
                $ext = [IO.Path]::GetExtension($file).ToLowerInvariant()
                $types = @{ '.html'='text/html; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.json'='application/json; charset=utf-8'; '.webmanifest'='application/manifest+json; charset=utf-8'; '.png'='image/png'; '.jpg'='image/jpeg'; '.jpeg'='image/jpeg'; '.svg'='image/svg+xml'; '.woff2'='font/woff2'; '.ico'='image/x-icon'; '.md'='text/plain; charset=utf-8' }
                if ($types.ContainsKey($ext)) { $context.Response.ContentType = $types[$ext] } else { $context.Response.ContentType = 'application/octet-stream' }
                $bytes = [IO.File]::ReadAllBytes($file)
                $context.Response.Headers['Cache-Control'] = 'no-store, no-cache, must-revalidate'
                $context.Response.Headers['Pragma'] = 'no-cache'
                $context.Response.ContentLength64 = $bytes.Length
                $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
            }
        } catch {
            $context.Response.StatusCode = 500
        } finally {
            $context.Response.OutputStream.Close()
            $context.Response.Close()
        }
    }
} finally {
    if ($listener.IsListening) { $listener.Stop() }
    $listener.Close()
}
