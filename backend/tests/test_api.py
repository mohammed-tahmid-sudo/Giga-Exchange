import pytest
from fastapi.testclient import TestClient

from server.app import app, ensure_database, ensure_demo_accounts


@pytest.fixture(scope="session", autouse=True)
def reset_db():
    ensure_database(force_reset=True)
    ensure_demo_accounts()


client = TestClient(app)

DEMO_PHONE = "+15550000001"
MERCHANT_PHONE = "+15550000002"
DEMO_PASSWORD = "Password123!"


def register(phone_number: str, password: str = DEMO_PASSWORD):
    return client.post(
        "/api/auth/register",
        json={"phone_number": phone_number, "password": password, "confirm_password": password},
    )


def login(phone_number: str, password: str = DEMO_PASSWORD):
    return client.post("/api/auth/login", json={"phone_number": phone_number, "password": password})


def auth_headers(phone_number: str, password: str = DEMO_PASSWORD) -> dict[str, str]:
    response = login(phone_number, password)
    return {"Authorization": f"Bearer {response.json()['token']}"}


def test_health():
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_server_has_no_frontend():
    # The application is backend-only; no static site is served at the root.
    assert client.get("/").status_code == 404


def test_register_and_login():
    res = register("+15550009999")
    assert res.status_code == 201, res.text
    data = res.json()
    assert data["success"] is True
    assert data["user"]["id"] == "+15550009999"
    assert data["user"]["phone_number"] == "+15550009999"
    assert "username" not in data["user"]

    login_res = login("+15550009999")
    assert login_res.status_code == 200, login_res.text
    assert "token" in login_res.json()
    assert login_res.json()["user"]["id"] == "+15550009999"


def test_duplicate_phone_rejected():
    res = register("+15550009999")
    assert res.status_code == 409


def test_invalid_password_rejected():
    res = login("+15550009999", "WrongPass!")
    assert res.status_code == 401


def test_unauthorized_access():
    res = client.get("/api/wallet")
    assert res.status_code == 401


def test_wallet_created_on_register():
    res = register("+15550008888")
    assert res.status_code == 201
    wallet = res.json()["wallet"]
    assert wallet["user_id"] == "+15550008888"
    assert "currency" not in wallet
    assert wallet["balance_cents"] == 0


def test_successful_transfer():
    headers = auth_headers(DEMO_PHONE)
    register("+15550007777")
    transfer = client.post(
        "/api/transactions/transfer",
        headers=headers,
        json={"recipient": "+15550007777", "amount": "10.00", "description": "Groceries"},
    )
    assert transfer.status_code == 200, transfer.text
    assert transfer.json()["transaction"]["amount_cents"] == 1000
    assert transfer.json()["transaction"]["amount"] == "10.00"
    assert "currency" not in transfer.json()["transaction"]
    assert transfer.json()["transaction"]["receiver_user_id"] == "+15550007777"


def test_insufficient_balance_transfer():
    register("+15550006666")
    headers = auth_headers("+15550006666")
    transfer = client.post(
        "/api/transactions/transfer",
        headers=headers,
        json={"recipient": DEMO_PHONE, "amount": "1000.00", "description": "Too much"},
    )
    assert transfer.status_code == 400
    assert transfer.json()["error"]["code"] == "INSUFFICIENT_FUNDS"


def test_invalid_amount_and_self_transfer():
    headers = auth_headers(DEMO_PHONE)
    bad_amt = client.post(
        "/api/transactions/transfer",
        headers=headers,
        json={"recipient": MERCHANT_PHONE, "amount": "0.00"},
    )
    assert bad_amt.status_code == 422

    self_xfer = client.post(
        "/api/transactions/transfer",
        headers=headers,
        json={"recipient": DEMO_PHONE, "amount": "1.00"},
    )
    assert self_xfer.status_code == 400
    assert self_xfer.json()["error"]["code"] == "SELF_TRANSFER"


def test_transaction_history_access_control():
    headers = auth_headers(DEMO_PHONE)
    res = client.get("/api/transactions", headers=headers)
    assert res.status_code == 200
    data = res.json()["data"]
    assert len(data) >= 1
    assert all(entry["sender"].get("id") for entry in data)


def test_qr_resolution_and_idempotency():
    headers = auth_headers(DEMO_PHONE)
    qr = client.get("/api/qr/me", headers=headers)
    payload = qr.json()["data"]["payload"]
    resolved = client.post("/api/qr/resolve", json={"payload": payload})
    assert resolved.status_code == 200
    assert resolved.json()["user"]["id"] == DEMO_PHONE

    transfer = client.post(
        "/api/transactions/transfer",
        headers=headers,
        json={"recipient": MERCHANT_PHONE, "amount": "5.00", "description": "Repeat me", "idempotency_key": "idem-1"},
    )
    second = client.post(
        "/api/transactions/transfer",
        headers=headers,
        json={"recipient": MERCHANT_PHONE, "amount": "5.00", "description": "Repeat me", "idempotency_key": "idem-1"},
    )
    assert transfer.status_code == 200
    assert second.status_code == 200
    assert second.json()["transaction"]["id"] == transfer.json()["transaction"]["id"]


def test_admin_demo_fund_updates_wallet():
    res = client.post(
        "/api/admin/demo-fund",
        headers={"X-Admin-Token": "change-me-admin-token"},
        json={"user_id": DEMO_PHONE, "amount": "25.00"},
    )
    assert res.status_code == 200, res.text
    assert res.json()["wallet"]["balance_cents"] >= 100000
    assert res.json()["wallet"]["user_id"] == DEMO_PHONE
