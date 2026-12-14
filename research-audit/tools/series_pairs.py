import pickle,json
from collections import defaultdict
S=pickle.load(open('research-audit/tools/series.pkl','rb'))
def sig(v):
    if v==0: return None
    return float('%.4g'%v)
inv=defaultdict(list)
for n,s in S.items():
    for k,v in s['pts'].items():
        t=sig(v)
        if t is None: continue
        inv[(k,t)].append(n)
cnt=defaultdict(int)
for tok,ns in inv.items():
    if len(ns)>40: continue
    ns=sorted(set(ns))
    for i in range(len(ns)):
        for j in range(i+1,len(ns)): cnt[(ns[i],ns[j])]+=1
def fileof(n): return S[n]['meta']['file']
out=[]
for (a,b),c in cnt.items():
    if c<6: continue
    if fileof(a)==fileof(b) and False: continue
    pa,pb=S[a]['pts'],S[b]['pts']
    common=[k for k in pa if k in pb]
    if len(common)<6: continue
    eq=[k for k in common if abs(pa[k]-pb[k])<=0.005*max(abs(pa[k]),abs(pb[k]),1e-9)]
    if len(eq)/len(common)<0.5: continue
    # distinct values check (skip constants)
    if len(set(round(pa[k],3) for k in common))<4: continue
    neq=[k for k in common if k not in eq]
    out.append({'a':a,'b':b,'n':len(common),'eq':len(eq),'neq':sorted(neq),'diffs':[(k,pa[k],pb[k]) for k in sorted(neq)][:8],'fa':fileof(a),'fb':fileof(b)})
print(len(out))
json.dump(out,open('research-audit/tools/pairs.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
bad=[o for o in out if o['neq'] and o['fa']!=o['fb']]
print(len(bad))
for o in sorted(bad,key=lambda o:-len(o['neq']))[:60]:
    print(o['a'][:90],'|',o['b'][:90],o['n'],len(o['neq']),o['diffs'][:3])
