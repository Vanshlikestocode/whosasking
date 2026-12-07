#!/bin/bash
cd "$(dirname "$0")/.."
exec nice -n 10 .venv/bin/python -u research/py/pull.py test-020 train-014 test-019 train-013 test-018 train-012 test-017 train-011 test-016 train-010 test-015 train-009
