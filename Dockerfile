FROM node:18-alpine

WORKDIR /app

# Copy backend manifest first so npm install is cached across code edits
COPY user-management/backend/package*.json ./

RUN npm install --omit=dev

# Copy backend source
COPY user-management/backend ./

EXPOSE 3001

CMD ["node", "server.js"]
