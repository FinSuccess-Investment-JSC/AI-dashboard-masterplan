#!/usr/bin/env python3
"""Fetch public observations, validate, retain last good data, publish a local JS bundle.
A daily polling schedule is independent of a provider's publication cadence.
No API credentials or network access from the dashboard browser are required.
"""
from __future__ import annotations
import fcntl
import argparse, calendar, concurrent.futures, datetime as dt, hashlib, json, math, os, sys, tempfile, threading, time, subprocess, urllib.parse, urllib.request
from pathlib import Path
from zoneinfo import ZoneInfo
import xlrd
import io, csv, zipfile, re, calendar
import openpyxl
sys.path.insert(0, str(Path(__file__).resolve().parent))
from opinet_cracks import load as load_singapore_cracks
from petrolimex_prices import load as load_retail_fuel
from polling_policy import due as source_due
from steo_capacity import load as load_steo_capacity, load_world_balance, load_top_producers, load_world_demand
from cftc_positions import load as load_wti_cot
from jodi_exports import load as load_middle_east_exports
from power_feeds import (discover_wb_monthly_url, load_enso_oni, load_ice_front, load_lng_jkm, load_lng_jkm_history, load_nino34_weekly,
                         load_vn_power_daily, load_wb_energy)
ROOT=Path(__file__).resolve().parents[1]
UTC=dt.timezone.utc
EIA={
 'brent':('RBRTE','Dollars per Barrel',1,'daily', '2026-09-01'),
 'wti':('RWTC','Dollars per Barrel',1,'daily', '2026-09-01'),
 'gasoline':('EER_EPMRU_PF4_RGC_DPG','Dollars per Gallon',1,'daily', '2026-09-01'),
 'diesel':('EER_EPD2DXL0_PF4_RGC_DPG','Dollars per Gallon',1,'daily', '2026-09-01'),
 'crude_stock':('WCESTUS1','Thousand Barrels',.001,'weekly', '2026-08-28'),
 'gasoline_stock':('WGTSTUS1','Thousand Barrels',.001,'weekly', '2026-08-28'),
 'distillate_stock':('WDISTUS1','Thousand Barrels',.001,'weekly', '2026-08-28'),
 'cushing':('W_EPC0_SAX_YCUOK_MBBL','Thousand Barrels',.001,'weekly', '2026-08-28'),
 'us_production':('WCRFPUS2','Thousand Barrels per Day',.001,'weekly', '2026-08-28'),
 'henry_hub':('RNGWHHD','Dollars per Million Btu',1,'daily', '2026-09-01'),  # natural gas (dnav/ng), same xls layout
}
PORTWATCH='https://services9.arcgis.com/weJ1QsnbMYJlCHdG/arcgis/rest/services/Daily_Chokepoints_Data/FeatureServer/0/query'

def fetch(url):
    # curl uses the OS trust store; TLS verification remains enabled.
    result=subprocess.run(['curl','--fail','--location','--silent','--show-error',
        '--max-time','35','--retry','2','--retry-delay','1',
        '--user-agent','FinSuccessDashboard/2.0 (public data research)',url],capture_output=True)
    if result.returncode: raise RuntimeError(result.stderr.decode(errors='replace')[:250])
    if len(result.stdout)>30_000_000: raise ValueError('Response exceeds 30 MB')
    return result.stdout

def normalize(records, fields, today=None):
    today=today or dt.datetime.now(UTC).date()
    out={}
    for r in records:
        date=dt.date.fromisoformat(r['date'])
        if date>today: raise ValueError('Future observation')
        if date.isoformat() in out: raise ValueError('Duplicate observation date')
        for field in fields:
            v=r[field]
            if not isinstance(v,(int,float)) or isinstance(v,bool) or not math.isfinite(v): raise ValueError('Invalid value')
        out[date.isoformat()]=r
    if not out: raise ValueError('Empty series')
    return [out[k] for k in sorted(out)]

