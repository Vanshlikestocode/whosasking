#!/bin/bash
cd "$(dirname "$0")/.."
L=""; for i in 001 002 003 004 005 006 007 008 009 010 011 012 013 014; do L="$L train-$i test-$i"; done; for i in 015 016 017 018 019 020; do L="$L test-$i"; done
HF_HUB_DISABLE_XET=1 exec nice -n 10 .venv/bin/python -u research/py/pull.py $L
