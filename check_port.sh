#!/bin/bash
echo "Checking port 18789..."
pid=$(sudo lsof -t -i:18789)
if [ ! -z "$pid" ]; then
    echo "Found process $pid using port 18789"
    sudo kill -9 $pid
    echo "Process $pid killed"
else
    echo "No process found on port 18789"
fi