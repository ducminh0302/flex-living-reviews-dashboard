# Deployment Guide - Flex Living Reviews Dashboard

## 📋 Overview

This guide provides comprehensive instructions for deploying the Flex Living Reviews Dashboard in various environments, from development to production.

---

## 🚀 Quick Start (Docker)

### Prerequisites
- Docker 20.10+
- Docker Compose 2.0+
- Git

### Simple Deployment

```bash
# 1. Clone repository
git clone <repository-url>
cd flex-living-reviews

# 2. Set up environment variables
cp .env.example .env
# Edit .env with your configuration

# 3. Deploy with Docker Compose
docker-compose up -d

# 4. Access application
# Manager Dashboard: http://localhost:3000/dashboard
# Public Interface: http://localhost:3000/
# API Health Check: http://localhost:3001/health
```

---

## ⚙️ Environment Configuration

### Required Environment Variables

Create `.env` file in project root:

```env
# Node.js Configuration
NODE_ENV=production
PORT=3001

# Database Configuration
DATABASE_URL=file:./data/production.db
# For PostgreSQL: postgresql://user:password@host:5432/database

# Security
JWT_SECRET=your-super-secret-jwt-key-change-in-production

# External APIs
GOOGLE_PLACES_API_KEY=your-google-places-api-key
HOSTAWAY_API_KEY=your-hostaway-api-key  
HOSTAWAY_ACCOUNT_ID=your-hostaway-account-id

# Optional: Redis (for caching)
REDIS_URL=redis://localhost:6379
REDIS_PASSWORD=your-redis-password

# Optional: Email notifications
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

### Frontend Environment Variables

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:3001/api
VITE_APP_ENV=production
VITE_GOOGLE_MAPS_API_KEY=your-google-maps-key
VITE_ENABLE_ANALYTICS=true
VITE_ENABLE_ERROR_REPORTING=true
```

---

## 🐳 Docker Deployment Options

### Option 1: All-in-One Container (Recommended for Small-Medium Scale)

```yaml
# docker-compose.yml
version: '3.8'
services:
  flex-living-reviews:
    build: .
    ports:
      - "3000:3000"  # Frontend
      - "3001:3001"  # Backend API
    environment:
      - NODE_ENV=production
      - DATABASE_URL=file:./data/production.db
    volumes:
      - app-data:/app/data
    restart: unless-stopped

volumes:
  app-data:
```

### Option 2: With PostgreSQL Database

```bash
# Deploy with PostgreSQL
docker-compose --profile postgres up -d
```

### Option 3: Full Production Stack

```bash
# Deploy with PostgreSQL, Redis, and Nginx
docker-compose --profile postgres --profile redis --profile nginx up -d
```

---

## 🌍 Cloud Platform Deployments

### AWS Deployment

#### ECS with Fargate
```json
{
  "taskDefinition": {
    "family": "flex-living-reviews",
    "cpu": "512",
    "memory": "1024",
    "containerDefinitions": [
      {
        "name": "app",
        "image": "your-account.dkr.ecr.region.amazonaws.com/flex-living-reviews:latest",
        "portMappings": [
          {"containerPort": 3000, "protocol": "tcp"},
          {"containerPort": 3001, "protocol": "tcp"}
        ],
        "environment": [
          {"name": "NODE_ENV", "value": "production"},
          {"name": "DATABASE_URL", "value": "postgresql://..."}
        ]
      }
    ]
  }
}
```

#### Application Load Balancer Configuration
```json
{
  "rules": [
    {
      "path": "/api/*",
      "target": "backend-target-group",
      "port": 3001
    },
    {
      "path": "/*", 
      "target": "frontend-target-group",
      "port": 3000
    }
  ]
}
```

### Google Cloud Platform (GCP)

#### Cloud Run Deployment
```yaml
# cloudrun.yaml
apiVersion: serving.knative.dev/v1
kind: Service
metadata:
  name: flex-living-reviews
spec:
  template:
    metadata:
      annotations:
        autoscaling.knative.dev/maxScale: "10"
        run.googleapis.com/cpu-throttling: "false"
    spec:
      containers:
      - image: gcr.io/PROJECT_ID/flex-living-reviews
        ports:
        - containerPort: 3000
        - containerPort: 3001
        env:
        - name: NODE_ENV
          value: production
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: db-secret
              key: url
        resources:
          limits:
            cpu: 1000m
            memory: 1Gi
```

