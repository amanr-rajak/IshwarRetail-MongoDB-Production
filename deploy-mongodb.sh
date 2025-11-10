#!/bin/bash

# Production deployment script for MongoDB version
set -e

echo "🚀 Starting production deployment with MongoDB..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if MongoDB is running
check_mongodb() {
    print_status "Checking MongoDB connection..."
    if mongosh --quiet --eval "db.adminCommand('ping')" > /dev/null 2>&1; then
        print_status "✅ MongoDB is running"
    else
        print_error "❌ MongoDB is not running. Please start MongoDB first."
        print_status "To start MongoDB with Docker:"
        echo "docker run -d --name mongodb -p 27017:27017 -e MONGO_INITDB_ROOT_USERNAME=admin -e MONGO_INITDB_ROOT_PASSWORD=SuperSecurePassword123 mongo:7.0"
        exit 1
    fi
}

# Check if Redis is running
check_redis() {
    print_status "Checking Redis connection..."
    if redis-cli ping > /dev/null 2>&1; then
        print_status "✅ Redis is running"
    else
        print_warning "⚠️ Redis is not running. Starting Redis with Docker..."
        docker run -d --name redis -p 6379:6379 redis:7-alpine redis-server --appendonly yes --maxmemory 512mb --maxmemory-policy allkeys-lru
        sleep 2
        if redis-cli ping > /dev/null 2>&1; then
            print_status "✅ Redis started successfully"
        else
            print_error "❌ Failed to start Redis"
            exit 1
        fi
    fi
}

# Install production dependencies
install_dependencies() {
    print_status "Installing production dependencies..."
    npm ci --only=production --silent
    print_status "✅ Dependencies installed"
}

# Run data migration to MongoDB
run_migration() {
    print_status "Running data migration to MongoDB..."
    
    # Check if migration is needed
    if mongosh --quiet --eval "db.getSiblingDB('ishwar_retail').items.countDocuments()" > /dev/null 2>&1; then
        local item_count=$(mongosh --quiet --eval "print(db.getSiblingDB('ishwar_retail').items.countDocuments())")
        if [ "$item_count" -gt 0 ]; then
            print_warning "⚠️ MongoDB already contains data ($item_count items). Skipping migration."
            read -p "Do you want to re-run migration? (y/N): " -n 1 -r
            echo
            if [[ ! $REPLY =~ ^[Yy]$ ]]; then
                return
            fi
            print_warning "Dropping existing data..."
            mongosh --quiet --eval "db.getSiblingDB('ishwar_retail').dropDatabase()"
        fi
    fi
    
    print_status "Starting migration from SQLite to MongoDB..."
    npx tsx scripts/migrate-to-mongodb.ts
    print_status "✅ Migration completed"
}

# Build production application
build_application() {
    print_status "Building production application..."
    
    # Copy MongoDB environment
    cp .env.mongodb .env.production
    
    # Build Next.js application
    NODE_ENV=production npm run build
    print_status "✅ Application built successfully"
}

# Setup MongoDB indexes and configuration
setup_mongodb() {
    print_status "Setting up MongoDB indexes and configuration..."
    
    # Initialize MongoDB with our script
    if [ -f "mongo-init.js" ]; then
        mongosh --quiet ishwar_retail < mongo-init.js
        print_status "✅ MongoDB initialized"
    fi
}

# Start production services with Docker Compose
start_services() {
    print_status "Starting production services..."
    
    # Copy production environment
    cp .env.mongodb .env
    
    # Start services with Docker Compose
    docker-compose -f docker-compose.production.yml up -d
    
    print_status "⏳ Waiting for services to start..."
    sleep 10
    
    # Check if services are running
    if docker-compose -f docker-compose.production.yml ps | grep -q "Up"; then
        print_status "✅ Services started successfully"
    else
        print_error "❌ Failed to start services"
        print_status "Checking logs..."
        docker-compose -f docker-compose.production.yml logs --tail=20
        exit 1
    fi
}

# Run health checks
run_health_checks() {
    print_status "Running health checks..."
    
    local max_retries=30
    local retry_count=0
    
    while [ $retry_count -lt $max_retries ]; do
        if curl -f -s http://localhost:3000/api/health > /dev/null 2>&1; then
            print_status "✅ Application health check passed"
            break
        else
            retry_count=$((retry_count + 1))
            print_status "⏳ Health check failed, retrying... ($retry_count/$max_retries)"
            sleep 2
        fi
    done
    
    if [ $retry_count -eq $max_retries ]; then
        print_error "❌ Application health check failed after $max_retries attempts"
        exit 1
    fi
    
    # Test MongoDB API
    if curl -f -s http://localhost:3000/api/production/items?limit=1 > /dev/null 2>&1; then
        print_status "✅ MongoDB API health check passed"
    else
        print_error "❌ MongoDB API health check failed"
        exit 1
    fi
}

# Performance test
run_performance_test() {
    print_status "Running basic performance test..."
    
    local start_time=$(date +%s%N)
    curl -s http://localhost:3000/api/production/items?limit=50 > /dev/null
    local end_time=$(date +%s%N)
    local duration=$(( (end_time - start_time) / 1000000 ))
    
    print_status "📊 API Response Time: ${duration}ms"
    
    if [ $duration -lt 500 ]; then
        print_status "✅ Performance test passed (< 500ms)"
    else
        print_warning "⚠️ API response time is high (${duration}ms)"
    fi
}

# Show deployment information
show_deployment_info() {
    echo
    echo "🎉 Production deployment completed successfully!"
    echo
    echo "📋 Service Information:"
    echo "   🌐 Application: http://localhost:3000"
    echo "   📊 Admin Panel: http://localhost:3000/admin"
    echo "   💳 POS System: http://localhost:3000/pos"
    echo "   🗄️  MongoDB: localhost:27017"
    echo "   🔄 Redis: localhost:6379"
    echo
    echo "🔗 API Endpoints:"
    echo "   📦 Items (MongoDB): http://localhost:3000/api/production/items"
    echo "   ❤️  Health Check: http://localhost:3000/api/health"
    echo
    echo "🛠️  Management Commands:"
    echo "   View logs: docker-compose -f docker-compose.production.yml logs -f"
    echo "   Stop services: docker-compose -f docker-compose.production.yml down"
    echo "   Restart: docker-compose -f docker-compose.production.yml restart"
    echo
    echo "📊 Performance Features:"
    echo "   ✅ MongoDB with optimized indexes"
    echo "   ✅ Redis caching layer"
    echo "   ✅ Nginx reverse proxy with caching"
    echo "   ✅ Connection pooling and optimization"
    echo
    echo "🔑 Default Login Credentials:"
    echo "   📧 Email: admin@sachdeva.com"
    echo "   🔑 Password: admin123"
    echo
}

# Main deployment function
main() {
    print_status "🏁 Starting MongoDB production deployment process..."
    
    # Run all deployment steps
    check_mongodb
    check_redis
    install_dependencies
    run_migration
    setup_mongodb
    build_application
    start_services
    run_health_checks
    run_performance_test
    
    show_deployment_info
    
    print_status "🎊 Deployment completed successfully!"
}

# Handle script interruption
trap 'print_error "Deployment interrupted"; exit 1' INT TERM

# Run main deployment
main "$@"