#!/usr/bin/env python3
"""Check a static image with a disposable readonly container; no env-file access."""
import json
import secrets
import subprocess
import sys
import time
import urllib.error
import urllib.request

image = sys.argv[1] if len(sys.argv) > 1 else 'bandup/frontend:m9-local'
name = 'bandup-fe-check-' + secrets.token_hex(4)


def run(arguments):
    result = subprocess.run(arguments, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    if result.returncode:
        raise RuntimeError(result.stdout.decode())
    return result.stdout.decode()


try:
    run(['docker', 'run', '-d', '--name', name, '--read-only',
         '--tmpfs', '/tmp:rw,noexec,nosuid,size=64m', '--cap-drop', 'ALL',
         '--security-opt', 'no-new-privileges', '-p', '127.0.0.1::8080', image])
    info = json.loads(run(['docker', 'inspect', name]))[0]
    assert info['Config']['User'] == 'nginx'
    port = info['NetworkSettings']['Ports']['8080/tcp'][0]['HostPort']
    origin = 'http://127.0.0.1:' + port
    for _ in range(20):
        try:
            if urllib.request.urlopen(origin + '/healthz', timeout=3).status == 200:
                break
        except OSError:
            time.sleep(.2)
    for path, status in [('/', 200), ('/internal/profile', 404),
                         ('/actuator/prometheus', 404), ('/.env', 404),
                         ('/api/ai', 410), ('/api/v1/profile/me', 503)]:
        try:
            response = urllib.request.urlopen(origin + path, timeout=8)
        except urllib.error.HTTPError as error:
            response = error
        with response:
            assert response.code == status, (path, response.code)
            if path == '/':
                assert 'microphone=(self)' in response.headers.get('Permissions-Policy','')
                assert "media-src 'self' blob:" in response.headers.get('Content-Security-Policy','')
            if status == 503:
                assert json.loads(response.read())['action'] == 'CHECK_CURRENT_STATE'
    print('PASS nonroot readonly runtime, private-path denial, legacy410 and bounded RFC9457 outage')
finally:
    subprocess.run(['docker', 'rm', '-fv', name], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
