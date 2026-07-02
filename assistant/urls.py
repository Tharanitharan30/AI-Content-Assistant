from django.urls import path

from . import views


urlpatterns = [
    path("", views.home, name="home"),
    path("generate/", views.generate, name="generate"),
    path("convert/", views.convert, name="convert"),
    path("history/", views.history, name="history"),
    path("history/<int:content_id>/", views.history_item, name="history_item"),
    path("history/<int:content_id>/delete/", views.delete_content, name="delete_content"),
]