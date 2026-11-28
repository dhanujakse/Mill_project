<#
  Fixes the 9 AM WhatsApp daily summary:
    - Meta refused it (#132000) after the daily_summary template got a
      "Requested" line, and
    - each number must sit on the template's matching line (No Response,
      Acknowledged, Booked, Received, Delayed, Requested).

  Needs the server code from 2026-11-28 or later (deploy.ps1 first).

  Run from the project folder in PowerShell:
      .\scripts\fix-daily-summary.ps1
      .\scripts\fix-daily-summary.ps1 -TestNumber 91XXXXXXXXXX

  What it does:
    1. Opens SSH for this PC (AWS firewall).
    2. Reads the daily_summary template from Meta, prints its text, and works
       out which {{n}} is which line from the words next to it.
    3. Sends ONE test summary (first name "Test", today's real counts) to
       -TestNumber, or by default to the first Main Admin's phone in the app.
    4. Only if Meta accepts it: saves META_SUMMARY_FIELDS (the line order) in
       /etc/millmate.env, switches off DAILY_SUMMARY_RECIPIENTS (the summary
       goes only to Main Admins and Sub Admins), keeps a dated backup, and
       restarts the app (about 4 seconds).
    If anything is unclear or Meta refuses, nothing is changed.
  No tokens or secrets are printed.
#>
param(
  [string]$TestNumber = ''
)

$Domain        = 'api.alagiriduplex.com'
$SshKey        = Join-Path $HOME '.ssh\millmate-api.pem'
$AwsProfile    = 'millmate'
$AwsRegion     = 'ap-southeast-2'
$SecurityGroup = 'sg-0045e793bab28ba16'

# ---- 1. Firewall: allow this PC over SSH ----
Write-Host '1/3 Allowing this PC through the AWS firewall (SSH)...'
$myIp = $null
foreach ($ipUrl in 'https://checkip.amazonaws.com', 'https://api.ipify.org', 'https://ifconfig.me/ip') {
  try {
    $candidate = (Invoke-RestMethod -Uri $ipUrl -TimeoutSec 15 -ErrorAction Stop).ToString().Trim()
    if ($candidate -match '^\d{1,3}(\.\d{1,3}){3}$') { $myIp = $candidate; break }
  } catch { }
}
if (-not $myIp) { Write-Host 'Could not find this PC public IP address. Check the internet connection.' -ForegroundColor Red; exit 1 }
$cidrs = aws ec2 describe-security-groups --group-ids $SecurityGroup --profile $AwsProfile --region $AwsRegion `
  --query 'SecurityGroups[0].IpPermissions[?FromPort==`22`].IpRanges[].CidrIp' --output text
if (-not ("$cidrs" -match [regex]::Escape("$myIp/32"))) {
  $perm = "IpProtocol=tcp,FromPort=22,ToPort=22,IpRanges=[{CidrIp=$myIp/32,Description=developer}]"
  aws ec2 authorize-security-group-ingress --group-id $SecurityGroup --ip-permissions $perm `
    --profile $AwsProfile --region $AwsRegion --output text | Out-Null
  if ($LASTEXITCODE -ne 0) { Write-Host 'Could not update the AWS firewall.' -ForegroundColor Red; exit 1 }
  Start-Sleep -Seconds 5
}

# ---- 2. Read the template, test send (node, on the server) ----
$js = @'
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
const say = (s = '') => console.log('  ' + s);
// /etc/millmate.env as plain KEY=VALUE lines (no shell expansion).
const env = {};
for (const line of fs.readFileSync('/etc/millmate.env', 'utf8').split('\n')) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
  if (m) env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
}
const mask = (p) => { const d = String(p || '').replace(/\D/g, ''); return d ? d.slice(0, 2) + '******' + d.slice(-4) : '(none)'; };
const name = env.META_SUMMARY_TEMPLATE_NAME, lang = env.META_TEMPLATE_LANGUAGE;
const token = env.META_ACCESS_TOKEN || env.WHATSAPP_TOKEN, phoneId = env.META_PHONE_NUMBER_ID;
const graph = async (path, opts = {}) => {
  const r = await fetch(`https://graph.facebook.com/v21.0/${path}`, { ...opts, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } });
  return { ok: r.ok, json: await r.json().catch(() => ({})) };
};

// Server must have the new code (META_SUMMARY_FIELDS).
const code = fs.readFileSync('/opt/millmate/server/whatsapp.js', 'utf8');
if (!code.includes('META_SUMMARY_FIELDS')) { say('The server still runs the old code. Run .\\deploy.ps1 first, then this script again.'); console.log('RESULT=OLD_CODE'); process.exit(0); }

