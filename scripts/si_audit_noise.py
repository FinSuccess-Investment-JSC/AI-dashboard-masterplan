import json,statistics as st,sys,itertools
d=json.load(open('data/sector-intel/sector-intel.json',encoding='utf8'))
S=d['series'];N=len(d['weeks']);K=[x['key'] for x in d['sectors']]
isn=lambda v:isinstance(v,(int,float))
def rank_of(m,desc=True):
    out={k:[None]*N for k in m}
    for t in range(N):
        a=[(m[k][t],k) for k in m if isn(m[k][t])]
        a.sort(key=lambda x:-x[0] if desc else x[0])
        for r,(v,k) in enumerate(a,1): out[k][t]=r
    return out
def rank_metrics(R,lo,hi):
    dr=[];ch=0;n=0;cross=[];
    top=sorted([k for k in R if isn(R[k][hi-2])],key=lambda k:R[k][hi-2])[:8]
    for t in range(lo+1,hi):
        for k in R:
            a,b=R[k][t-1],R[k][t]
            if isn(a) and isn(b): dr.append(abs(b-a));ch+=(a!=b);n+=1
        c=0
        for x,y in itertools.combinations(top,2):
            a1,a2,b1,b2=R[x][t-1],R[y][t-1],R[x][t],R[y][t]
            if all(isn(v) for v in (a1,a2,b1,b2)) and (a1-a2)*(b1-b2)<0:c+=1
        cross.append(c)
    return dict(mean_abs_drank=round(st.mean(dr),2),pct_changed=round(100*ch/n,1),p90_drank=sorted(dr)[int(.9*len(dr))],cross_top8_per_wk=round(st.mean(cross),2))
def lvl_metrics(m,lo,hi,zero=None):
    rows=[];zf=[];ac=[];cross=[]
    keys=[k for k in m]
    for k in keys:
        v=m[k][lo:hi];xs=[x for x in v if isn(x)]
        if len(xs)<30: continue
        dd=[v[i]-v[i-1] for i in range(1,len(v)) if isn(v[i]) and isn(v[i-1])]
        if len(dd)<20: continue
        s=sorted(xs);rng=s[int(.95*(len(s)-1))]-s[int(.05*(len(s)-1))]
        if rng==0: continue
        rows.append(st.mean(abs(x) for x in dd)/rng)
        m1=st.mean(dd);num=sum((dd[i]-m1)*(dd[i-1]-m1) for i in range(1,len(dd)));den=sum((x-m1)**2 for x in dd)
        ac.append(num/den if den else 0)
        if zero is not None:
            sg=[(x>zero) for x in xs if x!=zero]; zf.append(sum(sg[i]!=sg[i-1] for i in range(1,len(sg)))/max(1,len(sg)-1))
    top=sorted(keys,key=lambda k:-(st.mean([x for x in m[k][lo:hi] if isn(x)]) if any(isn(x) for x in m[k][lo:hi]) else -1e9))[:8]
    for t in range(lo+1,hi):
        c=0
        for x,y in itertools.combinations(top,2):
            a1,a2,b1,b2=m[x][t-1],m[y][t-1],m[x][t],m[y][t]
            if all(isn(q) for q in (a1,a2,b1,b2)) and (a1-a2)*(b1-b2)<0:c+=1
        cross.append(c)
    r=dict(noise=round(st.median(rows),3),lag1_dAC=round(st.median(ac),2),cross_top8_per_wk=round(st.mean(cross),2))
    if zero is not None: r['zero_flip_rate']=round(100*st.median(zf),1)
    return r
def rotm(raw,conf,lo,hi):
    out={}
    for nm,m in (('raw',raw),('conf',conf)):
        ch=0;yrs=0;blip=0;runs=0
        for k in m:
            v=m[k][lo:hi];prev=None;run=0
            for x in v:
                if x is None: prev=None;continue
                if prev is not None and x!=prev: ch+=1
                prev=x
            # runs of length1
            cur=None;l=0
            seq=[x for x in v]
            i=0
            while i<len(seq):
                if seq[i] is None: i+=1;continue
                j=i
                while j<len(seq) and seq[j]==seq[i]: j+=1
                runs+=1;blip+=(j-i==1);i=j
        yrs=sum(1 for k in m for x in m[k][lo:hi] if x is not None)/52
        out[nm]=dict(changes_per_sector_year=round(ch/yrs,2),pct_1wk_runs=round(100*blip/runs,1))
    return out