def parse_eia(data, code, unit, scale):
    w=xlrd.open_workbook(file_contents=data)
    sheet=w.sheet_by_index(1)
    if str(sheet.cell_value(1,1)).upper()!=code.upper(): raise ValueError('EIA series identity mismatch')
    if unit.lower() not in str(sheet.cell_value(2,1)).lower(): raise ValueError('EIA unit mismatch')
    records=[]
    for i in range(3,sheet.nrows):
        date,value=sheet.cell_value(i,0),sheet.cell_value(i,1)
        if not isinstance(date,(int,float)) or not isinstance(value,(int,float)):continue
        date=xlrd.xldate_as_datetime(date,w.datemode).date().isoformat()
        if date<'2010-01-01':continue
        if value<0 and code!='RWTC':raise ValueError('Negative source value')
        records.append({'date':date,'value':round(value*scale,6)})
    rows=normalize(records,['value'])
    if len(rows)<100: raise ValueError('Unexpectedly short EIA history')
    return rows

def load_eia(key, spec):
    code,unit,scale,frequency,_=spec
    area='ng' if code.startswith('RNG') else 'pet'
    url=f'https://www.eia.gov/dnav/{area}/hist_xls/{code}{"d" if frequency=="daily" else "w"}.xls'
    raw=fetch(url)
    rows=parse_eia(raw,code,unit,scale)
    return {'source_url':url,'source_name':'EIA','observation_frequency':frequency,'publication_frequency':'weekly','unit':unit if scale==1 else ('million barrels/day' if key=='us_production' else 'million barrels'),'records':rows,'raw_sha256':hashlib.sha256(raw).hexdigest()},raw

def parse_portwatch(features, portid='chokepoint6'):
    rows=[]
    for f in features:
        a=f['attributes']
        if a.get('portid')!=portid:raise ValueError('Wrong chokepoint')
        date=a['date']
        if isinstance(date,(int,float)):date=dt.datetime.fromtimestamp(date/1000,UTC).date().isoformat()
        else:date=str(date)[:10]
        tanker,total=a['n_tanker'],a['n_total']
        if tanker is None or total is None:raise ValueError('Null transit count; not zero')
        if tanker<0 or total<tanker:raise ValueError('Invalid tanker/total counts')
        rows.append({'date':date,'tanker':tanker,'total':total})
    return normalize(rows,['tanker','total'])

def load_portwatch(portid='chokepoint6'):
    features=[];raw_pages=[];offset=0
    while True:
        query={'where':f"portid='{portid}' AND date >= DATE '2019-01-01'",'outFields':'date,portid,n_tanker,n_total','orderByFields':'date ASC','resultOffset':offset,'resultRecordCount':1000,'f':'json'}
        raw=fetch(PORTWATCH+'?'+urllib.parse.urlencode(query));page=json.loads(raw)
        if 'error' in page:raise ValueError('PortWatch: '+str(page['error']))
        batch=page.get('features',[]);features.extend(batch);raw_pages.append(page)
        if not page.get('exceededTransferLimit'):break
        if not batch or offset>=20000:raise ValueError('Invalid pagination')
        offset+=len(batch)
    rows=parse_portwatch(features,portid)
    if len(rows)<180:raise ValueError('Incomplete PortWatch history')
    raw=json.dumps(raw_pages).encode()
    page_url={'chokepoint4':'https://portwatch.imf.org/pages/6b1814d64903461b98144a6cc25eb79c','chokepoint6':'https://portwatch.imf.org/pages/chokepoint6'}[portid]
    return {'source_url':page_url,'source_name':'IMF PortWatch','observation_frequency':'daily','publication_frequency':'weekly','unit':'transit calls/day','records':rows,'raw_sha256':hashlib.sha256(raw).hexdigest(),'method':f'ArcGIS Daily_Chokepoints_Data; portid={portid}; n_total and n_tanker'},raw

def align_curve(contracts, today):
    # Prefer the latest COMPLETE trading day common to every requested maturity.
    common=set.intersection(*(set(c['closes']) for c in contracts))
    common={day for day in common if 0 < (today-dt.date.fromisoformat(day)).days <= 10}
    if not common:raise ValueError('No recent completed trading day common to all WTI maturities')
    day=max(common)
    return [{'date':day,'maturity':c['maturity'],'symbol':c['symbol'],
             'value':c['closes'][day],'quote_type':'daily close (not settlement)'} for c in contracts]

