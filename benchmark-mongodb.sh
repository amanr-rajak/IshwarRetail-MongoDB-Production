#!/bin/bash

# Performance benchmark script for MongoDB production system
set -e

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

print_header() {
    echo -e "${BLUE}========================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}========================================${NC}"
}

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Configuration
BASE_URL="http://localhost:3000"
CONCURRENT_USERS=10
REQUESTS_PER_USER=50
WARMUP_REQUESTS=20

print_header "MongoDB Production Performance Benchmark"

# Check if server is running
echo "🔍 Checking if server is running..."
if ! curl -f -s "$BASE_URL/api/health" > /dev/null; then
    print_error "Server is not running at $BASE_URL"
    echo "Please start the server first:"
    echo "  npm run build && npm start"
    echo "  OR"
    echo "  docker-compose -f docker-compose.production.yml up"
    exit 1
fi

print_success "Server is running"

# Warmup requests
echo
print_header "Warming up server ($WARMUP_REQUESTS requests)"
for i in $(seq 1 $WARMUP_REQUESTS); do
    curl -s "$BASE_URL/api/production/items?limit=10" > /dev/null
    echo -n "."
done
echo
print_success "Warmup completed"

# Test 1: Health Check Performance
echo
print_header "Test 1: Health Check Performance"
health_times=()
for i in $(seq 1 10); do
    start_time=$(date +%s%N)
    curl -s "$BASE_URL/api/health" > /dev/null
    end_time=$(date +%s%N)
    duration=$(( (end_time - start_time) / 1000000 ))
    health_times+=($duration)
    echo "Request $i: ${duration}ms"
done

