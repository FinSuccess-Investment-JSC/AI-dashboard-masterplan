#!/usr/bin/env python3
"""Version the static site as one release before publishing to GitHub Pages.

Does not fetch financial data, commit, push or deploy. Local JS/CSS references
get content hashes; navigation gets a common release ID. The manifest lets QA
compare actual public bytes with this exact project build.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
from urllib.parse import urlsplit, unquote

ROOT = Path(__file__).resolve().parents[1]
PAGES = ['index.html','Bank/index.html','Chung-khoan/index.html','Dau-khi/index.html','Sugar/index.html','duong/index.html','Dien/index.html','Bat-dong-san/index.html','Bat-dong-san-KCN/index.html','Det-may/index.html','Cang-bien/index.html','Nong-nghiep/index.html','Thuy-san/index.html','Van-tai-bien/index.html','Hang-khong/index.html','Thep/index.html','Xay-dung/index.html','Vat-lieu-xay-dung/index.html','Sector-Intelligence/index.html','Nhua/index.html','Bao-hiem/index.html','Bao-hiem/cu.html','Ban-le/index.html','Chan-nuoi/index.html','Sua/index.html','Bia/index.html','O-to-xe-may/index.html','Duoc/index.html','Phan-bon/index.html','Xut-clo/index.html','Vien-thong/index.html','Cao-su/index.html','Ca-tra/index.html','Tom/index.html','404.html']

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def main():
    cli=argparse.ArgumentParser()
    cli.add_argument('--version',required=True,help='Unique release ID, e.g. 20260911-r2')
    args=cli.parse_args()
    if not re.fullmatch(r'[A-Za-z0-9._-]+',args.version):
        cli.error('Version must contain only letters, digits, dot, underscore or hyphen')
    # Nối main hỏng để lại dấu xung đột git trong trang (27/11/2026: Phan-bon, Xut-clo hiện "<<<<<<< HEAD" lên web): dừng, không phát hành.
    marked=[f'{name}:{i}' for name in PAGES for i,line in enumerate((ROOT/name).read_text(encoding='utf-8').splitlines(),1) if line.startswith(('<<<<<<< ','>>>>>>> ')) or line=='=======']
    if marked:
        raise SystemExit('Còn dấu xung đột git, giải xong rồi chạy lại: '+', '.join(marked[:12]))
    public_files=set(PAGES)
    for name in PAGES:
        page=ROOT/name
        text=page.read_text(encoding='utf-8')
        text=re.sub(r'data-release="[^"]*"',f'data-release="{args.version}"',text)
        def asset(match):
            attribute,url=match.groups()
            parsed=urlsplit(url)
            if parsed.scheme or parsed.netloc or not parsed.path.endswith(('.js','.css')):
                return match.group(0)
            local=(page.parent/unquote(parsed.path)).resolve()
            if not local.is_relative_to(ROOT) or not local.is_file():
                raise ValueError(f'{name}: missing local asset {url}')
            public_files.add(local.relative_to(ROOT).as_posix())  # dấu / cả trên Windows
            return f'{attribute}="{parsed.path}?v={digest(local)[:12]}"'
        text=re.sub(r'\b(src|href)="([^"]+)"',asset,text)
        page.write_text(text,encoding='utf-8',newline='\n')  # LF cả trên Windows
    # Bản nhẹ để trang ngành nhúng chart: sinh lại từ index.html vừa gắn phiên bản (scripts/build_embed_pages.py)
    from build_embed_pages import build as build_embed
    for name in build_embed():
        public_files.add(name)
    manifest={
        'version':args.version,
        'routes':{'home':'./','oil':'Dau-khi/','sugar':'Sugar/','bank':'Bank/','securities':'Chung-khoan/','power':'Dien/','realestate':'Bat-dong-san/','industrial':'Bat-dong-san-KCN/','textile':'Det-may/','port':'Cang-bien/','agri':'Nong-nghiep/','seafood':'Thuy-san/','shipping':'Van-tai-bien/','aviation':'Hang-khong/','steel':'Thep/','construction':'Xay-dung/','materials':'Vat-lieu-xay-dung/','plastic':'Nhua/','insurance':'Bao-hiem/','retail':'Ban-le/','livestock':'Chan-nuoi/','dairy':'Sua/','beer':'Bia/','auto':'O-to-xe-may/','pharma':'Duoc/','fertilizer':'Phan-bon/','chloralkali':'Xut-clo/','telecom':'Vien-thong/','rubber':'Cao-su/','pangasius':'Ca-tra/','shrimp':'Tom/'},
        'files':{name:digest(ROOT/name) for name in sorted(public_files)},
        'note':'Release identifies site files; observation dates remain in each data source.'
    }
    (ROOT/'data/site-release.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
    print(f'Prepared {args.version}: {len(PAGES)} pages, {len(public_files)} files in release manifest')

if __name__=='__main__':main()
