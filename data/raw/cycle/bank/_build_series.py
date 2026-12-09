import json,sys,datetime as dt
from pathlib import Path
sys.path.insert(0,'data/raw/cycle/bank')
from _wi_levels import CREDIT,DEP
R=Path('data/raw/cycle/bank/series');W=Path('data/raw/wi')
TODAY='2026-12-10'
def d(s): return dt.date.fromisoformat(s)
def save(id,label,unit,freq,source,url,definition,role,direction,hint,lag,status,rows,**kw):
    o=dict(id=id,label=label,unit=unit,freq=freq,source=source,source_url=url,definition=definition,role=role,direction=direction,transform_hint=hint,publication_lag_days=lag,status=status,fetched=TODAY,**kw)
    o['rows']=rows; (R/f'{id}.json').write_text(json.dumps(o,ensure_ascii=False,indent=0),encoding='utf8'); print(id,len(rows),rows[0]['p'] if rows else '',rows[-1]['p'] if rows else '')
def mend(p,lag): 
    y,m=map(int,p.split('-')); e=dt.date(y+(m==12),m%12+1,1)-dt.timedelta(1); return (e+dt.timedelta(lag)).isoformat()
def qend(p):
    y,q=int(p[:4]),int(p[5]); return dt.date(y,q*3,{3:31,6:30,9:30,12:31}[q*3])
def months(n,end='2026-09'):
    y,m=map(int,end.split('-')); out=[]
    for i in range(n):
        out.append(f'{y}-{m:02d}'); m-=1
        if m==0:y-=1;m=12
    return out[::-1]
P=months(142)
for id,lab,arr in [('credit_total_level','Tổng dư nợ tín dụng nền kinh tế',CREDIT),('deposits_total_level','Tổng huy động (tiền gửi) nền kinh tế, đã điều chỉnh',DEP)]:
    vals=[float(x) for x in arr][::-1]
    save(id,lab,'Tỷ VND','M','NHNN qua WiData (wi_data_macro, bảng 19 tín dụng / bảng 301-302 huy động điều chỉnh)','wi_data_macro id '+('75931' if 'credit' in id else '265969'),
     'Số dư cuối tháng. YoY/tăng trưởng 3 tháng tính trên level; chuỗi Wi (đã điều chỉnh) liên tục 12/2014-09/2026.','coincident' if 'credit' in id else 'leading',1,'yoy3m (tăng trưởng 3 tháng so cùng kỳ của chính chuỗi) / yoy',45,'actual',
     [{'p':p,'v':v,'known':mend(p,45)} for p,v in zip(P,vals)],note='known=cuối tháng+45 ngày (Wi: độ trễ 1-3 tháng, SBV công bố số liệu tín dụng sơ bộ đầu tháng sau; bảo thủ). Tháng 09/2026 trong Wi đã có ngày 10/12/2026.')
# deposit rates groups monthly (repo)
g=json.load(open(W/'macro_deposit_rates_groups.json',encoding='utf8'))
dates=[x[:7] for x in g['dates']][::-1]
for k,lab in [('m12_sobs','NHTM Nhà nước'),('m12_large','NH tư nhân lớn (MBB, ACB, TCB, VPB)'),('m12_other','NH còn lại')]:
    vals=g['monthly'][k]['values'][::-1]; 
    rows=[{'p':p,'v':round(v,4),'known':mend(p,3)} for p,v in zip(dates,vals) if v is not None]
    save('deposit_rate_12m_'+k[4:],'Lãi suất huy động 12 tháng bình quân tháng - '+lab,'%/năm','M','Các NH & WiGroup tính (macro_deposit_rates_groups, bảng 42)','data/raw/wi/macro_deposit_rates_groups.json',g['group_def'],'leading',-1,'level / thay đổi 3 tháng',3,'partial',rows,origin='data/raw/wi/macro_deposit_rates_groups.json',note='Chỉ từ 2024-06 trong repo; cần kéo dài từ 2015 (wi_data_macro bảng 42 monthly).')
# interbank + omo daily
m=json.load(open(W/'macro_money_market_daily.json',encoding='utf8'))
for k,lab,u in [('ib_on','Lãi suất liên ngân hàng qua đêm','%/năm'),('ib_1w','Lãi suất liên ngân hàng 1 tuần','%/năm'),('ib_1m','Lãi suất liên ngân hàng 1 tháng','%/năm'),('omo_net','NHNN bơm/hút ròng OMO','Tỷ VND')]:
    vs=m['series'][k]['values'][::-1]
    save(k,lab,u,'D','NHNN/SBV qua WiData (macro_money_market_daily)','data/raw/wi/macro_money_market_daily.json','Chuỗi ngày, dương=bơm ròng (OMO).','leading',-1 if k!='omo_net' else 1,'trung bình tháng / mức',1,'partial',[{'p':a,'v':b,'known':a} for a,b in vs],origin='data/raw/wi/macro_money_market_daily.json',note='Chỉ vài tháng gần nhất trong repo; cần kéo dài lịch sử (WiData bảng LNH, daily).')
