from django.db import models


class Content(models.Model):
    CONTENT_TYPES = [
        ("blog", "Blog"),
        ("instagram", "Instagram"),
        ("twitter", "Twitter / X"),
        ("linkedin", "LinkedIn"),
        ("prompt", "Prompt Result"),
    ]

    TONE_CHOICES = [
        ("Professional", "Professional"),
        ("Friendly", "Friendly"),
        ("Funny", "Funny"),
        ("Marketing", "Marketing"),
        ("Inspirational", "Inspirational"),
    ]

    LENGTH_CHOICES = [
        ("Short", "Short"),
        ("Medium", "Medium"),
        ("Long", "Long"),
    ]

    title = models.CharField(max_length=200)
    prompt = models.TextField(blank=True)
    content = models.TextField()
    content_type = models.CharField(max_length=20, choices=CONTENT_TYPES, default="blog")
    tone = models.CharField(max_length=30, choices=TONE_CHOICES, default="Professional")
    length = models.CharField(max_length=20, choices=LENGTH_CHOICES, default="Medium")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.get_content_type_display()} - {self.title}"