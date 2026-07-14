FROM node:20.11-alpine

WORKDIR /app

# Install dependencies first (this layer is cached)
COPY package*.json ./
RUN npm install

# Copy the rest of the code
COPY . .

# Expose the Next.js port
EXPOSE 3000

# Run Next.js in development mode
CMD ["npm", "run", "dev"]