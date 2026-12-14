import sys
def edit(path, pairs):
    raw = open(path, 'rb').read().decode('utf8')
    crlf = '\r\n' in raw
    s = raw.replace('\r\n', '\n')
    for old, new in pairs:
        c = s.count(old)
        assert c == 1, (path, c, old[:80])
        s = s.replace(old, new)
    if crlf: s = s.replace('\n', '\r\n')
    open(path, 'wb').write(s.encode('utf8'))
