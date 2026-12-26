# All tests, JOBS at a time (four without it), the slow file in four parts. Prints one line for each part and what failed.
rm -rf /tmp/anyang-run; mkdir -p /tmp/anyang-run
one() { name=$1; shift; start=$(date +%s); "$@" > /tmp/anyang-run/$name.txt 2>&1; echo "$name $(( $(date +%s) - start ))s $(grep -E '^(#|ℹ) (pass|fail) ' /tmp/anyang-run/$name.txt | tr '\n' ' ')"; }
export -f one
{ for i in 1 2 3 4; do echo "one blocks-$i env COUNT=1 SHARD=$i/4 node --test tests/blocks.test.mjs"; done
  for f in $(ls tests/*.test.mjs | grep -v blocks) router/test/*.test.mjs; do echo "one $(echo $f | tr / _) env COUNT=1 node --test $f"; done; } | xargs -P ${JOBS:-4} -d '\n' -I{} bash -c '{}'
grep -hE '^(# )?\{"' /tmp/anyang-run/*.txt
bad=$(grep -hE -A14 '^\s*(✖|not ok)|AssertionError' /tmp/anyang-run/*.txt | cut -c1-420 | head -150); echo "$bad"; [ -z "$bad" ]
