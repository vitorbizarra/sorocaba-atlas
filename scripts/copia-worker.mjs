// O MapLibre 6 carrega o worker de um arquivo separado; ele precisa ser servido pelo próprio site.
import { copyFileSync } from "node:fs";
copyFileSync("node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs", "public/maplibre-gl-worker.mjs");
