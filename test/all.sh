#!/bin/sh
# every check, side by side. sh test/all.sh [group]
cd "$(dirname "$0")/.."; mkdir -p /tmp/kr; r(){ n=$1; shift; (timeout 170 node "$@" > /tmp/kr/$n 2>&1; echo "exit $?" >> /tmp/kr/$n)& }
case ${1:-a} in
 a) r keys test/loop.mjs keys; r touch test/loop.mjs touch; r input test/input.mjs; r me1 test/types.mjs me1;;
 b) r me2 test/types.mjs me2; r me3 test/types.mjs me3; r units test/types.mjs units; r life test/systems.mjs life;;
 c) for k in craft events rooms; do r $k test/systems.mjs $k; done; r story test/story.mjs;;
 d) for k in cases crews terror rating; do r $k test/deep.mjs $k; done;;
 e) r s1 test/screens.mjs 820 1180 touch; r s2 test/screens.mjs 1280 800 mouse; r s3 test/screens.mjs 1180 820 touch; r drive test/drive.mjs;;
esac; wait
