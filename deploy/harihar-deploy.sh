#!/bin/bash
# CD: runs on the company server. Puts the newest commit of main live, but only
# after GitHub CI has passed for it. The build runs as the unprivileged user "harihar".
set -euo pipefail
REPO=vipin2510/harihar-raipur
SRC=/var/lib/harihar/src
WEB=/var/www/harihar
DONE=/var/lib/harihar/deployed
as() { runuser -u harihar -- env HOME=/var/lib/harihar "$@"; }

sha=$(git ls-remote "https://github.com/$REPO" refs/heads/main | cut -f1)
[ -n "$sha" ] || { echo "cannot reach GitHub"; exit 1; }
[ "$sha" = "$(cat $DONE 2>/dev/null || true)" ] && exit 0

ok=$(curl -fsS "https://api.github.com/repos/$REPO/commits/$sha/check-runs?check_name=build" \
  | python3 -c 'import json,sys; r=json.load(sys.stdin)["check_runs"]; print("yes" if r and all(c["conclusion"]=="success" for c in r) else "no")')
[ "$ok" = yes ] || { echo "$sha: CI has not passed (yet), not deploying"; exit 0; }

[ -d $SRC/.git ] || as git clone -q "https://github.com/$REPO" $SRC
as git -C $SRC fetch -q origin main
as git -C $SRC checkout -q --force "$sha"
set -a; . /etc/harihar/build.env; set +a
as env VITE_SUPABASE_URL="$VITE_SUPABASE_URL" VITE_SUPABASE_ANON_KEY="$VITE_SUPABASE_ANON_KEY" \
  VITE_REQUIRE_AUTH="$VITE_REQUIRE_AUTH" sh -c "cd $SRC && npm ci --no-audit --no-fund && npm run build -w app"

out=$SRC/apps/app/dist
[ -s $out/index.html ] || { echo "build produced no index.html"; exit 1; }
[ -z "$(find $out -type l)" ] || { echo "build contains links, refusing"; exit 1; }
rm -rf $WEB.new; cp -r $out $WEB.new; chmod -R a+rX $WEB.new
rm -rf $WEB.prev; [ ! -d $WEB ] || mv $WEB $WEB.prev
mv $WEB.new $WEB
echo "$sha" > $DONE
echo "deployed $sha"
