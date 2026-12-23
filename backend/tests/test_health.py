from backend.tests.conftest import open_app


def test_health_says_ok():
    response = open_app().get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
