#!/bin/sh
# runs checks three at a time so they do not slow each other down. lines on stdin: name|command
cd "$(dirname "$0")/.."; mkdir -p /tmp/kr; xargs -P ${JOBS:-3} -I{} sh -c 'n=$(echo "$1"|cut -d"|" -f1); c=$(echo "$1"|cut -d"|" -f2-); timeout 200 sh -c "$c" > /tmp/kr/$n 2>&1; echo "exit $?" >> /tmp/kr/$n' _ {}
