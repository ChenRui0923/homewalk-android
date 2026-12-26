#!/bin/bash
set -e
mkdir -p renders src/stills
file=$1; id=$2
cp "study/cycles/$file.png" "renders/$id.png"
ffmpeg -y -v error -threads 1 -i "renders/$id.png" -pix_fmt yuvj444p -q:v 2 -threads 1 "src/stills/$id.jpg"
