import json,os,re,collections
MK=('latest_observation','asof','as_of','last_observation','latest','last_date','last','end')
out=[]
def lastdate(recs):
    ds=[]
    for r in recs:
        if isinstance(r,dict):
            for k in ('date','period','p'):
                if k in r and isinstance(r[k],str): ds.append(r[k]);break
        elif isinstance(r,list) and r and isinstance(r[0],str): ds.append(r[0])
    return max(ds) if ds else None
def walk(o,path,f):
    if isinstance(o,dict):
        recs=o.get('records') or o.get('rows') or o.get('points') or o.get('pts')
        if isinstance(recs,list) and recs:
            ld=lastdate(recs)
            for k in MK:
                v=o.get(k)
                if isinstance(v,str) and re.match(r'\d{4}-\d{2}',v) and ld and v[:7]!=ld[:7]:
                    out.append((f,path,k,v,ld,len(recs)))
        for k,v in o.items(): walk(v,path+'.'+k,f)
    elif isinstance(o,list):
        for i,v in enumerate(o[:300]): 
            if isinstance(v,(dict,list)): walk(v,path+'[%d]'%i,f)
for dp,dn,fn in os.walk('data'):
    for x in fn:
        p=os.path.join(dp,x).replace('\\','/')
        if not x.endswith('.json') or os.path.getsize(p)>9e6: continue
        try: o=json.load(open(p,encoding='utf-8'))
        except: continue
        walk(o,'',p)
print(len(out))
byf=collections.Counter(o[0] for o in out)
for f,c in byf.most_common(30): print(c,f)
for o in out[:40]: print(o)
json.dump(out,open('research-audit/tools/meta_vs_last.json','w',encoding='utf-8'),ensure_ascii=False)
