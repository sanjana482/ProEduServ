import psycopg2

conn = psycopg2.connect("postgresql://postgres:root@localhost:5432/proeduserv_db")
cur = conn.cursor()

cur.execute("""
    SELECT table_name FROM information_schema.tables
    WHERE table_schema = 'public' ORDER BY table_name
""")
tables = [r[0] for r in cur.fetchall()]
print("TABLES:", tables)

for t in tables:
    if any(k in t.lower() for k in ["institution", "school", "college"]):
        cur.execute("""
            SELECT column_name, data_type FROM information_schema.columns
            WHERE table_name = %s ORDER BY ordinal_position
        """, (t,))
        print(f"\n--- {t} ---")
        for col in cur.fetchall():
            print(col)