def load_curve():
    now=dt.datetime.now(ZoneInfo('America/New_York'));months='FGHJKMNQUVXZ';start=now.year*12+now.month
    def contract(offset):
        year,month=divmod(start+offset,12);symbol=f'CL{months[month]}{year%100:02d}.NYM'
        url='https://query1.finance.yahoo.com/v8/finance/chart/'+urllib.parse.quote(symbol)+'?interval=1d&range=1mo'
        try:data=json.loads(fetch(url))
        except Exception as exc:raise RuntimeError(f'{symbol}: {exc}') from exc
        result=data.get('chart',{}).get('result')
        if not result:raise ValueError('Yahoo quote unavailable')
        r=result[0];meta=r['meta']
        if meta.get('currency')!='USD' or meta.get('symbol')!=symbol:raise ValueError('Quote identity/currency mismatch')
        zone=ZoneInfo(meta.get('exchangeTimezoneName','America/New_York'))
        closes={}
        for stamp,value in zip(r.get('timestamp',[]),r['indicators']['quote'][0]['close']):
            if value is None:continue
            if not isinstance(value,(int,float)) or not math.isfinite(value) or value<=0:raise ValueError('Invalid futures price')
            date=dt.datetime.fromtimestamp(stamp,zone).date().isoformat()
            closes[date]=round(value,2)
        if not closes:raise ValueError('No futures close')
        return {'maturity':f'{year}-{month+1:02d}','symbol':symbol,'closes':closes,'source_url':url}
    # The near delivery month expires before the calendar month ends. Probe the
    # first few maturities instead of assuming next month is still traded.
    first=None
    for offset in range(3):
        try:first=contract(offset);break
        except RuntimeError as exc:
            if '404' not in str(exc):raise
    if first is None:raise ValueError('No active near-month WTI contract')
    first_offset=(int(first['maturity'][:4])*12+int(first['maturity'][5:])-1)-start
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:
        contracts=[first]+list(ex.map(contract,range(first_offset+1,first_offset+18)))
    records=align_curve(contracts,now.date())
    raw=json.dumps(contracts).encode()
    return {'source_url':'https://finance.yahoo.com/quote/CL%3DF/futures/','source_name':'Yahoo Finance (unofficial)',
            'observation_frequency':'daily','publication_frequency':'daily','unit':'USD/barrel','records':records,
            'raw_sha256':hashlib.sha256(raw).hexdigest()},raw

WB_MONTHLY='https://thedocs.worldbank.org/en/doc/74e8be41ceb20fa0da750cda2f6b9e4e-0050012026/related/CMO-Historical-Data-Monthly.xlsx'
PSD_SUGAR='https://apps.fas.usda.gov/psdonline/downloads/psd_sugar_csv.zip'

def parse_daily_futures(result, symbol, today=None):
    meta=result['meta']
    if meta.get('symbol')!=symbol or meta.get('currency')!=('USX' if symbol.startswith('SB') else 'USD') or meta.get('instrumentType')!='FUTURE':
        raise ValueError(f"Futures identity/unit mismatch: {meta.get('symbol')}/{meta.get('currency')}/{meta.get('instrumentType')}")
    zone=ZoneInfo(meta['exchangeTimezoneName']);today=today or dt.datetime.now(zone).date()
    records=[]
    for stamp,value in zip(result.get('timestamp',[]),result['indicators']['quote'][0]['close']):
        date=dt.datetime.fromtimestamp(stamp,zone).date()
        if date>=today or value is None:continue
        if not isinstance(value,(int,float)) or value<=0:raise ValueError('Invalid futures close')
        records.append({'date':date.isoformat(),'value':round(value,4)})
    rows=normalize(records,['value'],today)
    # Yahoo can serve only the latest bar for a continuous symbol (SB=F, 06.10.2026, after the
    # V26->H27 roll): reject it so the caller keeps last-good instead of publishing a stub.
    if len(rows)<100:raise ValueError(f'Incomplete futures history: {len(rows)} completed sessions from {len(result.get("timestamp",[]))} bars')
    if (today-dt.date.fromisoformat(rows[-1]['date'])).days>10:raise ValueError('Futures feed is stale')
    return rows

