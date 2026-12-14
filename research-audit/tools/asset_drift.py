import os,hashlib,json,sys
root='.'
def h(p): return hashlib.md5(open(p,'rb').read()).hexdigest()
assets={f:h('assets/'+f) for f in os.listdir('assets') if os.path.isfile('assets/'+f)}
res={}
pages=[d for d in sorted(os.listdir('.')) if os.path.isdir(d+'/app')]
for d in pages:
    for f in sorted(os.listdir(d+'/app')):
        if f in assets:
            p=d+'/app/'+f
            res.setdefault(f,{'same':[],'diff':[]})
            (res[f]['same'] if h(p)==assets[f] else res[f]['diff']).append(d)
for f,v in sorted(res.items()):
    print(f, 'same',len(v['same']),'diff',len(v['diff']), v['diff'] if len(v['diff'])<=40 else '')
json.dump(res,open('research-audit/tools/asset_drift.out.json','w'),indent=1)
print(len(pages),'pages')
