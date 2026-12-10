
#!/usr/bin/env bash

set -Eeuo pipefail

# Configuration
PORT=8000
HOST="0.0.0.0"
APP="server.app:app"
VENV=".venv"

# Move to script directory
cd "$(dirname "$0")"

echo "================================"
echo "       GIGA EXCHANGE SERVER"
echo "================================"

# Check Tailscale
if ! command -v tailscale >/dev/null 2>&1; then
    echo "ERROR: Tailscale is not installed."
    exit 1
fi

# Check virtual environment
if [[ ! -x "$VENV/bin/python" ]]; then
    echo "ERROR: Virtual environment not found: $VENV"
    exit 1
fi

# Check Uvicorn
if ! "$VENV/bin/python" -m uvicorn --version >/dev/null 2>&1; then
    echo "ERROR: Uvicorn is not installed in $VENV"
    exit 1
fi

# Check Tailscale connection
if ! tailscale status >/dev/null 2>&1; then
    echo "Connecting to Tailscale..."
    sudo tailscale up
fi

# Start Funnel
echo "Starting Tailscale Funnel..."

sudo tailscale funnel --bg "$PORT"

# Get public URL
HOSTNAME=$(tailscale status --json | python3 -c '
import json, sys
data = json.load(sys.stdin)
print(data["Self"]["DNSName"].rstrip("."))
')

echo ""
echo "================================"
echo "SERVER IS READY"
echo "================================"
echo "Local:  http://localhost:$PORT"
echo "Public: https://$HOSTNAME"
echo "================================"
echo ""

# Start Uvicorn
exec "$VENV/bin/python" -m uvicorn "$APP" \
    --host "$HOST" \
    --port "$PORT"

