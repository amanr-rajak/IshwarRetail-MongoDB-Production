# 🚀 Sachdeva ERP - Production Deployment Guide

## 📋 Quick Deployment

### Prerequisites
- Docker & Docker Compose installed
- PostgreSQL (if not using Docker)
- Node.js 18+ (for local development)

### 🚀 One-Command Deployment

```bash
# Make deployment script executable and run
chmod +x deploy.sh && ./deploy.sh
```

This will:
- ✅ Build the application using Docker
- ✅ Start PostgreSQL database
- ✅ Run database migrations
- ✅ Seed initial data (optional)
- ✅ Start all services with nginx proxy
- ✅ Perform health checks

### 🔧 Manual Deployment Steps

If you prefer manual deployment:

```bash
# 1. Copy and configure environment
cp .env.production .env
# Edit .env with your production values

# 2. Build and start services
docker-compose up -d --build

# 3. Run database setup
docker-compose exec app npx prisma migrate deploy
docker-compose exec app npx prisma db seed

# 4. Check health
curl http://localhost:3000/health
```

## 🌐 Access Points

After successful deployment:

- **Admin Panel**: http://localhost:3000/admin
- **POS System**: http://localhost:3000/pos  
- **Customer Portal**: http://localhost:3000/account
- **Storefront**: http://localhost:3000

### 🔐 Default Credentials

```
Email: admin@sachdeva.com
Password: admin123
```

## 📊 Service Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│  Nginx Proxy    │────│  Next.js App     │────│  PostgreSQL DB  │
│  Port: 80/443   │    │  Port: 3000      │    │  Port: 5432     │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                │
                       ┌──────────────────┐
                       │  Redis Cache     │
                       │  Port: 6379      │
                       └──────────────────┘
```

## ⚙️ Configuration Files

### Docker Compose Services

- **app**: Main Next.js application
- **db**: PostgreSQL database with persistent storage
- **redis**: Redis cache for sessions and queues
- **nginx**: Reverse proxy with rate limiting and SSL support

### Environment Variables

Key variables in `.env.production`:

```env
# Database
DATABASE_URL="postgresql://postgres:password@db:5432/sachdeva_erp"

# Authentication (CHANGE IN PRODUCTION!)
NEXTAUTH_SECRET="your-super-secret-production-key"
NEXTAUTH_URL="https://yourdomain.com"

# Payment Gateways (Add your keys)
STRIPE_SECRET_KEY="sk_live_..."
RAZORPAY_KEY_ID="rzp_live_..."
```

## 🔒 Security Features

- **Rate Limiting**: API endpoints protected against abuse
- **Security Headers**: XSS, CSRF, and clickjacking protection  
- **HTTPS Ready**: SSL termination in nginx (certificates required)
- **Non-root Container**: Application runs with limited privileges
- **Input Validation**: All API endpoints validate input data
- **Session Security**: Secure session management with NextAuth

## 📈 Performance Optimizations

- **Docker Multi-stage Build**: Optimized container size
- **Static Asset Caching**: Long-term caching for images/CSS/JS
- **Database Indexing**: Optimized queries for large datasets
- **Redis Caching**: Session and data caching layer
- **Gzip Compression**: Reduced bandwidth usage

## 🔧 Management Commands

```bash
# View logs
docker-compose logs -f

# Scale application
docker-compose up -d --scale app=3

# Database backup
docker exec sachdeva-db pg_dump -U postgres sachdeva_erp > backup.sql

# Update application
docker-compose pull && docker-compose up -d

# Stop services
docker-compose down

# Full reset (WARNING: Data loss)
docker-compose down -v && docker-compose up -d
```

## 📊 Health Monitoring

### Health Check Endpoints

- **Application**: `GET /health` → Returns "healthy"
- **Database**: Automatic connection health checks
- **Services**: `docker-compose ps` shows service status

### Log Locations

```bash
# Application logs
docker-compose logs app

# Database logs  
docker-compose logs db

# Nginx access logs
docker-compose logs nginx
```

## 🚨 Troubleshooting

### Common Issues

**Port 3000 already in use:**
```bash
# Stop conflicting services
sudo lsof -ti:3000 | xargs kill -9
```

**Database connection failed:**
```bash
# Check database status
docker-compose exec db pg_isready -U postgres
```

**Permission denied errors:**
```bash
# Fix file permissions
sudo chown -R $USER:$USER .
```

### Debug Mode

```bash
# Run with debug logging
docker-compose up -d && docker-compose logs -f app
```

## 🔄 Updates & Maintenance

### Application Updates

```bash
# Pull latest code
git pull origin main

# Rebuild and redeploy
docker-compose up -d --build

# Run any new migrations
docker-compose exec app npx prisma migrate deploy
```

### Database Maintenance

```bash
# Backup before updates
docker exec sachdeva-db pg_dump -U postgres sachdeva_erp > "backup_$(date +%Y%m%d).sql"

# Vacuum database (monthly)
docker exec sachdeva-db psql -U postgres -d sachdeva_erp -c "VACUUM ANALYZE;"
```

## 🌍 Production Checklist

Before going live:

- [ ] **SSL Certificates**: Configure HTTPS in nginx.conf
- [ ] **Domain Setup**: Point DNS to your server
- [ ] **Environment Secrets**: Update all default passwords/keys
- [ ] **Backup Strategy**: Automated database backups
- [ ] **Monitoring**: Set up error tracking (Sentry, etc.)
- [ ] **Firewall**: Restrict access to necessary ports only
- [ ] **Resource Limits**: Set Docker memory/CPU limits
- [ ] **Load Balancer**: For multi-server deployments

## 📞 Support

For deployment issues:
1. Check logs: `docker-compose logs -f`
2. Verify configuration: Review `.env` file
3. Test connectivity: `curl http://localhost:3000/health`
4. Database check: `docker-compose exec db pg_isready`

---

**✅ Your complete retail management system is ready for production!**

This setup provides:
- 🏢 **Full ERP System**: Inventory, purchasing, sales management
- 🛒 **Point of Sale**: Fast, reliable POS terminal
- 🌐 **E-commerce Store**: Online customer portal
- 📊 **Business Analytics**: Comprehensive reporting dashboard
- 🔒 **Enterprise Security**: Role-based access and audit trails
- 📱 **Mobile Responsive**: Works on all devices
- ⚡ **High Performance**: Optimized for speed and scale