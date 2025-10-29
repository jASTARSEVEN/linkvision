"""
Application configuration using Pydantic settings
"""
from typing import List, Union
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field, field_validator


class Settings(BaseSettings):
    """Application settings loaded from environment variables"""
    
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",  # Ignore extra fields in .env
    )
    
    # Application
    app_name: str = Field(default="LigStream", description="Application name")
    app_version: str = Field(default="1.0.0", description="Application version")
    app_env: str = Field(default="development", description="Environment: development, staging, production")
    debug: bool = Field(default=True, description="Enable debug mode")
    
    # Server
    host: str = Field(default="0.0.0.0", description="Server host")
    port: int = Field(default=8000, description="Server port")
    
    # Database
    database_url: str = Field(
        default="sqlite:///./ligstream.db",
        description="Database connection URL"
    )
    database_echo: bool = Field(
        default=True,
        description="Echo SQL queries (for debugging)"
    )
    
    # Redis
    redis_url: str = Field(
        default="redis://localhost:6379/0",
        description="Redis connection URL"
    )
    
    # Security - IMPORTANT: Override these in production via environment variables
    secret_key: str = Field(
        default="your-secret-key-here-change-in-production",
        min_length=32,
        description="JWT secret key - MUST be overridden in production"
    )
    algorithm: str = Field(default="HS256", description="JWT algorithm")
    access_token_expire_minutes: int = Field(
        default=60,
        description="Access token expiration in minutes"
    )
    refresh_token_expire_days: int = Field(
        default=7,
        description="Refresh token expiration in days"
    )
    
    # CORS
    allowed_origins: Union[List[str], str] = Field(
        default=["*"],
        description="Allowed CORS origins (comma-separated string or list)"
    )
    
    @field_validator('allowed_origins', mode='before')
    @classmethod
    def parse_allowed_origins(cls, v):
        """Parse ALLOWED_ORIGINS from string or list"""
        if isinstance(v, str):
            # Split by comma if it's a string
            return [origin.strip() for origin in v.split(',')]
        return v
    
    # Streaming
    max_streams_per_user: int = Field(
        default=10,
        description="Maximum streams per user"
    )
    stream_buffer_size: int = Field(
        default=1024,
        description="Stream buffer size in bytes"
    )
    rtmp_server_url: str = Field(
        default="rtmp://localhost:1935",
        description="RTMP server URL"
    )
    hls_output_path: str = Field(
        default="/var/www/streams",
        description="HLS output directory path"
    )
    
    # File Storage
    upload_dir: str = Field(
        default="./uploads",
        description="Directory for file uploads"
    )
    max_upload_size: int = Field(
        default=104857600,  # 100MB
        description="Maximum upload size in bytes"
    )
    
    # Logging
    log_level: str = Field(
        default="INFO",
        description="Logging level: DEBUG, INFO, WARNING, ERROR, CRITICAL"
    )
    log_file: str = Field(
        default="./logs/app.log",
        description="Log file path"
    )
    
    # Cloudflare - REQUIRED: Set these via environment variables
    cloudflare_account_id: str = Field(
        default="",
        description="Cloudflare Account ID - REQUIRED in production"
    )
    cloudflare_api_token: str = Field(
        default="",
        description="Cloudflare API Token - REQUIRED in production"
    )

    # MFA Encryption - REQUIRED: Set this via environment variable
    mfa_encryption_key: str = Field(
        default="",
        description="MFA encryption key (base64) - REQUIRED for MFA functionality"
    )

    @property
    def is_production(self) -> bool:
        """Check if running in production environment"""
        return self.app_env == "production"
    
    @property
    def is_development(self) -> bool:
        """Check if running in development environment"""
        return self.app_env == "development"
    
    @property
    def is_staging(self) -> bool:
        """Check if running in staging environment"""
        return self.app_env == "staging"


settings = Settings()

