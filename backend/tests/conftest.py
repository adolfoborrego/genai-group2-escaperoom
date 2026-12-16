"""Keep deterministic tests independent of a developer's private .env."""

import pytest


@pytest.fixture(autouse=True)
def default_to_mock_in_tests(monkeypatch):
    monkeypatch.setenv("DOCTOR_VICTOR_PROVIDER", "mock")
