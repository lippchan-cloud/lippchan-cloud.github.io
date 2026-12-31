#!/bin/bash
set -euo pipefail
base=/opt/qianshan
release=$(pwd -P)
conf=/www/server/panel/vhost/nginx/sanguo-wind.conf
nginx=/www/server/nginx/sbin/nginx
unit=/etc/systemd/system/qianshan.service
http=/www/server/nginx/html/qianshan
ops=docs/qianshan/ops
[[ "$release" == "$base"/releases/* && -f "$conf" && -f "$ops/qianshan.inc" ]]
sha256sum --quiet -c manifest.sha256
"$nginx" -t
old=$(readlink "$base/current" || true)
if [[ -z "$old" ]]; then
  [[ ! -e "$unit" && ! -e "$base/current" && ! -e "$http" && -z "$(ss -Hltn 'sport = :4207')" ]]
fi
verify(){
 curl --max-time 8 -fsS --resolve 150.158.83.85:443:127.0.0.1 "https://150.158.83.85/$1"
}
for site in starfall fishing sanguo-wind; do verify "$site/" | sha256sum > "$site.hash"; done
install -m600 "$conf" before.conf
rollback(){
 trap - ERR
 if [[ -f edited.conf ]] && cmp -s "$conf" edited.conf; then cat before.conf > "$conf"; fi
 if [[ -n "$old" ]]; then
  ln -sfn "$old" "$base/current"
  install -m644 "$old/$ops/qianshan.service" "$unit"
  systemctl daemon-reload; systemctl restart qianshan
 else
  systemctl disable --now qianshan || true
  [[ ! -f "$unit" ]] || mv "$unit" failed.service
  [[ ! -L "$base/current" ]] || mv "$base/current" failed.link
  systemctl daemon-reload
 fi
 "$nginx" -t && "$nginx" -s reload
 exit 1
}
trap rollback ERR
ln -s "$release" "$base/next"
mv -T "$base/next" "$base/current"
install -m644 "$ops/qianshan.service" "$unit"
systemctl daemon-reload
systemctl enable qianshan
systemctl restart qianshan
"$base/runtime/node" --input-type=module -e '
const body=JSON.stringify({requestId:crypto.randomUUID(),timestamp:Date.now(),request:{by:"score"}})
for(let i=0;i<12;i++){
 try{
 const res=await fetch("http://127.0.0.1:4207/qianshan/api/v1/leaders",{method:"POST",headers:{"Content-Type":"application/json"},body})
 if((await res.json()).code===200)process.exit(0)
 }catch{}
 await new Promise(r=>setTimeout(r,400))
}
process.exit(1)'
python3 - "$conf" <<'PY'
from pathlib import Path
import sys
p=Path(sys.argv[1])
orig=Path('before.conf').read_text()
anchor='    location / { return 404; }'
line='    include /opt/qianshan/current/docs/qianshan/ops/qianshan.inc;'
if line not in orig:
 assert orig.count(anchor)==1 and '/qianshan/' not in orig and 'listen 443 ssl;' in orig
 new=orig.replace(anchor,line+'\n'+anchor)
 Path('edited.conf').write_text(new)
 assert p.read_text()==orig
 p.write_text(new)
PY
"$nginx" -t
"$nginx" -s reload
sleep 1
verify qianshan/ | cmp - qianshan/index.html
for site in starfall fishing sanguo-wind; do verify "$site/" | sha256sum | cmp - "$site.hash"; done
install -d -m755 "$http"
install -m644 "$ops/redirect.html" "$http/index.html"
systemctl is-active qianshan
