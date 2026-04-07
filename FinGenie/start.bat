@echo off
title FinGenie - Starting All Services
color 0A

echo.
echo  =============================================
echo   FinGenie - Starting All Services
echo  =============================================
echo.

:: Start Docker
echo [1/8] Starting Docker containers...
docker-compose -f "%~dp0docker-compose.yml" up -d
timeout /t 3 /nobreak >nul
echo       Done.
echo.

:: Start Gateway
echo [2/8] Starting Gateway (port 3000)...
start "FinGenie - Gateway" cmd /k "cd /d %~dp0services\gateway && npx ts-node src/index.ts"
timeout /t 2 /nobreak >nul
echo       Done.
echo.

:: Start Expense Service
echo [3/8] Starting Expense Service (port 8002)...
start "FinGenie - Expense Service" cmd /k "cd /d %~dp0services\expense-service && call venv\Scripts\activate && uvicorn app.main:app --reload --port 8002"
timeout /t 2 /nobreak >nul
echo       Done.
echo.

:: Start MF Service
echo [4/8] Starting MF Service (port 8001)...
start "FinGenie - MF Service" cmd /k "cd /d %~dp0services\mf-service && call venv\Scripts\activate && uvicorn app.main:app --reload --port 8001"
timeout /t 2 /nobreak >nul
echo       Done.
echo.

:: Start OCR Service
echo [5/8] Starting OCR Service (port 8003)...
start "FinGenie - OCR Service" cmd /k "cd /d %~dp0services\ocr-service && call venv\Scripts\activate && uvicorn app.main:app --port 8003"
timeout /t 2 /nobreak >nul
echo       Done.
echo.

:: Start Notification Service
echo [6/8] Starting Notification Service (port 3001)...
start "FinGenie - Notification Service" cmd /k "cd /d %~dp0services\notification-service && npx ts-node src/index.ts"
timeout /t 2 /nobreak >nul
echo       Done.
echo.

:: Start WhatsApp Service
echo [7/8] Starting WhatsApp Service (port 8004)...
start "FinGenie - WhatsApp Service" cmd /k "cd /d %~dp0services\whatsapp-service && call venv\Scripts\activate && uvicorn app.main:app --port 8004"
timeout /t 2 /nobreak >nul
echo       Done.
echo.

:: Start Mobile App
echo [8/8] Starting Mobile App (Expo)...
start "FinGenie - Mobile App" cmd /k "cd /d %~dp0mobile && npx expo start --clear"
timeout /t 2 /nobreak >nul
echo       Done.
echo.

echo  =============================================
echo   All services started!
echo.
echo   Gateway:       http://localhost:3000
echo   Expense API:   http://localhost:8002
echo   MF API:        http://localhost:8001
echo   OCR API:       http://localhost:8003
echo   Notifications: http://localhost:3001
echo   WhatsApp:      http://localhost:8004
echo   Mobile App:    Press 'w' in Expo terminal
echo  =============================================
echo.
echo  =============================================
echo   WhatsApp (Twilio) Setup Required
echo  =============================================
echo.
echo   1. Run ngrok in a NEW terminal:
echo         ngrok.exe http 8004
echo.
echo   2. Copy the https URL from ngrok output
echo         e.g. https://abc123.ngrok-free.app
echo.
echo   3. Go to Twilio Console:
echo         https://console.twilio.com
echo         Messaging - Try it out - Send a WhatsApp message
echo         Set webhook to: https://YOUR-URL.ngrok-free.app/webhook/whatsapp
echo         Save the configuration
echo.
echo   NOTE: ngrok URL changes every restart on free plan
echo         so you MUST update Twilio webhook every time!
echo  =============================================
echo.
pause