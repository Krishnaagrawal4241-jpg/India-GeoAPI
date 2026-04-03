import os
import glob
import pandas as pd
import psycopg2
from psycopg2.extras import execute_batch
from dotenv import load_dotenv

load_dotenv()

# Defaults to local postgres if not provided
DB_URL = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/geodata")

DATASET_DIR = "../dataset"
BATCH_SIZE = 5000

# Try connecting to the database
def get_db_connection():
    try:
        conn = psycopg2.connect(DB_URL)
        return conn
    except Exception as e:
        print(f"Error connecting to the database: {e}")
        return None

def main():
    conn = get_db_connection()
    if not conn:
        print("Failed to initialize database connection. Exiting.")
        return

    cursor = conn.cursor()

    # Create Country
    cursor.execute("""
        INSERT INTO "Country" (code, name, "updatedAt") 
        VALUES ('IN', 'India', NOW()) 
        ON CONFLICT (code) DO NOTHING RETURNING id;
    """)
    country_id = cursor.fetchone()
    if not country_id:
        cursor.execute("SELECT id FROM \"Country\" WHERE code = 'IN'")
        country_id = cursor.fetchone()
    country_id = country_id[0]

    files = glob.glob(os.path.join(DATASET_DIR, "*.*"))
    print(f"Found {len(files)} dataset files.")

    for file_path in files:
        print(f"Processing file: {file_path}")
        try:
            if file_path.endswith('.ods'):
                df = pd.read_excel(file_path, engine='odf')
            elif file_path.endswith('.xls'):
                df = pd.read_excel(file_path, engine='xlrd')
            else:
                df = pd.read_excel(file_path, engine='openpyxl')
                
            # Rename columns based on standard MDDS dataset if possible
            # Standardize column names
            df.columns = df.columns.str.strip().str.upper()

            # Attempt to find the correct columns, since the prompt specified:
            # MDDS STC: State Code, STATE NAME: State name
            # MDDS DTC: District Code, DISTRICT NAME: District name
            # MDDS Sub_DT: Sub-District Code, SUB-DISTRICT NAME: Sub-district/Block name
            # MDDS PLCN: Village/Locality Code, Area Name: Village/Area name
            state_code_col = next((c for c in df.columns if 'STC' in c or 'STATE CODE' in c), None)
            state_name_col = next((c for c in df.columns if 'STATE NAME' in c), None)
            district_code_col = next((c for c in df.columns if 'DTC' in c or 'DISTRICT CODE' in c), None)
            district_name_col = next((c for c in df.columns if 'DISTRICT NAME' in c), None)
            subdist_code_col = next((c for c in df.columns if 'SUB_DT' in c or 'SUB-DISTRICT CODE' in c), None)
            subdist_name_col = next((c for c in df.columns if 'SUB-DISTRICT NAME' in c or 'SUB DISTRICT NAME' in c), None)
            village_code_col = next((c for c in df.columns if 'PLCN' in c or 'VILLAGE CODE' in c), None)
            village_name_col = next((c for c in df.columns if 'AREA NAME' in c or 'VILLAGE NAME' in c), None)
            
            if not all([state_code_col, state_name_col, district_code_col, district_name_col, subdist_code_col, subdist_name_col, village_code_col, village_name_col]):
                print(f"Warning: Could not resolve all columns for {file_path}. Skipping.")
                continue

            # Drop missing essential rows
            df = df.dropna(subset=[state_code_col, district_code_col, subdist_code_col, village_code_col, village_name_col])
            
            # Extract unique States
            states = df[[state_code_col, state_name_col]].drop_duplicates()
            state_map = {}
            for _, row in states.iterrows():
                code = str(row[state_code_col]).strip()
                name = str(row[state_name_col]).strip()
                cursor.execute("""
                    INSERT INTO "State" (code, name, "countryId", "updatedAt") 
                    VALUES (%s, %s, %s, NOW())
                    ON CONFLICT (code) DO UPDATE SET "updatedAt" = NOW()
                    RETURNING id;
                """, (code, name, country_id))
                ret = cursor.fetchone()
                if ret:
                    state_map[code] = ret[0]
                else:
                    cursor.execute('SELECT id FROM "State" WHERE code = %s', (code,))
                    state_map[code] = cursor.fetchone()[0]

            # Extract unique Districts
            districts = df[[state_code_col, district_code_col, district_name_col]].drop_duplicates()
            district_map = {}
            for _, row in districts.iterrows():
                s_code = str(row[state_code_col]).strip()
                d_code = str(row[district_code_col]).strip()
                name = str(row[district_name_col]).strip()
                s_id = state_map[s_code]
                
                # Cannot use ON CONFLICT because code might not be globally unique. We don't have unique constraint on District Code
                # So we manually check
                cursor.execute('SELECT id FROM "District" WHERE code = %s AND "stateId" = %s', (d_code, s_id))
                res = cursor.fetchone()
                if res:
                    district_map[f"{s_code}_{d_code}"] = res[0]
                else:
                    cursor.execute("""
                        INSERT INTO "District" (code, name, "stateId", "updatedAt")
                        VALUES (%s, %s, %s, NOW()) RETURNING id;
                    """, (d_code, name, s_id))
                    district_map[f"{s_code}_{d_code}"] = cursor.fetchone()[0]

            # Extract unique SubDistricts
            subdists = df[[state_code_col, district_code_col, subdist_code_col, subdist_name_col]].drop_duplicates()
            subdist_map = {}
            for _, row in subdists.iterrows():
                s_code = str(row[state_code_col]).strip()
                d_code = str(row[district_code_col]).strip()
                sd_code = str(row[subdist_code_col]).strip()
                name = str(row[subdist_name_col]).strip()
                d_id = district_map[f"{s_code}_{d_code}"]
                
                cursor.execute('SELECT id FROM "SubDistrict" WHERE code = %s AND "districtId" = %s', (sd_code, d_id))
                res = cursor.fetchone()
                if res:
                    subdist_map[f"{s_code}_{d_code}_{sd_code}"] = res[0]
                else:
                    cursor.execute("""
                        INSERT INTO "SubDistrict" (code, name, "districtId", "updatedAt")
                        VALUES (%s, %s, %s, NOW()) RETURNING id;
                    """, (sd_code, name, d_id))
                    subdist_map[f"{s_code}_{d_code}_{sd_code}"] = cursor.fetchone()[0]
                    
            conn.commit()

            # Batch insert Villages
            villages_to_insert = []
            for _, row in df.iterrows():
                s_code = str(row[state_code_col]).strip()
                d_code = str(row[district_code_col]).strip()
                sd_code = str(row[subdist_code_col]).strip()
                v_code = str(row[village_code_col]).strip()
                name = str(row[village_name_col]).strip()
                
                sd_id = subdist_map[f"{s_code}_{d_code}_{sd_code}"]
                villages_to_insert.append((v_code, name, sd_id))

            # Remove duplicates just in case
            villages_to_insert = list(set(villages_to_insert))
            
            insert_query = """
                INSERT INTO "Village" (code, name, "subDistrictId", "updatedAt")
                VALUES (%s, %s, %s, NOW())
            """
            
            # Since we iterate over files, let's keep it simple without ON CONFLICT (code, subDistrictId) unless needed
            # We assume village code is unique globally or relative to subDistrict
            # To be safe against duplicates, we can chunk and ignore duplicates if we had a unique constraint
            execute_batch(cursor, insert_query, villages_to_insert, page_size=BATCH_SIZE)
            conn.commit()
            print(f"Successfully inserted {len(villages_to_insert)} villages for {file_path}.")

        except Exception as e:
            conn.rollback()
            print(f"Error processing {file_path}: {e}")

    cursor.close()
    conn.close()
    print("Data import completed.")

if __name__ == '__main__':
    main()