### Digital Ocean App Platform

```yaml
# .do/app.yaml
name: flex-living-reviews
services:
- name: app
  source_dir: /
  github:
    repo: your-username/flex-living-reviews
    branch: main
  run_command: /app/docker-entrypoint.sh
  environment_slug: docker
  instance_count: 1
  instance_size_slug: basic-xxs
  envs:
  - key: NODE_ENV
    value: production
  - key: DATABASE_URL
    type: SECRET
databases:
- name: reviews-db
  engine: PG
  size: db-s-1vcpu-1gb
```

---

## 🗄️ Database Setup

### SQLite (Development/Small Scale)

```bash
# Database is created automatically
# Located at: /app/data/production.db in container
# Backup command:
docker-compose exec flex-living-reviews cp /app/data/production.db /app/data/backup-$(date +%Y%m%d).db
```

### PostgreSQL (Production)

```bash
# 1. Create database
createdb flexliving_production

# 2. Run migrations
docker-compose exec flex-living-reviews npx prisma migrate deploy

# 3. Seed database (optional)
docker-compose exec flex-living-reviews npm run seed

# 4. Backup database
pg_dump flexliving_production > backup-$(date +%Y%m%d).sql
```

### Database Migration from SQLite to PostgreSQL

```bash
# 1. Export SQLite data
docker-compose exec flex-living-reviews npx prisma db export --output=/app/data/export.sql

# 2. Update DATABASE_URL to PostgreSQL
# DATABASE_URL=postgresql://user:password@host:5432/database

# 3. Run migrations on PostgreSQL
docker-compose exec flex-living-reviews npx prisma migrate deploy

# 4. Import data (requires manual conversion from SQLite to PostgreSQL format)
```

---

## 🔧 Production Configuration

### Nginx Configuration

```nginx
# nginx/nginx.conf
upstream backend {
    server flex-living-reviews:3001;
}

upstream frontend {
    server flex-living-reviews:3000;
}

server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;
    
    ssl_certificate /etc/nginx/ssl/cert.pem;
    ssl_certificate_key /etc/nginx/ssl/key.pem;
    
    # API routes
    location /api/ {
        proxy_pass http://backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # Health check
    location /health {
        proxy_pass http://backend;
    }
    
    # Frontend
    location / {
        proxy_pass http://frontend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # Handle client-side routing
        try_files $uri $uri/ /index.html;
    }
}
```

### SSL Certificate Setup

```bash
# Using Let's Encrypt with Certbot
certbot certonly --webroot -w /var/www/certbot \
  -d your-domain.com \
  -m your-email@example.com \
  --agree-tos
```

---

## 📊 Monitoring & Logging

### Application Monitoring

```yaml
# docker-compose.monitoring.yml
version: '3.8'
services:
  prometheus:
    image: prom/prometheus
    ports:
      - "9090:9090"
    volumes:
      - ./prometheus.yml:/etc/prometheus/prometheus.yml

  grafana:
    image: grafana/grafana
    ports:
      - "3002:3000"
    environment:
      - GF_SECURITY_ADMIN_PASSWORD=admin
    volumes:
      - grafana-data:/var/lib/grafana
```

### Health Check Monitoring

```bash
# Health check script
#!/bin/bash
HEALTH_URL="http://localhost:3001/health"
RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" $HEALTH_URL)

if [ $RESPONSE -eq 200 ]; then
    echo "✅ Application is healthy"
    exit 0
else
    echo "❌ Application health check failed (HTTP $RESPONSE)"
    exit 1
fi
```

### Log Aggregation

```yaml
# docker-compose.logs.yml
version: '3.8'
services:
  elasticsearch:
    image: docker.elastic.co/elasticsearch/elasticsearch:7.15.0
    environment:
      - discovery.type=single-node
    ports:
      - "9200:9200"

  kibana:
    image: docker.elastic.co/kibana/kibana:7.15.0
    ports:
      - "5601:5601"
    depends_on:
      - elasticsearch

  logstash:
    image: docker.elastic.co/logstash/logstash:7.15.0
    volumes:
      - ./logstash.conf:/usr/share/logstash/pipeline/logstash.conf
```

