import json,os,re,sys,pickle,glob
from collections import defaultdict
ROOT='data'
DKEYS=('date','period','p','month','time','d','t')
VKEYS=('value','v','val','close')
def ym(s):
    if not isinstance(s,str): return None
    m=re.match(r'^(\d{4})-(\d{2})(?:-(\d{2}))?',s)
    if m: return m.group(1)+'-'+m.group(2), (m.group(3) is not None)
    m=re.match(r'^(\d{4})Q([1-4])$',s)
    if m: return m.group(1)+'Q'+m.group(2), False
    return None
series={}
def add(name,recs,meta):
    # recs: list of (date, value)
    d={}
    nd=0
    for dt,v in recs:
        r=ym(dt)
        if not r or not isinstance(v,(int,float)) or isinstance(v,bool): continue
        k,isday=r
        if isday: nd+=1
        if k in d and isday: pass
        d.setdefault(k,[]).append((dt,v))
    if len(d)<6: return
    # only monthly/quarterly (<=1.2 obs per period avg)
    tot=sum(len(x) for x in d.values())
    if tot>1.3*len(d): return
    series[name]={'pts':{k:x[-1][1] for k,x in d.items()},'meta':meta}
def walk(o,path,f):
    if isinstance(o,dict):
        recs=o.get('records') or o.get('rows') or o.get('data') or o.get('series')
        if isinstance(recs,list) and recs:
            r0=recs[0]
            if isinstance(r0,dict):
                dk=next((k for k in DKEYS if k in r0),None); vk=next((k for k in VKEYS if k in r0),None)
                if dk and vk:
                    add(path,[(r.get(dk),r.get(vk)) for r in recs if isinstance(r,dict)],{'unit':o.get('unit'),'name':o.get('name'),'file':f})
            elif isinstance(r0,list) and len(r0)>=2 and isinstance(r0[0],str):
                add(path,[(r[0],r[1]) for r in recs if isinstance(r,list) and len(r)>=2],{'unit':o.get('unit'),'name':o.get('name'),'file':f})
        for k,v in o.items(): walk(v,path+'.'+k,f)
    elif isinstance(o,list):
        if o and isinstance(o[0],list) and len(o[0])>=2 and isinstance(o[0][0],str) and isinstance(o[0][1],(int,float)):
            add(path,[(r[0],r[1]) for r in o if isinstance(r,list) and len(r)>=2],{'file':f})
        else:
            for i,v in enumerate(o[:200]): walk(v,path+'[%d]'%i if not isinstance(v,(int,float,str)) else path,f)
files=[]
for dp,dn,fn in os.walk(ROOT):
    pass
    for x in fn:
        p=os.path.join(dp,x).replace('\\','/')
        if x.endswith('.json'): files.append(p)
        elif x.endswith('.js') and not os.path.exists(p[:-3]+'.json'): files.append(p)
skipped=[]
for p in files:
    if os.path.getsize(p)>9e6: skipped.append(p); continue
    try:
        t=open(p,encoding='utf-8').read()
        if p.endswith('.js'):
            i=t.find('=');
            j=t.find('{',i); k=t.find('[',i)
            st=min(x for x in (j,k) if x>=0)
            t=t[st:].rstrip().rstrip(';')
        o=json.loads(t)
    except Exception as e:
        skipped.append(p); continue
    walk(o,p,p)
print(len(series),'series from',len(files),'files; skipped',len(skipped))
pickle.dump(series,open('research-audit/tools/series.pkl','wb'))
