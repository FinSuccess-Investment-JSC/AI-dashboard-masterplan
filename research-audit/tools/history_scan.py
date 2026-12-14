import json,os,re,collections
DK=('date','period','p','month');VK=('value','v')
out=collections.defaultdict(list)
def scan(path,f,recs,meta):
    pts=[]
    for r in recs:
        if isinstance(r,dict):
            d=next((r[k] for k in DK if k in r),None); v=next((r[k] for k in VK if k in r),None)
        elif isinstance(r,list) and len(r)>=2: d,v=r[0],r[1]
        else: continue
        if isinstance(d,str) and re.match(r'\d{4}-\d{2}',d): pts.append((d,v))
    if len(pts)<12: return
    ds=[d for d,v in pts]
    monthly = len(set(d[:7] for d in ds))>=0.8*len(ds) and not any(len(d)==10 and d[8:]!=ds[0][8:] and False for d in ds)
    cnt=collections.Counter(ds); dups=[d for d,c in cnt.items() if c>1]
    nums=[(d,v) for d,v in pts if isinstance(v,(int,float)) and not isinstance(v,bool)]
    nulls=[d for d,v in pts if v is None]
    zeros=[d for d,v in nums if v==0]
    # forward fill: run of identical values >=5
    run=1;best=(1,None)
    for i in range(1,len(nums)):
        if nums[i][1]==nums[i-1][1] and nums[i][1]!=0: run+=1
        else: run=1
        if run>best[0]: best=(run,nums[i][0])
    jumps=[]
    for i in range(1,len(nums)):
        a,b=nums[i-1][1],nums[i][1]
        if a and b and a>0 and b>0:
            r=b/a
            if r>=200 or r<=1/200: jumps.append((nums[i-1][0],a,nums[i][0],b))
    # unsorted
    unsorted = ds!=sorted(ds)
    if dups or (zeros and len(zeros)<len(nums)*0.5 and len(nums)>=24) or best[0]>=6 or jumps or unsorted:
        out[f].append({'path':path,'n':len(pts),'unit':meta.get('unit'),'dups':dups[:5],'ndups':len(dups),'zeros':zeros[:6],'nzeros':len(zeros),'ffill_run':best[0],'ffill_end':best[1],'jumps':jumps[:3],'unsorted':unsorted,'first':ds[0],'last':ds[-1]})
def walk(o,path,f):
    if isinstance(o,dict):
        recs=o.get('records') or o.get('rows')
        if isinstance(recs,list) and recs and isinstance(recs[0],(dict,list)): scan(path,f,recs,o)
        for k,v in o.items(): walk(v,path+'.'+k,f)
    elif isinstance(o,list):
        for i,v in enumerate(o[:200]):
            if isinstance(v,(dict,list)): walk(v,path+'[%d]'%i,f)
for dp,dn,fn in os.walk('data'):
    q=dp.replace('\\','/')
    if 'procurement' in q or '/raw/' in q+'/' or '/cycle' in q: continue
    for x in fn:
        p=os.path.join(dp,x).replace('\\','/')
        if not x.endswith('.json') or os.path.getsize(p)>9e6: continue
        try:o=json.load(open(p,encoding='utf-8'))
        except: continue
        walk(o,'',p)
json.dump(out,open('research-audit/tools/history_scan.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
tot=sum(len(v) for v in out.values()); print(len(out),tot)
for k in ('dups','zeros','ffill','jumps','unsorted'):pass
print('--dups'); 
for f,l in out.items():
    for s in l:
        if s['ndups']: print(f.replace('data/',''),s['path'][:60],s['ndups'],s['dups'][:3],s['n'])
