import getpass
import psycopg2
from psycopg2.extras import execute_values, Json

LOCAL_URL = "postgresql://postgres:root@localhost:5432/proeduserv_db"

# ProEduServ ke LIVE (Render) database ka External URL paste karo
LIVE_URL = "".join(getpass.getpass("ProEduServ LIVE DB External URL paste karo: ").split()).strip("\"'")
if "sslmode" not in LIVE_URL:
    LIVE_URL += ("&" if "?" in LIVE_URL else "?") + "sslmode=require"

host = LIVE_URL.split("@")[1].split("/")[0]
print("Live host:", host)
if not host.startswith("dpg-"):
    raise SystemExit("Host 'dpg-' se shuru hona chahiye. URL dobara check karo.")

# parent pehle, children baad me
TABLES = [
    "boarding_schools",
    "boarding_school_contacts",
    "boarding_school_facilities",
    "boarding_school_faqs",
    "boarding_school_fees",
    "boarding_school_images",
    "boarding_school_social_links",
]

local = psycopg2.connect(LOCAL_URL)
live = psycopg2.connect(LIVE_URL)
lc, vc = local.cursor(), live.cursor()

def columns(cur, table):
    cur.execute("""SELECT column_name, data_type FROM information_schema.columns
                   WHERE table_schema='public' AND table_name=%s
                   ORDER BY ordinal_position""", (table,))
    return cur.fetchall()

# Safety: live me boarding_schools khali hona chahiye
vc.execute("SELECT COUNT(*) FROM boarding_schools")
existing = vc.fetchone()[0]
print("Live me abhi boarding_schools:", existing)
if existing > 0:
    raise SystemExit("Live me pehle se data hai, ruk raha hu. Mujhe batao.")

try:
    for t in TABLES:
        local_cols = columns(lc, t)
        live_names = {c for c, _ in columns(vc, t)}
        if not live_names:
            raise Exception(f"Live DB me table '{t}' nahi hai. Pehle backend migrate chalana padega.")
        use = [(c, d) for c, d in local_cols if c in live_names]
        names = [c for c, _ in use]
        lc.execute(f'SELECT {", ".join(names)} FROM {t} ORDER BY id')
        rows = lc.fetchall()
        fixed = [
            tuple(Json(v) if (d == "jsonb" and v is not None) else v
                  for v, (_, d) in zip(r, use))
            for r in rows
        ]
        if fixed:
            execute_values(
                vc,
                f'INSERT INTO {t} ({", ".join(names)}) VALUES %s ON CONFLICT (id) DO NOTHING',
                fixed, page_size=500,
            )
        vc.execute(
            f"SELECT setval(pg_get_serial_sequence('{t}','id'), COALESCE((SELECT MAX(id) FROM {t}),1))"
        )
        print(f"{t}: {len(fixed)} rows copied")
    live.commit()
    print("DONE. Sab commit ho gaya.")
except Exception as e:
    live.rollback()
    print("ERROR, kuch bhi change nahi hua (rollback):", e)
finally:
    local.close()
    live.close()