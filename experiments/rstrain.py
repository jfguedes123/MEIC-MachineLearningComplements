import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import Dataset, DataLoader
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
import pandas as pd
import numpy as np
import math
import os
import sys
import joblib
from datetime import datetime

# Import your custom database module
from database import YelpDatabase

# ==========================================
# 📝 TEE LOGGER
# ==========================================
class TeeLogger(object):
    def __init__(self, filename):
        self.terminal = sys.stdout
        self.log = open(filename, "a", encoding="utf-8")

    def write(self, message):
        self.terminal.write(message)
        self.log.write(message)
        self.log.flush()

    def flush(self):
        self.terminal.flush()
        self.log.flush()

# ==========================================
# 🧠 ARCHITECTURES (DYNAMIC TOWERS)
# ==========================================
class YelpMatrixFactorization(nn.Module):
    def __init__(self, num_users, num_businesses, u_dim, b_dim, embedding_dim=64):
        super(YelpMatrixFactorization, self).__init__()
        self.user_embedding = nn.Embedding(num_users, embedding_dim)
        self.business_embedding = nn.Embedding(num_businesses, embedding_dim)
        self.user_bias = nn.Embedding(num_users, 1)
        self.business_bias = nn.Embedding(num_businesses, 1)
        self.global_bias = nn.Parameter(torch.zeros(1))

    # Ignores features, uses ID math only
    def forward(self, user_indices, business_indices, u_feats=None, b_feats=None):
        user_vecs = self.user_embedding(user_indices)
        business_vecs = self.business_embedding(business_indices)
        dot_product = (user_vecs * business_vecs).sum(1)
        raw_prediction = dot_product + self.user_bias(user_indices).squeeze() + self.business_bias(business_indices).squeeze() + self.global_bias
        return torch.sigmoid(raw_prediction) * 4.0 + 1.0

class YelpStandardNN(nn.Module):
    def __init__(self, num_users, num_businesses, u_dim, b_dim, embedding_dim=64):
        super(YelpStandardNN, self).__init__()
        self.user_embedding = nn.Embedding(num_users, embedding_dim)
        self.business_embedding = nn.Embedding(num_businesses, embedding_dim)
        
        # Mash EVERYTHING together instantly
        total_input_size = (embedding_dim * 2) + u_dim + b_dim
        self.mlp = nn.Sequential(
            nn.Linear(total_input_size, 128),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(128, 64),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(64, 32),
            nn.ReLU(),
            nn.Linear(32, 1)
        )

    def forward(self, user_indices, business_indices, u_feats, b_feats):
        user_vecs = self.user_embedding(user_indices)
        business_vecs = self.business_embedding(business_indices)
        interaction = torch.cat([user_vecs, business_vecs, u_feats, b_feats], dim=1)
        raw_prediction = self.mlp(interaction).squeeze()
        return torch.sigmoid(raw_prediction) * 4.0 + 1.0

class YelpTwoTower(nn.Module):
    def __init__(self, num_users, num_businesses, u_dim, b_dim, embedding_dim=64):
        super(YelpTwoTower, self).__init__()
        self.user_embedding = nn.Embedding(num_users, embedding_dim)
        self.business_embedding = nn.Embedding(num_businesses, embedding_dim)
        
        # User Tower ONLY gets User Context
        self.user_tower = nn.Sequential(
            nn.Linear(embedding_dim + u_dim, 64),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(64, 32)
        )
        # Business Tower ONLY gets Business Context
        self.business_tower = nn.Sequential(
            nn.Linear(embedding_dim + b_dim, 64),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(64, 32)
        )
        self.output = nn.Sequential(
            nn.Linear(64, 16),
            nn.ReLU(),
            nn.Linear(16, 1)
        )

    def forward(self, user_indices, business_indices, u_feats, b_feats):
        u_input = torch.cat([self.user_embedding(user_indices), u_feats], dim=1)
        user_repr = self.user_tower(u_input)
        
        b_input = torch.cat([self.business_embedding(business_indices), b_feats], dim=1)
        business_repr = self.business_tower(b_input)
        
        interaction = torch.cat([user_repr, business_repr], dim=1)
        raw_prediction = self.output(interaction).squeeze()
        return torch.sigmoid(raw_prediction) * 4.0 + 1.0

