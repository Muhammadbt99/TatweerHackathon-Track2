#!/bin/sh
# Starts Qadimoon behind Cloudflare and Traefik. Every day, brings the train times up to date from
# Etihad Rail's feed (only in this container, never committed); if the feed or the data check fails,
# the times that came with the code stay.
refresh() {
  cp data/stations.json /tmp/stations.json
  if timeout 60 node scripts/refresh-trains.js && node scripts/check-data.js; then echo "Fresh train times."
  else cp /tmp/stations.json data/stations.json.new; mv data/stations.json.new data/stations.json; echo "Could not refresh the train times; keeping ours."; fi
}
# Ask about Liwa needs a Claude API key. It lives beside the visits, in /data/ai.env on the host, never in the image:
#   ANTHROPIC_API_KEY=...
# Without it the app works the same and simply has no Ask.
if [ -f /data/ai.env ]; then set -a; . /data/ai.env; set +a; fi
# The site opens first, with the times that came with the code. A slow feed must never keep it closed.
(while true; do refresh; sleep 86400; done) &
exec python3 serve.py "${PORT:-8000}" --host 0.0.0.0 --allow-host "${SITE:-track2.technebula.org}" --behind-proxy --db /data/visits.db
