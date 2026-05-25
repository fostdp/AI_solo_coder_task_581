@echo off
echo 🚀 Starting Habit Tracker Deployment...

if not exist .env (
    echo 📝 Creating .env from .env.example...
    copy .env.example .env
    echo ⚠️  Please update .env with your production secrets!
)

echo 📦 Stopping old containers...
docker-compose down

echo 🔨 Building new images...
docker-compose build --no-cache

echo 🆙 Starting services...
docker-compose up -d

echo ⏳ Waiting for services to start...
timeout /t 10 /nobreak

echo 🔍 Checking service status...
docker-compose ps

echo.
echo ✅ Deployment complete!
echo.
echo 📋 Useful commands:
echo    View logs: docker-compose logs -f
echo    Restart: docker-compose restart
echo    Stop: docker-compose down
echo    Backend logs: docker exec habit-backend tail -f logs/combined.log
echo.
echo 🌐 Application should be available at: http://localhost
