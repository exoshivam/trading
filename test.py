import requests

access_token = "eyJ0eXAiOiJKV1QiLCJrZXlfaWQiOiJza192MS4wIiwiYWxnIjoiSFMyNTYifQ.eyJzdWIiOiJMQTkwOTgiLCJqdGkiOiI2YTM3ZTEwZmZlOGNjNTM2ODA1MWY5YTAiLCJpc011bHRpQ2xpZW50IjpmYWxzZSwiaXNQbHVzUGxhbiI6ZmFsc2UsImlhdCI6MTc4MjA0Njk5MSwiaXNzIjoidWRhcGktZ2F0ZXdheS1zZXJ2aWNlIiwiZXhwIjoxNzgyMDc5MjAwfQ.MxJLE0DL1NKcUJxEx09PHf_u3Y38_p04-cpWKzDrXvw"

headers = {
    "Accept": "application/json",
    "Authorization": f"Bearer {access_token}"
}

response = requests.get(
    "https://api.upstox.com/v2/user/profile",
    headers=headers
)

print(response.json())