res={}
for lo_name,lo in (('all',0),('last104',N-104)):
    r={}
    for w in ('4','13','26','52'):
        m=S['rs_ret'][w];R=rank_of(m)
        r['rank_rs_ret'+w]=rank_metrics(R,lo,N)
        r['lvl_rs_ret'+w]=lvl_metrics(m,lo,N,zero=0)
    for nm in ('rs_rank','mf_rank','br_rank','ms_rank'): r[nm]=rank_metrics(S[nm],lo,N)
    for nm in ('rs_score','mf_score','br_score','ms_score','pct_above_ma10','pct_above_ma40','pct_out_13','rel_trading_value','turnover','liq_share_4w','liq_share_chg','momentum_4w','risk_adj_rel','state_dur','rot_x','rot_y','rel_base100','index_ew'):
        z=0 if nm in('liq_share_chg','rot_x','rot_y','momentum_4w') else (50 if nm in('rs_score','mf_score','br_score','ms_score','pct_above_ma40') else None)
        if nm in ('rel_base100',): z=100
        r[nm]=lvl_metrics(S[nm],lo,N,zero=z)
    for nm in ('net_value_weekly','net_value_4w','net_pct_of_value_4w'): r['foreign.'+nm]=lvl_metrics(S['foreign'][nm],lo,N,zero=0)
    for nm in ('value_weekly','value_4w','share_4w','pct_of_sector_trading_4w'): r['neg.'+nm]=lvl_metrics(S['negotiated'][nm],lo,N)
    r['rot']=rotm(S['rot_raw'],S['rot_state'],lo,N)
    res[lo_name]=r
def ema(v,n):
    a=2/(n+1);o=[];e=None;gap=0
    for x in v:
        if not isn(x): o.append(None);gap+=1
        else:
            if gap>2: e=None
            gap=0
            e=x if e is None else a*x+(1-a)*e;o.append(e)
    return o
for lo_name,lo in (('all',0),('last104',N-104)):
    for w in ('4','13','26'):
        for n in (4,6,8):
            m={k:ema(S['rs_ret'][w][k],n) for k in K}
            res[lo_name]['EMA%d_rank_rs_ret%s'%(n,w)]=rank_metrics(rank_of(m),lo,N)
            res[lo_name]['EMA%d_lvl_rs_ret%s'%(n,w)]=lvl_metrics(m,lo,N,zero=0)
# market series
mk={}
bs=d['market']['breadth_sector']
for nm,v in bs.items():
    if isinstance(v,list):
        dd=[abs(v[i]-v[i-1]) for i in range(1,N) if isn(v[i]) and isn(v[i-1])]
        xs=sorted(x for x in v if isn(x));rg=xs[int(.95*(len(xs)-1))]-xs[int(.05*(len(xs)-1))]
        mk['breadth_sector.'+nm]=round(st.mean(dd)/rg,3) if rg else None
for nm,v in d['market']['concentration'].items():
    if isinstance(v,list):
        dd=[abs(v[i]-v[i-1]) for i in range(1,N) if isn(v[i]) and isn(v[i-1])];xs=sorted(x for x in v if isn(x));rg=xs[int(.95*(len(xs)-1))]-xs[int(.05*(len(xs)-1))]
        mk['conc.'+nm]=round(st.mean(dd)/rg,3) if rg else None
for nm in('pct_leading_improving','leadership_turnover_4w'):
    v=d['market'][nm];dd=[abs(v[i]-v[i-1]) for i in range(1,N) if isn(v[i]) and isn(v[i-1])];xs=sorted(x for x in v if isn(x));rg=xs[int(.95*(len(xs)-1))]-xs[int(.05*(len(xs)-1))];mk[nm]=round(st.mean(dd)/rg,3)
res['market']=mk
# fundamentals / valuation (quarterly step series)
fv={}
def stepm(m):
    chg=[];noise=[]
    for k,v in m.items():
        xs=[x for x in v if isn(x)]
        if len(xs)<30: continue
        ch=sum(1 for i in range(1,N) if isn(v[i]) and isn(v[i-1]) and v[i]!=v[i-1])
        chg.append(ch/(len(xs)/52))
        dd=[abs(v[i]-v[i-1]) for i in range(1,N) if isn(v[i]) and isn(v[i-1])];s=sorted(xs);rg=s[int(.95*(len(s)-1))]-s[int(.05*(len(s)-1))]
        if rg: noise.append(st.mean(dd)/rg)
    return dict(changes_per_year=round(st.median(chg),1),noise=round(st.median(noise),3),n=len(chg))
for nm in('pe','pb','pct_pe','pct_pb'): fv['val.'+nm]=lvl_metrics(d['valuation'][nm],0,N); fv['val.'+nm]['step']=stepm(d['valuation'][nm])
for nm in('score','rev_yoy','ni_yoy','gm_chg_pp'): fv['fund.'+nm]=stepm(d['fundamentals'][nm]); fv['fund.'+nm].update(lvl_metrics(d['fundamentals'][nm],0,N,zero=0))
for nm in('roe_pct','debt_to_equity'): fv['fx.'+nm]=stepm(d['fundamentals_extra'][nm])
res['fv']=fv
# percent null per series
res['nullpct']={k:round(100*sum(1 for q in S[k].values() for x in q if not isn(x))/(len(S[k])*N),1) for k in ('rs_score','mf_score','br_score','ms_score','pct_above_ma40','rot_state','momentum_4w','rs_rank')}
json.dump(res,open(sys.argv[1],'w'),ensure_ascii=False,indent=1)
