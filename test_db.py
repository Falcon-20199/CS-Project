import mysql.connector

try:
    cn = mysql.connector.connect(host='localhost', user='root', password='87654321', database='esports')
    cur = cn.cursor()
    cur.execute('SELECT 1')
    result = cur.fetchone()
    print("MySQL connection: SUCCESS")
    print(f"Test query result: {result}")
    cur.close()
    cn.close()
except Exception as e:
    print(f"MySQL connection: FAILED")
    print(f"Error: {e}")