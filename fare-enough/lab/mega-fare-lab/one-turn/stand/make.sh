set -e
export LDRAW_ZIP=${LDRAW_ZIP:-complete.zip}
python model.py
node cache.mjs
python wire.py
