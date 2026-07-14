FROM python:3.10-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y build-essential gcc

# Download the TINY CPU-only version of PyTorch (~150MB instead of 2.5GB)
RUN pip install torch --index-url https://download.pytorch.org/whl/cpu --no-cache-dir

# Install the rest
RUN pip install --no-cache-dir duckdb pandas scikit-learn gensim requests python-dotenv

COPY . /app/