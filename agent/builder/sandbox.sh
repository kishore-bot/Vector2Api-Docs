#!/usr/bin/env bash
# sandbox.sh FOLDER SECONDS COMMAND...   (Linux, as root)
# Runs COMMAND in FOLDER for code that nobody has read yet: no network but its own localhost, no Windows drives,
# no home folder, no key, as the user nobody, with limits on time, memory and processes.
set -euo pipefail
folder=$(realpath "$1") seconds=$2; shift 2
export folder seconds
chown -R nobody: "$folder"
exec env -i folder="$folder" seconds="$seconds" PATH=/usr/bin:/usr/sbin \
  unshare --mount --net --pid --ipc --uts --fork --kill-child --mount-proc bash -c '
    ip link set lo up
    for hidden in /mnt /root /home /run /tmp /var/tmp; do mount -t tmpfs -o mode=1777,size=512m tmpfs "$hidden"; done
    cd "$folder"
    exec setpriv --reuid=nobody --regid=nobody --clear-groups --no-new-privs --inh-caps=-all \
      env -i PATH=/opt/vecto-builder/venv/bin:/opt/vecto-builder/bun:/usr/bin HOME=/tmp LANG=C.UTF-8 PYTHONDONTWRITEBYTECODE=1 NO_COLOR=1 \
      prlimit --nproc=600 --fsize=300000000 timeout -k 5 "$seconds" "$@"' sandbox "$@"
