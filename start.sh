#!/bin/bash

echo "🤖 Starting OKX DEX Discord Bot..."
echo "📋 Application ID: 1401872776943636573"
echo ""

# Check if .env file exists
if [ ! -f .env ]; then
    echo "❌ .env file not found!"
    echo "Please make sure you have a .env file with your bot token."
    exit 1
fi

# Check if CLIENT_TOKEN is set
if grep -q "YOUR_BOT_TOKEN_FROM_DISCORD_DEVELOPER_PORTAL" .env; then
    echo "⚠️  Warning: You need to set your bot token in .env file"
    echo "Replace 'YOUR_BOT_TOKEN_FROM_DISCORD_DEVELOPER_PORTAL' with your actual bot token"
    echo ""
    echo "Get your bot token from:"
    echo "https://discord.com/developers/applications/1401872776943636573/bot"
    echo ""
    read -p "Press Enter to continue anyway or Ctrl+C to exit..."
fi

# Build and start
npm run build
echo ""
echo "🚀 Starting bot..."
node dist/index.js