---

## 🚦 CI/CD Pipeline

### GitHub Actions

```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      # Backend tests
      - run: cd backend && npm ci
      - run: cd backend && npm run test
      
      # Frontend tests  
      - run: cd frontend && npm ci
      - run: cd frontend && npm run test

  deploy:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Build and push Docker image
        run: |
          docker build -t flex-living-reviews:${{ github.sha }} .
          docker tag flex-living-reviews:${{ github.sha }} your-registry/flex-living-reviews:latest
          docker push your-registry/flex-living-reviews:latest
      
      - name: Deploy to production
        run: |
          # Your deployment script
          ssh production-server "docker-compose pull && docker-compose up -d"
```

---

## 🔒 Security Checklist

### Pre-deployment Security

- [ ] Environment variables secured (no secrets in code)
- [ ] Database credentials rotated
- [ ] JWT secret is cryptographically strong
- [ ] HTTPS configured with valid SSL certificates
- [ ] Rate limiting enabled
- [ ] CORS properly configured
- [ ] Input validation on all API endpoints
- [ ] Error messages don't expose sensitive information

### Production Security

```bash
# Security headers in Nginx
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-XSS-Protection "1; mode=block" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "no-referrer-when-downgrade" always;
add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;
```

---

## 📈 Performance Optimization

### Database Optimization

```sql
-- Add indexes for frequently queried fields
CREATE INDEX idx_reviews_property_id ON Review(propertyId);
CREATE INDEX idx_reviews_selected_display ON Review(selectedForDisplay);
CREATE INDEX idx_reviews_submitted_at ON Review(submittedAt);
CREATE INDEX idx_review_categories_category ON ReviewCategory(category);
```

### Application Optimization

```bash
# Enable Gzip compression
# In nginx.conf
gzip on;
gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;

# Enable HTTP/2
listen 443 ssl http2;
```

---

## 🔄 Backup & Recovery

### Automated Backup Script

```bash
#!/bin/bash
# backup.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups"

# Database backup
if [[ $DATABASE_URL == postgresql://* ]]; then
    pg_dump $DATABASE_URL > $BACKUP_DIR/database_$DATE.sql
else
    cp /app/data/production.db $BACKUP_DIR/database_$DATE.db
fi

# Application data backup
docker-compose exec flex-living-reviews tar -czf /app/data/app_data_$DATE.tar.gz /app/data

# Upload to cloud storage (example: AWS S3)
aws s3 cp $BACKUP_DIR/ s3://your-backup-bucket/flex-living-reviews/ --recursive

echo "Backup completed: $DATE"
```

### Recovery Procedure

```bash
# 1. Stop services
docker-compose down

# 2. Restore database
# For PostgreSQL:
psql $DATABASE_URL < backup_file.sql

# For SQLite:
cp backup_file.db /app/data/production.db

# 3. Restore application data
tar -xzf app_data_backup.tar.gz -C /

# 4. Start services
docker-compose up -d
```

---

## 🆘 Troubleshooting

### Common Issues

#### Application won't start
```bash
# Check logs
docker-compose logs flex-living-reviews

# Check environment variables
docker-compose exec flex-living-reviews env

# Verify database connection
docker-compose exec flex-living-reviews npx prisma db check
```

#### High memory usage
```bash
# Monitor container resources
docker stats

# Check for memory leaks in logs
docker-compose logs flex-living-reviews | grep "out of memory"
```

#### Slow API responses
```bash
# Check database performance
docker-compose exec flex-living-reviews npx prisma studio

# Monitor query performance
tail -f /var/log/postgres/postgresql.log | grep "slow query"
```

### Support Contacts

- **System Administrator**: admin@yourcompany.com
- **Development Team**: dev@yourcompany.com
- **Emergency Contact**: +1-XXX-XXX-XXXX

---

## 📚 Additional Resources

- [Docker Compose Reference](https://docs.docker.com/compose/)
- [Prisma Deployment Guide](https://www.prisma.io/docs/guides/deployment)
- [Node.js Production Best Practices](https://nodejs.org/en/docs/guides/nodejs-docker-webapp/)
- [Nginx Configuration Guide](https://nginx.org/en/docs/)

---

*This deployment guide should be reviewed and updated regularly as the application evolves.*
