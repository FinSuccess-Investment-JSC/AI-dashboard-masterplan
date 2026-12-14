import pickle,json,re,glob
S=pickle.load(open('research-audit/tools/series.pkl','rb'))
def norm(n): return re.sub(r'\.(records|points|rows)$','',n)
# cycle indicators
cyc={n:s for n,s in S.items() if re.match(r'data/cycle/[a-z_]+\.json\.indicators\[\d+\]$',norm(n))}
# candidate chart sources: sector data files (not cycle, not research, not raw)
cand={n:s for n,s in S.items() if not n.startswith('data/cycle/') and not n.startswith('data/raw/') and 'research' not in n}
def ratio_match(pa,pb,common):
    # equal or scaled by 1000/1e6
    best=None
    for sc in (1,1000,0.001,1e6,1e-6,100,0.01):
        eq=[k for k in common if pa[k]!=0 and abs(pa[k]*sc-pb[k])<=0.005*max(abs(pb[k]),1e-9)]
        if best is None or len(eq)>best[1]: best=(sc,len(eq),eq)
    return best
res=[]
for cn,cs in cyc.items():
    pa=cs['pts']; 
    if len(set(round(v,3) for v in pa.values()))<5: continue
    for sn,ss in cand.items():
        pb=ss['pts']; common=[k for k in pa if k in pb]
        if len(common)<8: continue
        sc,ne,eq=ratio_match(pa,pb,common)
        if ne/len(common)<0.4: continue
        neq=[k for k in common if k not in eq]
        res.append({'cycle':norm(cn),'src':norm(sn),'scale':sc,'n':len(common),'eq':ne,'neq':len(neq),'ex':[(k,pa[k],pb[k]) for k in sorted(neq)][:4],'cyc_last':max(pa),'src_last':max(pb),'unit_c':cs['meta'].get('unit'),'unit_s':ss['meta'].get('unit'),'cname':cs['meta'].get('name'),'sname':ss['meta'].get('name')})
json.dump(res,open('research-audit/tools/cycle_vs_chart.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print(len(cyc),len(res))
# group by cycle id keep best
best={}
for r in res:
    k=r['cycle']
    if k not in best or r['eq']>best[k]['eq']: best[k]=r
for k,r in sorted(best.items()):
    print(k.replace('data/cycle/','')[:40],'->',r['src'].replace('data/','')[:70],'sc',r['scale'],f"n{r['n']} neq{r['neq']}",r['ex'][:2],'last',r['cyc_last'],r['src_last'])