def load_daily_futures(symbol,unit,history='2y'):
    url='https://query1.finance.yahoo.com/v8/finance/chart/'+urllib.parse.quote(symbol)+'?interval=1d&range='+history
    raw=fetch(url);result=json.loads(raw)['chart']['result'][0]
    rows=parse_daily_futures(result,symbol)
    return {'source_url':'https://finance.yahoo.com/quote/'+urllib.parse.quote(symbol)+'/',
        'source_name':'Yahoo Finance (unofficial)','symbol':symbol,'instrument':'continuous front futures',
        'observation_frequency':'daily','publication_frequency':'daily','unit':unit,'records':rows,
        'raw_sha256':hashlib.sha256(raw).hexdigest()},raw

SUGAR_MONTHS={3:'H',5:'K',7:'N',10:'V'}

def sugar_contracts(today=None):
    """Listed ICE Sugar No.11 contracts still trading, nearest first. The last trading day falls in
    the month before delivery, so a contract is live while that month has not ended."""
    today=today or dt.date.today();out=[]
    for year in (today.year,today.year+1,today.year+2):
        for month,code in SUGAR_MONTHS.items():
            prev_year,prev_month=(year,month-1) if month>1 else (year-1,12)
            if dt.date(prev_year,prev_month,calendar.monthrange(prev_year,prev_month)[1])>=today:
                out.append(f'SB{code}{year%100:02d}.NYB')
    return out

def load_sugar_futures():
    """SB=F first; when Yahoo serves only a stub for the continuous symbol (after a roll), use the
    nearest listed contract with a full history. One contract only: series are never spliced."""
    try:
        return load_daily_futures('SB=F','US cents/lb','10y')
    except ValueError as exc:  # stub history, empty series or ALTSYMBOL identity all mean "use a contract"
        reason=str(exc)
    for symbol in sugar_contracts()[:3]:
        try:
            src=load_daily_futures(symbol,'US cents/lb')
        except ValueError:
            continue
        src[0]['instrument']=f'nearest listed contract {symbol}; SB=F unavailable ({reason})'
        return src
    raise ValueError('No Sugar No.11 contract with complete history')

def load_sugar_vn_balance():
    """USDA PSD Vietnam centrifugal sugar balance by marketing year, thousand tonnes raw value."""
    raw=fetch(PSD_SUGAR);z=zipfile.ZipFile(io.BytesIO(raw))
    if sum(i.file_size for i in z.infolist())>60_000_000:raise ValueError('PSD archive exceeds limit')
    fields={'Beginning Stocks':'beg_stock','Production':'production','Imports':'imports','Exports':'exports',
            'Human Dom. Consumption':'consumption','Ending Stocks':'end_stock'}
    grouped={}
    for r in csv.DictReader(io.TextIOWrapper(z.open('psd_sugar.csv'),encoding='utf-8-sig')):
        if r['Country_Name']!='Vietnam' or r['Attribute_Description'] not in fields or int(r['Market_Year'])<2010:continue
        if r['Commodity_Code']!='0612000' or r['Unit_Description']!='(1000 MT)':raise ValueError('PSD identity/unit mismatch')
        year=int(r['Market_Year']);key=fields[r['Attribute_Description']]
        row=grouped.setdefault(year,{'date':f'{year}-01-01','market_year':year})
        if key in row:raise ValueError('Duplicate PSD Vietnam attribute/year')
        row[key]=float(r['Value'])
    complete=[r for r in grouped.values() if all(k in r for k in fields.values())]
    records=normalize(complete,list(fields.values()))
    if len(records)<10:raise ValueError('Incomplete PSD Vietnam history')
    return {'source_url':PSD_SUGAR,'source_name':'USDA FAS PSD','observation_frequency':'marketing year',
        'publication_frequency':'when USDA revises PSD (May/Nov round)','unit':'thousand tonnes raw value','records':records,
        'method':'Vietnam, Sugar Centrifugal 0612000: beginning stocks, production, imports, exports, human domestic consumption, ending stocks',
        'raw_sha256':hashlib.sha256(raw).hexdigest()},raw

_WB_LOCK=threading.Lock();_WB={}

def wb_monthly():
    """One Pink Sheet download per run, shared by sugar_monthly and wb_energy_monthly. The document link is
    read from the World Bank landing page (its id changes on re-issue); the known link is the fallback."""
    with _WB_LOCK:
        if 'raw' not in _WB:
            try:url=discover_wb_monthly_url(fetch)
            except Exception:url=WB_MONTHLY
            _WB.update(url=url,raw=fetch(url))
        return _WB['url'],_WB['raw']

