# Building layer
FROM --platform=linux/amd64 node:18.13.0 as development

# Optional NPM automation (auth) token build argument
# ARG NPM_TOKEN

# Optionally authenticate NPM registry
# RUN npm set //registry.npmjs.org/:_authToken ${NPM_TOKEN}

WORKDIR /app

# Copy configuration files
COPY tsconfig*.json ./
COPY package*.json ./

# Install dependencies from package-lock.json, see https://docs.npmjs.com/cli/v7/commands/npm-ci
RUN npm i

# Copy application sources (.ts, .tsx, js)
COPY src/ src/

# Build application (produces dist/ folder)
RUN npm run build

# Runtime (production) layer
FROM --platform=linux/amd64 node:18.13.0 as production

# Optional NPM automation (auth) token build argument
# ARG NPM_TOKEN

# Install Redis tools
RUN apt-get update && apt-get install -y redis-tools

# Create the necessary directories
#RUN mkdir -p /usr/share/nginx/html

# Optionally authenticate NPM registry
# RUN npm set //registry.npmjs.org/:_authToken ${NPM_TOKEN}

WORKDIR /app

RUN mkdir -p uploads/
RUN touch uploads/index.html

# Copy dependencies files
COPY package*.json ./

# Install runtime dependecies (without dev/test dependecies)
RUN npm i --omit=dev

# Copy production build
COPY --from=development /app/dist/ ./dist/

# Expose application port
EXPOSE 3001

# Start application
CMD [ "node", "dist/main.js" ]
