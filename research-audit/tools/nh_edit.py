import sys
def edit(path, pairs):
    b=open(path,'rb').read(); s=b.decode('utf8')
    crlf='\r\n' in s
    assert not crlf, path
    for a,c in pairs:
        n=s.count(a)
        assert n==1,(path,n,a[:80])
        s=s.replace(a,c)
    open(path,'wb').write(s.encode('utf8'))