def load_wb_sugar():
    url,raw=wb_monthly();w=openpyxl.load_workbook(io.BytesIO(raw),read_only=True,data_only=True)
    data=list(w['Monthly Prices'].values);head=next(i for i,r in enumerate(data) if 'Sugar, world' in r)
    col=data[head].index('Sugar, world')
    if data[head+1][col]!='($/kg)':raise ValueError('World Bank sugar unit mismatch')
    records=[]
    for row in data[head+2:]:
        if not isinstance(row[0],str) or not re.fullmatch(r'\d{4}M\d{2}',row[0]):continue
        year,month=map(int,row[0].split('M'));v=row[col]
        if year<2010:continue
        if not isinstance(v,(int,float)) or v<=0:raise ValueError('Missing/invalid sugar month')
        records.append({'date':dt.date(year,month,calendar.monthrange(year,month)[1]).isoformat(),'value':v})
    return {'source_url':url,'source_name':'World Bank Pink Sheet','observation_frequency':'monthly',
        'publication_frequency':'monthly','unit':'USD/kg','records':normalize(records,['value']),
        'raw_sha256':hashlib.sha256(raw).hexdigest()},raw

def load_sugar_producers():
    raw=fetch(PSD_SUGAR);z=zipfile.ZipFile(io.BytesIO(raw))
    if sum(i.file_size for i in z.infolist())>60_000_000:raise ValueError('PSD archive exceeds limit')
    countries={'Brazil':'brazil','India':'india','Thailand':'thailand','European Union':'eu','China':'china','United States':'us','Russia':'russia','Vietnam':'vietnam'}
    grouped={}
    for r in csv.DictReader(io.TextIOWrapper(z.open('psd_sugar.csv'),encoding='utf-8-sig')):
        if r['Country_Name'] not in countries or r['Attribute_Description']!='Production' or int(r['Market_Year'])<2010:continue
        if r['Commodity_Code']!='0612000' or r['Unit_Description']!='(1000 MT)':raise ValueError('PSD identity/unit mismatch')
        year=int(r['Market_Year']);key=countries[r['Country_Name']]
        row=grouped.setdefault(year,{'date':f'{year}-01-01','market_year':year})
        if key in row:raise ValueError('Duplicate PSD country/year')
        row[key]=float(r['Value'])/1000
    records=normalize(list(grouped.values()),list(countries.values()))
    return {'source_url':PSD_SUGAR,'source_name':'USDA FAS PSD','observation_frequency':'marketing year',
        'publication_frequency':'semiannual','unit':'million tonnes raw value','records':records,
        'raw_sha256':hashlib.sha256(raw).hexdigest()},raw

# World shares by country (supply = production; demand = imports, human consumption). Country lists are
# fixed so the stacked chart keeps the same colors; the rest of the world is "other", so shares sum to 100%.
SUGAR_SHARE_GROUPS={'prod':('Production',['Brazil','India','European Union','China','Thailand','United States']),
    'imp':('Imports',['China','Indonesia','United States','United Arab Emirates','European Union','India']),
    'cons':('Human Dom. Consumption',['India','China','European Union','United States','Brazil','Indonesia'])}