class YelpWideAndDeep(nn.Module):
    def __init__(self, num_users, num_businesses, u_dim, b_dim, embedding_dim=64):
        super(YelpWideAndDeep, self).__init__()
        self.user_embedding = nn.Embedding(num_users, embedding_dim)
        self.business_embedding = nn.Embedding(num_businesses, embedding_dim)
        
        total_input_size = (embedding_dim * 2) + u_dim + b_dim
        self.deep_network = nn.Sequential(
            nn.Linear(total_input_size, 64),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(64, 32),
            nn.ReLU()
        )
        self.final_output = nn.Linear(32 + total_input_size, 1)

    def forward(self, user_indices, business_indices, u_feats, b_feats):
        user_vecs = self.user_embedding(user_indices)
        business_vecs = self.business_embedding(business_indices)
        
        wide_features = torch.cat([user_vecs, business_vecs, u_feats, b_feats], dim=1)
        deep_features = self.deep_network(wide_features)
        
        combined = torch.cat([wide_features, deep_features], dim=1)
        raw_prediction = self.final_output(combined).squeeze()
        return torch.sigmoid(raw_prediction) * 4.0 + 1.0

# --- PYTORCH DATASET CLASS ---
class YelpDataset(Dataset):
    def __init__(self, users, businesses, u_feats, b_feats, ratings):
        self.users = torch.tensor(users, dtype=torch.long)
        self.businesses = torch.tensor(businesses, dtype=torch.long)
        self.u_feats = torch.tensor(u_feats, dtype=torch.float32)
        self.b_feats = torch.tensor(b_feats, dtype=torch.float32)
        self.ratings = torch.tensor(ratings, dtype=torch.float32)

    def __len__(self):
        return len(self.users)

    def __getitem__(self, idx):
        return self.users[idx], self.businesses[idx], self.u_feats[idx], self.b_feats[idx], self.ratings[idx]

