from motor.motor_asyncio import AsyncIOMotorClient
from app.config import settings

_client: AsyncIOMotorClient = None


def get_mongo_client() -> AsyncIOMotorClient:
    global _client
    if _client is None:
        _client = AsyncIOMotorClient(settings.MONGODB_URL)
    return _client


def get_mongo_db():
    client = get_mongo_client()
    return client[settings.MONGODB_DB]


async def close_mongo():
    global _client
    if _client:
        _client.close()
        _client = None
