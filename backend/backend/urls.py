from django.conf import settings
from django.contrib import admin
from django.http import HttpResponse, JsonResponse
from django.urls import include, path, re_path
from django.views.static import serve

from api.models import StoredMedia


def health_check(_request):
    return JsonResponse({'status': 'ok', 'service': 'gym-backend'})


def serve_media(request, path):
    clean_path = path.replace('\\', '/').lstrip('/')
    media_obj = StoredMedia.objects.filter(name=clean_path).first()
    if media_obj is not None:
        response = HttpResponse(bytes(media_obj.data), content_type=media_obj.content_type)
        response['Cache-Control'] = 'public, max-age=86400'
        return response
    return serve(request, clean_path, document_root=settings.MEDIA_ROOT)


urlpatterns = [
    path('', health_check, name='root-health'),
    path('api/health/', health_check, name='api-health'),
    path('admin/', admin.site.urls),
    path('api/', include('api.urls')),
    re_path(r'^media/(?P<path>.*)$', serve_media, name='media-serve'),
]
