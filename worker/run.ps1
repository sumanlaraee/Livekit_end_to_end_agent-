# Start the Arcian worker (stable mode — no hot-reload)
# Uses explicit --url to bypass Windows system-level LIVEKIT_URL if it differs

$env:LIVEKIT_API_KEY    = "API7kiYdbZ2XE54"
$env:LIVEKIT_API_SECRET = "UdwOf1l2Z6zlQebN0O9K4AWNvhR8ehCoSxQbTLlNZIVA"
$env:DATABASE_URL       = "postgresql://arcian:arcian123@localhost:5432/arciandb"
$env:LIVEKIT_URL        = "ws://178.128.228.142:7880"
uv run python main.py dev
