FROM python:3.10-slim
WORKDIR /app
RUN apt-get update && apt-get install -y build-essential gcc
RUN pip install torch --index-url https://download.pytorch.org/whl/cpu --no-cache-dir
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .