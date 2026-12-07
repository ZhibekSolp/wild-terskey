"""Assemble the original static site and verify every published file."""
import hashlib
import json
import shutil
from pathlib import Path

root = Path(__file__).resolve().parent
out = root / '_site'
out.mkdir(exist_ok=True)
manifest = json.loads((root / 'site-manifest.json').read_text(encoding='utf-8'))
for name, digest in manifest.items():
    target = out / name
    target.parent.mkdir(parents=True, exist_ok=True)
    if name == 'assets/terskey.mp4':
        parts = sorted((root / 'video-parts').glob('*.part'))
        assert len(parts) == 9, 'Expected all 9 video parts'
        with target.open('wb') as video:
            for part in parts:
                video.write(part.read_bytes())
    else:
        shutil.copyfile(root / name, target)
    assert hashlib.sha256(target.read_bytes()).hexdigest() == digest, f'File mismatch: {name}'
print(f'Verified {len(manifest)} original files. Site ready in _site/.')
