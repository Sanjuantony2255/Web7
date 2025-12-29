@echo off
title Web7 Tech Solutions Server
echo ===================================================
echo   Starting Local Web Server for Web7 Tech Solutions
echo ===================================================
echo.
echo FormSubmit requires the site to be viewed via a server (http://) 
echo and NOT as a file (file:///) to function correctly.
echo.
echo Your website is starting at: http://localhost:8000
echo.
echo [NOTE] Do not close this window while browsing the site.
echo.

:: Open the browser after a short delay to ensure server is ready
timeout /t 2 >nul
start http://localhost:8000/contact.html

:: Start the Python server
python -m http.server 8000
