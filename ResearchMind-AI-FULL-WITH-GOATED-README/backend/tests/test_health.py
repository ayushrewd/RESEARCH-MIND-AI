from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)


def test_root_endpoint():
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["app"] == "ResearchMind AI"
    assert data["status"] == "online"


def test_health_endpoint():
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "success"
    assert data["data"]["status"] == "healthy"
    assert "uptime_seconds" in data["data"]


def test_config_endpoint():
    response = client.get("/api/v1/config")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "success"
    assert "default_models" in data["data"]


def test_gemini_status_endpoint():
    response = client.get("/api/v1/gemini/status")
    assert response.status_code == 200
    data = response.json()
    assert "status" in data
    assert "data" in data
    assert "configured" in data["data"]
