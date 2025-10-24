"""
Application configuration using Pydantic settings
"""
from typing import List, Union
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field, field_validator


class Settings(BaseSettings):
    """Application settings"""
    
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False
    )
    
    # Application
    app_name: str = "LigStream"
    app_version: str = "1.0.0"
    app_env: str = "development"
    debug: bool = True
    
    # Server
    host: str = "0.0.0.0"
    port: int = 8000
    
    # Database - Using SQLite for development
    database_url: str = "sqlite:///./ligstream.db"
    database_echo: bool = True
    
    # Redis
    redis_url: str = "redis://localhost:6379/0"
    
    # Security
    secret_key: str = Field(
        default="dev-secret-key-change-in-production-min-32-chars-required",
        min_length=32
    )
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60
    refresh_token_expire_days: int = 7
    
    # CORS
    allowed_origins: Union[List[str], str] = ["*"]
    
    @field_validator('allowed_origins', mode='before')
    @classmethod
    def parse_allowed_origins(cls, v):
        """Parse ALLOWED_ORIGINS from string or list"""
        if isinstance(v, str):
            # Split by comma if it's a string
            return [origin.strip() for origin in v.split(',')]
        return v
    
    # Streaming
    max_streams_per_user: int = 10
    stream_buffer_size: int = 1024
    rtmp_server_url: str = "rtmp://localhost:1935"
    hls_output_path: str = "/var/www/streams"
    
    # File Storage
    upload_dir: str = "./uploads"
    max_upload_size: int = 104857600  # 100MB
    
    # Logging
    log_level: str = "INFO"
    log_file: str = "./logs/app.log"
    
    CLOUDFLARE_ACCOUNT_ID: str = "6b4c63392e4ac7d41ed7c119590f9023"
    CLOUDFLARE_API_TOKEN: str = "b8FUKYg1P_kyGdUHO2a_G1Lsyq-Az24721ijNkhK"  

    MFA_ENCRYPTION_KEY: str = "8EDzF6YITqjOCbU3i2wT0D2gFfqlRWkJvdt0A7gElVg="

    @property
    def is_production(self) -> bool:
        return self.app_env == "production"
    
    @property
    def is_development(self) -> bool:
        return self.app_env == "development"


settings = Settings()

