from django.conf import settings
import google.generativeai as genai

from .prompts import PROMPTS


SUPPORTED_TARGETS = {"blog", "instagram", "twitter", "linkedin"}


def detect_requested_format(user_prompt):
    prompt_text = (user_prompt or "").lower()

    if "instagram" in prompt_text or "caption" in prompt_text:
        return "instagram"
    if "twitter" in prompt_text or "tweet" in prompt_text or "x post" in prompt_text or "twitter/x" in prompt_text:
        return "twitter"
    if "linkedin" in prompt_text:
        return "linkedin"
    if "blog" in prompt_text or "article" in prompt_text:
        return "blog"

    return "blog"


def get_model():
    api_key = (getattr(settings, "GEMINI_API_KEY", "") or "").strip()
    model_name = (getattr(settings, "GEMINI_MODEL", "") or "").strip()

    if not api_key:
        raise ValueError("GEMINI_API_KEY is missing. Add it to your .env file.")

    if not model_name:
        raise ValueError("GEMINI_MODEL is missing. Add it to your settings or .env file.")

    genai.configure(api_key=api_key)
    return genai.GenerativeModel(model_name)


def build_generation_prompt(user_prompt, tone, length):
    return PROMPTS["prompt"].format(
        request=(user_prompt or "").strip(),
        tone=(tone or "Professional").strip(),
        length=(length or "Medium").strip(),
    )


def build_conversion_prompt(content, target_type, tone, length):
    if target_type not in SUPPORTED_TARGETS:
        raise ValueError(f"Unsupported conversion type: {target_type}")

    return PROMPTS[target_type].format(
        content=(content or "").strip(),
        tone=(tone or "Professional").strip(),
        length=(length or "Medium").strip(),
    )


def call_gemini(prompt_text):
    if not (prompt_text or "").strip():
        raise ValueError("Prompt text cannot be empty.")

    response = get_model().generate_content(prompt_text)
    text = getattr(response, "text", "")

    if text and text.strip():
        return text.strip()

    raise ValueError("Gemini returned an empty response.")


def generate_from_prompt(user_prompt, tone, length):
    prompt_text = build_generation_prompt(user_prompt, tone, length)
    content = call_gemini(prompt_text)
    detected_type = detect_requested_format(user_prompt)
    return {
        "content": content,
        "content_type": detected_type,
    }


def convert_content(content, target_type, tone, length):
    prompt_text = build_conversion_prompt(content, target_type, tone, length)
    converted_content = call_gemini(prompt_text)
    return {
        "content": converted_content,
        "content_type": target_type,
    }