// --- Template text from Meta ---
const wabaIds = [];
if (env.META_WABA_ID) wabaIds.push(env.META_WABA_ID);
const dbg = await graph(`debug_token?input_token=${encodeURIComponent(token)}`);
for (const s of dbg.json?.data?.granular_scopes || []) if (/whatsapp_business/.test(s.scope)) for (const id of s.target_ids || []) if (!wabaIds.includes(id)) wabaIds.push(id);
let tpl = null;
for (const id of wabaIds) {
  const t = await graph(`${id}/message_templates?name=${encodeURIComponent(name)}&fields=name,status,language,components&limit=20`);
  tpl = (t.json?.data || []).find(x => x.name === name && x.language === lang) || (t.json?.data || []).find(x => x.name === name) || null;
  if (tpl) break;
}
if (!tpl) { say(`Could not read template "${name}" from Meta. Open WhatsApp Manager > Message templates > ${name} and send me its text.`); console.log('RESULT=NO_TEMPLATE'); process.exit(0); }
const body = (tpl.components || []).find(c => c.type === 'BODY')?.text || '';
say(`Template on Meta: ${tpl.name} [${tpl.language}] status=${tpl.status}`);
say('-----');
for (const l of body.split('\n')) say('| ' + l);
say('-----');

// --- Which {{n}} is which line ---
const nums = [...new Set((body.match(/\{\{(\d+)\}\}/g) || []).map(s => Number(s.replace(/\D/g, ''))))].sort((a, b) => a - b);
const KEYS = [['noResponse', /no\s*-?\s*response|not\s+responded/i], ['acknowledged', /acknowledg/i], ['booked', /book/i], ['received', /receiv|deliver/i], ['delayed', /delay|overdue|late/i], ['requested', /request|pending\s+approval|approval/i]];
const fields = [];
let problem = '';
for (const n of nums) {
  const line = body.split('\n').find(l => l.includes(`{{${n}}}`)) || '';
  const others = (line.match(/\{\{\d+\}\}/g) || []).length;
  // On a line with several blanks, use the words just before this one.
  const text = (others > 1 ? line.split(`{{${n}}}`)[0].split(/\{\{\d+\}\}/).pop() : line.replace(/\{\{\d+\}\}/g, ' ')).trim();
  let key = null;
  if (n === 1 && (/\b(hi|hello|dear|good\s+morning|vanakkam)\b/i.test(text) || !KEYS.some(([, re]) => re.test(text)))) key = 'name';
  else key = (KEYS.find(([, re]) => re.test(text)) || [null])[0];
  if (!key) problem ||= `Cannot tell what {{${n}}} is ("${text}").`;
  else if (fields.includes(key)) problem ||= `Two blanks look like "${key}" ({{${n}}}).`;
  fields.push(key || '?');
  say(`{{${n}}}  ->  ${key || '?'}`.padEnd(28) + `(${text})`);
}
if (nums.length && nums[nums.length - 1] !== nums.length) problem ||= 'The blanks are not numbered 1, 2, 3... in order.';
if (problem) { say(problem + ' Nothing was changed; send me this output.'); console.log('RESULT=UNCLEAR'); process.exit(0); }

// --- Today's counts, the same way the 9 AM job counts them ---
const db = new DatabaseSync(env.DB_PATH || '/var/lib/millmate/alagiri.db', { readOnly: true });
const orders = db.prepare('SELECT status, data FROM requests').all().map(r => { const d = JSON.parse(r.data || '{}'); return { s: r.status || d.status, d }; });
const count = (s) => orders.filter(o => o.s === s).length;
const stats = {
  name: 'Test',
  requested: orders.filter(o => o.s === 'Pending' || (o.s === 'Rejected' && o.d.poNumber && o.d.rejectedFrom !== 'RequestedOrders')).length,
  noResponse: count('No Response'), acknowledged: count('Acknowledged'), booked: count('Booked'),
  received: orders.filter(o => o.s === 'Received' && (!o.d.actualDeliveryDate || isNaN(new Date(o.d.actualDeliveryDate)) || Date.now() - new Date(o.d.actualDeliveryDate) <= 14 * 864e5)).length,
  delayed: count('Delayed')
};
say(`Today in the app: Requested ${stats.requested}, No Response ${stats.noResponse}, Acknowledged ${stats.acknowledged}, Booked ${stats.booked}, Received ${stats.received}, Delayed ${stats.delayed}`);

