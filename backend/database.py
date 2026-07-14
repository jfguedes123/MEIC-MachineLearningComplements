import duckdb

class YelpDatabase:
    def __init__(self):
        self.base = "./data"

    def _q(self, query: str):
        con = duckdb.connect()
        try:
            return con.execute(query).df()
        finally:
            con.close()

    def get_business(self, biz_id: str):
        query = f"SELECT * FROM read_parquet('{self.base}/yelp_academic_dataset_business.parquet') WHERE business_id = '{biz_id}' LIMIT 1"
        df = self._q(query)
        return df.to_dict('records')[0] if not df.empty else None

    def get_user(self, user_id: str):
        query = f"SELECT * FROM read_parquet('{self.base}/user_split/*.parquet') WHERE user_id = '{user_id}' LIMIT 1"
        df = self._q(query)
        return df.to_dict('records')[0] if not df.empty else None

    def get_reviews_by_biz(self, biz_id: str):
        query = f"SELECT * FROM read_parquet('{self.base}/review_split/*.parquet') WHERE business_id = '{biz_id}' LIMIT 20"
        return self._q(query).to_dict('records')

    def get_reviews_by_user(self, user_id: str):
        query = f"SELECT * FROM read_parquet('{self.base}/review_split/*.parquet') WHERE user_id = '{user_id}' LIMIT 20"
        return self._q(query).to_dict('records')

    def get_candidate_businesses(self, limit: int = 100):
        query = f"SELECT * FROM read_parquet('{self.base}/yelp_academic_dataset_business.parquet') WHERE is_open = 1 LIMIT {limit}"
        return self._q(query)

    # ── Community Forecasting ──────────────────────────────────────────────

    def get_communities(self, top_n: int = 10):
        query = f"""
            SELECT community_id, members, avg_review_count, avg_fans, avg_stars,
                   top_degree, top_betweenness
            FROM read_parquet('{self.base}/community/community_summary.parquet')
            ORDER BY members DESC
            LIMIT {top_n}
        """
        return self._q(query).to_dict("records")

    def get_community_timeseries(self, community_id: int):
        history_q = f"""
            SELECT year_month::VARCHAR AS month, n_reviews, n_users, avg_stars, n_businesses
            FROM read_parquet('{self.base}/community/monthly_timeseries.parquet')
            WHERE community_id = {community_id}
            ORDER BY year_month
        """
        forecast_q = f"""
            SELECT year_month::VARCHAR AS month, forecast, ci_low, ci_high
            FROM read_parquet('{self.base}/community/forecasts.parquet')
            WHERE community_id = {community_id}
            ORDER BY year_month
        """
        history  = self._q(history_q).to_dict("records")
        forecast = self._q(forecast_q).to_dict("records")
        return {"community_id": community_id, "history": history, "forecast": forecast}

    def get_trending_businesses(self, limit: int = 20):
        query = f"""
            SELECT business_id, name, categories, recent, prior, momentum, pct_change
            FROM read_parquet('{self.base}/community/trending_businesses.parquet')
            ORDER BY momentum DESC
            LIMIT {limit}
        """
        rows = self._q(query).to_dict("records")
        for r in rows:
            r["categories"] = r["categories"].split(", ") if r.get("categories") else []
        return rows

    # ── Influence Spread Forecasting ──────────────────────────────────────────

    def get_influencers(self, top_n: int = 30):
        query = f"""
            SELECT community_id, user_id, name, fans, review_count, avg_stars,
                   betweenness_centrality, degree_centrality, estimated_cascade_reach
            FROM read_parquet('{self.base}/influence/influencers.parquet')
            ORDER BY betweenness_centrality DESC
            LIMIT {top_n}
        """
        return self._q(query).to_dict("records")

    def get_business_reach(self, limit: int = 20):
        query = f"""
            SELECT business_id, name, categories,
                   n_seed_reviewers, n_total_reviewers,
                   estimated_reach, reach_ratio,
                   momentum, recent, prior
            FROM read_parquet('{self.base}/influence/business_reach.parquet')
            ORDER BY estimated_reach DESC
            LIMIT {limit}
        """
        rows = self._q(query).to_dict("records")
        for r in rows:
            r["categories"] = r["categories"].split(", ") if r.get("categories") else []
        return rows

    def get_cascade_steps(self, community_id: int):
        query = f"""
            SELECT community_id, step, cumulative_reach, new_reached
            FROM read_parquet('{self.base}/influence/cascade_steps.parquet')
            WHERE community_id = {community_id}
            ORDER BY step
        """
        return self._q(query).to_dict("records")