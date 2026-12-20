@echo off
title WM2 Sensor PCB Rev 2.1 - Offline Bench Test Guide
cd /d "%~dp0"
echo Starting WM2 Sensor PCB Rev 2.1 Offline Test Guide...
start "" http://127.0.0.1:4173
node serve-offline.mjs
pause
