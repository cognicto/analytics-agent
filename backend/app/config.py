from pydantic_settings import BaseSettings
from functools import lru_cache
from typing import Optional


class Settings(BaseSettings):
    # Database settings
    database_host: str = "localhost"
    database_port: int = 5432
    database_name: str = "analytics_agent"
    database_user: str = "postgres"
    database_password: str = "password"

    # AI Model settings
    model_path: str = "models/mistral-7b-instruct-v0.3.Q4_K_M.gguf"  # Path to GGUF model file
    model_n_ctx: int = 8192  # Context window size
    model_n_gpu_layers: int = -1  # -1 for all layers on GPU, 0 for CPU only
    model_n_batch: int = 512  # Batch size for prompt processing
    model_temperature: float = 0.1  # Low temperature for deterministic outputs

    # Server settings
    host: str = "0.0.0.0"
    port: int = 8000
    debug: bool = True

    # CORS settings
    cors_origins: list[str] = ["http://localhost:4200", "http://127.0.0.1:4200"]

    @property
    def database_url(self) -> str:
        return f"postgresql://{self.database_user}:{self.database_password}@{self.database_host}:{self.database_port}/{self.database_name}"

    @property
    def async_database_url(self) -> str:
        return f"postgresql+asyncpg://{self.database_user}:{self.database_password}@{self.database_host}:{self.database_port}/{self.database_name}"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