# --- MAIN EXECUTION ---
if __name__ == "__main__":
    
    os.makedirs("models", exist_ok=True)
    os.makedirs("experiments", exist_ok=True)
    
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    os.makedirs("experiments/logs", exist_ok=True)
    sys.stdout = TeeLogger(f"experiments/logs/bakeoff_run_{timestamp}.txt")
    
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"🚀 Training on {device}")

    db = YelpDatabase()
    df = db.get_top_users_interaction_matrix(num_users=100000)
    print(f"✅ Loaded {len(df)} total reviews.")

    df['user_idx'], user_mapping = pd.factorize(df['user_id'])
    df['business_idx'], business_mapping = pd.factorize(df['business_id'])

    # ==========================================
    # 🛠️ FEATURE ENGINEERING (CLEAN & FIXED)
    # ==========================================
    print("🔄 Engineering User Stats and Business Categories...")
    
    # 1. User Time on Yelp
    df['yelping_since'] = pd.to_datetime(df['yelping_since'], errors='coerce')
    df['days_since_joined'] = (pd.Timestamp.now() - df['yelping_since']).dt.days.fillna(0)

    # 2. Categories (Multi-Hot Encode Top 50)
    print("   -> Encoding Top 50 Categories...")
    cat_dummies = df['categories'].fillna('').str.get_dummies(sep=', ')
    top_50_cats = cat_dummies.sum().sort_values(ascending=False).head(50).index
    df_cats = cat_dummies[top_50_cats].astype(np.float32)

    # 3. Define numerical columns
    user_nums = ['user_review_count', 'useful', 'funny', 'cool', 'fans', 'days_since_joined']
    biz_nums = ['latitude', 'longitude', 'business_stars', 'business_review_count']
    
    # 4. Normalize
    scaler = StandardScaler()
    df[user_nums + biz_nums] = scaler.fit_transform(df[user_nums + biz_nums].fillna(0))
    print("💾 Saving Scalers and Mappings for Production...")
    os.makedirs("experiments/models", exist_ok=True)
    joblib.dump(scaler, "experiments/models/production_scaler.joblib")
    joblib.dump(top_50_cats, "experiments/models/production_categories.joblib")
    joblib.dump(user_mapping, "experiments/models/user_mapping.joblib")
    joblib.dump(business_mapping, "experiments/models/business_mapping.joblib")

    # 5. SPLIT INTO FINAL TENSORS (Corrected logic)
    X_user_feats = df[user_nums].values.astype(np.float32)
    # Concatenate normalized biz numbers with the Multi-Hot category dummies
    X_biz_feats = pd.concat([df[biz_nums], df_cats], axis=1).values.astype(np.float32)

    num_u_feats = X_user_feats.shape[1]
    num_b_feats = X_biz_feats.shape[1]
    print(f"✅ User Tower inputs: {num_u_feats} | Business Tower inputs: {num_b_feats}")

    # --- Training Config ---
    X_users = df['user_idx'].values
    X_businesses = df['business_idx'].values
    y_ratings = df['stars'].values

    BATCH_SIZE = 1024
    MAX_EPOCHS = 500
    PATIENCE = 15

    # Single train/val split
    indices = np.arange(len(X_users))
    train_ids, val_ids = train_test_split(indices, test_size=0.2, random_state=42)

    train_dataset = YelpDataset(X_users[train_ids], X_businesses[train_ids], X_user_feats[train_ids], X_biz_feats[train_ids], y_ratings[train_ids])
    val_dataset = YelpDataset(X_users[val_ids], X_businesses[val_ids], X_user_feats[val_ids], X_biz_feats[val_ids], y_ratings[val_ids])

    train_loader = DataLoader(train_dataset, batch_size=BATCH_SIZE, shuffle=True)
    val_loader = DataLoader(val_dataset, batch_size=BATCH_SIZE, shuffle=False)

    mse_criterion = nn.MSELoss()
    mae_criterion = nn.L1Loss()

    models_to_test = {
        "Matrix Factorization (ID Only)": YelpMatrixFactorization,
        "Standard NCF (Hybrid)": YelpStandardNN,
        "Two-Tower (Hybrid)": YelpTwoTower,
        "Wide & Deep (Hybrid)": YelpWideAndDeep
    }

    leaderboard = {}
    print(f"\n🏆 STARTING HYBRID MODEL BAKE-OFF")

    for model_name, ModelClass in models_to_test.items():
        print(f"\n==========================================")
        print(f"🔥 Training: {model_name}")
        print(f"==========================================")

        # Pass the dynamic feature dimensions to the models!
        model = ModelClass(len(user_mapping), len(business_mapping), num_u_feats, num_b_feats, embedding_dim=64).to(device)
        optimizer = optim.Adam(model.parameters(), lr=0.001, weight_decay=1e-5)

        best_val_loss = float('inf')
        epochs_without_improvement, best_epoch_mae, best_epoch_rmse = 0, 0.0, 0.0

        for epoch in range(MAX_EPOCHS):
            model.train()
            for b_users, b_biz, b_u_feats, b_b_feats, b_ratings in train_loader:
                b_users, b_biz, b_u_feats, b_b_feats, b_ratings = b_users.to(device), b_biz.to(device), b_u_feats.to(device), b_b_feats.to(device), b_ratings.to(device)
                optimizer.zero_grad()
                predictions = model(b_users, b_biz, b_u_feats, b_b_feats)
                loss = mse_criterion(predictions, b_ratings)
                loss.backward()
                optimizer.step()
            
            model.eval()
            total_val_mse, total_val_mae = 0.0, 0.0
            with torch.no_grad():
                for b_users, b_biz, b_u_feats, b_b_feats, b_ratings in val_loader:
                    b_users, b_biz, b_u_feats, b_b_feats, b_ratings = b_users.to(device), b_biz.to(device), b_u_feats.to(device), b_b_feats.to(device), b_ratings.to(device)
                    predictions = model(b_users, b_biz, b_u_feats, b_b_feats)
                    total_val_mse += mse_criterion(predictions, b_ratings).item() * len(b_ratings)
                    total_val_mae += mae_criterion(predictions, b_ratings).item() * len(b_ratings)
                    
            avg_val_mse = total_val_mse / len(val_dataset)
            avg_val_rmse = math.sqrt(avg_val_mse)
            avg_val_mae = total_val_mae / len(val_dataset)
            
            print(f"    Epoch {epoch+1}/{MAX_EPOCHS} | Val MSE: {avg_val_mse:.4f} | Val RMSE: {avg_val_rmse:.4f} | Val MAE: {avg_val_mae:.4f}")

            if avg_val_mse < best_val_loss:
                best_val_loss = avg_val_mse
                best_epoch_rmse = avg_val_rmse
                best_epoch_mae = avg_val_mae
                epochs_without_improvement = 0
                safe_name = model_name.replace(" ", "_").replace("(", "").replace(")", "")
                os.makedirs("experiments/models", exist_ok=True)
                torch.save(model.state_dict(), f"experiments/models/best_{safe_name}.pth")
            else:
                epochs_without_improvement += 1

            if epochs_without_improvement >= PATIENCE:
                print(f"    🛑 Early stopping triggered! Best Val RMSE was {best_epoch_rmse:.4f}")
                break

        leaderboard[model_name] = {"MSE": best_val_loss, "RMSE": best_epoch_rmse, "MAE": best_epoch_mae}

    print("\n\n" + "*"*65)
    print("🏆 FINAL HYBRID MODEL COMPARISON")
    print("*"*65)
    print(f"{'Model Name':<40} | {'RMSE':<8} | {'MAE':<8}")
    print("-" * 65)
    sorted_leaderboard = sorted(leaderboard.items(), key=lambda x: x[1]['RMSE'])
    for model_name, metrics in sorted_leaderboard:
        print(f"{model_name:<40} | {metrics['RMSE']:.4f}   | {metrics['MAE']:.4f}")
    print("*"*65 + "\n")