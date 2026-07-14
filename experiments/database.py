import duckdb

class YelpDatabase:
    def __init__(self):
        self.con = duckdb.connect()
        self.base = "./data"
        
    def get_top_users_interaction_matrix(self, num_users: int = 100000):
        sample_size = num_users * 4 
        print(f"📥 Materializing 3 tables from split Parquet chunks to local RAM...")
        
        # STEP 1: Materialize Businesses (Single file)
        self.con.execute(f"""
            CREATE OR REPLACE TEMP TABLE local_biz AS 
            SELECT business_id, latitude, longitude, 
                stars AS business_stars, review_count AS business_review_count,
                categories
            FROM read_parquet('{self.base}/yelp_academic_dataset_business.parquet')
            WHERE is_open = 1
        """)

        # STEP 2: Materialize Users (From user_split chunks)
        self.con.execute(f"""
            CREATE OR REPLACE TEMP TABLE local_users AS 
            SELECT user_id, review_count AS user_review_count, 
                useful, funny, cool, fans, yelping_since
            FROM read_parquet('{self.base}/user_split/*.parquet')
            LIMIT 200000
        """)

        # STEP 3: Materialize Reviews (From review_split chunks)
        self.con.execute(f"""
            CREATE OR REPLACE TEMP TABLE local_reviews AS 
            SELECT user_id, business_id, stars 
            FROM read_parquet('{self.base}/review_split/*.parquet')
            LIMIT {sample_size}
        """)
                
        # STEP 4: JOIN LOCALLY
        print("   -> ✅ Joining materialized tables...")
        query = """
            SELECT 
                r.user_id, r.business_id, r.stars,
                b.latitude, b.longitude, b.business_stars, b.business_review_count, b.categories,
                u.user_review_count, u.useful, u.funny, u.cool, u.fans, u.yelping_since
            FROM local_reviews r
            JOIN local_biz b ON r.business_id = b.business_id
            JOIN local_users u ON r.user_id = u.user_id
        """
        return self.con.execute(query).df()
    
    def get_reviews_by_category(self, category_name: str, sample_size: int = 20000):
        print(f"   📊 A puxar as reviews para a categoria: {category_name}...")
        try:
            query = f"""
                SELECT r.text 
                FROM read_parquet('{self.base}/review_split/*.parquet') AS r
                JOIN read_parquet('{self.base}/yelp_academic_dataset_business.parquet') AS b
                ON r.business_id = b.business_id
                WHERE b.categories ILIKE '%{category_name}%'
                LIMIT {sample_size}
            """
            return self.con.execute(query).df()
        except Exception as e:
            import pandas as pd
            print(f"      ⚠️ Erro na BD ao procurar {category_name}: {e}")
            return pd.DataFrame()