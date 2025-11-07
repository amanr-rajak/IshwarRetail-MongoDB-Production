#!/bin/bash

# Production Deployment Script for Sachdeva ERP System
set -e

echo "🚀 Starting Sachdeva ERP Production Deployment..."

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

# Check for production environment file
if [ ! -f ".env.production" ]; then
    echo "❌ .env.production file not found. Please create it with production configuration."
    exit 1
fi

# Backup existing data (if any)
if [ "$(docker ps -q -f name=sachdeva-db)" ]; then
    echo "📦 Creating database backup..."
    docker exec sachdeva-db pg_dump -U postgres sachdeva_erp > "backup_$(date +%Y%m%d_%H%M%S).sql"
    echo "✅ Database backup created"
fi

# Build and deploy
echo "🔨 Building application..."
docker-compose build --no-cache

echo "🗄️  Starting database..."
docker-compose up -d db redis

# Wait for database to be ready
echo "⏳ Waiting for database to be ready..."
sleep 10

# Run database migrations
echo "📊 Running database migrations..."
docker-compose run --rm app npx prisma migrate deploy

# Seed database with initial data (only for fresh installs)
read -p "🌱 Seed database with initial data? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "🌱 Seeding database..."
    docker-compose run --rm app npx prisma db seed
fi

# Start all services
echo "🚀 Starting all services..."
docker-compose up -d

# Health check
echo "🔍 Performing health checks..."
sleep 15

if curl -f http://localhost:3000/health > /dev/null 2>&1; then
    echo "✅ Application is running successfully!"
    echo ""
    echo "🌐 Access your ERP system at:"
    echo "   Admin Panel: http://localhost:3000/admin"
    echo "   POS System: http://localhost:3000/pos"
    echo "   Customer Portal: http://localhost:3000/account"
    echo ""
    echo "📊 Default login:"
    echo "   Email: admin@sachdeva.com"
    echo "   Password: admin123"
    echo ""
    echo "🔧 Management commands:"
    echo "   View logs: docker-compose logs -f"
    echo "   Stop services: docker-compose down"
    echo "   Restart: docker-compose restart"
    echo "   Update: docker-compose pull && docker-compose up -d"
else
    echo "❌ Health check failed. Check logs with: docker-compose logs"
    exit 1
fi

echo ""
echo "🎉 Deployment completed successfully!"
echo "📝 Next steps:"
echo "   1. Update .env.production with your actual domain and secrets"
echo "   2. Configure SSL certificates for HTTPS"
echo "   3. Set up monitoring and backups"
echo "   4. Configure your domain DNS to point to this server"