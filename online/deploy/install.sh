#!/bin/bash
# First install from a fresh staging directory. Never point a write at the game installation.
set -euo pipefail
umask 077
stage=$(pwd -P)
src=$(readlink -f /opt/vzlet-games/current)
base=/opt/vzlet-portal
cfg=/etc/caddy/Caddyfile
domain=vzlet-games.online
test -f "$src/server.mjs"
test ! -e "$base"
test ! -e /var/lib/vzlet-portal
test ! -e /var/lib/vzlet-feed
test ! -e /etc/systemd/system/vzlet-portal.service
test ! -e /etc/systemd/system/vzlet-feed.service
test ! -e /etc/systemd/system/vzlet-feed.timer
! getent passwd vzlet-portal >/dev/null || exit 1
! grep -Fq "$domain" "$cfg" || exit 1
if ss -ltn | grep -q ':32148 '; then exit 1; fi
test -s admin-hash
grep -qxE '[a-f0-9]{64}' admin-hash
systemctl is-active --quiet vzlet-games
systemctl show -p MainPID --value vzlet-games > ru.pid
cp -p "$cfg" caddy.before
{ cat caddy.before; echo; cat deploy/portal.caddy; echo; } > caddy.next
caddy validate --config "$stage/caddy.next" --adapter caddyfile >validate.log 2>&1 || { tail -5 validate.log; exit 1; }
mkdir copy
cp -a "$src"/. copy/
install -m 644 package.json *.mjs copy/
install -m 644 public/*.js public/*.css public/*.html copy/public/
cp -r test copy/
(
  cd copy
  for f in *.mjs public/*.js; do node --check "$f"; done
  node --test test/*.test.mjs > ../test.log || { tail -30 ../test.log; exit 1; }
  tail -8 ../test.log
)
release="$base/releases/$(date -u +%Y%m%dT%H%M%SZ)"
install -d -m 755 "$base" "$base/releases" "$release"
cp -a copy/public copy/content "$release/"
install -m 644 copy/*.mjs copy/package.json "$release/"
ln -s "$release" "$base/current"
useradd -r -M -U -d /var/lib/vzlet-portal -s /usr/sbin/nologin vzlet-portal
install -d -o root -g vzlet-portal -m 0750 /var/lib/vzlet-feed
install -d -o vzlet-portal -g vzlet-portal -m 0700 /var/lib/vzlet-portal
install -m 644 deploy/vzlet-{portal.service,feed.service,feed.timer} /etc/systemd/system/
systemctl daemon-reload
systemctl start vzlet-feed.service
test -s /var/lib/vzlet-feed/events.json
systemctl enable --now vzlet-feed.timer vzlet-portal.service
for i in {1..30}; do
  if curl -sf --max-time 2 http://127.0.0.1:32148/api/me -o me.json; then break; fi
  sleep .3
done
grep -q '"user":null' me.json
curl -fsS http://127.0.0.1:32148/portal.js | cmp - public/portal.js
test "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:32148/api/activities)" = 401
runuser -u vzlet-portal -- env GAMES_DATA=/var/lib/vzlet-portal node "$release/invite.mjs" --hash "$(cat admin-hash)"
runuser -u vzlet-portal -- node -e "const f=require('fs'); const a=JSON.parse(f.readFileSync('/var/lib/vzlet-feed/events.json')); console.log('events',a.events.length,'with roster',a.events.filter(e=>e.people>0).length)"
cmp "$cfg" caddy.before
# Preserve the existing config verbatim. Only append the new virtual host.
cat caddy.next > "$cfg"
if ! caddy reload --config "$cfg" --adapter caddyfile; then
  cat caddy.before > "$cfg"
  exit 1
fi
test "$(systemctl show -p MainPID --value vzlet-games)" = "$(cat ru.pid)"
curl -fsS --max-time 8 https://vzlet-games.ru/api/me
echo "Portal ready $release"