def share_key(country):return country.lower().replace(' ','_')
def load_sugar_world_shares():
    raw=fetch(PSD_SUGAR);z=zipfile.ZipFile(io.BytesIO(raw))
    if sum(i.file_size for i in z.infolist())>60_000_000:raise ValueError('PSD archive exceeds limit')
    totals={};parts={}
    attrs={a:g for g,(a,_) in SUGAR_SHARE_GROUPS.items()}
    stock={};use={}
    for r in csv.DictReader(io.TextIOWrapper(z.open('psd_sugar.csv'),encoding='utf-8-sig')):
        year=int(r['Market_Year'])
        if year>=2010 and r['Attribute_Description']=='Ending Stocks':stock[year]=stock.get(year,0)+float(r['Value'])/1000
        if year>=2010 and r['Attribute_Description']=='Total Disappearance':use[year]=use.get(year,0)+float(r['Value'])/1000
        g=attrs.get(r['Attribute_Description'])
        if not g or year<2010:continue
        if r['Commodity_Code']!='0612000' or r['Unit_Description']!='(1000 MT)':raise ValueError('PSD identity/unit mismatch')
        v=float(r['Value'])/1000;totals[(g,year)]=totals.get((g,year),0)+v
        if r['Country_Name'] in SUGAR_SHARE_GROUPS[g][1]:parts[(g,year,share_key(r['Country_Name']))]=v
    years=sorted({y for _,y in totals});records=[];fields=[]
    for g,(_,countries) in SUGAR_SHARE_GROUPS.items():
        fields+=[f'{g}_{share_key(c)}' for c in countries]+[f'{g}_other',f'{g}_total']
    fields+=['stocks_total','use_total']
    for y in years:
        row={'date':f'{y}-01-01','market_year':y}
        for g,(_,countries) in SUGAR_SHARE_GROUPS.items():
            t=totals.get((g,y))
            if not t:raise ValueError(f'PSD world total missing {g} {y}')
            known=0
            for c in countries:
                v=parts.get((g,y,share_key(c)))
                if v is None:raise ValueError(f'PSD country missing {g} {c} {y}')
                row[f'{g}_{share_key(c)}']=round(v,3);known+=v
            row[f'{g}_other']=round(t-known,3);row[f'{g}_total']=round(t,3)
        if not use.get(y):raise ValueError(f'PSD use missing {y}')
        row['stocks_total']=round(stock.get(y,0),3);row['use_total']=round(use[y],3)
        records.append(row)
    return {'source_url':PSD_SUGAR,'source_name':'USDA FAS PSD','observation_frequency':'marketing year',
        'publication_frequency':'semiannual','unit':'million tonnes raw value','records':normalize(records,fields),
        'raw_sha256':hashlib.sha256(raw).hexdigest()},raw

def merge_good(old, fresh, floor):
    latest=max(r['date'] for r in fresh['records'])
    previous=old.get('eia_latest') or old.get('latest_observation') or floor  # eia_latest: mốc EIA trước phần đuôi Vĩ mô (scripts/cmd_daily_tail.py)
    if latest<previous:raise ValueError(f'Source regressed: {latest} < {previous}')
    if old.get('records') and len(fresh['records'])<len(old['records'])*.8:raise ValueError('History unexpectedly truncated')
    fresh['latest_observation']=latest
    fresh['data_hash']=hashlib.sha256(json.dumps(fresh['records'],sort_keys=True).encode()).hexdigest()
    return fresh

def atomic(path, text):
    path.parent.mkdir(parents=True,exist_ok=True)
    fd,tmp=tempfile.mkstemp(dir=path.parent,prefix='.'+path.name)
    try:
        with os.fdopen(fd,'w') as f:f.write(text)
        os.chmod(tmp,0o644)
        os.replace(tmp,path)
    finally:
        if os.path.exists(tmp):os.unlink(tmp)

