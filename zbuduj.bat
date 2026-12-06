@echo off
call "%~dp0..\..\Tools\zbuduj-gradle.bat" "%~dp0." Pisarz
exit /b %ERRORLEVEL%
