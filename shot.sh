#!/bin/bash
# shot.sh prefix quality views.json
python3 build.py >/dev/null && timeout 600 node test/shot.mjs $1_ $2 "$(cat $3)" && python3 test/sheet.py shots/sheet.jpg $(python3 -c "import json;print(' '.join('shots/$1_'+v[0]+'.jpg' for v in json.load(open('$3')) if v[0] not in('people','vehs')))")
