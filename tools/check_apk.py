"""Ensure the APK contains both expected local documents, without private server files."""
import sys, gzip, zipfile
from pathlib import Path
assets = Path(__file__).resolve().parents[1]/'app/src/main/assets/site'
with zipfile.ZipFile(sys.argv[1]) as apk:
    assert not apk.testzip()
    for name in apk.namelist():
        assert not name.endswith(('.jks','.p12','.keystore','.bin','.env','.pem')), name
    for page in ['index.html','compare.html']:
        path='assets/site/'+page
        content=apk.read(path) if path in apk.namelist() else gzip.decompress(apk.read(path+'.gz'))
        assert content==gzip.decompress((assets/(page+'.gz')).read_bytes())
        assert b'type="password"' not in content
        if page=='index.html':
            assert content.count(b'data-file="data:image')==11
            assert content.count(b'data-view="')>=18
            assert b'/compare.html' in content
        print('OK',page,len(content))
