FROM node:24-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates procps \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

EXPOSE 3000

CMD ["npm", "run", "dev"]