rf=json.load(open(W/'macro_deposit_rates_groups.json',encoding='utf8'))['policy_rates_latest']['refinancing_quarterly_276208']
save('policy_refinancing_rate','Lãi suất tái cấp vốn NHNN','%/năm','Q','NHNN qua WiData','id 276208','Lãi suất tái cấp vốn (quý, lần đổi gần nhất).','leading',-1,'level',1,'partial',[{'p':f'{a[:4]}Q{(int(a[5:7])-1)//3+1}','v':b,'known':a} for a,b in rf[::-1]],origin='data/raw/wi/macro_deposit_rates_groups.json',note='Chỉ 2022Q1-2026Q2 trong repo; ngày quyết định chính xác cần đối chiếu văn bản NHNN.')
# sector ratios 107 quarterly
s=json.load(open(W/'sector_ratio_bank_107.json',encoding='utf8'))
for f,lab,u,sc in [('nim','NIM toàn ngành (quý, chưa annualize)','%',100),('npl_ratio','Tỷ lệ nợ xấu (nhóm 3-5) toàn ngành','%',100),('cir','CIR toàn ngành (quý)','%',100),('credit_growth_yoy','Tăng trưởng tín dụng YoY - 107 (mẫu NH niêm yết)','%',100),('casa_ratio','CASA toàn ngành','%',100),('ldr','LDR toàn ngành','%',100),('group2_loan_ratio','Nợ nhóm 2 / dư nợ','%',100),('npl_coverage_ratio','Bao phủ nợ xấu','%',100),('roe','ROE quý (chưa annualize)','%',100)]:
    rows=[{'p':f"{r['period_year']}Q{r['period_quarter']}",'v':round(r[f]*sc,4),'known':(qend(f"{r['period_year']}Q{r['period_quarter']}")+dt.timedelta(45)).isoformat()} for r in sorted(s['quarterly'],key=lambda r:(r['period_year'],r['period_quarter'])) if r.get(f) is not None]
    save('sector_'+f,lab,u,'Q','Wi tổng hợp sector 107 (BCTC NH niêm yết)','data/raw/wi/sector_ratio_bank_107.json','Tổng hợp toàn ngành sector 107 theo Wi; chỉ vài quý gần nhất.','lagging' if f in('npl_ratio','group2_loan_ratio','roe') else 'coincident',-1 if f in('npl_ratio','group2_loan_ratio','cir','cof') else 1,'level / thay đổi 4 quý',45,'partial',rows,origin='data/raw/wi/sector_ratio_bank_107.json')
# bank panel from VNDirect
V=json.load(open('data/raw/cycle/bank/fs_bank_vndirect.json',encoding='utf8'))['quarter']
G={'sob':'VCB BID CTG'.split(),'priv_large':'TCB MBB VPB ACB STB VIB HDB TPB'.split(),'priv_small':'SHB LPB EIB NAB KLB NVB PGB SGB BVB ABB OCB SSB MSB'.split()}
allq=sorted({k for t in V for k in V[t]})
CODES={'421900':('nii','Thu nhập lãi thuần'),'421701':('toi','Tổng thu nhập hoạt động'),'23000':('npat','Lợi nhuận sau thuế (mã 23000, cần xác minh)'),'412100':('loans','Cho vay khách hàng gộp'),'413300':('deposits','Tiền gửi khách hàng (mã 413300, cần xác minh)')}
for gk,ts in G.items():
    start='2016-03-31' if gk!='sob' else '2014-12-31'
    qs=[q for q in allq if q>=start]
    for c,(n,lab) in CODES.items():
        rows=[]
        for q in qs:
            if all(c in V[t].get(q,{}) for t in ts):
                known=max(V[t][q]['_created'][:10] for t in ts)
                rows.append({'p':f'{q[:4]}Q{int(q[5:7])//3}','v':sum(V[t][q][c] for t in ts),'known':known})
        if len(rows)<20 and gk!='sob': print('SKIP',gk,c,len(rows)); 
        save(f'bank_{gk}_{n}_q',f'{lab} - nhóm {gk} (tổng {len(ts)} NH)','VND','Q','VNDirect finfo financial_statements (BCTC hợp nhất quý)','data/raw/cycle/bank/fs_bank_vndirect.json','Tổng các mã nhóm: '+','.join(ts)+'; chỉ cộng quý khi đủ mọi mã có số.','coincident' if n!='loans' else 'coincident',1,'yoy (cùng kỳ)',30,'actual',rows,formula=f'sum_{{t in {ts}}} item {c}(t,q)',origin='data/raw/cycle/bank/fs_bank_vndirect.json',note='known = max(createdDate) của các mã trong nhóm. IS là số quý riêng lẻ; mapping itemCode suy ra bằng đối chiếu Wi (421900=NII, 421701=TOI, 412100=loans khớp VCB 2026Q2 với Wi fs_bank_2026q2_core).')
