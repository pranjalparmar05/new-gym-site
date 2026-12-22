import mimetypes
import os

from django.conf import settings
from django.core.files.base import ContentFile
from django.core.files.storage import Storage
from django.utils.deconstruct import deconstructible

from .models import StoredMedia


@deconstructible
class DatabaseMediaStorage(Storage):
    """Store uploaded media files in the database so they survive ephemeral container restarts."""

    @staticmethod
    def _normalize_name(name):
        return str(name).replace('\\', '/').lstrip('/')

    def _open(self, name, mode='rb'):
        clean_name = self._normalize_name(name)
        media = StoredMedia.objects.filter(name=clean_name).first()
        if media is not None:
            return ContentFile(bytes(media.data), name=clean_name)

        disk_path = os.path.join(settings.MEDIA_ROOT, clean_name)
        if os.path.isfile(disk_path):
            with open(disk_path, 'rb') as f:
                return ContentFile(f.read(), name=clean_name)

        raise FileNotFoundError(f'Media file not found: {clean_name}')

    def _save(self, name, content):
        clean_name = self._normalize_name(name)
        if hasattr(content, 'seek'):
            content.seek(0)
        raw = content.read()
        content_type = (
            getattr(content, 'content_type', None)
            or mimetypes.guess_type(clean_name)[0]
            or 'application/octet-stream'
        )
        StoredMedia.objects.update_or_create(
            name=clean_name,
            defaults={
                'content_type': content_type,
                'data': raw,
                'size': len(raw),
            },
        )
        return clean_name

    def delete(self, name):
        clean_name = self._normalize_name(name)
        StoredMedia.objects.filter(name=clean_name).delete()

    def exists(self, name):
        clean_name = self._normalize_name(name)
        return StoredMedia.objects.filter(name=clean_name).exists()

    def size(self, name):
        clean_name = self._normalize_name(name)
        media = StoredMedia.objects.filter(name=clean_name).values_list('size', flat=True).first()
        if media is not None:
            return media
        disk_path = os.path.join(settings.MEDIA_ROOT, clean_name)
        if os.path.isfile(disk_path):
            return os.path.getsize(disk_path)
        raise FileNotFoundError(f'Media file not found: {clean_name}')

    def url(self, name):
        clean_name = self._normalize_name(name)
        return f"{settings.MEDIA_URL.rstrip('/')}/{clean_name}"