// --- Test number: -TestNumber, else the first Main Admin's phone ---
let to = String(process.argv[2] || '').replace(/\D/g, '');
if (!to) {
  for (const u of db.prepare("SELECT profile FROM users WHERE role = 'Main Admin' AND enabled = 1 ORDER BY created_at").all()) {
    const p = JSON.parse(u.profile || '{}');
    to = String(p.phone || p.whatsappNumber || p.phoneNumber || '').replace(/\D/g, '');
    if (to) break;
  }
}
if (!to) { console.log('RESULT=NO_NUMBER'); process.exit(0); }
if (to.length === 10) to = '91' + to;

const send = await graph(`${phoneId}/messages`, { method: 'POST', body: JSON.stringify({
  messaging_product: 'whatsapp', to, type: 'template',
  template: { name, language: { code: lang }, components: [{ type: 'body', parameters: fields.map(f => ({ type: 'text', text: String(stats[f]) })) }] }
}) });
if (!send.ok || !send.json?.messages?.[0]?.id) {
  say(`Meta refused the test to ${mask(to)}: ${send.json?.error?.message || 'unknown error'}${send.json?.error?.error_data?.details ? ' - ' + send.json.error.error_data.details : ''}`);
  console.log('RESULT=REFUSED'); process.exit(0);
}
say(`Test summary sent to ${mask(to)}.`);
console.log('FIELDS=' + fields.join(','));
console.log('RESULT=OK');
'@
$js64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes(($js -replace "`r", '')))

$remote = @"
echo '$js64' | base64 -d > /tmp/fix_summary.mjs
OUT=`$(sudo node /tmp/fix_summary.mjs '$($TestNumber -replace '\D', '')' 2>&1 | grep -v ExperimentalWarning | grep -v trace-warnings)
rm -f /tmp/fix_summary.mjs
echo "`$OUT" | grep -v -E '^(RESULT|FIELDS)='
if echo "`$OUT" | grep -q '^RESULT=OK'; then
  FIELDS=`$(echo "`$OUT" | grep '^FIELDS=' | head -1 | cut -d= -f2-)
  sudo cp -p /etc/millmate.env /etc/millmate.env.bak-`$(date +%Y%m%d-%H%M%S)
  sudo sed -i -E '/^META_SUMMARY_FIELDS=/d; /^META_SUMMARY_WITH_REQUESTED=/d; s/^DAILY_SUMMARY_RECIPIENTS=/# DAILY_SUMMARY_RECIPIENTS= (not used: summary goes to Main\/Sub Admins only) /' /etc/millmate.env
  printf '\nMETA_SUMMARY_FIELDS=%s\n' "`$FIELDS" | sudo tee -a /etc/millmate.env > /dev/null
  sudo systemctl restart millmate
  sleep 4
  echo "  Saved META_SUMMARY_FIELDS=`$FIELDS; extra number switched off; app restarted: `$(systemctl is-active millmate)"
  echo 'FIXED'
elif echo "`$OUT" | grep -q '^RESULT=NO_NUMBER'; then
  echo '  No Main Admin has a phone number in the app. Add one in User Management, or pass -TestNumber 91XXXXXXXXXX'
  exit 2
else
  echo '  Nothing was changed on the server.'
  exit 3
fi
"@
$remote64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes(($remote -replace "`r", '')))

Write-Host '2/3 Reading the template from Meta and sending one test summary...'
$out = ssh -i $SshKey -o StrictHostKeyChecking=accept-new -o ConnectTimeout=20 "ubuntu@$Domain" "echo $remote64 | base64 -d | bash"
$code = $LASTEXITCODE
$out | Where-Object { $_ -ne 'FIXED' } | ForEach-Object { Write-Host $_ }

Write-Host '3/3 Result'
if ($code -eq 0 -and ($out -contains 'FIXED')) {
  Write-Host '    Fixed. Check WhatsApp: a summary addressed to "Test" should have arrived.' -ForegroundColor Green
  Write-Host '    Compare each line with the app''s Home screen. Tomorrow 9 AM it goes to the Main Admins and Sub Admins only.' -ForegroundColor Green
  try {
    $h = Invoke-RestMethod -Uri "https://$Domain/api/health" -TimeoutSec 20
    Write-Host "    API health: $($h | ConvertTo-Json -Compress)"
  } catch { Write-Host "    API health check failed: $($_.Exception.Message)" -ForegroundColor Red }
} else {
  Write-Host '    Not fixed - see the lines above and send them to me.' -ForegroundColor Red
  exit 1
}
