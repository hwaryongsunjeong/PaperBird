"""Local setup checks. Loads the .env beside this file without printing API credentials."""

import argparse
import importlib.metadata
import os
import sys
from urllib.parse import urlparse

import httpx


def main() -> int:
    from env_config import load_local_env
    load_local_env()
    parser = argparse.ArgumentParser(description="Check Omoki's local environment")
    parser.add_argument("--api", action="store_true", help="Send one synthetic prompt to DeepSeek (billable)")
    args = parser.parse_args()

    print(f"Python: {sys.version.split()[0]}")
    for name in ("nemoguardrails", "httpx"):
        print(f"{name}: {importlib.metadata.version(name)}")

    # Importing verifies the actual runtime, not just package metadata.
    import nemoguardrails  # noqa: F401

    key = os.environ.get("DEEPSEEK_API_KEY", "").strip()
    model = os.environ.get("DEEPSEEK_MODEL", "deepseek-flash").strip()
    base_url = os.environ.get("DEEPSEEK_BASE_URL", "https://api.deepseek.com").rstrip("/")
    parsed = urlparse(base_url)
    if (
        parsed.scheme != "https"
        or parsed.netloc != "api.deepseek.com"
        or parsed.path not in ("", "/v1")
        or parsed.query
        or parsed.fragment
    ):
        print("Configuration error: use the official DeepSeek HTTPS endpoint.")
        return 1
    if not model:
        print("Configuration error: DEEPSEEK_MODEL is empty.")
        return 1
    print("DeepSeek API key: " + ("configured (hidden)" if key else "not configured"))

    if not args.api:
        print("Local checks passed. No API request sent.")
        return 0
    if not key:
        print("API check skipped: set DEEPSEEK_API_KEY in the process environment.")
        return 1

    try:
        response = httpx.post(
            f"{base_url}/chat/completions",
            headers={"Authorization": f"Bearer {key}"},
            json={
                "model": model,
                "messages": [{"role": "user", "content": "Reply with OK only."}],
                "thinking": {"type": "disabled"},
                "max_tokens": 16,
                "stream": False,
            },
            timeout=30,
            follow_redirects=False,
        )
        if response.status_code != 200:
            print(f"API check failed: HTTP {response.status_code}. Response body hidden.")
            return 1
        payload = response.json()
        content = payload["choices"][0]["message"]["content"]
        if not isinstance(content, str) or not content.strip():
            print("API check failed: missing text response.")
            return 1
    except httpx.TimeoutException:
        print("API check failed: timeout.")
        return 1
    except httpx.HTTPError:
        print("API check failed: network or TLS error.")
        return 1
    except (ValueError, KeyError, IndexError, TypeError):
        print("API check failed: unexpected response format.")
        return 1
    print("DeepSeek API check passed. Response text hidden.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
