# Personal Chess Coach

A personal chess training prototype. The app is a static browser application hosted on GitHub Pages.

## Features
- Play a legal chess game against Stockfish (remote StockfishOnline REST engine).
- Choose White or Black, undo, flip the board, request a hint, and analyze the current position.
- Import up to 30 recent public Chess.com games from the latest three monthly archives.
- Load an imported PGN on the board.
- Save local game results and imported games in browser localStorage.
- Export the current game as PGN.

## Run
Open the GitHub Pages URL after the Pages workflow succeeds. For local development, serve this folder with any static HTTP server (for example `python -m http.server 8000`); do not open index.html as a file because browser module imports and APIs require HTTP.

## External services
- chess.js is loaded from esm.sh.
- Engine analysis and computer moves use the public StockfishOnline API (Stockfish 17.1, max depth 16). Internet access and service availability are required.
- Chess.com import uses its public read-only player and archive endpoints. A username is sufficient; no password or token is requested.

## Current scope
This is a working personal prototype, not yet a multi-user platform. Data is stored in this browser only. The conversational LLM mentor, cloud sync, automatic background sync, and full move-by-move batch analysis of imported games are not included. The UI explicitly reports this rather than pretending those features are active.

## Licensing
The application source in this repository is MIT licensed. StockfishOnline is an external service using Stockfish; see its documentation and terms: https://stockfish.online/docs.php. chess.js is MIT licensed.


## Русскоязычный AI-тренер

Интерфейс: https://mkhitarsiradeghyan.github.io/my/

Для включения AI-чата следуйте инструкции [AI-BACKEND-SETUP.md](AI-BACKEND-SETUP.md). Backend работает на Cloudflare Workers, использует OpenAI Responses API и Stockfish для анализа текущей позиции. Секреты задаются через GitHub Actions Secrets и не хранятся в браузере.
