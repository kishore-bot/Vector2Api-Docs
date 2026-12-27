"""The NVIDIA model. Nothing else knows which service answers."""

from langchain_core.language_models import BaseChatModel
from langchain_nvidia_ai_endpoints import ChatNVIDIA

from .settings import Settings


def model(settings: Settings, *, thinking: bool, base_url: str | None = None) -> BaseChatModel:
    more = {"base_url": base_url} if base_url else {}
    return ChatNVIDIA(
        model=settings.model,
        api_key=settings.key.get_secret_value(),
        temperature=settings.temperature,
        top_p=settings.top_p,
        max_completion_tokens=settings.max_tokens,
        model_kwargs={"chat_template_kwargs": {"enable_thinking": thinking}},
        **more,
    )
