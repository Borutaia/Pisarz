@echo off
setlocal
set "ROOT=%~dp0"
for %%I in ("%ROOT%..\tools") do set "TOOLS=%%~fI"
set "JAVA_HOME=%TOOLS%\jdk-17"
set "ANDROID_HOME=%TOOLS%\android-sdk"
set "ANDROID_SDK_ROOT=%ANDROID_HOME%"
set "ANDROID_USER_HOME=%TOOLS%\android-user-home"
set "GRADLE_USER_HOME=%TOOLS%\gradle-home"
set "TEMP=%TOOLS%\tmp"
set "TMP=%TEMP%"
set "PATH=%JAVA_HOME%\bin;%PATH%"
if exist "%TOOLS%\gradle-truststore.jks" set JAVA_TOOL_OPTIONS=%JAVA_TOOL_OPTIONS% -Djavax.net.ssl.trustStore="%TOOLS%\gradle-truststore.jks" -Djavax.net.ssl.trustStoreType=JKS

if not exist "%TEMP%" mkdir "%TEMP%" || exit /b 1
if not exist "%ANDROID_USER_HOME%" mkdir "%ANDROID_USER_HOME%" || exit /b 1

echo Synchronizacja projektu Androida...
xcopy /E /I /Y "%ROOT%www\*" "%ROOT%android\app\src\main\assets\public\" >nul || exit /b 1

echo Budowanie APK...
cd /d "%ROOT%android" || exit /b 1
call "%ROOT%android\gradlew.bat" assembleDebug --no-daemon || exit /b 1

copy /Y "%ROOT%android\app\build\outputs\apk\debug\app-debug.apk" "%ROOT%Pisarz.apk" >nul || exit /b 1
echo Gotowe: %ROOT%Pisarz.apk
