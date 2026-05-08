import psycopg2
import time

regions = [
    "aws-0-us-east-1", "aws-0-us-west-1", "aws-0-us-west-2",
    "aws-0-eu-central-1", "aws-0-eu-west-1", "aws-0-eu-west-2", "aws-0-eu-west-3",
    "aws-0-ap-south-1", "aws-0-ap-southeast-1", "aws-0-ap-southeast-2",
    "aws-0-ap-northeast-1", "aws-0-ap-northeast-2",
    "aws-0-sa-east-1", "aws-0-ca-central-1"
]

project_ref = "avboceuzqnughgvrrxef"
password = "Hiten4343##$"

found_region = None

for region in regions:
    host = f"{region}.pooler.supabase.com"
    conn_str = f"host={host} port=6543 dbname=postgres user=postgres.{project_ref} password='{password}'"
    print(f"Trying {host}...")
    try:
        conn = psycopg2.connect(conn_str, connect_timeout=3)
        print(f"SUCCESS! The region is {region}")
        found_region = region
        conn.close()
        break
    except Exception as e:
        print(f"Failed: {str(e).strip()}")

if found_region:
    with open(".env", "r") as f:
        content = f.read()
    import re
    new_content = re.sub(r'aws-0-eu-central-1\.pooler\.supabase\.com', f'{found_region}.pooler.supabase.com', content)
    with open(".env", "w") as f:
        f.write(new_content)
    print("Updated .env with the correct region!")
else:
    print("Could not find the correct region.")
