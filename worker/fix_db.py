import asyncio, asyncpg, os, json
from dotenv import load_dotenv
load_dotenv(override=True)

async def main():
    conn = await asyncpg.connect(os.getenv('DATABASE_URL'))
    rows = await conn.fetch('SELECT id, config FROM agents')
    for row in rows:
        cfg = json.loads(row['config']) if isinstance(row['config'], str) else row['config']
        if 'tts' in cfg and cfg['tts'].get('voice_id') == '694f9389-aac1-45b6-b726-9d9369183238':
            cfg['tts']['voice_id'] = 'e07c00bc-4134-4eae-9ea4-1a55fb45746b'
            cfg['tts']['model'] = 'sonic-english'
            await conn.execute('UPDATE agents SET config = $1::jsonb WHERE id = $2', json.dumps(cfg), row['id'])
            print(f"Updated agent {row['id']}")
    await conn.close()

asyncio.run(main())
