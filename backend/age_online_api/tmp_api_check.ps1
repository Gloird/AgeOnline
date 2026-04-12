$ts=[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
$username="test_$ts"
$password='secret123'
$email="$username@example.com"

function Invoke-JsonRequest {
  param([string]$Method,[string]$Uri,[hashtable]$Headers,[object]$BodyObj)
  $params=@{ Method=$Method; Uri=$Uri; TimeoutSec=10; ErrorAction='Stop' }
  if($Headers){ $params.Headers=$Headers }
  if($null -ne $BodyObj){ $params.ContentType='application/json'; $params.Body=($BodyObj | ConvertTo-Json -Depth 10) }
  try { $resp=Invoke-RestMethod @params; [pscustomobject]@{ Ok=$true; Status=200; Body=$resp; ErrorBody=$null } }
  catch {
    $status=$null; $errBody=$null
    if($_.Exception.Response){
      $status=[int]$_.Exception.Response.StatusCode
      try { $sr=New-Object IO.StreamReader($_.Exception.Response.GetResponseStream()); $errBody=$sr.ReadToEnd(); $sr.Close() } catch {}
    }
    [pscustomobject]@{ Ok=$false; Status=$status; Body=$null; ErrorBody=$errBody }
  }
}

$prefixes=@('','/api')
$selected=$null; $reg=$null; $log=$null
foreach($p in $prefixes){
  $base="http://localhost:4000$p"
  $reg=Invoke-JsonRequest -Method 'Post' -Uri "$base/auth/register" -Headers @{} -BodyObj ([ordered]@{ email=$email; username=$username; password=$password })
  if($reg.Ok){
    $log=Invoke-JsonRequest -Method 'Post' -Uri "$base/auth/login" -Headers @{} -BodyObj ([ordered]@{ username=$username; password=$password })
    if($log.Ok){ $selected=$base; break }
  }
}

$token=$null
if($log -and $log.Ok){
  if($log.Body.token){ $token=$log.Body.token }
  elseif($log.Body.access_token){ $token=$log.Body.access_token }
  elseif($log.Body.data.token){ $token=$log.Body.data.token }
  elseif($log.Body.data.access_token){ $token=$log.Body.data.access_token }
}

$castleCreate=$null; $castleList=$null; $castleId=$null; $castleCount=$null
if($token){
  $auth=@{ Authorization="Bearer $token" }
  $castleCreate=Invoke-JsonRequest -Method 'Post' -Uri "$selected/castles" -Headers $auth -BodyObj ([ordered]@{ name='MonChateau' })
  $castleList=Invoke-JsonRequest -Method 'Get' -Uri "$selected/castles" -Headers $auth -BodyObj $null
  if($castleCreate.Ok){ if($castleCreate.Body.id){ $castleId=$castleCreate.Body.id } elseif($castleCreate.Body.data.id){ $castleId=$castleCreate.Body.data.id } }
  if($castleList.Ok){
    if($castleList.Body -is [System.Array]){ $castleCount=$castleList.Body.Count }
    elseif($castleList.Body.data -is [System.Array]){ $castleCount=$castleList.Body.data.Count }
    elseif($castleList.Body.castles -is [System.Array]){ $castleCount=$castleList.Body.castles.Count }
  }
}

[pscustomobject]@{
  BaseUrl=$selected
  Username=$username
  RegisterStatus=if($reg){$reg.Status}else{$null}
  LoginStatus=if($log){$log.Status}else{$null}
  TokenPresent=[bool]$token
  TokenPreview=if($token){$token.Substring(0,[Math]::Min(20,$token.Length))}else{$null}
  CreateCastleStatus=if($castleCreate){$castleCreate.Status}else{$null}
  CastleId=$castleId
  ListCastlesStatus=if($castleList){$castleList.Status}else{$null}
  CastleCount=$castleCount
  RegisterError=if($reg -and -not $reg.Ok){$reg.ErrorBody}else{$null}
  LoginError=if($log -and -not $log.Ok){$log.ErrorBody}else{$null}
} | Format-List
