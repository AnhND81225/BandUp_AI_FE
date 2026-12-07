#!/usr/bin/env python3
"""Check the static image using a disposable readonly container, no env files."""
import json,secrets,subprocess,time,urllib.request,urllib.error,tempfile
from pathlib import Path
import sys
IMAGE=sys.argv[1] if len(sys.argv)>1 else 'bandup/frontend:m9-local'
name='bandup-fe-check-'+secrets.token_hex(4)
def run(args):
 result=subprocess.run(args,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
 if result.returncode:raise RuntimeError(result.stdout.decode())
 return result.stdout.decode()
try:
 run(['docker','run','-d','--name',name,'--read-only','--tmpfs','/tmp:rw,noexec,nosuid,size=64m','--cap-drop','ALL','--security-opt','no-new-privileges','-p','127.0.0.1::8080',IMAGE])
 info=json.loads(run(['docker','inspect',name]))[0];assert info['Config']['User']=='nginx'
 port=info['NetworkSettings']['Ports']['8080/tcp'][0]['HostPort'];origin='http://127.0.0.1:'+port
 for _ in range(20):
  try:
   if urllib.request.urlopen(origin+'/healthz',timeout=3).status==200:break
  except OSError:time.sleep(.2)
 for path,status in [('/',200),('/internal/profile',404),('/actuator/prometheus',404),('/.env',404),('/api/ai',410),('/api/v1/profile/me',503)]:
  try:r=urllib.request.urlopen(origin+path,timeout=8)
  except urllib.error.HTTPError as error:r=error
  assert r.code==status,(path,r.code)
  if status==503:assert json.loads(r.read())['action']=='CHECK_CURRENT_STATE'
 print('PASS FE nonroot readonly/cap-drop runtime, static SPA, private/dotfile denial, legacy410 and bounded RFC9457 outage')
finally:subprocess.run(['docker','rm','-fv',name],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
