#!/usr/bin/env python3
"""Save WiData MCP results VERBATIM from Claude Code session transcripts (main + subagents) into a raw folder.

Numbers are never retyped: each saved file is the exact tool input + JSON response the MCP returned.

    python scripts/wi_capture_session.py --session-dir <~/.claude/projects/.../<session-id>> \
        --out data/raw/wi/pangasius --ids 203092,203105 [--ids ...]

Only successful `get_values` / `get_data` / `rank` calls whose indicator_id (or table_id) contains one of --ids, or whose
endpoint_name is one of --endpoint (wi_data_companies, e.g. co_reports), are saved.
File name: <tool>_<from>_<to>_<hash>.json; re-running overwrites the same file (idempotent).
"""
import argparse
import hashlib
import json
import re
from pathlib import Path


def transcripts(session_dir):
    d = Path(session_dir)
    files = list(d.parent.glob(d.name + '.jsonl')) + sorted((d / 'subagents').glob('*.jsonl'))
    return [f for f in files if f.exists()]


def results(path):
    uses = {}
    for line in open(path, encoding='utf-8', errors='replace'):
        try:
            msg = json.loads(line).get('message') or {}
        except ValueError:
            continue
        content = msg.get('content')
        if not isinstance(content, list):
            continue
        for b in content:
            if b.get('type') == 'tool_use' and '__wi_data_' in b.get('name', ''):
                uses[b['id']] = b
            elif b.get('type') == 'tool_result' and b.get('tool_use_id') in uses and not b.get('is_error'):
                u = uses.pop(b['tool_use_id'])
                c = b.get('content')
                text = c if isinstance(c, str) else ''.join(x.get('text', '') for x in c if x.get('type') == 'text')
                m = re.search(r'Output has been saved to (\S+?\.txt)', text)
                if m and text.startswith('Error: result'):
                    p = Path(m.group(1))
                    if p.exists():
                        text = p.read_text(encoding='utf-8')
                        try:
                            j = json.loads(text)
                            if isinstance(j, list) and j and 'text' in j[0]:
                                text = ''.join(x.get('text', '') for x in j)
                        except ValueError:
                            pass
                try:
                    resp = json.loads(text)
                except ValueError:
                    continue
                yield u['name'].split('__')[-1], u['input'], resp


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--session-dir', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--ids', action='append', help='CSV of indicator/table ids to keep')
    ap.add_argument('--endpoint', action='append', help='CSV of endpoint_name values to keep (wi_data_companies/stock/sector get_data), e.g. co_reports,co_plans')
    a = ap.parse_args()
    if not a.ids and not a.endpoint:
        ap.error('give --ids and/or --endpoint')
    want = {x.strip() for s in (a.ids or []) for x in s.split(',') if x.strip()}
    want_ep = {x.strip() for s in (a.endpoint or []) for x in s.split(',') if x.strip()}
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    n = 0
    for f in transcripts(a.session_dir):
        for tool, inp, resp in results(f):
            if inp.get('action') not in ('get_values', 'get_data', 'rank'):
                continue
            keys = set(re.split(r'[,\s]+', str(inp.get('indicator_id', '')) + ',' + str(inp.get('table_id', ''))))
            if not (keys & want) and inp.get('endpoint_name') not in want_ep:
                continue
            h = hashlib.md5(json.dumps(inp, sort_keys=True).encode()).hexdigest()[:8]
            name = f"{tool}_{inp.get('from_time', '')}_{inp.get('to_time', '')}_{h}.json"
            (out / name).write_text(json.dumps({'tool': tool, 'input': inp, 'response': resp}, ensure_ascii=False), encoding='utf-8', newline='\n')
            n += 1
            print(name)
    print(f'{n} file(s) saved to {out}')


if __name__ == '__main__':
    main()
