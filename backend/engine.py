import torch
import torch.nn as nn
import joblib
import pandas as pd
import numpy as np
import warnings

# Suppress the harmless Sklearn warning about feature names
warnings.filterwarnings("ignore", category=UserWarning)
class YelpTwoTower(nn.Module):
    def __init__(self, num_users, num_businesses, u_dim, b_dim, embedding_dim=64):
        super(YelpTwoTower, self).__init__()
        self.user_embedding = nn.Embedding(num_users, embedding_dim)
        self.business_embedding = nn.Embedding(num_businesses, embedding_dim)
        self.user_tower = nn.Sequential(nn.Linear(embedding_dim + u_dim, 64), nn.ReLU(), nn.Dropout(0.2), nn.Linear(64, 32))
        self.business_tower = nn.Sequential(nn.Linear(embedding_dim + b_dim, 64), nn.ReLU(), nn.Dropout(0.2), nn.Linear(64, 32))
        self.output = nn.Sequential(nn.Linear(64, 16), nn.ReLU(), nn.Linear(16, 1))

    def forward(self, user_indices, business_indices, u_feats, b_feats):
        u_input = torch.cat([self.user_embedding(user_indices), u_feats], dim=1)
        b_input = torch.cat([self.business_embedding(business_indices), b_feats], dim=1)
        return torch.sigmoid(self.output(torch.cat([self.user_tower(u_input), self.business_tower(b_input)], dim=1)).squeeze()) * 4.0 + 1.0

class RecommenderAPI:
    def __init__(self):
        print("🧠 Booting Two-Tower ML Engine...")
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        # Load your files from the 'backend/models' folder
        self.scaler = joblib.load("models/production_scaler.joblib")
        self.top_cats = joblib.load("models/production_categories.joblib")
        self.u_map = joblib.load("models/user_mapping.joblib")
        self.b_map = joblib.load("models/business_mapping.joblib")
        
        self.model = YelpTwoTower(len(self.u_map), len(self.b_map), 6, 54).to(self.device)
        self.model.load_state_dict(torch.load("models/best_TwoTower.pth", map_location=self.device))
        self.model.eval()

    def rank_businesses(self, user_data: dict, candidates_df: pd.DataFrame):
        u_id = user_data.get('user_id')
        if u_id not in self.u_map: return candidates_df.to_dict('records') # Cold start

        u_idx = np.where(self.u_map == u_id)[0][0]
        # Filter to only businesses the model knows
        candidates_df = candidates_df[candidates_df['business_id'].isin(self.b_map)].copy()
        if candidates_df.empty: return []

        b_indices = [np.where(self.b_map == bid)[0][0] for bid in candidates_df['business_id']]
        
        # Format features
        u_nums = [user_data.get('review_count', 0), user_data.get('useful', 0), user_data.get('funny', 0), 
                  user_data.get('cool', 0), user_data.get('fans', 0), 1000]
        b_nums = candidates_df[['latitude', 'longitude', 'stars', 'review_count']].fillna(0).values
        u_nums_batch = np.array([u_nums] * len(candidates_df))
        
        scaled = self.scaler.transform(np.hstack((u_nums_batch, b_nums)))
        scaled_u, scaled_b = scaled[:, :6], scaled[:, 6:]

        cat_mat = np.zeros((len(candidates_df), len(self.top_cats)), dtype=np.float32)
        for i, cats in enumerate(candidates_df['categories'].fillna('')):
            for j, tc in enumerate(self.top_cats):
                if tc in cats: cat_mat[i, j] = 1.0

        t_u_idx = torch.tensor([u_idx] * len(candidates_df), dtype=torch.long).to(self.device)
        t_b_idx = torch.tensor(b_indices, dtype=torch.long).to(self.device)
        t_u_feats = torch.tensor(scaled_u, dtype=torch.float32).to(self.device)
        t_b_feats = torch.tensor(np.hstack((scaled_b, cat_mat)), dtype=torch.float32).to(self.device)

        with torch.no_grad():
            preds = self.model(t_u_idx, t_b_idx, t_u_feats, t_b_feats).cpu().numpy()

        candidates_df['predicted_rating'] = preds
        
        # 🔥 THE FIX: Convert NaN/Infinity to None so JSON doesn't crash!
        candidates_df = candidates_df.replace([np.nan, np.inf, -np.inf], None)
        
        return candidates_df.sort_values('predicted_rating', ascending=False).to_dict('records')