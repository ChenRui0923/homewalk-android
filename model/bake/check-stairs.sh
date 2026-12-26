#!/bin/sh
set -eu
mkdir -p study
node bake/bundle.js
g++ -I"${EMBREE_INCLUDE:-study/dev/usr/include}" -std=c++17 bake/check-stairs.cpp -O3 -march=native -l:libembree4.so.4 -o study/check-stairs
study/check-stairs
