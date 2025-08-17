#!/bin/sh
set -e

echo "🚀 Starting Flex Living Reviews Dashboard"

# Function to wait for database
wait_for_db() {
    echo "⏳ Checking database connection..."
    cd /app/backend
    
    # Try to connect to database
    max_attempts=30
    attempt=1
    
    while [ $attempt -le $max_attempts ]; do
        if node -e "
            const { PrismaClient } = require('./src/generated/prisma');
            const prisma = new PrismaClient();
            prisma.\$connect().then(() => {
                console.log('Database connected');
                process.exit(0);
            }).catch(() => {
                console.log('Database not ready, attempt $attempt/$max_attempts');
                process.exit(1);
            });
        "; then
            echo "✅ Database is ready"
            break
        fi
        
        if [ $attempt -eq $max_attempts ]; then
            echo "❌ Database connection failed after $max_attempts attempts"
            exit 1
        fi
        
        attempt=$((attempt + 1))
        sleep 2
    done
}

# Function to run database migrations
run_migrations() {
    echo "🗄️ Running database migrations..."
    cd /app/backend
    npx prisma migrate deploy || {
        echo "⚠️ Migration failed, attempting to create database..."
        npx prisma db push --force-reset
    }
    echo "✅ Database migrations completed"
}

# Function to seed database if empty
seed_database() {
    echo "🌱 Checking if database needs seeding..."
    cd /app/backend
    
    # Check if any properties exist
    if node -e "
        const { PrismaClient } = require('./src/generated/prisma');
        const prisma = new PrismaClient();
        prisma.property.count().then(count => {
            if (count === 0) {
                console.log('Database is empty, seeding...');
                process.exit(0);
            } else {
                console.log('Database already has data, skipping seed');
                process.exit(1);
            }
        }).catch(() => process.exit(1));
    "; then
        echo "🌱 Seeding database with initial data..."
        node dist/scripts/seedDatabase.js
        echo "✅ Database seeded successfully"
    else
        echo "ℹ️ Database already contains data, skipping seed"
    fi
}

# Function to start backend server
start_backend() {
    echo "🖥️ Starting backend server..."
    cd /app/backend
    node dist/index.js &
    BACKEND_PID=$!
    
    # Wait for backend to be ready
    echo "⏳ Waiting for backend to be ready..."
    max_attempts=30
    attempt=1
    
    while [ $attempt -le $max_attempts ]; do
        if curl -f http://localhost:3001/health > /dev/null 2>&1; then
            echo "✅ Backend server is ready"
            break
        fi
        
        if [ $attempt -eq $max_attempts ]; then
            echo "❌ Backend server failed to start"
            exit 1
        fi
        
        attempt=$((attempt + 1))
        sleep 2
    done
}

# Function to start frontend server
start_frontend() {
    echo "🌐 Starting frontend server..."
    cd /app/frontend
    serve -s dist -l 3000 &
    FRONTEND_PID=$!
    
    # Wait for frontend to be ready
    echo "⏳ Waiting for frontend to be ready..."
    max_attempts=15
    attempt=1
    
    while [ $attempt -le $max_attempts ]; do
        if curl -f http://localhost:3000 > /dev/null 2>&1; then
            echo "✅ Frontend server is ready"
            break
        fi
        
        if [ $attempt -eq $max_attempts ]; then
            echo "❌ Frontend server failed to start"
            exit 1
        fi
        
        attempt=$((attempt + 1))
        sleep 2
    done
}

# Function to handle graceful shutdown
cleanup() {
    echo "🛑 Shutting down services..."
    
    if [ ! -z "$FRONTEND_PID" ]; then
        kill $FRONTEND_PID 2>/dev/null || true
        echo "✅ Frontend server stopped"
    fi
    
    if [ ! -z "$BACKEND_PID" ]; then
        kill $BACKEND_PID 2>/dev/null || true
        echo "✅ Backend server stopped"
    fi
    
    echo "👋 Shutdown complete"
    exit 0
}

# Set up signal handlers
trap cleanup SIGTERM SIGINT

# Main execution
echo "🔧 Environment: ${NODE_ENV:-development}"
echo "🔧 Backend Port: ${PORT:-3001}"
echo "🔧 Database: ${DATABASE_URL:-file:./data/production.db}"

# Check if running in development mode
if [ "${NODE_ENV}" = "development" ]; then
    echo "🛠️ Running in development mode"
    # In development, you might want different behavior
fi

# Create data directory if it doesn't exist
mkdir -p /app/data /app/logs

# Wait for external database if using one
if [ "${DATABASE_URL}" != "file:./data/production.db" ]; then
    echo "🔗 Using external database, waiting for connection..."
    wait_for_db
fi

# Run database setup
run_migrations
seed_database

# Start services
start_backend
start_frontend

# Display startup information
echo ""
echo "🎉 Flex Living Reviews Dashboard is ready!"
echo ""
echo "📊 Manager Dashboard: http://localhost:3000/dashboard"
echo "🌐 Public Reviews: http://localhost:3000/"
echo "🔧 API Health Check: http://localhost:3001/health"
echo "📡 API Base URL: http://localhost:3001/api"
echo ""
echo "✨ Press Ctrl+C to stop the application"

# Wait for processes to finish
wait $BACKEND_PID $FRONTEND_PID
