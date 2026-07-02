import json

from django.conf import settings
from django.db.models import Q
from django.http import JsonResponse
from django.shortcuts import render
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET

from .ai import SUPPORTED_TARGETS, convert_content, generate_from_prompt
from .models import Content


def json_error(message, status=400):
    return JsonResponse({"success": False, "error": message}, status=status)


def parse_json_body(request):
    try:
        raw_body = request.body.decode("utf-8") if request.body else "{}"
        data = json.loads(raw_body)
    except json.JSONDecodeError as exc:
        raise ValueError(f"Invalid JSON body: {exc.msg}") from exc

    if not isinstance(data, dict):
        raise ValueError("JSON body must be an object.")

    return data


@require_GET
def home(request):
    selected_content = None
    content_id = request.GET.get("content_id")

    if content_id:
        try:
            selected_content = Content.objects.get(id=content_id)
        except Content.DoesNotExist:
            selected_content = None

    context = {
        "selected_content": selected_content,
        "gemini_model": settings.GEMINI_MODEL,
        "content_count": Content.objects.count(),
    }
    return render(request, "index.html", context)


@csrf_exempt
def generate(request):
    if request.method != "POST":
        return json_error("Method not allowed. Use POST.", status=405)

    try:
        data = parse_json_body(request)
        prompt = (data.get("prompt") or "").strip()
        tone = (data.get("tone") or "Professional").strip()
        length = (data.get("length") or "Medium").strip()

        if not prompt:
            return json_error("Prompt is required.", status=400)

        result = generate_from_prompt(prompt, tone, length)

        saved_content = Content.objects.create(
            title=prompt[:120],
            prompt=prompt,
            content=result["content"],
            content_type=result["content_type"],
            tone=tone,
            length=length,
        )

        return JsonResponse(
            {
                "success": True,
                "content": saved_content.content,
                "content_type": saved_content.content_type,
                "history_id": saved_content.id,
            }
        )
    except ValueError as exc:
        return json_error(str(exc), status=400)
    except Exception as exc:
        return JsonResponse({"success": False, "error": str(exc)}, status=500)


@csrf_exempt
def convert(request):
    if request.method != "POST":
        return json_error("Method not allowed. Use POST.", status=405)

    try:
        data = parse_json_body(request)
        content = (data.get("content") or "").strip()
        prompt = (data.get("prompt") or "").strip()
        tone = (data.get("tone") or "Professional").strip()
        length = (data.get("length") or "Medium").strip()
        target_type = (data.get("type") or "").strip().lower()

        if not content:
            return json_error("Content is required for conversion.", status=400)

        if target_type not in SUPPORTED_TARGETS:
            return json_error("Invalid conversion type.", status=400)

        result = convert_content(content, target_type, tone, length)

        saved_content = Content.objects.create(
            title=(prompt or target_type.title())[:120],
            prompt=prompt,
            content=result["content"],
            content_type=result["content_type"],
            tone=tone,
            length=length,
        )

        return JsonResponse(
            {
                "success": True,
                "content": saved_content.content,
                "content_type": saved_content.content_type,
                "history_id": saved_content.id,
            }
        )
    except ValueError as exc:
        return json_error(str(exc), status=400)
    except Exception as exc:
        return JsonResponse({"success": False, "error": str(exc)}, status=500)


@require_GET
def history(request):
    query = (request.GET.get("q") or "").strip()
    contents = Content.objects.all()

    if query:
        contents = contents.filter(
            Q(title__icontains=query)
            | Q(prompt__icontains=query)
            | Q(content__icontains=query)
            | Q(content_type__icontains=query)
            | Q(tone__icontains=query)
        )

    context = {
        "contents": contents,
        "query": query,
        "result_count": contents.count(),
        "gemini_model": settings.GEMINI_MODEL,
    }
    return render(request, "history.html", context)


@require_GET
def history_item(request, content_id):
    item = Content.objects.filter(id=content_id).first()
    if not item:
        return json_error("History item not found.", status=404)

    return JsonResponse(
        {
            "success": True,
            "item": {
                "id": item.id,
                "title": item.title,
                "prompt": item.prompt,
                "content": item.content,
                "content_type": item.content_type,
                "tone": item.tone,
                "length": item.length,
                "created_at": item.created_at.strftime("%Y-%m-%d %H:%M"),
            },
        }
    )


@csrf_exempt
def delete_content(request, content_id):
    if request.method != "POST":
        return json_error("Method not allowed. Use POST.", status=405)

    try:
        item = Content.objects.filter(id=content_id).first()
        if not item:
            return json_error("History item not found.", status=404)

        item.delete()
        return JsonResponse({"success": True})
    except Exception as exc:
        return JsonResponse({"success": False, "error": str(exc)}, status=500)