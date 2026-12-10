import json,os,re,collections,datetime
KEYS=('asof','as_of','data_asof','updated','updated_at','last_updated','date_updated','latest','data_to','to','lastDate','last_date','data_end','updated_on')
D=re.compile(r'^(\d{4})-(\d{2})-(\d{2})')
def maxdate(o,acc):
    if isinstance(o,dict):
        for k,v in o.items():
            if isinstance(v,str) and k in ('date','period','p','d','month') :
                m=D.match(v)
                if m and 2000<=int(m.group(1))<=2030: acc.append(v[:10] if len(v)>=10 else v[:7]+'-01')
            else: maxdate(v,acc)
    elif isinstance(o,list):
        for v in o:
            if isinstance(v,list) and v and isinstance(v[0],str):
                m=D.match(v[0]); 
                if m and 2000<=int(m.group(1))<=2030: acc.append(v[0][:10] if len(v[0])>=10 else v[0][:7]+'-01')
            else: maxdate(v,acc)
res=[]
def walk(o,path,f,depth=0):
    if isinstance(o,dict) and depth<4:
        for k in KEYS:
            v=o.get(k)
            if isinstance(v,str) and D.match(v) and len(v)>=7:
                acc=[]
                for kk,vv in o.items():
                    if kk!=k: maxdate(vv,acc)
                acc=[a for a in acc if a<=v[:10]+'z'] if False else acc
                if acc:
                    mx=max(acc)
                    try:
                        d1=datetime.date.fromisoformat((v[:10] if len(v)>=10 else v[:7]+'-01')); d2=datetime.date.fromisoformat(mx)
                    except: continue
                    gap=(d1-d2).days
                    if gap>45: res.append((f,path,k,v[:10],mx,gap))
        for k,v in o.items():
            if isinstance(v,dict): walk(v,path+'.'+k,f,depth+1)
for dp,dn,fn in os.walk('data'):
    if 'procurement' in dp or 'raw' in dp or 'cycle' in dp: continue
    for x in fn:
        p=os.path.join(dp,x).replace('\\','/')
        if not x.endswith('.json') or os.path.getsize(p)>9e6: continue
        try:o=json.load(open(p,encoding='utf-8'))
        except: continue
        walk(o,'',p)
res.sort(key=lambda r:-r[5])
print(len(res))
for r in res[:50]: print(r)
json.dump(res,open('research-audit/tools/asof_check.json','w',encoding='utf-8'),ensure_ascii=False)
