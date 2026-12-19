# Maintenance tools (not needed to run the app)

- `make_sw.py`: run `python3 tools/make_sw.py .` from the repository root after adding or changing files. It rewrites `sw.js` with the new file list and version, so devices download the update.
- `gen-countries.js`: regenerates `modules/flags/data/countries.json` (learning order, continents, names, look-alike groups). It needs `npm install world-countries` and the path inside the script adjusted.
