@echo off
title YGO Deck Sim - build the phone app
cd /d "%~dp0..\..\.."
rem Builds exports\deck-sim-phone\YGO-Deck-Sim.apk with the current decks and CPU, then installs it on a
rem phone plugged in by USB (USB debugging on). Saved runs on the phone are kept.
"python\python.exe" "tools\deck-sim\phone\build_phone_apk.py" --install %*
pause
