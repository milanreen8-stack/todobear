"""Test setup: Home Assistant test harness with custom integrations enabled."""

import aiohttp
import pytest

from custom_components.todo_app.const import CLOUD_URL

pytest_plugins = "pytest_homeassistant_custom_component"


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(no_network, enable_custom_integrations):
    """Load custom_components/ in every test. no_network comes first: enable_custom_integrations starts Home Assistant."""
    yield


@pytest.fixture(autouse=True)
def no_network(aioclient_mock):
    """Shared learning is offline in every test. Requested before Home Assistant starts, so that no real web session is
    ever made (a timer could otherwise reach the real service). Tests with answers call clear_requests first."""
    aioclient_mock.post(f"{CLOUD_URL}/v1/contribute", exc=aiohttp.ClientError())
    aioclient_mock.get(f"{CLOUD_URL}/v1/lexicon", exc=aiohttp.ClientError())