def previous_bundle(out):
    # daily.json is an ignored local cache, absent on a fresh CI checkout. Without this the
    # committed browser bundle was ignored there and a failed source lost its last-good records.
    found=[]
    for path,prefix in ((out/'daily.json',''),(out/'daily-data.js','window.SECTOR_DAILY = ')):
        if not path.exists():continue
        text=path.read_text()
        if not text.startswith(prefix):raise ValueError(f'Unexpected bundle: {path}')
        found.append(json.loads(text[len(prefix):].strip().removesuffix(';')))
    return max(found,key=lambda b:b.get('last_run_at') or '',default={'schema_version':1,'sources':{}})

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--output-dir',type=Path,default=ROOT/'data');parser.add_argument('--sources',nargs='*');parser.add_argument('--scheduled',action='store_true',help='Check only feeds due under source-specific polling windows');args=parser.parse_args()
    out=args.output_dir;out.mkdir(parents=True,exist_ok=True)
    # OS lock is released automatically even if the process is interrupted.
    lock=out/'.update.lock';lock_file=lock.open('a')
    try:fcntl.flock(lock_file,fcntl.LOCK_EX|fcntl.LOCK_NB)
    except BlockingIOError:
        lock_file.close();print('Another update holds '+str(lock),file=sys.stderr);return 2
    try:
        cache=out/'daily.json';bundle=previous_bundle(out)
        tasks={k:(lambda k=k,s=s:load_eia(k,s)) for k,s in EIA.items()}
        tasks.update(hormuz=load_portwatch,bab_el_mandeb=lambda:load_portwatch('chokepoint4'),middle_east_crude_exports=lambda:load_middle_east_exports(bundle['sources'].get('middle_east_crude_exports',{}).get('records')),wti_curve=load_curve,brent_futures=lambda:load_daily_futures("BZ=F","USD/barrel"),sugar_futures=load_sugar_futures,sugar_vn_balance=load_sugar_vn_balance,sugar_monthly=load_wb_sugar,sugar_producers=load_sugar_producers,sugar_world_shares=load_sugar_world_shares,
                     singapore_cracks=lambda:load_singapore_cracks(bundle['sources'].get('singapore_cracks',{}).get('records')),
                     retail_fuel=lambda:load_retail_fuel(bundle['sources'].get('retail_fuel',{}).get('records')),
                     opec_capacity=load_steo_capacity,world_balance=load_world_balance,top_producers=load_top_producers,world_demand=load_world_demand,wti_cot=lambda:load_wti_cot(bundle['sources'].get('wti_cot',{}).get('records')),
                     # Power sector (scripts/power_feeds.py); henry_hub is an EIA entry above.
                     vn_power_daily=lambda:load_vn_power_daily(bundle['sources'].get('vn_power_daily')),
                     wb_energy_monthly=lambda:load_wb_energy(*wb_monthly()),enso_oni=load_enso_oni,nino34_weekly=load_nino34_weekly,
                     coal_newcastle=lambda:load_ice_front('coal_newcastle'),lng_jkm=load_lng_jkm,lng_jkm_history=load_lng_jkm_history)
        selected=args.sources or list(tasks)
        if any(k not in tasks for k in selected):raise ValueError('Unknown source')
        if args.scheduled and not args.sources:
            now=dt.datetime.now(UTC)
            selected=[k for k in selected if source_due(k,now,bundle['sources'].get(k,{}).get('last_checked_at'))]
            if not selected:
                print('No market feeds due in this scheduled run',flush=True)
                return 0
        errors=0;run_at=dt.datetime.now(UTC).isoformat()
        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
            futures={ex.submit(tasks[k]):k for k in selected}
            for future in concurrent.futures.as_completed(futures):
                key=futures[future];old=bundle['sources'].get(key,{})
                try:
                    fresh,raw=future.result();floor=EIA[key][4] if key in EIA else {'hormuz':'2026-08-30','wti_curve':'2026-09-03','sugar_monthly':'2026-07-31','wb_energy_monthly':'2026-07-31','enso_oni':'2026-07-31','nino34_weekly':'2026-09-01','vn_power_daily':'2026-09-01','coal_newcastle':'2026-09-01','lng_jkm':'2026-09-01'}.get(key,'2010-01-01')
                    fresh=merge_good(old,fresh,floor);fresh.update(last_success_at=run_at,last_checked_at=run_at,status='ok',error=None)
                    fresh['changed_at']=run_at if fresh['data_hash']!=old.get('data_hash') else old.get('changed_at',run_at)
                    bundle['sources'][key]=fresh
                    archive=out/'raw'/f'{key}-{fresh["raw_sha256"][:16]}.bin'
                    if not archive.exists():archive.parent.mkdir(exist_ok=True);archive.write_bytes(raw)
                    print(key,'OK',fresh['latest_observation'],len(fresh['records']),flush=True)
                except Exception as e:
                    errors+=1;bundle['sources'][key]={**old,'last_checked_at':run_at,'status':'error','error':str(e)[:350]}
                    print(key,'ERROR',str(e)[:200],flush=True)
        bundle['last_run_at']=run_at
        text=json.dumps(bundle,ensure_ascii=False,separators=(',',':'))
        atomic(cache,text+'\n')
        atomic(out/'daily-data.js','window.SECTOR_DAILY = '+text.replace('<','\\u003c')+';\n')
        report={'run_at':run_at,'errors':errors,'sources':{k:{x:v.get(x) for x in ['status','latest_observation','last_success_at','last_checked_at','error']} for k,v in bundle['sources'].items()}}
        atomic(out/'update-status.json',json.dumps(report,ensure_ascii=False,indent=2)+'\n')
        return 1 if errors else 0
    finally:
        fcntl.flock(lock_file,fcntl.LOCK_UN);lock_file.close()
if __name__=='__main__':sys.exit(main())
