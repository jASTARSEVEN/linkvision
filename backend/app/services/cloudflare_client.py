import requests
from typing import Optional

BASE = "https://api.cloudflare.com/client/v4"

def create_live_input(account_id: str, token: str, name: str) -> dict:
    url = f"{BASE}/accounts/{account_id}/stream/live_inputs"
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
    data = {"meta": {"name": name}, "recording": {"mode": "automatic"}}
    r = requests.post(url, headers=headers, json=data, timeout=10)
    r.raise_for_status()
    return r.json()["result"]

def list_live_inputs(account_id: str, token: str, per_page: int = 50) -> dict:
    url = f"{BASE}/accounts/{account_id}/stream/live_inputs"
    headers = {"Authorization": f"Bearer {token}"}
    params = {"per_page": per_page}
    r = requests.get(url, headers=headers, params=params, timeout=10)
    r.raise_for_status()
    return r.json()

def get_live_input(account_id: str, token: str, uid: str) -> dict:
    url = f"{BASE}/accounts/{account_id}/stream/live_inputs/{uid}"
    headers = {"Authorization": f"Bearer {token}"}
    r = requests.get(url, headers=headers, timeout=10)
    r.raise_for_status()
    return r.json()["result"]


