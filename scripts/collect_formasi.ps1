param(
    [string]$Session = "sscasn2",
    [switch]$SkipOpen
)

$ErrorActionPreference = "Stop"

$TargetUrl = "https://sscasn.bkn.go.id/daftar-formasi/"
$ApiUrl = "https://api-rekrutmen.bkn.go.id/portal/api/spf"
$ChunkBytes = 1500000

function Parse-EvalString([string]$Raw) {
    $lines = $Raw -split "\r?\n"
    $idx = -1
    for ($i = 0; $i -lt $lines.Count; $i++) {
        if ($lines[$i].StartsWith("eval @ ")) {
            $idx = $i
            break
        }
    }
    $text = if ($idx -ge 0 -and ($idx + 1) -lt $lines.Count) {
        (($lines[($idx + 1)..($lines.Count - 1)]) -join "`n").Trim()
    } else {
        $Raw.Trim()
    }
    if ($text.StartsWith('"') -and $text.EndsWith('"')) {
        return ($text | ConvertFrom-Json)
    }
    return $text
}

try {
    if (-not $SkipOpen) {
        Write-Host "Opening SSCASN page via chrome-use..."
        & chrome-use --session $Session open $TargetUrl | Out-Null
    }

    Write-Host "Fetching & normalizing formasi dataset in browser..."
    $initJs = "fetch('$ApiUrl').then(r=>r.json()).then(d=>{const dict={},map=new Map();const data=(d.data||[]).map(it=>{const ids=[];for(const req of(it.persyaratan||[])){const m=Boolean(req.mandatory);const k=(m?'1':'0')+':'+req.nama;if(!map.has(k)){const id='req_'+(map.size+1);map.set(k,id);dict[id]={nama:req.nama,mandatory:m};}ids.push(map.get(k));}const {persyaratan,...rest}=it;return {...rest,persyaratan_ids:ids};});const payload={collected_at:new Date().toISOString(),source:'$TargetUrl',api:'$ApiUrl',total:data.length,persyaratan_dict:dict,data};window.__spfJsonStr=JSON.stringify(payload);return JSON.stringify({total:data.length,reqs:map.size,bytes:window.__spfJsonStr.length});})"
    $metaRaw = (& chrome-use --session $Session eval $initJs) -join "`n"
    $meta = (Parse-EvalString $metaRaw) | ConvertFrom-Json
    Write-Host "Dataset ready: $($meta.total) records, $($meta.reqs) unique requirements, $($meta.bytes) bytes."

    $sb = New-Object System.Text.StringBuilder
    for ($offset = 0; $offset -lt $meta.bytes; $offset += $ChunkBytes) {
        $end = [Math]::Min($offset + $ChunkBytes, $meta.bytes)
        Write-Host "Reading slice $offset..$end..."
        $sliceRaw = (& chrome-use --session $Session eval "window.__spfJsonStr.slice($offset, $end)") -join "`n"
        $sliceText = Parse-EvalString $sliceRaw
        [void]$sb.Append($sliceText)
    }

    $jsonString = $sb.ToString()
    $dataDir = Join-Path (Get-Location) "data"
    if (-not (Test-Path $dataDir)) {
        New-Item -ItemType Directory -Path $dataDir | Out-Null
    }

    $jsonPath = Join-Path $dataDir "formasi.json"
    $jsPath = Join-Path $dataDir "formasi.js"
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)

    [System.IO.File]::WriteAllText($jsonPath, $jsonString, $utf8NoBom)
    [System.IO.File]::WriteAllText($jsPath, "window.SSCASN_FORMASI = $jsonString;`n", $utf8NoBom)

    Write-Host "Saved $jsonPath and $jsPath successfully."
}
finally {
    try { & chrome-use --session $Session done 2>$null | Out-Null } catch {}
}
