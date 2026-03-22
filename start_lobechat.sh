#!/bin/bash
export PATH=/usr/bin:$PATH:/home/user/.npm-global/bin
cd /home/user/lobe-chat
npm install --legacy-peer-deps
npm run build
pm2 delete lobechat
PORT=18789 pm2 start npm --name 'lobechat' -- run start
