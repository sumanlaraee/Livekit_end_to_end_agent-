const { RoomServiceClient } = require('livekit-server-sdk');
const dotenv = require('dotenv');
const path = require('path');

// Load .env from backend root
dotenv.config({ path: path.resolve(__dirname, '../.env'), override: true });

const LIVEKIT_URL = process.env.LIVEKIT_URL || 'https://ikit.arcsip.io';
const LIVEKIT_API_KEY = process.env.LIVEKIT_API_KEY;
const LIVEKIT_API_SECRET = process.env.LIVEKIT_API_SECRET;

if (!LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) {
  console.error("❌ Missing LIVEKIT_API_KEY or LIVEKIT_API_SECRET in .env");
  process.exit(1);
}

// Ensure the protocol is http or https for administrative checks
const httpUrl = LIVEKIT_URL.replace(/^wss:\/\//i, 'https://').replace(/^ws:\/\//i, 'http://');

const svc = new RoomServiceClient(httpUrl, LIVEKIT_API_KEY, LIVEKIT_API_SECRET);

async function checkConnection() {
  try {
    const rooms = await svc.listRooms();
    console.log(`✅ LiveKit Connection Verified: ${rooms.length} active rooms found.`);
  } catch (error) {
    const errorString = error.toString();
    if (error?.response?.status === 401 || errorString.includes('401') || errorString.includes('Unauthorized')) {
      console.log('❌ Auth Error: Check your API_KEY and API_SECRET.');
    } else {
      console.log(`❌ Network Error: Could not reach ${httpUrl}. Check DNS or Firewall.`);
      console.error('Details:', error.message);
    }
  }
}

checkConnection();
