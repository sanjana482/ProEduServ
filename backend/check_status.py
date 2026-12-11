import psycopg2
cur = psycopg2.connect("postgresql://postgres:root@localhost:5432/proeduserv_db").cursor()
cur.execute("SELECT section, status, is_verified, COUNT(*) FROM boarding_schools GROUP BY 1,2,3 ORDER BY 4 DESC")
for r in cur.fetchall(): print(r)