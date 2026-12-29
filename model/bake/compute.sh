#!/bin/sh
set -e
mkdir -p study
g++ -I${EMBREE_INCLUDE:-study/dev/usr/include} -std=c++17 bake/indirect.cpp -O3 -march=native -fopenmp -l:libembree4.so.4 -o study/lighting
RENDER=1 node bake/bundle.js
OMP_NUM_THREADS=2 study/lighting "${1:-64}" "${2:-30}"
gzip -9nc study/light.raw >src/maps/room.gz
OMP_NUM_THREADS=2 study/lighting 56 24 evening
gzip -9nc study/evening.raw >src/maps/evening.gz
