import sys
def edit(p, pairs):
    b=open(p,'rb').read().decode('utf8'); crlf='\r\n' in b
    b=b.replace('\r\n','\n')
    for a,c in pairs:
        assert b.count(a)==1,(p,a[:80],b.count(a))
        b=b.replace(a,c)
    if crlf: b=b.replace('\n','\r\n')
    open(p,'wb').write(b.encode('utf8'))
