"""Loopback oMLX adapter. No arbitrary destinations or client-provided headers."""
import json, os, re, sys, urllib.request
from pathlib import Path

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def public(text):
    text = re.sub(r"^.*?</(?:think|analysis)>", "", text, flags=re.S|re.I)
    return re.split(r"<(?:think|analysis)\b", text, flags=re.I)[0].strip()[:600]

def call(data):
    settings = Path.home()/'AI/state/omlx/settings.json'
    key = os.getenv('OMLX_API_KEY') or (json.loads(settings.read_text()).get('auth',{}).get('api_key') if settings.is_file() else '')
    headers = {'Content-Type':'application/json'}
    if key: headers['Authorization']='Bearer '+key
    chat = data['action']=='modelTurn'
    body = None
    if chat:
        model, prompt = data['model'],data['prompt']
        assert isinstance(model,str) and 0<len(model)<=256 and isinstance(prompt,str) and len(prompt)<5000
        effort = data['effort']
        level = ['fast','low','medium','high'].index(effort)
        payload = dict(model=model,messages=[dict(role='user',content=prompt)],
                       max_tokens=[160,384,768,1536][level],temperature=0.25,
                       stream=False,chat_template_kwargs={'enable_thinking':bool(level)})
        if level:payload['reasoning_effort']=effort
        body=json.dumps(payload).encode()
    url = 'http://127.0.0.1:8000/v1/'+('chat/completions' if chat else 'models')
    req=urllib.request.Request(url,body,headers)
    with urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect()).open(req,timeout=40 if chat else 5) as r:
        d=json.loads(r.read(2**20))
    if chat:return {'content':public(d['choices'][0]['message']['content'])}
    return {'models':[row['id'] for row in d['data']]}

if __name__=='__main__':
    try:print(json.dumps(call(json.load(sys.stdin))))
    except Exception:print('{"error":"modelUnavailable"}')
