import json,urllib.request,time,datetime as dt,sys
T="VCB BID CTG TCB MBB VPB ACB STB HDB TPB VIB SHB LPB MSB OCB EIB SSB NAB ABB BAB BVB KLB NVB PGB VBB SGB".split()
KEEP={101:{12700,14000,13000,412100,412200,412000,413300,413200,413100},102:{421100,421200,421900,421701,22200,88888,422100,422900,22051,23000,23003,421600}}
def g(u):
    for i in range(3):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=60))
        except Exception as e: err=e; time.sleep(1)
    raise err
out={};
for t in T:
    d=g(f'https://api-finfo.vndirect.com.vn/v4/financial_statements?q=code:{t}~reportType:QUARTER~fiscalDate:gte:2014-12-31&size=9999')['data']
    q={}
    for r in d:
        m=int(r['modelType']);c=int(r['itemCode'])
        if m in KEEP and c in KEEP[m] and r.get('numericValue') is not None:
            q.setdefault(r['fiscalDate'],{})[str(c)]=r['numericValue']
            q[r['fiscalDate']].setdefault('_created',r.get('createdDate'))
    out[t]=q; print(t,len(q),min(q) if q else '',max(q) if q else '',file=sys.stderr)
json.dump({'fetched':dt.date.today().isoformat(),'source':'VNDirect finfo financial_statements (quý, hợp nhất, VND)','codes':{str(k):sorted(v) for k,v in KEEP.items()},'quarter':out},open('data/raw/cycle/bank/fs_bank_vndirect.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