# Calculate average
health_avg=$(( $(IFS=+; echo "$((${health_times[*]}))") / ${#health_times[@]} ))
echo "Average health check time: ${health_avg}ms"

if [ $health_avg -lt 100 ]; then
    print_success "Health check performance: Excellent"
elif [ $health_avg -lt 200 ]; then
    print_success "Health check performance: Good"
else
    print_warning "Health check performance: Needs optimization"
fi

# Test 2: Items API Performance
echo
print_header "Test 2: Items API Performance"
items_times=()
for i in $(seq 1 10); do
    start_time=$(date +%s%N)
    curl -s "$BASE_URL/api/production/items?limit=50" > /dev/null
    end_time=$(date +%s%N)
    duration=$(( (end_time - start_time) / 1000000 ))
    items_times+=($duration)
    echo "Request $i: ${duration}ms"
done

# Calculate average
items_avg=$(( $(IFS=+; echo "$((${items_times[*]}))") / ${#items_times[@]} ))
echo "Average items API time: ${items_avg}ms"

if [ $items_avg -lt 200 ]; then
    print_success "Items API performance: Excellent"
elif [ $items_avg -lt 500 ]; then
    print_success "Items API performance: Good"
else
    print_warning "Items API performance: Needs optimization"
fi

# Test 3: Search Performance
echo
print_header "Test 3: Search Performance"
search_terms=("phone" "laptop" "mobile" "apple" "samsung")
search_times=()

for term in "${search_terms[@]}"; do
    echo "Testing search for: $term"
    start_time=$(date +%s%N)
    curl -s "$BASE_URL/api/production/items/search?q=$term&limit=20" > /dev/null 2>&1 || true
    end_time=$(date +%s%N)
    duration=$(( (end_time - start_time) / 1000000 ))
    search_times+=($duration)
    echo "Search '$term': ${duration}ms"
done

# Calculate average
if [ ${#search_times[@]} -gt 0 ]; then
    search_avg=$(( $(IFS=+; echo "$((${search_times[*]}))") / ${#search_times[@]} ))
    echo "Average search time: ${search_avg}ms"
    
    if [ $search_avg -lt 300 ]; then
        print_success "Search performance: Excellent"
    elif [ $search_avg -lt 600 ]; then
        print_success "Search performance: Good"
    else
        print_warning "Search performance: Needs optimization"
    fi
else
    print_warning "Search endpoint not available"
fi

# Test 4: Concurrent Load Test
echo
print_header "Test 4: Concurrent Load Test ($CONCURRENT_USERS users, $REQUESTS_PER_USER requests each)"

# Create temporary directory for results
mkdir -p /tmp/benchmark_results
rm -f /tmp/benchmark_results/*

# Function to run concurrent requests
run_load_test() {
    local user_id=$1
    local result_file="/tmp/benchmark_results/user_$user_id.txt"
    local total_time=0
    local successful_requests=0
    
    for i in $(seq 1 $REQUESTS_PER_USER); do
        start_time=$(date +%s%N)
        if curl -s -f "$BASE_URL/api/production/items?limit=10&page=$i" > /dev/null 2>&1; then
            end_time=$(date +%s%N)
            duration=$(( (end_time - start_time) / 1000000 ))
            total_time=$((total_time + duration))
            successful_requests=$((successful_requests + 1))
        fi
    done
    
    if [ $successful_requests -gt 0 ]; then
        avg_time=$((total_time / successful_requests))
        echo "$successful_requests,$avg_time" > "$result_file"
    else
        echo "0,0" > "$result_file"
    fi
}

# Start concurrent users
echo "Starting $CONCURRENT_USERS concurrent users..."
for user_id in $(seq 1 $CONCURRENT_USERS); do
    run_load_test $user_id &
done

# Wait for all background jobs to complete
wait

# Collect results
total_successful=0
total_time=0
user_count=0

for user_id in $(seq 1 $CONCURRENT_USERS); do
    result_file="/tmp/benchmark_results/user_$user_id.txt"
    if [ -f "$result_file" ]; then
        IFS=',' read -r successful avg_time < "$result_file"
        total_successful=$((total_successful + successful))
        if [ $successful -gt 0 ]; then
            total_time=$((total_time + avg_time))
            user_count=$((user_count + 1))
        fi
    fi
done

echo
echo "📊 Load Test Results:"
echo "   Total successful requests: $total_successful"
echo "   Expected requests: $((CONCURRENT_USERS * REQUESTS_PER_USER))"

if [ $user_count -gt 0 ]; then
    overall_avg=$((total_time / user_count))
    echo "   Average response time: ${overall_avg}ms"
    
    success_rate=$(( (total_successful * 100) / (CONCURRENT_USERS * REQUESTS_PER_USER) ))
    echo "   Success rate: ${success_rate}%"
    
    if [ $success_rate -ge 95 ] && [ $overall_avg -le 1000 ]; then
        print_success "Load test: Excellent performance"
    elif [ $success_rate -ge 90 ] && [ $overall_avg -le 2000 ]; then
        print_success "Load test: Good performance"
    else
        print_warning "Load test: Performance needs optimization"
    fi
else
    print_error "Load test: All requests failed"
fi

# Test 5: Memory and Resource Usage
echo
print_header "Test 5: System Resource Check"

# Check if Docker is being used
if docker-compose -f docker-compose.production.yml ps > /dev/null 2>&1; then
    echo "📦 Docker Container Stats:"
    docker stats --no-stream --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}" $(docker-compose -f docker-compose.production.yml ps -q) 2>/dev/null || echo "Could not get Docker stats"
else
    echo "💻 System Resource Usage:"
    echo "Memory usage: $(free -h | awk '/^Mem:/ {print $3 "/" $2}')"
    echo "CPU usage: $(top -bn1 | grep "Cpu(s)" | awk '{print $2}' | sed 's/%us,//')"
fi

# MongoDB connection stats
echo
echo "🗄️  MongoDB Health Check:"
health_response=$(curl -s "$BASE_URL/api/health")
if echo "$health_response" | grep -q '"status":"healthy"'; then
    db_response_time=$(echo "$health_response" | grep -o '"responseTime":[0-9]*' | cut -d':' -f2)
    echo "Database response time: ${db_response_time}ms"
    
    if [ "$db_response_time" -lt 50 ]; then
        print_success "Database performance: Excellent"
    elif [ "$db_response_time" -lt 100 ]; then
        print_success "Database performance: Good"
    else
        print_warning "Database performance: Needs optimization"
    fi
else
    print_error "Database health check failed"
fi

# Cleanup
rm -rf /tmp/benchmark_results

# Final Summary
echo
print_header "Performance Summary"
echo "🎯 Benchmark completed!"
echo
echo "📊 Key Metrics:"
echo "   Health Check: ${health_avg}ms average"
echo "   Items API: ${items_avg}ms average"
if [ ${#search_times[@]} -gt 0 ]; then
    echo "   Search API: ${search_avg}ms average"
fi
echo "   Load Test: $success_rate% success rate"
if [ $user_count -gt 0 ]; then
    echo "   Concurrent Performance: ${overall_avg}ms average"
fi

echo
echo "🎯 Performance Targets:"
echo "   ✅ Health Check < 100ms: $([ $health_avg -lt 100 ] && echo "PASS" || echo "FAIL")"
echo "   ✅ Items API < 200ms: $([ $items_avg -lt 200 ] && echo "PASS" || echo "FAIL")"
echo "   ✅ Success Rate > 95%: $([ $success_rate -ge 95 ] && echo "PASS" || echo "FAIL")"

echo
echo "💡 Performance Tips:"
echo "   - MongoDB indexes are optimized for common queries"
echo "   - Redis caching reduces database load"
echo "   - Nginx handles static assets and request caching"
echo "   - Connection pooling prevents connection overhead"
echo "   - Production build includes all optimizations"

echo
echo "🔧 If performance needs improvement:"
echo "   1. Check MongoDB index usage: db.items.getIndexes()"
echo "   2. Monitor Redis cache hit rate"
echo "   3. Review Nginx access logs for bottlenecks"
echo "   4. Scale MongoDB with replica sets"
echo "   5. Add more Redis memory or clustering"

print_success "Benchmark completed successfully!"