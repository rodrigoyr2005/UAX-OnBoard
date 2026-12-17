#!/bin/sh
# Applies pending migrations; seeds the demo data only when the database is new.
set -e
FIRST_RUN=false
[ -f /data/onboard.db ] || FIRST_RUN=true
npx prisma migrate deploy
if [ "$FIRST_RUN" = "true" ]; then
  npx prisma db seed
fi
exec node server.js
