"""Ensure the APK contains both expected local documents, without private server files."""
import sys, gzip, zipfile
from pathlib import Path
assets = Path(__file__).resolve().parents[1]/'app/src/main/assets/site'
# kotlin-stdlib 自带 DebugProbesKt.bin，不属于私有服务端文件，放行。
BUNDLED_LIBRARY_FILES = {'DebugProbesKt.bin'}
with zipfile.ZipFile(sys.argv[1]) as apk:
    assert not apk.testzip()
    for name in apk.namelist():
        base = name.rsplit('/', 1)[-1]
        if base in BUNDLED_LIBRARY_FILES or name.startswith(('kotlin/', 'META-INF/')):
            continue
        assert not base.endswith(('.jks', '.p12', '.keystore', '.bin', '.env', '.pem')), name
    for page in ['index.html','compare.html']:
        path='assets/site/'+page
        content=apk.read(path) if path in apk.namelist() else gzip.decompress(apk.read(path+'.gz'))
        assert content==gzip.decompress((assets/(page+'.gz')).read_bytes())
        assert b'type="password"' not in content
        if page=='index.html':
            expected=18 if b'id="twilight"' in content else 15
            assert content.count(b'data-file="data:image')==expected
            assert content.count(b'data-view="')>=18
            for item in (b'/compare.html', b'id="help"', b'id="signout"', b'id="comparison"'):
                assert item in content, item
        print('OK',page,len(content))
