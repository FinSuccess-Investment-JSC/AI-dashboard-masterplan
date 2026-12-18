#!/usr/bin/env python3
"""Tạo assets/analyst-vault-sector.json: token GitLab mã hóa bằng mật khẩu analyst cho Nhật ký dashboard ngành.

Mặc định trang ngành dùng assets/analyst-vault.json (chép từ Stock dashboard, cùng mật khẩu). Chỉ cần chạy script này khi
key sau mật khẩu đó không ghi được repo finsuccess/AI-dashboard-masterplan (key Stock chỉ cấp cho repo Stock).
  python3 scripts/make_sector_vault.py --tao-token   # tạo project access token Maintainer (api, 1 năm) bằng glab đang đăng nhập
  python3 scripts/make_sector_vault.py               # dán token có sẵn
Rồi nhập mật khẩu analyst (giống Stock); script mã hóa, commit và push. Token không in ra, không lưu dạng rõ. Cùng định dạng với vault của Stock (PBKDF2-SHA256 600000 vòng + AES-GCM).
"""
import base64, datetime, getpass, json, os, subprocess, sys
from pathlib import Path
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

API = 'https://gitlab.fisc.vn/api/v4/projects/finsuccess%2FAI-dashboard-masterplan'
OUT = Path(__file__).resolve().parents[1] / 'assets' / 'analyst-vault-sector.json'
ITER = 600000


def main():
    if '--tao-token' in sys.argv:
        exp = (datetime.date.today() + datetime.timedelta(days=364)).isoformat()
        body = json.dumps({'name': 'nhat-ky-nganh-analyst', 'access_level': 40, 'scopes': ['api'], 'expires_at': exp})
        r = subprocess.run(['glab', 'api', '--hostname', 'gitlab.fisc.vn', '-X', 'POST', '-H', 'Content-Type: application/json', '--input', '-',
                            'projects/finsuccess%2FAI-dashboard-masterplan/access_tokens'], input=body, capture_output=True, text=True)
        if r.returncode or '"token"' not in r.stdout:
            raise SystemExit('Không tạo được token. GitLab trả lời: ' + ((r.stderr or '') + (r.stdout if '"token"' not in r.stdout else '')).strip()[:500])
        new = json.loads(r.stdout); token = new['token']
        # Lần chạy trước hỏng giữa chừng có thể đã tạo token cùng tên: thu hồi các bản cũ, chỉ giữ bản vừa tạo.
        old = subprocess.run(['glab', 'api', '--hostname', 'gitlab.fisc.vn', 'projects/finsuccess%2FAI-dashboard-masterplan/access_tokens'], capture_output=True, text=True)
        for t in (json.loads(old.stdout) if old.returncode == 0 else []):
            if t.get('name') == 'nhat-ky-nganh-analyst' and t.get('active') and t.get('id') != new.get('id'):
                subprocess.run(['glab', 'api', '--hostname', 'gitlab.fisc.vn', '-X', 'DELETE', 'projects/finsuccess%2FAI-dashboard-masterplan/access_tokens/' + str(t['id'])], capture_output=True)
                print('Thu hồi token thừa của lần chạy trước (id ' + str(t['id']) + ')')
        print('Đã tạo token "nhat-ky-nganh-analyst" (Maintainer, api), hết hạn', exp)
    else:
        token = getpass.getpass('Token GitLab (quyền api, Maintainer trên AI-dashboard-masterplan): ').strip()
    # curl của máy (Python python.org trên macOS hay thiếu chứng chỉ SSL); token đi qua stdin, không nằm trên dòng lệnh.
    r = subprocess.run(['curl', '-sS', '-f', '-m', '20', '-K', '-', API], input='header = "PRIVATE-TOKEN: %s"\n' % token, capture_output=True, text=True)
    if r.returncode:
        raise SystemExit('Token không mở được repo ngành: ' + r.stderr.strip()[:300])
    p = json.loads(r.stdout)
    perm = p.get('permissions') or {}
    lv = max((perm.get('project_access') or {}).get('access_level') or 0, (perm.get('group_access') or {}).get('access_level') or 0)
    if lv and lv < 40:
        raise SystemExit('Token chưa đủ quyền: nhánh main chỉ cho Maintainer ghi.')
    # Màn hình không hiện ký tự khi gõ: gõ xong mỗi lần bấm Enter. Sai thì cho nhập lại (tối đa 5 lượt), không dừng script.
    for _ in range(5):
        pw = getpass.getpass('Mật khẩu analyst (gõ không hiện chữ, xong bấm Enter): ')
        if not pw:
            print('Chưa nhập mật khẩu, nhập lại.'); continue
        if pw == getpass.getpass('Nhập lại mật khẩu, xong bấm Enter: '):
            break
        print('Hai lần nhập khác nhau, nhập lại từ đầu.')
    else:
        raise SystemExit('Nhập sai quá 5 lần, chạy lại lệnh.')
    salt, iv = os.urandom(16), os.urandom(12)
    key = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=ITER).derive(pw.encode())
    ct = AESGCM(key).encrypt(iv, token.encode(), None)
    b = lambda x: base64.b64encode(x).decode()
    OUT.write_text(json.dumps({'v': 1, 'kdf': 'PBKDF2-SHA256', 'iter': ITER, 'salt': b(salt), 'iv': b(iv), 'ct': b(ct),
                               'updated': datetime.datetime.utcnow().isoformat(timespec='milliseconds') + 'Z'}, indent=1) + '\n')
    root = OUT.parents[1]
    git = lambda *a: subprocess.run(['git', *a], cwd=root, check=True)
    git('add', str(OUT.relative_to(root)))
    git('commit', '-qm', 'Nhật ký ngành: vault mật khẩu analyst riêng cho repo ngành', '--', str(OUT.relative_to(root)))
    git('pull', '-q', '--rebase', '--autostash', 'origin', 'main')
    git('push', '-q', 'origin', 'HEAD:main')
    print('Xong. Trang ngành nhận mật khẩu analyst sau khoảng 5 phút (pipeline pages).')


if __name__ == '__main__':
    main()
