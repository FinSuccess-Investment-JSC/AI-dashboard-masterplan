#!/usr/bin/env python3
"""Tạo assets/analyst-vault-sector.json: token GitLab mã hóa bằng mật khẩu analyst cho Nhật ký dashboard ngành.

Mặc định trang ngành dùng assets/analyst-vault.json (chép từ Stock dashboard, cùng mật khẩu). Chỉ cần chạy script này khi
key sau mật khẩu đó không ghi được repo finsuccess/AI-dashboard-masterplan. Token và mật khẩu nhập trong terminal,
không in ra, không lưu dạng rõ. Cùng định dạng với vault của Stock (PBKDF2-SHA256 600000 vòng + AES-GCM).
"""
import base64, datetime, getpass, json, os, urllib.request
from pathlib import Path
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

API = 'https://gitlab.fisc.vn/api/v4/projects/finsuccess%2FAI-dashboard-masterplan'
OUT = Path(__file__).resolve().parents[1] / 'assets' / 'analyst-vault-sector.json'
ITER = 600000


def main():
    token = getpass.getpass('Token GitLab (quyền api, Developer+ trên AI-dashboard-masterplan): ').strip()
    req = urllib.request.Request(API, headers={'PRIVATE-TOKEN': token})
    p = json.load(urllib.request.urlopen(req, timeout=20))
    perm = p.get('permissions') or {}
    lv = max((perm.get('project_access') or {}).get('access_level') or 0, (perm.get('group_access') or {}).get('access_level') or 0)
    if lv and lv < 30:
        raise SystemExit('Token chỉ có quyền đọc repo, cần Developer trở lên.')
    pw = getpass.getpass('Mật khẩu analyst: ')
    if pw != getpass.getpass('Nhập lại mật khẩu: '):
        raise SystemExit('Hai lần nhập mật khẩu khác nhau.')
    salt, iv = os.urandom(16), os.urandom(12)
    key = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=ITER).derive(pw.encode())
    ct = AESGCM(key).encrypt(iv, token.encode(), None)
    b = lambda x: base64.b64encode(x).decode()
    OUT.write_text(json.dumps({'v': 1, 'kdf': 'PBKDF2-SHA256', 'iter': ITER, 'salt': b(salt), 'iv': b(iv), 'ct': b(ct),
                               'updated': datetime.datetime.utcnow().isoformat(timespec='milliseconds') + 'Z'}, indent=1) + '\n')
    print('Đã ghi', OUT.relative_to(OUT.parents[1]), '— commit và push để trang dùng.')


if __name__ == '__main__':
    main()
