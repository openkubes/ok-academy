#!/usr/bin/env python3
"""Validate a JSON file against a schema: validate_json.py <schema.json> <file.json>"""
import json, sys
from jsonschema import Draft202012Validator, FormatChecker
schema, data = (json.load(open(p, encoding='utf-8')) for p in sys.argv[1:3])
errs = list(Draft202012Validator(schema, format_checker=FormatChecker()).iter_errors(data))
for e in errs[:10]:
    print('FAIL:', '/'.join(map(str, e.path)), e.message, file=sys.stderr)
sys.exit(1 if errs else 0)
