#!/bin/bash

# Script bantu upload Ibarra Store ke GitHub

if [ -z "$1" ]; then
  echo "Penggunaan: ./upload_to_github.sh https://github.com/USERNAME_ANDA/NAMA_REPO.git"
  exit 1
fi

REPO_URL=$1

echo "🚀 Memulai inisialisasi Git..."
git init
git add .
git commit -m "Upload Ibarra Store Catalog with 1,135 official photos"
git branch -M main
git remote add origin $REPO_URL 2>/dev/null || git remote set-url origin $REPO_URL
echo "📤 Mengunggah seluruh file ke GitHub..."
git push -u origin main

echo "✅ SELESAI! Seluruh file & 1.135 foto berhasil di-upload ke GitHub!"
