# APP_FLOW.md

# brisadelfaro — (current as of March 2026)

## What This Is

A static, single-page Spanish-language website in the spirit of thisisnotanapp.com.
No backend. No framework. No build step. Pure HTML, CSS, and vanilla JS.
Deployed to Cloudflare Pages from a public GitHub repo.

## How It Works

On load, app.js:

1. Detects time of day from the user's local clock
2. Fetches the user's approximate location via IP geolocation (ipwho.is)
3. Fetches current weather via Open-Meteo using that location
4. Filters arcs/manifest.json by timeOfDay and weatherCondition
5. Applies weighted random selection — arcs with matching weather conditions get 3x weight
6. Fetches the selected arc JSON file from /arcs/
7. Interpolates {{vars}} in thought strings
8. Displays one thought per click with fade transitions

## File Map

- index.html — single page shell, loads style.css and app.js
- style.css — all styles, uses CSS variables for theming
- app.js — all logic, no dependencies
- arcs/manifest.json — arc registry with optional conditions
- arcs/[arc-name].json — individual arc content files

## Arc Manifest Schema

Each entry in manifest.json:
{
"file": "el-momento.json", // filename in /arcs/
"conditions": { // optional
"timeOfDay": ["morning", "afternoon", "evening", "late"],
"weather": ["clear", "cloudy", "rain", "snow", "storm"]
}
}

## Vars Available for Interpolation in Arc Strings

- {{dayName}} — lowercase day name in Spanish (domingo, lunes...)
- {{monthName}} — lowercase month name in Spanish (enero, febrero...)
- {{timeOfDay}} — one of: early, morning, afternoon, evening, late
- {{weather}} — one of: clear, cloudy, rain, snow, storm, unknown

## Weather Classification (Open-Meteo WMO codes)

- 0 → clear
- 1-3 → cloudy
- 4-67 → rain
- 68-77 → snow
- 78-99 → storm
- fetch failure → weather set to null, weather conditions ignored in arc selection

## Time of Day Classification

- 0-4 → late
- 5-8 → early
- 9-11 → morning
- 12-16 → afternoon
- 17-20 → evening
- 21-23 → late

## Domain Vocabulary

- arc — a named sequence of thoughts served as a unit
- thought — a single string displayed per click
- condition — a filter applied during arc selection
- weight — a multiplier applied during weighted random selection
- vars — interpolation tokens replaced at render time

## Deploy

Cloudflare Pages. Connected to the GitHub repo main branch.
Every push to main triggers a deploy automatically.
No build command. Output directory: / (root).
