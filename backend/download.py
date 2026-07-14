import duckdb
import os

con = duckdb.connect()
FILES_TO_SPLIT = [
    "yelp_academic_dataset_review.parquet",
    "yelp_academic_dataset_user.parquet"
]

for filename in FILES_TO_SPLIT:
    input_path = os.path.join("data", filename)
    
    if not os.path.exists(input_path):
        print(f"⚠️ Skipping {filename} (not found).")
        continue

    # Create a prefix name (e.g., 'review_split')
    prefix = filename.replace("yelp_academic_dataset_", "").replace(".parquet", "_split")
    output_base = os.path.join("data", prefix)
    
    print(f"Partitioning {filename} into 1GB chunks...")
    
    try:
        # We use FILE_SIZE_BYTES (1GB = 1073741824 bytes)
        con.execute(f"""
            COPY (SELECT * FROM read_parquet('{input_path}')) 
            TO '{output_base}' 
            (FORMAT PARQUET, FILE_SIZE_BYTES 1073741824);
        """)
        
        print(f"✅ Created chunks for {filename}. Deleting original...")
        os.remove(input_path)
        
    except Exception as e:
        print(f"❌ Failed to split {filename}: {e}")

print("\n🚀 All massive files split and original bloat removed!")